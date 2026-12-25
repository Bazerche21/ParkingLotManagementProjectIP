import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, timer } from 'rxjs';
import { LatestResponseGate } from '../shared/latest-response-gate';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { Occupancy } from './lot.models';
import { LotsService } from './lots.service';

/**
 * Live occupancy numbers for the one lot a page shows.
 *
 * Not provided in root: each page that shows live numbers lists it in its own `providers`,
 * so it gets its own copy that stops polling when the page is closed.
 *
 *   providers: [OccupancyService]
 *   ...
 *   this.live.watch(lot.id, firstNumbers);   // show the first numbers and start polling
 *   this.live.refresh();                     // right after a check-in or check-out
 */
@Injectable()
export class OccupancyService {
  private readonly lotsService = inject(LotsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly gate = new LatestResponseGate();
  private polling: Subscription | null = null;
  private lotId = 0;

  private readonly current = signal<Occupancy | null>(null);
  private readonly updatedAt = signal<Date | null>(null);
  private readonly failed = signal(false);

  /** Cars parked now per vehicle type, or null before the first numbers arrive. */
  readonly occupancy = this.current.asReadonly();
  /** When the numbers on screen arrived. */
  readonly lastUpdated = this.updatedAt.asReadonly();
  /** True when the latest refresh failed; the numbers on screen are then older. */
  readonly refreshFailed = this.failed.asReadonly();

  /**
   * Shows the first numbers (loaded together with the lot) and starts polling every
   * POLL_INTERVAL_MS. `onEachPoll` runs on every poll too, for things that should be
   * refreshed at the same pace, like the list of parked cars.
   */
  watch(lotId: number, first: Occupancy, onEachPoll?: () => void): void {
    this.lotId = lotId;
    if (this.gate.accept(this.gate.start())) {
      this.show(first);
    }
    if (this.polling) {
      return;
    }
    // Stops by itself when the page that provided this service is closed.
    this.polling = timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.refresh();
        onEachPoll?.();
      });
  }

  /** Asks for fresh numbers. Only an answer newer than the one on screen is shown. */
  refresh(): void {
    if (this.lotId === 0) {
      return;
    }
    const requestNumber = this.gate.start();
    this.lotsService
      .getOccupancy(this.lotId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (occupancy) => {
          if (this.gate.accept(requestNumber)) {
            this.show(occupancy);
          }
        },
        error: () => {
          // Keep the last numbers on screen; the next poll tries again.
          if (this.gate.accept(requestNumber)) {
            this.failed.set(true);
          }
        },
      });
  }

  private show(occupancy: Occupancy): void {
    this.current.set(occupancy);
    this.updatedAt.set(new Date());
    this.failed.set(false);
  }
}
