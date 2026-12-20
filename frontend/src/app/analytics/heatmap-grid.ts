import { Component, computed, input } from '@angular/core';
import { Heatmap } from './heatmap';
import { WEEKDAY_NAMES } from './skopje-time';

/**
 * The weekday × hour heatmap as a grid: darker cells mean more cars. It is a real table,
 * so a screen reader can move through it and hears the weekday, the hour and the number
 * for every cell; the numbers are hidden visually, the colour shows them on screen.
 */
@Component({
  selector: 'app-heatmap-grid',
  template: `
    <div class="scroll">
      <table>
        <caption class="visually-hidden">{{ caption() }}</caption>
        <thead>
          <tr>
            <td></td>
            @for (hour of hours; track hour) {
              <th scope="col">
                <span [class.visually-hidden]="hour % 3 !== 0">{{ pad(hour) }}</span>
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.name) {
            <tr>
              <th scope="row">{{ row.name.slice(0, 3) }}<span class="visually-hidden">{{ row.name.slice(3) }}</span></th>
              @for (cell of row.cells; track cell.hour) {
                <td [style.--level]="cell.level" [attr.title]="row.name + ' ' + pad(cell.hour) + ':00 – ' + cell.count">
                  <span class="visually-hidden">{{ cell.count }}</span>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="legend" aria-hidden="true">
      Fewer <span class="scale"></span> More cars
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    .scroll {
      overflow-x: auto;
    }
    table {
      width: 100%;
      min-width: 40rem;
      border-collapse: separate;
      border-spacing: 2px;
      table-layout: fixed;
    }
    th {
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--color-muted);
    }
    thead th {
      text-align: left;
    }
    tbody th {
      width: 2.5rem;
      text-align: left;
    }
    td {
      height: 1.6rem;
      padding: 0;
      /* --level is 0 (no cars) … 1 (busiest hour); mix the accent colour in by that much. */
      background: color-mix(in srgb, var(--color-accent) calc(var(--level) * 90%), var(--color-background));
      border-radius: 3px;
    }
    .legend {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0.5rem 0 0;
      font-size: 0.8rem;
      color: var(--color-muted);
    }
    .scale {
      width: 8rem;
      height: 0.7rem;
      background: linear-gradient(to right, var(--color-background), color-mix(in srgb, var(--color-accent) 90%, var(--color-background)));
      border: 1px solid var(--color-border);
      border-radius: 3px;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  `,
})
export class HeatmapGrid {
  readonly heatmap = input.required<Heatmap>();
  /** What the counts are, read out before the table, e.g. "Cars parked per weekday and hour, last 8 weeks". */
  readonly caption = input('Cars parked per weekday and hour');

  protected readonly hours = Array.from({ length: 24 }, (_, hour) => hour);

  protected readonly rows = computed(() => {
    const { cells, max } = this.heatmap();
    return WEEKDAY_NAMES.map((name, day) => ({
      name,
      cells: cells[day].map((count, hour) => ({ hour, count, level: max > 0 ? count / max : 0 })),
    }));
  });

  protected pad(hour: number): string {
    return String(hour).padStart(2, '0');
  }
}
