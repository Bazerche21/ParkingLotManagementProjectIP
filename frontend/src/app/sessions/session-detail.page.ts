import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { VEHICLE_TYPES } from '../lots/lot.models';
import { NoticeService } from '../notice/notice.service';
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
  imports: [RouterLink, DatePipe, DecimalPipe],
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

  protected readonly isManager = computed(() => this.auth.hasRole('MANAGER'));

  protected readonly state = signal<LoadState>('loading');
  protected readonly session = signal<ParkingSession | null>(null);
  protected readonly busy = signal<'check-out' | 'delete' | null>(null);
  protected readonly confirmingDelete = signal(false);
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

  private sessionId = 0;

  ngOnInit(): void {
    this.load();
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
  }

  protected cancelDelete(): void {
    this.confirmingDelete.set(false);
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
