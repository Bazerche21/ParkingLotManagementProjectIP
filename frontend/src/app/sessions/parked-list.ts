import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Injector, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';
import { VEHICLE_TYPES, VehicleType } from '../lots/lot.models';
import { FeePreview, Rate, previewFee } from '../rates/rate.models';
import { RatesService } from '../rates/rates.service';
import { focusAfterRender } from '../shared/focus';
import { LatestResponseGate } from '../shared/latest-response-gate';
import { ParkingSession, formatDuration } from './session.models';
import { SessionsService } from './sessions.service';

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * The cars parked in a lot right now. Checking one out takes two steps: the first shows what
 * the car will pay, the second confirms it.
 */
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
  private readonly ratesService = inject(RatesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly gate = new LatestResponseGate();

  protected readonly state = signal<LoadState>('loading');
  protected readonly sessions = signal<ParkingSession[]>([]);
  protected readonly now = signal(new Date());
  protected readonly checkingOutId = signal<number | null>(null);
  protected readonly lastCheckOut = signal<ParkingSession | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  /** The car whose fee preview is open, waiting for "Confirm check-out". */
  protected readonly confirmingId = signal<number | null>(null);
  private readonly injector = inject(Injector);
  /** The moment the preview is for: when "Check out" was pressed. */
  protected readonly previewAt = signal(new Date());
  /** The rates for the preview; null when they could not be loaded. */
  protected readonly rates = signal<Rate[] | null>(null);

  ngOnInit(): void {
    this.reload();
    // Without rates there is simply no preview; checking out still works.
    this.ratesService
      .getRates()
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rates) => this.rates.set(rates));
  }

  /** First step: show what this car would pay if it left now. */
  protected askToCheckOut(session: ParkingSession): void {
    if (this.checkingOutId() !== null) {
      return;
    }
    this.previewAt.set(new Date());
    this.errorMessage.set(null);
    this.lastCheckOut.set(null);
    this.confirmingId.set(session.id);
    focusAfterRender(this.injector, `confirm-checkout-${session.id}`);
  }

  /** Cancel or Escape: back to the car's "Check out" button. */
  protected cancelCheckOut(): void {
    const id = this.confirmingId();
    this.confirmingId.set(null);
    if (id !== null) {
      focusAfterRender(this.injector, `checkout-${id}`);
    }
  }

  /** The fee this car would pay at the preview's moment, or null without rates. */
  protected previewFor(session: ParkingSession): FeePreview | null {
    const rates = this.rates();
    return rates ? previewFee(session.vehicleType, new Date(session.checkInAt), this.previewAt(), rates) : null;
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
    this.confirmingId.set(null);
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
          // The car's row is gone; the heading is where the "checked out" message appears.
          focusAfterRender(this.injector, 'parked-title');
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
