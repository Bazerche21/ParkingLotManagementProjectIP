import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot, Occupancy, totalCapacity } from './lot.models';
import { LotCard } from './lot-card';
import { LotsService } from './lots.service';

type LoadState = 'loading' | 'loaded' | 'error';

/** The start page: every lot the user can work with. */
@Component({
  selector: 'app-lot-list-page',
  imports: [LotCard],
  templateUrl: './lot-list.page.html',
  styleUrl: './lot-list.page.scss',
})
export class LotListPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly lots = signal<Lot[]>([]);
  protected readonly serverIsSlow = signal(false);
  protected readonly errorMessage = signal('');
  /** Cars parked now per lot id; a lot is missing while its numbers are unknown. */
  protected readonly occupied = signal<Record<number, number>>({});

  protected readonly totalSpaces = computed(() =>
    this.lots().reduce((sum, lot) => sum + totalCapacity(lot), 0),
  );
  protected readonly parkedNow = computed(() =>
    Object.values(this.occupied()).reduce((sum, count) => sum + count, 0),
  );
  protected readonly knowsAllOccupancy = computed(
    () => this.lots().length > 0 && this.lots().every((lot) => lot.id in this.occupied()),
  );

  ngOnInit(): void {
    this.load();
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

  /** Cars parked now in this lot, or null while that is unknown. */
  protected occupiedIn(lot: Lot): number | null {
    return lot.id in this.occupied() ? this.occupied()[lot.id] : null;
  }

  /** One request per lot. A lot whose numbers fail to load simply shows no occupancy. */
  private loadOccupancy(lots: Lot[]): void {
    if (lots.length === 0) {
      return;
    }
    forkJoin(
      lots.map((lot) =>
        this.lotsService.getOccupancy(lot.id).pipe(
          map((occupancy: Occupancy) => [lot.id, sumOf(occupancy)] as const),
          catchError(() => of(null)),
        ),
      ),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((results) => {
        const occupied: Record<number, number> = {};
        for (const result of results) {
          if (result) {
            occupied[result[0]] = result[1];
          }
        }
        this.occupied.set(occupied);
      });
  }
}

function sumOf(occupancy: Occupancy): number {
  return Object.values(occupancy).reduce((sum, count) => sum + (count ?? 0), 0);
}
