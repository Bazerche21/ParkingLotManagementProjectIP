import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, forkJoin, timer } from 'rxjs';
import { ParkedList } from '../sessions/parked-list';
import { LatestResponseGate } from '../shared/latest-response-gate';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { CheckInForm, CheckInOption } from './check-in-form';
import { Lot, Occupancy, VEHICLE_TYPES, totalCapacity } from './lot.models';
import { LotMapView } from './lot-map-view';
import { LotsService } from './lots.service';
import { OccupancyBar } from './occupancy-bar';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * One lot: its capacities and how many spaces of each type are taken right now.
 * While the page is open, the occupancy is refreshed every POLL_INTERVAL_MS.
 */
@Component({
  selector: 'app-lot-detail-page',
  imports: [RouterLink, OccupancyBar, DatePipe, CheckInForm, ParkedList, LotMapView],
  templateUrl: './lot-detail.page.html',
  styleUrl: './lot-detail.page.scss',
})
export class LotDetailPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly lot = signal<Lot | null>(null);
  protected readonly occupancy = signal<Occupancy | null>(null);
  protected readonly lastUpdated = signal<Date | null>(null);
  protected readonly refreshFailed = signal(false);

  private readonly parkedList = viewChild(ParkedList);
  private readonly gate = new LatestResponseGate();
  private lotId = 0;
  private polling: Subscription | null = null;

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

    this.lotId = id;
    this.state.set('loading');
    const requestNumber = this.gate.start();
    forkJoin({ lot: this.lotsService.getLot(id), occupancy: this.lotsService.getOccupancy(id) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ lot, occupancy }) => {
          this.lot.set(lot);
          if (this.gate.accept(requestNumber)) {
            this.showOccupancy(occupancy);
          }
          this.state.set('loaded');
          this.startPolling();
        },
        error: (error: HttpErrorResponse) => {
          this.state.set(error.status === 404 ? 'not-found' : 'error');
        },
      });
  }

  /** Asks for fresh numbers. Only an answer newer than the one on screen is shown. */
  protected refreshOccupancy(): void {
    const requestNumber = this.gate.start();
    this.lotsService
      .getOccupancy(this.lotId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (occupancy) => {
          if (this.gate.accept(requestNumber)) {
            this.showOccupancy(occupancy);
          }
        },
        error: () => {
          // Keep the last numbers on screen; the next poll tries again.
          if (this.gate.accept(requestNumber)) {
            this.refreshFailed.set(true);
          }
        },
      });
  }

  private startPolling(): void {
    if (this.polling) {
      return;
    }
    // Stops by itself when the page is closed.
    this.polling = timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh());
  }

  /** Fresh occupancy numbers and a fresh list of parked cars (on every poll and after a check-in). */
  protected refresh(): void {
    this.refreshOccupancy();
    this.parkedList()?.reload();
  }

  private showOccupancy(occupancy: Occupancy): void {
    this.occupancy.set(occupancy);
    this.lastUpdated.set(new Date());
    this.refreshFailed.set(false);
  }
}
