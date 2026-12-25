import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ParkedList } from '../sessions/parked-list';
import { CheckInForm, CheckInOption } from './check-in-form';
import { Lot, VEHICLE_TYPES, totalCapacity } from './lot.models';
import { LotMapView } from './lot-map-view';
import { LotsService } from './lots.service';
import { OccupancyBar } from './occupancy-bar';
import { OccupancyService } from './occupancy.service';
import { LoadingMessage } from '../shared/loading-message';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * One lot: its capacities and how many spaces of each type are taken right now.
 * While the page is open, OccupancyService keeps the numbers fresh.
 */
@Component({
  selector: 'app-lot-detail-page',
  imports: [RouterLink, OccupancyBar, DatePipe, CheckInForm, ParkedList, LotMapView, LoadingMessage],
  templateUrl: './lot-detail.page.html',
  styleUrl: './lot-detail.page.scss',
  providers: [OccupancyService],
})
export class LotDetailPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly live = inject(OccupancyService);
  private readonly auth = inject(AuthService);

  /** Only managers can edit a lot; the backend checks the role again. */
  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));

  protected readonly state = signal<LoadState>('loading');
  protected readonly lot = signal<Lot | null>(null);
  protected readonly occupancy = this.live.occupancy;
  protected readonly lastUpdated = this.live.lastUpdated;
  protected readonly refreshFailed = this.live.refreshFailed;

  private readonly parkedList = viewChild(ParkedList);

  /** One row per vehicle type, ready for the template. */
  protected readonly rows = computed(() => {
    const lot = this.lot();
    const occupancy = this.occupancy();
    if (!lot || !occupancy) {
      return [];
    }
    return VEHICLE_TYPES.map(({ type, label, capacity }) => ({
      type,
      label,
      occupied: occupancy[type] ?? 0,
      capacity: capacity(lot) ?? 0,
    }));
  });

  /** The vehicle types a car can be checked in as: those the lot has spaces for. */
  protected readonly checkInOptions = computed<CheckInOption[]>(() =>
    this.rows()
      .filter((row) => row.capacity > 0)
      .map((row) => ({ type: row.type, label: row.label, isFull: row.occupied >= row.capacity })),
  );

  protected readonly totalOccupied = computed(() =>
    this.rows().reduce((sum, row) => sum + row.occupied, 0),
  );
  protected readonly totalSpaces = computed(() => {
    const lot = this.lot();
    return lot ? totalCapacity(lot) : 0;
  });
  protected readonly available = computed(() => Math.max(this.totalSpaces() - this.totalOccupied(), 0));
  protected readonly occupancyPercent = computed(() =>
    this.totalSpaces() > 0 ? Math.round((this.totalOccupied() / this.totalSpaces()) * 100) : 0,
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.state.set('not-found');
      return;
    }

    this.state.set('loading');
    forkJoin({ lot: this.lotsService.getLot(id), occupancy: this.lotsService.getOccupancy(id) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ lot, occupancy }) => {
          this.lot.set(lot);
          this.live.watch(id, occupancy, () => this.parkedList()?.reload());
          this.state.set('loaded');
        },
        error: (error: HttpErrorResponse) => {
          this.state.set(error.status === 404 ? 'not-found' : 'error');
        },
      });
  }

  /** Fresh occupancy numbers only (used after a check-out). */
  protected refreshOccupancy(): void {
    this.live.refresh();
  }

  /** Fresh occupancy numbers and a fresh list of parked cars (after a check-in). */
  protected refresh(): void {
    this.live.refresh();
    this.parkedList()?.reload();
  }
}
