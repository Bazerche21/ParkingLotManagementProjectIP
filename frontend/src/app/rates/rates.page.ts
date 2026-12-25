import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { VEHICLE_TYPES, VehicleType } from '../lots/lot.models';
import { DEFAULT_HOURLY_RATE, MAX_HOURLY_RATE, Rate, previewFee } from './rate.models';
import { RatesService } from './rates.service';
import { LoadingMessage } from '../shared/loading-message';

type LoadState = 'loading' | 'loaded' | 'error';

interface RateRow {
  type: VehicleType;
  label: string;
  /** The rate the backend has now, or null when none is set and the default is used. */
  current: number | null;
  control: FormControl<number | null>;
  /** Each row is its own form, so Enter or Save submits that row (ngSubmit needs a FormGroup). */
  form: FormGroup<{ rate: FormControl<number | null> }>;
}

/** Up to two decimals, as money is written. */
const MONEY = /^\d+(\.\d{1,2})?$/;

/**
 * Managers set the hourly rate of each vehicle type here. The rates hold for every lot.
 * Only managers can open the page (roleGuard in the routes), and the backend checks again.
 */
@Component({
  selector: 'app-rates-page',
  imports: [ReactiveFormsModule, DecimalPipe, LoadingMessage],
  templateUrl: './rates.page.html',
  styleUrl: './rates.page.scss',
})
export class RatesPage implements OnInit {
  private readonly ratesService = inject(RatesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly defaultRate = DEFAULT_HOURLY_RATE;
  protected readonly maxRate = MAX_HOURLY_RATE;
  protected readonly state = signal<LoadState>('loading');
  protected readonly rows = signal<RateRow[]>([]);
  protected readonly savingType = signal<VehicleType | null>(null);
  protected readonly message = signal<{ type: VehicleType; kind: 'success' | 'error'; text: string } | null>(null);

  /** Worked examples of the fee rule at the default rate, so the rule is easy to check. */
  protected readonly examples = [5, 60, 61, 135].map((minutes) => {
    const start = new Date(0);
    const preview = previewFee('REGULAR', start, new Date(minutes * 60000), []);
    return { minutes, hours: preview.hours, fee: preview.fee };
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.ratesService
      .getRates()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rates) => {
          this.rows.set(VEHICLE_TYPES.map(({ type, label }) => this.rowFor(type, label, rates)));
          this.state.set('loaded');
        },
        error: () => this.state.set('error'),
      });
  }

  protected save(row: RateRow): void {
    if (this.savingType() !== null) {
      return;
    }
    if (row.control.invalid) {
      row.control.markAsTouched();
      return;
    }
    const value = Number(row.control.value);
    this.savingType.set(row.type);
    this.message.set(null);
    this.ratesService
      .saveRate(row.type, value)
      .pipe(
        finalize(() => this.savingType.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          const current = Number(saved.hourlyRate);
          this.rows.update((rows) => rows.map((r) => (r.type === row.type ? { ...r, current } : r)));
          row.control.markAsPristine();
          this.message.set({
            type: row.type,
            kind: 'success',
            text: `${row.label} now costs ${current.toFixed(2)} per hour, from the next check-out on.`,
          });
        },
        error: (error: HttpErrorResponse) => {
          // A 403 already shows the app-wide "no access" banner.
          if (error.status !== 403) {
            this.message.set({
              type: row.type,
              kind: 'error',
              text:
                error.status === 400
                  ? 'The server did not accept this rate. Enter an amount of at least 0.01.'
                  : 'The rate could not be saved. Please try again.',
            });
          }
        },
      });
  }

  protected errorFor(row: RateRow): string | null {
    const control = row.control;
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Enter an hourly rate.';
    }
    if (control.hasError('min')) {
      return 'The rate must be at least 0.01.';
    }
    if (control.hasError('max')) {
      return `The rate can be at most ${MAX_HOURLY_RATE}. Check for a typo.`;
    }
    return 'Use a number with at most two decimals, such as 2.50.';
  }

  protected formatMinutes(minutes: number): string {
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
  }

  private rowFor(type: VehicleType, label: string, rates: Rate[]): RateRow {
    const rate = rates.find((r) => r.vehicleType === type);
    const current = rate ? Number(rate.hourlyRate) : null;
    const control = new FormControl<number | null>(current ?? DEFAULT_HOURLY_RATE, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(MAX_HOURLY_RATE),
      Validators.pattern(MONEY),
    ]);
    return { type, label, current, control, form: new FormGroup({ rate: control }) };
  }
}
