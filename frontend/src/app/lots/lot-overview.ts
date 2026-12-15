import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LotMapView } from './lot-map-view';
import { Lot, Occupancy, totalCapacity } from './lot.models';

/**
 * One lot on the start page: how full it is now, a preview of its map and the two things
 * an operator does most, checking a car in and looking at the full map.
 */
@Component({
  selector: 'app-lot-overview',
  imports: [RouterLink, LotMapView],
  template: `
    <article class="lot" [attr.aria-labelledby]="'lot-' + lot().id">
      <header class="head">
        <span class="icon" aria-hidden="true">P</span>
        <div class="name">
          <h2 [id]="'lot-' + lot().id">{{ lot().name }}</h2>
          <p class="muted">{{ total() }} spaces · open 24/7</p>
        </div>
        <div class="actions">
          <a class="button primary" [routerLink]="['/lots', lot().id]">Check in a car</a>
          <a class="button" [routerLink]="['/lots', lot().id, 'map']">View full map</a>
        </div>
      </header>

      @if (occupancy(); as counts) {
        <dl class="numbers">
          <div>
            <dt>Parked now</dt>
            <dd class="occupied">{{ occupied() }}</dd>
          </div>
          <div>
            <dt>Free now</dt>
            <dd class="free">{{ free() }}</dd>
          </div>
          <div>
            <dt>Occupancy</dt>
            <dd>{{ percent() }}%</dd>
          </div>
        </dl>
        <app-lot-map [lot]="lot()" [occupancy]="counts" />
      } @else {
        <p class="muted unknown">The live numbers for this lot could not be loaded.</p>
      }
    </article>
  `,
  styles: `
    .lot {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
      align-items: center;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      font-weight: 800;
      font-size: 1.2rem;
      color: var(--color-on-primary);
      background: var(--color-accent);
      border-radius: 8px;
    }
    .name {
      flex: 1;
      min-width: 12rem;
    }
    h2 {
      margin: 0;
      font-size: 1.3rem;
    }
    .muted {
      margin: 0;
      color: var(--color-muted);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .button {
      padding: 0.5rem 1rem;
      font-weight: 600;
      color: var(--color-accent);
      text-decoration: none;
      border: 1px solid var(--color-accent);
      border-radius: var(--radius);
    }
    .button.primary {
      color: var(--color-on-primary);
      background: var(--color-primary);
      border-color: var(--color-primary);
    }
    .button:hover {
      filter: brightness(1.1);
    }
    .numbers {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
      margin: 0;
      padding: 0.75rem 0;
      border-top: 1px solid var(--color-border);
      border-bottom: 1px solid var(--color-border);
    }
    dt {
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    dd {
      margin: 0;
      font-size: 1.6rem;
      font-weight: 700;
    }
    dd.occupied {
      color: var(--color-occupied);
    }
    dd.free {
      color: var(--color-free);
    }
    .unknown {
      padding: 1rem 0;
    }
  `,
})
export class LotOverview {
  readonly lot = input.required<Lot>();
  /** Cars parked now per type, or null while that is unknown. */
  readonly occupancy = input<Occupancy | null>(null);

  protected readonly total = computed(() => totalCapacity(this.lot()));
  protected readonly occupied = computed(() => {
    const counts = this.occupancy();
    return counts ? counts.REGULAR + counts.HANDICAPPED + counts.EV : 0;
  });
  protected readonly free = computed(() => Math.max(this.total() - this.occupied(), 0));
  protected readonly percent = computed(() =>
    this.total() > 0 ? Math.round((Math.min(this.occupied(), this.total()) / this.total()) * 100) : 0,
  );
}
