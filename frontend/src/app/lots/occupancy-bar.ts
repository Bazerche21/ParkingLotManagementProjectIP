import { Component, computed, input } from '@angular/core';

/** One vehicle type of a lot: how many spaces are taken, how many are free, and a bar. */
@Component({
  selector: 'app-occupancy-bar',
  template: `
    <div class="row">
      <span class="label">{{ label() }}</span>
      <span class="numbers">
        @if (capacity() === 0) {
          No spaces
        } @else {
          <strong>{{ occupied() }}</strong> / {{ capacity() }} occupied ·
          <span [class.full]="free() === 0">{{ free() === 0 ? 'Full' : free() + ' free' }}</span>
        }
      </span>
    </div>
    @if (capacity() > 0) {
      <div
        class="bar"
        role="meter"
        aria-valuemin="0"
        [attr.aria-valuemax]="capacity()"
        [attr.aria-valuenow]="occupied()"
        [attr.aria-label]="label() + ' spaces occupied'"
      >
        <div
          class="fill"
          [class.busy]="percent() >= 75 && percent() < 90"
          [class.high]="percent() >= 90"
          [style.width.%]="percent()"
        ></div>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 0.35rem;
    }
    .label {
      font-weight: 600;
    }
    .numbers {
      color: var(--color-muted);
    }
    .numbers strong {
      color: var(--color-text);
    }
    .full {
      font-weight: 600;
      color: var(--color-error);
    }
    .bar {
      height: 0.6rem;
      overflow: hidden;
      background: var(--color-background);
      border: 1px solid var(--color-border);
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
  `,
})
export class OccupancyBar {
  readonly label = input.required<string>();
  readonly occupied = input.required<number>();
  readonly capacity = input.required<number>();

  protected readonly free = computed(() => Math.max(this.capacity() - this.occupied(), 0));
  protected readonly percent = computed(() =>
    this.capacity() > 0 ? Math.min((this.occupied() / this.capacity()) * 100, 100) : 0,
  );
}
