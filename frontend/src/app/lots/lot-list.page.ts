import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { RecentActivity } from '../sessions/recent-activity';
import { ParkingSession } from '../sessions/session.models';
import { SessionsService } from '../sessions/sessions.service';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot, Occupancy, totalCapacity } from './lot.models';
import { LotOverview } from './lot-overview';
import { LotsService } from './lots.service';

type LoadState = 'loading' | 'loaded' | 'error';

/** How many of the latest sessions the start page lists. */
export const RECENT_ACTIVITY_COUNT = 8;

/** Midnight at the start of the given day, in the browser's time zone (Skopje for the operators). */
export function startOfDay(now: Date): Date {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * The start page: every lot with a live preview of its map, today's numbers and the latest
 * check-ins and check-outs. The lots and the activity load separately, so one failing
 * does not hide the other.
 */
@Component({
  selector: 'app-lot-list-page',
  imports: [LotOverview, RecentActivity],
  templateUrl: './lot-list.page.html',
  styleUrl: './lot-list.page.scss',
})
export class LotListPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly sessionsService = inject(SessionsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly lots = signal<Lot[]>([]);
  protected readonly serverIsSlow = signal(false);
  protected readonly errorMessage = signal('');
  /** Cars parked now per lot id and type; a lot is missing while its numbers are unknown. */
  protected readonly occupancy = signal<Record<number, Occupancy>>({});

  protected readonly activityState = signal<LoadState>('loading');
  protected readonly recentSessions = signal<ParkingSession[]>([]);
  protected readonly checkInsToday = signal<number | null>(null);

  protected readonly totalSpaces = computed(() =>
    this.lots().reduce((sum, lot) => sum + totalCapacity(lot), 0),
  );
  protected readonly parkedNow = computed(() =>
    Object.values(this.occupancy()).reduce((sum, counts) => sum + sumOf(counts), 0),
  );
  protected readonly knowsAllOccupancy = computed(
    () => this.lots().length > 0 && this.lots().every((lot) => lot.id in this.occupancy()),
  );

  ngOnInit(): void {
    this.load();
    this.loadActivity();
  }

  protected load(): void {
    this.state.set('loading');
    this.serverIsSlow.set(false);
    const slowTimer = setTimeout(() => this.serverIsSlow.set(true), SLOW_SERVER_AFTER_MS);

    this.lotsService
      .getLots()
      .pipe(
        finalize(() => clearTimeout(slowTimer)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lots) => {
          this.lots.set(lots);
          this.state.set('loaded');
          this.loadOccupancy(lots);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            error.status === 0
              ? 'Cannot reach the server. Check your connection and try again.'
              : 'The lots could not be loaded. Please try again.',
          );
          this.state.set('error');
        },
      });
  }

  /** The latest sessions and how many cars came in today, in one go. */
  protected loadActivity(): void {
    this.activityState.set('loading');
    forkJoin({
      recent: this.sessionsService.getRecentSessions(RECENT_ACTIVITY_COUNT),
      today: this.sessionsService.countCheckInsSince(startOfDay(new Date())),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ recent, today }) => {
          this.recentSessions.set(recent);
          this.checkInsToday.set(today);
          this.activityState.set('loaded');
        },
        error: () => this.activityState.set('error'),
      });
  }

  /** Cars parked now in this lot per type, or null while that is unknown. */
  protected occupancyOf(lot: Lot): Occupancy | null {
    return this.occupancy()[lot.id] ?? null;
  }

  /** One request per lot. A lot whose numbers fail to load simply shows no live numbers. */
  private loadOccupancy(lots: Lot[]): void {
    if (lots.length === 0) {
      return;
    }
    forkJoin(
      lots.map((lot) =>
        this.lotsService.getOccupancy(lot.id).pipe(
          map((counts: Occupancy) => [lot.id, counts] as const),
          catchError(() => of(null)),
        ),
      ),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((results) => {
        const occupancy: Record<number, Occupancy> = {};
        for (const result of results) {
          if (result) {
            occupancy[result[0]] = result[1];
          }
        }
        this.occupancy.set(occupancy);
      });
  }
}

function sumOf(occupancy: Occupancy): number {
  return Object.values(occupancy).reduce((sum, count) => sum + (count ?? 0), 0);
}
