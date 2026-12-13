import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { VEHICLE_TYPES, VehicleType } from '../lots/lot.models';
import { LatestResponseGate } from '../shared/latest-response-gate';
import { ParkingSession, formatDuration } from './session.models';
import { SessionsService } from './sessions.service';

type LoadState = 'loading' | 'loaded' | 'error';

/** The cars parked in a lot right now, each with a check-out button. */
@Component({
  selector: 'app-parked-list',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './parked-list.html',
  styleUrl: './parked-list.scss',
})
export class ParkedList implements OnInit {
  readonly lotId = input.required<number>();
  /** Emits the closed session after a successful check-out. */
  readonly checkedOut = output<ParkingSession>();

  private readonly sessionsService = inject(SessionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly gate = new LatestResponseGate();

  protected readonly state = signal<LoadState>('loading');
  protected readonly sessions = signal<ParkingSession[]>([]);
  protected readonly now = signal(new Date());
  protected readonly checkingOutId = signal<number | null>(null);
  protected readonly lastCheckOut = signal<ParkingSession | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.reload();
  }

  /** Loads the list again. The lot page calls this on every poll and after a check-in. */
  reload(): void {
    const requestNumber = this.gate.start();
    this.sessionsService
      .getParkedSessions(this.lotId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => {
          if (this.gate.accept(requestNumber)) {
            this.sessions.set(sessions);
            this.now.set(new Date());
            this.state.set('loaded');
          }
        },
        error: () => {
          // A failed refresh keeps the list that is already shown.
          if (this.gate.accept(requestNumber) && this.state() !== 'loaded') {
            this.state.set('error');
          }
        },
      });
  }

  protected checkOut(session: ParkingSession): void {
    if (this.checkingOutId() !== null) {
      return;
    }
    this.checkingOutId.set(session.id);
    this.errorMessage.set(null);
    this.lastCheckOut.set(null);

    this.sessionsService
      .checkOut(session.id)
      .pipe(
        finalize(() => this.checkingOutId.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (closed) => {
          this.lastCheckOut.set(closed);
          this.sessions.update((list) => list.filter((s) => s.id !== closed.id));
          this.checkedOut.emit(closed);
          this.reload();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(messageFor(error, session.licensePlate));
          if (error.status === 404 || error.status === 409) {
            this.reload();
          }
        },
      });
  }

  protected labelFor(type: VehicleType): string {
    return VEHICLE_TYPES.find((v) => v.type === type)?.label ?? type;
  }

  protected parkedFor(session: ParkingSession): string {
    return formatDuration(new Date(session.checkInAt), this.now());
  }

  protected stayOf(session: ParkingSession): string {
    return session.checkOutAt
      ? formatDuration(new Date(session.checkInAt), new Date(session.checkOutAt))
      : '';
  }
}

function messageFor(error: HttpErrorResponse, plate: string): string {
  switch (error.status) {
    case 409:
      return `${plate} was already checked out.`;
    case 404:
      return `${plate} is no longer in the list.`;
    case 0:
      return `Cannot reach the server. ${plate} was not checked out.`;
    default:
      return `Something went wrong. ${plate} was not checked out.`;
  }
}
