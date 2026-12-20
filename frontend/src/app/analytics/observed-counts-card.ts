import { DatePipe, PercentPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { countedTotal, shareTaken, summarizeByPartOfDay } from './observed-counts';
import { ObservedCount } from './observed-counts.data';

/**
 * My own counts at the lot, shown as what they are: observations at a moment, beside the
 * session analytics. A summary per part of the day, and every count in a list that opens on demand.
 */
@Component({
  selector: 'app-observed-counts-card',
  imports: [DatePipe, PercentPipe],
  template: `
    <h2 id="observed-title">What I counted at the lot</h2>
    <p class="muted">
      {{ counts().length }} counts made by hand, {{ firstDay() | date: 'd MMM' }} – {{ lastDay() | date: 'd MMM yyyy' }}.
      They show how full the lot was at a moment, not which cars came or went, so they are kept apart from the numbers above.
    </p>

    <table class="parts">
      <thead>
        <tr>
          <th scope="col">When</th>
          <th scope="col" class="number">Counts</th>
          <th scope="col" class="number">Average full</th>
          <th scope="col" class="number">Fullest</th>
          <th scope="col" class="number">Nearly full</th>
        </tr>
      </thead>
      <tbody>
        @for (part of parts(); track part.label) {
          <tr>
            <th scope="row">{{ part.label }}</th>
            <td class="number">{{ part.counts }}</td>
            <td class="number">
              @if (part.average === null) {
                –
              } @else {
                <span class="bar" aria-hidden="true"><span [style.width.%]="part.average * 100"></span></span>
                {{ part.average | percent }}
              }
            </td>
            <td class="number">{{ part.highest === null ? '–' : (part.highest | percent) }}</td>
            <td class="number">{{ part.counts ? part.nearlyFull + ' of ' + part.counts : '–' }}</td>
          </tr>
        }
      </tbody>
    </table>

    <details>
      <summary>Show all {{ counts().length }} counts</summary>
      <table class="all">
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Time</th>
            <th scope="col" class="number">Regular</th>
            <th scope="col" class="number">Handicapped</th>
            <th scope="col" class="number">EV</th>
            <th scope="col" class="number">Total</th>
            <th scope="col" class="number">Full</th>
          </tr>
        </thead>
        <tbody>
          @for (count of counts(); track count.date + count.time) {
            <tr>
              <td>{{ count.date | date: 'EEE d MMM' }}</td>
              <td>{{ count.time }}</td>
              <td class="number">{{ count.regular }}</td>
              <td class="number">{{ count.handicapped }}</td>
              <td class="number">{{ count.ev }}</td>
              <td class="number">{{ total(count) }}</td>
              <td class="number">{{ share(count) | percent }}</td>
            </tr>
          }
        </tbody>
      </table>
    </details>
  `,
  styles: `
    :host {
      display: block;
    }
    h2 {
      margin: 0 0 0.5rem;
      font-size: 1.125rem;
    }
    .muted {
      margin: 0 0 1rem;
      color: var(--color-muted);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }
    th,
    td {
      padding: 0.45rem 0.5rem;
      text-align: left;
      border-bottom: 1px solid var(--color-border);
    }
    thead th {
      font-size: 0.8rem;
      color: var(--color-muted);
    }
    .number {
      text-align: right;
      white-space: nowrap;
    }
    .bar {
      display: inline-block;
      width: 4rem;
      height: 0.5rem;
      margin-right: 0.4rem;
      overflow: hidden;
      vertical-align: middle;
      background: var(--color-background);
      border-radius: 999px;
    }
    .bar span {
      display: block;
      height: 100%;
      background: var(--color-accent);
    }
    details {
      margin-top: 1rem;
    }
    summary {
      font-weight: 600;
      color: var(--color-accent);
      cursor: pointer;
    }
    .all {
      margin-top: 0.5rem;
    }
  `,
})
export class ObservedCountsCard {
  readonly counts = input.required<readonly ObservedCount[]>();

  protected readonly parts = computed(() => summarizeByPartOfDay(this.counts()));
  protected readonly firstDay = computed(() => this.counts()[0]?.date ?? '');
  protected readonly lastDay = computed(() => this.counts()[this.counts().length - 1]?.date ?? '');

  protected total(count: ObservedCount): number {
    return countedTotal(count);
  }

  protected share(count: ObservedCount): number {
    return shareTaken(count);
  }
}
