import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { BarController, BarElement, CategoryScale, ChartConfiguration, LinearScale, Tooltip } from 'chart.js';
import { BaseChartDirective, provideCharts } from 'ng2-charts';
import { Subscription, catchError, map, of, switchMap, tap } from 'rxjs';
import { Lot } from '../lots/lot.models';
import { LotsService } from '../lots/lots.service';
import { DailyRevenue, lastDays, shortDay, summarize } from './report.models';
import { ReportsService } from './reports.service';
import { LoadingMessage } from '../shared/loading-message';

/** The periods the page offers, in days. */
export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];
const DEFAULT_PERIOD: ReportPeriod = 30;

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * Revenue per day for managers: totals, a bar chart and the same numbers as a table.
 * Days are Skopje calendar days (the backend groups them), the period and the lot are in the URL.
 */
@Component({
  selector: 'app-reports-page',
  imports: [BaseChartDirective, DecimalPipe, LoadingMessage],
  // Only the parts of Chart.js a bar chart needs, registered here so they load with this page.
  providers: [provideCharts({ registerables: [BarController, BarElement, CategoryScale, LinearScale, Tooltip] })],
  templateUrl: './reports.page.html',
  styleUrl: './reports.page.scss',
})
export class ReportsPage implements OnInit {
  private readonly reportsService = inject(ReportsService);
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private loading: Subscription | null = null;

  protected readonly periods = REPORT_PERIODS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly lots = signal<Lot[]>([]);
  protected readonly lotId = signal<number | null>(null);
  protected readonly period = signal<ReportPeriod>(DEFAULT_PERIOD);
  protected readonly days = signal<DailyRevenue[]>([]);

  protected readonly summary = computed(() => summarize(this.days()));
  protected readonly range = computed(() => {
    const days = this.days();
    return days.length ? { from: shortDay(days[0].date), to: shortDay(days[days.length - 1].date) } : null;
  });

  protected readonly chartData = computed<ChartConfiguration<'bar'>['data']>(() => ({
    labels: this.days().map((day) => shortDay(day.date)),
    datasets: [
      {
        label: 'Revenue',
        data: this.days().map((day) => Number(day.revenue)),
        backgroundColor: cssColor('--color-accent', '#24618b'),
        borderRadius: 4,
        maxBarThickness: 32,
      },
    ],
  }));

  protected readonly chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
    plugins: {
      tooltip: {
        callbacks: {
          // The tooltip also says how many cars paid that day.
          label: (item) => {
            const day = this.days()[item.dataIndex];
            const cars = day ? `${day.sessions} ${day.sessions === 1 ? 'car' : 'cars'}` : '';
            return `${Number(item.raw).toFixed(2)} · ${cars}`;
          },
        },
      },
    },
  };

  /** What the chart shows, for screen readers, which cannot read a canvas. */
  protected readonly chartLabel = computed(() => {
    const summary = this.summary();
    const range = this.range();
    const best = summary.bestDay ? ` The best day was ${shortDay(summary.bestDay.date)} with ${Number(summary.bestDay.revenue).toFixed(2)}.` : '';
    return range
      ? `Revenue per day from ${range.from} to ${range.to}: ${summary.total.toFixed(2)} in total.${best} The table below has every day.`
      : 'Revenue per day';
  });

  ngOnInit(): void {
    this.start();
  }

  protected dayLabel(day: string): string {
    return shortDay(day);
  }

  protected retry(): void {
    this.start();
  }

  protected choosePeriod(value: string): void {
    this.navigate({ days: Number(value), lot: this.lotId() });
  }

  protected chooseLot(value: string): void {
    this.navigate({ days: this.period(), lot: value === '' ? null : Number(value) });
  }

  /** Loads the lots once, then follows the URL: each period or lot change loads that report. */
  private start(): void {
    this.loading?.unsubscribe();
    this.state.set('loading');
    this.loading = this.lotsService
      .getLots()
      .pipe(
        // The lots only fill the "Lot" choice; without them the report covers every lot.
        catchError(() => of([] as Lot[])),
        tap((lots) => this.lots.set(lots)),
        switchMap(() => this.route.queryParams),
        map((params) => this.readParams(params)),
        tap(({ period, lotId }) => {
          this.period.set(period);
          this.lotId.set(lotId);
          this.state.set('loading');
        }),
        // A newer URL cancels the request for the older one.
        switchMap(({ period, lotId }) => {
          const { from, to } = lastDays(period, new Date());
          return this.reportsService.getDailyRevenue(from, to, lotId).pipe(catchError(() => of(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((days) => {
        if (days === null) {
          this.state.set('error');
        } else {
          this.days.set(days);
          this.state.set('loaded');
        }
      });
  }

  private readParams(params: Params): { period: ReportPeriod; lotId: number | null } {
    const days = Number(params['days']);
    const period = (REPORT_PERIODS as readonly number[]).includes(days) ? (days as ReportPeriod) : DEFAULT_PERIOD;
    const lot = Number(params['lot']);
    const lotId = this.lots().some((l) => l.id === lot) ? lot : null;
    return { period, lotId };
  }

  private navigate(params: { days: number; lot: number | null }): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: params });
  }
}

/** A colour from the app's CSS variables, so the chart matches the rest of the page. */
function cssColor(variable: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}
