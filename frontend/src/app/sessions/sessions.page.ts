import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, map, of, startWith, switchMap, tap } from 'rxjs';
import { Lot, VEHICLE_TYPES, VehicleType } from '../lots/lot.models';
import { LotsService } from '../lots/lots.service';
import {
  NO_FILTERS,
  SessionFilters,
  filtersFromParams,
  filtersToParams,
  hasNoFilters,
} from './session-filters';
import { ParkingSession, SessionStatus, formatDuration } from './session.models';
import { Page, SessionsService } from './sessions.service';
import { LoadingMessage } from '../shared/loading-message';

/** Sessions shown per page. */
export const SESSIONS_PAGE_SIZE = 20;
/** How long to wait after the last key press before searching, so typing a plate is one search. */
export const FILTER_DELAY_MS = 300;

type LoadState = 'loading' | 'loaded' | 'error';
type Result = { ok: true; page: Page<ParkingSession> } | { ok: false };

/**
 * Every parking session, newest first, with filters. The URL is the single source of truth:
 * changing a filter writes the URL, and every URL change starts a search. switchMap cancels
 * the search for an older URL, so a slow old answer can never replace a newer one.
 */
@Component({
  selector: 'app-sessions-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, LoadingMessage],
  templateUrl: './sessions.page.html',
  styleUrl: './sessions.page.scss',
})
export class SessionsPage implements OnInit {
  private readonly sessionsService = inject(SessionsService);
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly retry$ = new Subject<void>();

  protected readonly vehicleTypes = VEHICLE_TYPES;
  protected readonly statuses: { value: SessionStatus; label: string }[] = [
    { value: 'ACTIVE', label: 'Parked now' },
    { value: 'CLOSED', label: 'Left' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    lot: '',
    plate: '',
    type: '',
    status: '',
    from: '',
    to: '',
  });

  protected readonly state = signal<LoadState>('loading');
  protected readonly filters = signal<SessionFilters>(NO_FILTERS);
  protected readonly result = signal<Page<ParkingSession> | null>(null);
  protected readonly lots = signal<Lot[]>([]);
  protected readonly dateError = signal(false);

  protected readonly sessions = computed(() => this.result()?.content ?? []);
  protected readonly total = computed(() => this.result()?.totalElements ?? 0);
  protected readonly pageCount = computed(() => Math.max(this.result()?.totalPages ?? 1, 1));
  protected readonly isFiltered = computed(() => !hasNoFilters(this.filters()));

  ngOnInit(): void {
    // The lots only fill the "Lot" drop-down; if they fail, the page still works with "All lots".
    this.lotsService
      .getLots()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lots) => this.lots.set(lots));

    this.route.queryParams
      .pipe(
        map(filtersFromParams),
        tap((filters) => this.showFilters(filters)),
        // "Try again" searches the same URL once more.
        switchMap((filters) => this.retry$.pipe(startWith(undefined), map(() => filters))),
        tap(() => this.state.set('loading')),
        switchMap((filters) =>
          this.sessionsService.searchSessions(filters, SESSIONS_PAGE_SIZE).pipe(
            map((page): Result => ({ ok: true, page })),
            catchError(() => of<Result>({ ok: false })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.ok) {
          this.result.set(result.page);
          this.state.set('loaded');
        } else {
          this.state.set('error');
        }
      });

    this.form.valueChanges
      .pipe(debounceTime(FILTER_DELAY_MS), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyForm());
  }

  protected retry(): void {
    this.retry$.next();
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filters(), page }, false);
  }

  protected clearFilters(): void {
    this.dateError.set(false);
    this.navigate(NO_FILTERS, false);
  }

  protected labelFor(type: VehicleType): string {
    return VEHICLE_TYPES.find((v) => v.type === type)?.label ?? type;
  }

  protected stayOf(session: ParkingSession): string {
    return formatDuration(new Date(session.checkInAt), session.checkOutAt ? new Date(session.checkOutAt) : new Date());
  }

  /** Turns the form into filters and puts them in the URL; a new filter always starts at page 1. */
  private applyForm(): void {
    const value = this.form.getRawValue();
    if (value.from && value.to && value.from > value.to) {
      this.dateError.set(true);
      return;
    }
    this.dateError.set(false);
    this.navigate(
      filtersFromParams({ ...value, page: '1' }),
      // Typing should not fill the browser history with one entry per letter.
      true,
    );
  }

  private navigate(filters: SessionFilters, replaceUrl: boolean): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: filtersToParams(filters), replaceUrl });
  }

  /** Shows the URL's filters in the form without triggering another search. */
  private showFilters(filters: SessionFilters): void {
    this.filters.set(filters);
    this.form.setValue(
      {
        lot: filters.lot === null ? '' : String(filters.lot),
        plate: filters.plate,
        type: filters.type ?? '',
        status: filters.status ?? '',
        from: filters.from,
        to: filters.to,
      },
      { emitEvent: false },
    );
  }
}
