import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { Lot, Occupancy, VEHICLE_TYPES, totalCapacity } from '../lots/lot.models';
import { LotsService } from '../lots/lots.service';
import { ParkingSession } from '../sessions/session.models';
import { ANALYTICS_PAGE_SIZE, SessionsService } from '../sessions/sessions.service';
import { averageStayByType } from './average-stay';
import { expectedFullAt } from './expected-full';
import { buildHeatmap } from './heatmap';
import { HeatmapGrid } from './heatmap-grid';
import { isCountedLot } from './observed-counts';
import { OBSERVED_COUNTS } from './observed-counts.data';
import { ObservedCountsCard } from './observed-counts-card';
import { WEEKDAY_NAMES, formatSkopjeClock, toSkopjeTime } from './skopje-time';
import { LoadingMessage } from '../shared/loading-message';

/** The periods the page offers, in weeks. */
export const PERIODS = [4, 8, 12] as const;
export type Period = (typeof PERIODS)[number];
const DEFAULT_PERIOD: Period = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type LoadState = 'loading' | 'loaded' | 'no-lots' | 'error';

interface Loaded {
  sessions: ParkingSession[];
  /** True when the API had more sessions than one page holds, so the oldest are missing. */
  cut: boolean;
  occupancy: Occupancy | null;
  now: Date;
}

/**
 * Analytics for one lot over the last few weeks: when it is busy (heatmap), how long cars stay,
 * and when it is expected to be full today. The lot and the period are in the URL like the
 * session filters. All the maths lives in plain functions next to this file; the page only loads
 * the data and shows the results.
 */
@Component({
  selector: 'app-analytics-page',
  imports: [HeatmapGrid, ObservedCountsCard, LoadingMessage],
  templateUrl: './analytics.page.html',
  styleUrl: './analytics.page.scss',
})
export class AnalyticsPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly sessionsService = inject(SessionsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly periods = PERIODS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly lots = signal<Lot[]>([]);
  protected readonly lotId = signal<number | null>(null);
  protected readonly period = signal<Period>(DEFAULT_PERIOD);
  protected readonly data = signal<Loaded | null>(null);

  protected readonly lot = computed(() => this.lots().find((lot) => lot.id === this.lotId()) ?? null);

  /** My hand counts, only for the lot they were made at. */
  protected readonly observedCounts = computed(() => {
    const lot = this.lot();
    return lot && isCountedLot(lot) ? OBSERVED_COUNTS : null;
  });

  protected readonly heatmap = computed(() => {
    const data = this.data();
    return data ? buildHeatmap(data.sessions, data.now) : null;
  });

  protected readonly stays = computed(() => {
    const data = this.data();
    if (!data) {
      return [];
    }
    const averages = averageStayByType(data.sessions);
    const longest = Math.max(1, ...Object.values(averages).map((a) => a.averageMinutes ?? 0));
    return VEHICLE_TYPES.map(({ type, label }) => ({
      type,
      label,
      ...averages[type],
      width: ((averages[type].averageMinutes ?? 0) / longest) * 100,
    }));
  });

  protected readonly forecast = computed(() => {
    const data = this.data();
    const lot = this.lot();
    if (!data || !lot || !data.occupancy) {
      return null;
    }
    const occupiedNow = data.occupancy.REGULAR + data.occupancy.HANDICAPPED + data.occupancy.EV;
    const result = expectedFullAt({ sessions: data.sessions, capacity: totalCapacity(lot), occupiedNow, now: data.now });
    return {
      ...result,
      occupiedNow,
      capacity: totalCapacity(lot),
      weekday: WEEKDAY_NAMES[toSkopjeTime(data.now).weekday],
      clock: result.kind === 'fills-at' ? formatSkopjeClock(result.at) : null,
    };
  });

  private loading: Subscription | null = null;

  ngOnInit(): void {
    this.start();
  }

  /** Loads the lots, then follows the URL: every lot or period change loads that lot's data. */
  private start(): void {
    this.loading?.unsubscribe();
    this.state.set('loading');
    this.loading = this.lotsService
      .getLots()
      .pipe(
        tap((lots) => this.lots.set(lots)),
        switchMap(() => this.route.queryParams),
        map((params) => this.readParams(params)),
        tap(({ lotId, period }) => {
          this.lotId.set(lotId);
          this.period.set(period);
          this.state.set(lotId === null ? 'no-lots' : 'loading');
        }),
        // A newer URL cancels the load for the older one.
        switchMap(({ lotId, period }) => (lotId === null ? of(null) : this.loadLot(lotId, period))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          if (result === 'error') {
            this.state.set('error');
          } else if (result) {
            this.data.set(result);
            this.state.set('loaded');
          }
        },
        error: () => this.state.set('error'),
      });
  }

  protected chooseLot(value: string): void {
    this.navigate({ lot: Number(value), weeks: this.period() });
  }

  protected choosePeriod(value: string): void {
    this.navigate({ lot: this.lotId(), weeks: Number(value) });
  }

  protected retry(): void {
    this.start();
  }

  protected formatMinutes(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
  }

  private loadLot(lotId: number, period: Period) {
    const now = new Date();
    const since = new Date(now.getTime() - period * WEEK_MS);
    return forkJoin({
      page: this.sessionsService.getSessionsSince(lotId, since),
      // Without live numbers the page still shows the history, just no forecast.
      occupancy: this.lotsService.getOccupancy(lotId).pipe(catchError(() => of(null))),
    }).pipe(
      map(({ page, occupancy }): Loaded => ({
        sessions: page.content,
        cut: page.totalElements > ANALYTICS_PAGE_SIZE,
        occupancy,
        now,
      })),
      catchError(() => of('error' as const)),
    );
  }

  /** The lot from the URL if it exists, else the first lot; the period from the URL if it is offered. */
  private readParams(params: Record<string, string>): { lotId: number | null; period: Period } {
    const wanted = Number(params['lot']);
    const lots = this.lots();
    const lotId = lots.some((lot) => lot.id === wanted) ? wanted : (lots[0]?.id ?? null);
    const weeks = Number(params['weeks']);
    const period = (PERIODS as readonly number[]).includes(weeks) ? (weeks as Period) : DEFAULT_PERIOD;
    return { lotId, period };
  }

  private navigate(params: { lot: number | null; weeks: number }): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: params });
  }
}
