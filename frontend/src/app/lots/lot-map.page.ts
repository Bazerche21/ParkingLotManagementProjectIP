import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, timer } from 'rxjs';
import { LatestResponseGate } from '../shared/latest-response-gate';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { LotMapView } from './lot-map-view';
import { Lot, Occupancy, totalCapacity } from './lot.models';
import { LotsService } from './lots.service';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * The lot map on its own page, drawn large, with the same live updates as the lot page:
 * the occupancy is polled every POLL_INTERVAL_MS and an older answer never replaces a newer one.
 */
@Component({
  selector: 'app-lot-map-page',
  imports: [RouterLink, DatePipe, LotMapView],
  template: `
    <p class="back"><a [routerLink]="['/lots', lotId]">← Back to the lot</a></p>

    @switch (state()) {
      @case ('loading') {
        <p class="state" role="status">Loading the map…</p>
      }
      @case ('not-found') {
        <div class="state" role="alert">
          <h1>Lot not found</h1>
          <p>This parking lot does not exist or has been removed.</p>
        </div>
      }
      @case ('error') {
        <div class="state" role="alert">
          <p>The map could not be loaded. Please try again.</p>
          <button type="button" (click)="load()">Try again</button>
        </div>
      }
      @case ('loaded') {
        @if (lot(); as lot) {
          <section aria-labelledby="map-title">
            <div class="title-row">
              <h1 id="map-title">{{ lot.name }} · Map</h1>
              <p class="summary">
                <strong>{{ free() }}</strong> free of {{ total() }}
                @if (lastUpdated(); as updated) {
                  · updated {{ updated | date: 'HH:mm:ss' }}
                }
              </p>
            </div>
            @if (refreshFailed()) {
              <p class="refresh-failed" role="status">Couldn't refresh the map. Retrying…</p>
            }
            @if (occupancy(); as counts) {
              <app-lot-map [lot]="lot" [occupancy]="counts" size="large" />
            }
          </section>
        }
      }
    }
  `,
  styles: `
    .back {
      margin: 0 0 1rem;
    }
    .back a {
      color: var(--color-accent);
      text-decoration: none;
    }
    .back a:hover {
      text-decoration: underline;
    }
    .title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.25rem 1rem;
      margin-bottom: 1rem;
    }
    h1 {
      margin: 0;
      font-size: 1.6rem;
    }
    .summary {
      margin: 0;
      color: var(--color-muted);
    }
    .summary strong {
      color: var(--color-free);
      font-size: 1.25rem;
    }
    .refresh-failed {
      margin: 0 0 1rem;
      font-size: 0.875rem;
      color: var(--color-error);
    }
    .state {
      padding: 2rem;
      text-align: center;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
    }
    .state button {
      margin-top: 0.5rem;
      padding: 0.5rem 1rem;
      font: inherit;
      font-weight: 600;
      color: var(--color-on-primary);
      background: var(--color-primary);
      border: none;
      border-radius: var(--radius);
      cursor: pointer;
    }
  `,
})
export class LotMapPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly gate = new LatestResponseGate();
  private polling = false;

  protected readonly state = signal<LoadState>('loading');
  protected readonly lot = signal<Lot | null>(null);
  protected readonly occupancy = signal<Occupancy | null>(null);
  protected readonly lastUpdated = signal<Date | null>(null);
  protected readonly refreshFailed = signal(false);
  protected lotId = 0;

  protected readonly total = computed(() => {
    const lot = this.lot();
    return lot ? totalCapacity(lot) : 0;
  });
  protected readonly free = computed(() => {
    const occupancy = this.occupancy();
    const occupied = occupancy ? occupancy.REGULAR + occupancy.HANDICAPPED + occupancy.EV : 0;
    return Math.max(this.total() - occupied, 0);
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

  private startPolling(): void {
    if (this.polling) {
      return;
    }
    this.polling = true;
    // Stops by itself when the page is closed.
    timer(POLL_INTERVAL_MS, POLL_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refreshOccupancy());
  }

  private refreshOccupancy(): void {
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
          // Keep the last map on screen; the next poll tries again.
          if (this.gate.accept(requestNumber)) {
            this.refreshFailed.set(true);
          }
        },
      });
  }

  private showOccupancy(occupancy: Occupancy): void {
    this.occupancy.set(occupancy);
    this.lastUpdated.set(new Date());
    this.refreshFailed.set(false);
  }
}
