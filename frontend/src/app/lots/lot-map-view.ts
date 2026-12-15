import { Component, computed, input } from '@angular/core';
import { fillSpaces, MapSpace, rowsForLot, SpaceOrientation } from './lot-map';
import { Lot, Occupancy, VEHICLE_TYPES } from './lot.models';

/** What the template draws, from top to bottom: rows of spaces with driving lanes between them. */
type MapPart =
  | { kind: 'row'; key: string; orientation: SpaceOrientation; spaces: MapSpace[] }
  | { kind: 'lane'; key: string };

/**
 * A top-down drawing of the lot on grey asphalt: green spaces are free, red striped ones are taken.
 * The backend knows only HOW MANY cars are parked, so the occupied spaces are filled
 * from the entrances (see fillSpaces) and the caption says so.
 * For screen readers the whole drawing is one image with a text summary.
 */
@Component({
  selector: 'app-lot-map',
  host: { '[class.large]': "size() === 'large'" },
  template: `
    <div class="scroll">
      <div class="map" role="img" [attr.aria-label]="summary()">
        @for (part of parts(); track part.key) {
          @if (part.kind === 'lane') {
            <div class="lane">
              <span class="entrance start">Entrance</span>
              <span class="centre-line"></span>
              <span class="entrance end">Entrance</span>
            </div>
          } @else {
            <div class="row" [class.along]="part.orientation === 'along-lane'">
              @for (space of part.spaces; track space.id) {
                <span
                  class="space"
                  [class.occupied]="space.occupied"
                  [class.handicapped]="space.type === 'HANDICAPPED'"
                  [class.ev]="space.type === 'EV'"
                >
                  {{ space.type === 'HANDICAPPED' ? 'H' : space.type === 'EV' ? 'EV' : '' }}
                </span>
              }
            </div>
          }
        }
      </div>
    </div>

    <ul class="legend" aria-hidden="true">
      <li><span class="key"></span>Free</li>
      <li><span class="key occupied"></span>Occupied</li>
      <li><span class="key handicapped">H</span>Handicapped</li>
      <li><span class="key ev">EV</span>EV charging</li>
    </ul>
    <p class="caption">
      Shows how many spaces are taken, not which ones. Taken spaces are drawn from the entrances inward.
    </p>
  `,
  styles: `
    :host {
      display: block;
      /* Fixed colours on purpose: the map shows a real lot, so it stays asphalt-grey in any theme. */
      --asphalt: #3b4148;
      --line: rgba(255, 255, 255, 0.9);
      --lane-text: #d5dbe1;
    }
    .scroll {
      overflow-x: auto;
    }
    .map {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      min-width: 34rem;
      padding: 1rem;
      background: var(--asphalt);
      border-radius: var(--radius);
    }
    .row {
      display: flex;
      gap: 4px;
    }
    .space {
      display: flex;
      flex: 1 1 0;
      align-items: center;
      justify-content: center;
      min-width: 0;
      height: 2.8rem;
      font-size: 0.65rem;
      font-weight: 700;
      color: #ffffff;
      background-color: var(--color-free);
      /* The white painted lines around each space. */
      border: 2px solid var(--line);
      border-radius: 2px;
    }
    .row.along .space {
      height: 1.4rem;
    }
    /* Stripes as well as red, so taken spaces are clear without relying on colour alone. */
    .space.occupied,
    .key.occupied {
      background-color: var(--color-occupied);
      background-image: repeating-linear-gradient(
        45deg,
        rgba(0, 0, 0, 0.18) 0 3px,
        transparent 3px 7px
      );
    }
    .space.handicapped,
    .key.handicapped {
      box-shadow: inset 0 0 0 3px var(--color-handicapped);
    }
    .space.ev,
    .key.ev {
      box-shadow: inset 0 0 0 3px var(--color-ev);
    }
    @media (prefers-reduced-motion: no-preference) {
      .space {
        transition: background-color 0.4s;
      }
    }
    .lane {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      height: 2rem;
      padding: 0 0.25rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--lane-text);
    }
    .entrance.start::before {
      content: '← ';
    }
    .entrance.end::after {
      content: ' →';
    }
    /* The dashed line painted down the middle of the lane. */
    .centre-line {
      flex: 1;
      border-top: 2px dashed var(--line);
      opacity: 0.6;
    }
    /* The large version, used on the full-map page. */
    :host(.large) .map {
      gap: 0.75rem;
      min-width: 48rem;
      padding: 1.5rem;
    }
    :host(.large) .space {
      height: 4.5rem;
      font-size: 0.8rem;
    }
    :host(.large) .row.along .space {
      height: 2.2rem;
    }
    :host(.large) .lane {
      height: 2.6rem;
      font-size: 0.85rem;
    }
    /*
     * On a phone the large map turns sideways: rows become columns and lanes run
     * top to bottom, so the spaces stay big enough to see without scrolling sideways.
     */
    @media (max-width: 40rem) {
      :host(.large) .map {
        flex-direction: row;
        justify-content: center;
        min-width: 0;
        height: 52rem;
        padding: 0.75rem;
      }
      :host(.large) .row {
        flex-direction: column;
        width: 3.2rem;
      }
      :host(.large) .row.along {
        width: 1.8rem;
      }
      :host(.large) .space,
      :host(.large) .row.along .space {
        width: 100%;
        height: auto;
      }
      :host(.large) .lane {
        flex-direction: column;
        width: 2rem;
        height: auto;
        padding: 0.25rem 0;
      }
      /* Sideways text; the arrows turn with it, so they point up and down. */
      :host(.large) .entrance {
        writing-mode: vertical-rl;
      }
      :host(.large) .centre-line {
        border-top: none;
        border-left: 2px dashed var(--line);
      }
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1.25rem;
      margin: 0.75rem 0 0;
      padding: 0;
      font-size: 0.85rem;
      list-style: none;
    }
    .legend li {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .key {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.4rem;
      height: 1.4rem;
      font-size: 0.6rem;
      font-weight: 700;
      color: #ffffff;
      background-color: var(--color-free);
      border-radius: 3px;
    }
    .caption {
      margin: 0.5rem 0 0;
      font-size: 0.8rem;
      color: var(--color-muted);
    }
  `,
})
export class LotMapView {
  readonly lot = input.required<Lot>();
  readonly occupancy = input.required<Occupancy>();
  /** 'large' draws bigger spaces, and turns the map sideways on a phone. */
  readonly size = input<'normal' | 'large'>('normal');

  /** Rows with their spaces filled, and a lane between rows, except between two middle rows that touch. */
  protected readonly parts = computed<MapPart[]>(() => {
    const rows = rowsForLot(this.lot());
    const spaces = fillSpaces(rows, this.occupancy());
    const parts: MapPart[] = [];
    rows.forEach((row, rowNumber) => {
      const previous = rows[rowNumber - 1];
      const backToBack = previous?.orientation === 'along-lane' && row.orientation === 'along-lane';
      if (previous && !backToBack) {
        parts.push({ kind: 'lane', key: `lane-${rowNumber}` });
      }
      parts.push({
        kind: 'row',
        key: `row-${rowNumber}`,
        orientation: row.orientation,
        spaces: spaces.filter((space) => space.row === rowNumber),
      });
    });
    return parts;
  });

  /** The same information as text, e.g. "84 of 96 spaces occupied: 80 of 90 regular, ...". */
  protected readonly summary = computed(() => {
    const lot = this.lot();
    const occupancy = this.occupancy();
    const types = VEHICLE_TYPES.map(({ type, label, capacity }) => ({
      label,
      capacity: capacity(lot) ?? 0,
      occupied: Math.min(Math.max(occupancy[type] ?? 0, 0), capacity(lot) ?? 0),
    })).filter((type) => type.capacity > 0);
    const capacity = types.reduce((sum, type) => sum + type.capacity, 0);
    const occupied = types.reduce((sum, type) => sum + type.occupied, 0);
    const perType = types.map((type) => `${type.occupied} of ${type.capacity} ${type.label}`).join(', ');
    return `Lot map: ${occupied} of ${capacity} spaces occupied: ${perType}.`;
  });
}
