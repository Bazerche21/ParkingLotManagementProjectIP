import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot } from './lot.models';
import { LotCard } from './lot-card';
import { LotsService } from './lots.service';

type LoadState = 'loading' | 'loaded' | 'error';

/** The start page: every lot the user can work with. */
@Component({
  selector: 'app-lot-list-page',
  imports: [LotCard],
  templateUrl: './lot-list.page.html',
  styleUrl: './lot-list.page.scss',
})
export class LotListPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly lots = signal<Lot[]>([]);
  protected readonly serverIsSlow = signal(false);
  protected readonly errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.serverIsSlow.set(false);
    const slowTimer = setTimeout(() => this.serverIsSlow.set(true), SLOW_SERVER_AFTER_MS);

    this.lotsService
      .getLots()
      .pipe(
        finalize(() => clearTimeout(slowTimer)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lots) => {
          this.lots.set(lots);
          this.state.set('loaded');
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            error.status === 0
              ? 'Cannot reach the server. Check your connection and try again.'
              : 'The lots could not be loaded. Please try again.',
          );
          this.state.set('error');
        },
      });
  }
}
