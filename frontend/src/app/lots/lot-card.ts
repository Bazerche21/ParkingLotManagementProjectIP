import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Lot, totalCapacity } from './lot.models';

/** One lot in the list: its name and how many spaces of each type it has. */
@Component({
  selector: 'app-lot-card',
  imports: [RouterLink],
  template: `
    <a class="lot-card" [routerLink]="['/lots', lot().id]">
      <h2>{{ lot().name }}</h2>
      <p class="total">{{ total() }} spaces</p>
      <dl>
        <div>
          <dt>Regular</dt>
          <dd>{{ lot().regularCapacity ?? '–' }}</dd>
        </div>
        <div>
          <dt>Handicapped</dt>
          <dd>{{ lot().handicappedCapacity ?? '–' }}</dd>
        </div>
        <div>
          <dt>EV charging</dt>
          <dd>{{ lot().evCapacity ?? '–' }}</dd>
        </div>
      </dl>
    </a>
  `,
  styles: `
    .lot-card {
      display: block;
      height: 100%;
      padding: 1.25rem;
      color: inherit;
      text-decoration: none;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius);
    }
    .lot-card:hover {
      border-color: var(--color-primary);
    }
    h2 {
      margin: 0;
      font-size: 1.125rem;
    }
    .total {
      margin: 0.25rem 0 1rem;
      color: var(--color-muted);
    }
    dl {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.5rem;
      margin: 0;
    }
    dt {
      font-size: 0.8rem;
      color: var(--color-muted);
    }
    dd {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
    }
  `,
})
export class LotCard {
  readonly lot = input.required<Lot>();
  protected readonly total = computed(() => totalCapacity(this.lot()));
}
