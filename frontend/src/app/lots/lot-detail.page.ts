import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Lot, Occupancy, VEHICLE_TYPES, totalCapacity } from './lot.models';
import { LotsService } from './lots.service';
import { OccupancyBar } from './occupancy-bar';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/** One lot: its capacities and how many spaces of each type are taken right now. */
@Component({
  selector: 'app-lot-detail-page',
  imports: [RouterLink, OccupancyBar],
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

  protected readonly totalOccupied = computed(() =>
    this.rows().reduce((sum, row) => sum + row.occupied, 0),
  );
  protected readonly totalSpaces = computed(() => {
    const lot = this.lot();
    return lot ? totalCapacity(lot) : 0;
  });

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
          this.occupancy.set(occupancy);
          this.state.set('loaded');
        },
        error: (error: HttpErrorResponse) => {
          this.state.set(error.status === 404 ? 'not-found' : 'error');
        },
      });
  }
}
