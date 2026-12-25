import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, Injector, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { VEHICLE_TYPES } from '../lots/lot.models';
import { NoticeService } from '../notice/notice.service';
import { Rate, previewFee } from '../rates/rate.models';
import { RatesService } from '../rates/rates.service';
import { focusAfterRender } from '../shared/focus';
import { LoadingMessage } from '../shared/loading-message';
import { ParkingSession, formatDuration } from './session.models';
import { SessionsService } from './sessions.service';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * One parking session. A parked car can be checked out from here, and a manager can
 * delete the session after confirming. Only managers see the delete button; the backend
 * checks the role again, so hiding it is for clarity, not for security.
 */
@Component({
  selector: 'app-session-detail-page',
  imports: [RouterLink, DatePipe, DecimalPipe, LoadingMessage],
  templateUrl: './session-detail.page.html',
  styleUrl: './session-detail.page.scss',
})
export class SessionDetailPage implements OnInit {
  private readonly sessionsService = inject(SessionsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly auth = inject(AuthService);
  private readonly ratesService = inject(RatesService);

  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));

  protected readonly state = signal<LoadState>('loading');
  protected readonly session = signal<ParkingSession | null>(null);
  protected readonly busy = signal<'check-out' | 'delete' | null>(null);
  protected readonly confirmingDelete = signal(false);
  private readonly injector = inject(Injector);
  protected readonly message = signal<{ kind: 'success' | 'error'; text: string } | null>(null);

  protected readonly typeLabel = computed(() => {
    const type = this.session()?.vehicleType;
    return VEHICLE_TYPES.find((v) => v.type === type)?.label ?? type ?? '';
  });
  protected readonly stay = computed(() => {
    const session = this.session();
    if (!session) {
      return '';
    }
    const end = session.checkOutAt ? new Date(session.checkOutAt) : new Date();
    return formatDuration(new Date(session.checkInAt), end);
  });

  /** The rates, for the fee so far of a parked car; null when they could not be loaded. */
  private readonly rates = signal<Rate[] | null>(null);

  /** What a parked car would pay if it left now; null once it has left or without rates. */
  protected readonly feeSoFar = computed(() => {
    const session = this.session();
    const rates = this.rates();
    if (!session || session.checkOutAt || !rates) {
      return null;
    }
    return previewFee(session.vehicleType, new Date(session.checkInAt), new Date(), rates);
  });

  private sessionId = 0;

  ngOnInit(): void {
    this.load();
    this.ratesService
      .getRates()
      .pipe(
        catchError(() => of(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rates) => this.rates.set(rates));
  }

  protected load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.state.set('not-found');
      return;
    }
    this.sessionId = id;
    this.state.set('loading');
    this.sessionsService
      .getSession(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          this.session.set(session);
          this.state.set('loaded');
        },
        error: (error: HttpErrorResponse) => this.state.set(error.status === 404 ? 'not-found' : 'error'),
      });
  }

  protected checkOut(): void {
    const session = this.session();
    if (!session || this.busy()) {
      return;
    }
    this.busy.set('check-out');
    this.message.set(null);
    this.sessionsService
      .checkOut(session.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (closed) => {
          this.busy.set(null);
          this.session.set(closed);
          this.message.set({ kind: 'success', text: `${closed.licensePlate} checked out.` });
        },
        error: (error: HttpErrorResponse) => {
          this.busy.set(null);
          if (error.status === 409) {
            // Someone else checked it out meanwhile: show the session as it is now.
            this.message.set({ kind: 'error', text: `${session.licensePlate} was already checked out.` });
            this.load();
          } else if (error.status !== 403) {
            this.message.set({
              kind: 'error',
              text:
                error.status === 0
                  ? `Cannot reach the server. ${session.licensePlate} was not checked out.`
                  : `Something went wrong. ${session.licensePlate} was not checked out.`,
            });
          }
        },
      });
  }

  protected askToDelete(): void {
    this.message.set(null);
    this.confirmingDelete.set(true);
    // Deleting can't be undone, so focus starts on the safe choice.
    focusAfterRender(this.injector, 'cancel-delete');
  }

  /** Cancel or Escape: back to the "Delete session" button. */
  protected cancelDelete(): void {
    if (this.busy() !== null) {
      return;
    }
    this.confirmingDelete.set(false);
    focusAfterRender(this.injector, 'delete-session');
  }

  protected confirmDelete(): void {
    const session = this.session();
    if (!session || this.busy()) {
      return;
    }
    this.busy.set('delete');
    this.sessionsService
      .deleteSession(session.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notice.show(`The session of ${session.licensePlate} was deleted.`);
          void this.router.navigate(['/sessions']);
        },
        error: (error: HttpErrorResponse) => {
          this.busy.set(null);
          this.confirmingDelete.set(false);
          focusAfterRender(this.injector, 'delete-session');
          if (error.status === 404) {
            this.state.set('not-found');
          } else if (error.status !== 403) {
            // A 403 already shows the app-wide "no access" banner.
            this.message.set({ kind: 'error', text: 'The session could not be deleted. Please try again.' });
          }
        },
      });
  }
}
