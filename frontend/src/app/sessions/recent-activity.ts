import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VEHICLE_TYPES, VehicleType } from '../lots/lot.models';
import { formatDuration, ParkingSession } from './session.models';

/**
 * The latest sessions as a short list: who came in, when, and whether the car is still
 * parked or has left (with how long it stayed and the fee).
 */
@Component({
  selector: 'app-recent-activity',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    @if (sessions().length === 0) {
      <p class="muted">No cars have been checked in yet.</p>
    } @else {
      <ol class="activity">
        @for (session of sessions(); track session.id) {
          <li>
            <a class="plate" [routerLink]="['/sessions', session.id]" [attr.aria-label]="'Open the session of ' + session.licensePlate">{{
              session.licensePlate
            }}</a>
            <span class="what">
              <span [class]="'type-pill ' + session.vehicleType.toLowerCase()">{{ labelFor(session.vehicleType) }}</span>
              @if (showLot()) {
                <span class="lot">{{ session.lotName }}</span>
              }
            </span>
            <span class="when">
              @if (session.checkOutAt) {
                {{ session.checkInAt | date: 'd MMM HH:mm' }} – {{ session.checkOutAt | date: 'HH:mm' }}
                · {{ stayOf(session) }}
                @if (session.totalFee !== null) {
                  · {{ session.totalFee | number: '1.2-2' }}
                }
              } @else {
                <span class="still-parked">Parked</span> since {{ session.checkInAt | date: 'd MMM HH:mm' }}
              }
            </span>
          </li>
        }
      </ol>
    }
  `,
  styles: `
    .muted {
      margin: 0;
      color: var(--color-muted);
    }
    .activity {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 0.25rem 0.75rem;
      align-items: center;
      padding: 0.65rem 0;
      border-bottom: 1px solid var(--color-border);
    }
    li:last-child {
      border-bottom: none;
    }
    .plate {
      justify-self: start;
      padding: 0.1rem 0.5rem;
      color: var(--color-text);
      text-decoration: none;
      font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
      font-weight: 700;
      letter-spacing: 0.05em;
      background: var(--color-background);
      border: 1px solid var(--color-border);
      border-radius: 6px;
    }
    a.plate:hover {
      border-color: var(--color-accent);
      color: var(--color-accent);
    }
    .what {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      align-items: center;
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    .when {
      grid-column: 1 / -1;
      font-size: 0.85rem;
      color: var(--color-muted);
    }
    .still-parked {
      font-weight: 600;
      color: var(--color-free);
    }
    .type-pill {
      padding: 0.05rem 0.55rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--pill-color);
      background: color-mix(in srgb, var(--pill-color) 12%, transparent);
      border-radius: 999px;
    }
    .type-pill.regular { --pill-color: var(--color-regular); }
    .type-pill.handicapped { --pill-color: var(--color-handicapped); }
    .type-pill.ev { --pill-color: var(--color-ev); }
  `,
})
export class RecentActivity {
  readonly sessions = input.required<ParkingSession[]>();
  /** Show which lot each session is in; only useful when there is more than one lot. */
  readonly showLot = input(false);

  protected labelFor(type: VehicleType): string {
    return VEHICLE_TYPES.find((v) => v.type === type)?.label ?? type;
  }

  protected stayOf(session: ParkingSession): string {
    return formatDuration(new Date(session.checkInAt), new Date(session.checkOutAt ?? session.checkInAt));
  }
}
