import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Lot, totalCapacity } from './lot.models';

/** One lot in the list: its name, its spaces per type and, when known, how full it is now. */
@Component({
  selector: 'app-lot-card',
  imports: [RouterLink],
  template: `
    <a class="lot-card" [routerLink]="['/lots', lot().id]">
      <div class="head">
        <span class="icon" aria-hidden="true">P</span>
        <div>
          <h2>{{ lot().name }}</h2>
          <p class="total">{{ total() }} spaces</p>
        </div>
      </div>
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
      @if (occupied() !== null) {
        <div class="now">
          <div class="now-text">
            <span><strong>{{ occupied() }}</strong> / {{ total() }} occupied</span>
            <span class="free">{{ free() }} free</span>
          </div>
          <div
            class="bar"
            role="meter"
            aria-valuemin="0"
            [attr.aria-valuemax]="total()"
            [attr.aria-valuenow]="occupied()"
            aria-label="Spaces occupied now"
          >
            <div class="fill" [class.busy]="percent() >= 75" [class.high]="percent() >= 90" [style.width.%]="percent()"></div>
          </div>
        </div>
      }
      <span class="open">Open lot →</span>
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
      box-shadow: var(--shadow);
      transition: transform 0.15s, border-color 0.15s;
    }
    .lot-card:hover {
      border-color: var(--color-accent);
      transform: translateY(-2px);
    }
    .head {
      display: flex;
      gap: 0.75rem;
      align-items: center;
      margin-bottom: 1rem;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      font-weight: 800;
      color: var(--color-on-primary);
      background: var(--color-accent);
      border-radius: 8px;
    }
    h2 {
      margin: 0;
      font-size: 1.125rem;
    }
    .total {
      margin: 0;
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
    .now {
      margin-top: 1.25rem;
      padding-top: 1rem;
      border-top: 1px solid var(--color-border);
    }
    .now-text {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.4rem;
      font-size: 0.9rem;
      color: var(--color-muted);
    }
    .now-text strong {
      color: var(--color-text);
    }
    .free {
      font-weight: 600;
      color: var(--color-free);
    }
    .bar {
      height: 0.5rem;
      overflow: hidden;
      background: var(--color-background);
      border-radius: 999px;
    }
    .fill {
      height: 100%;
      background: var(--color-free);
      border-radius: 999px;
    }
    .fill.busy {
      background: var(--color-warning);
    }
    .fill.high {
      background: var(--color-occupied);
    }
    .open {
      display: block;
      margin-top: 1rem;
      font-weight: 600;
      color: var(--color-accent);
    }
  `,
})
export class LotCard {
  readonly lot = input.required<Lot>();
  /** Cars parked now, or null while unknown. */
  readonly occupied = input<number | null>(null);

  protected readonly total = computed(() => totalCapacity(this.lot()));
  protected readonly free = computed(() => Math.max(this.total() - (this.occupied() ?? 0), 0));
  protected readonly percent = computed(() =>
    this.total() > 0 ? Math.min(((this.occupied() ?? 0) / this.total()) * 100, 100) : 0,
  );
}
