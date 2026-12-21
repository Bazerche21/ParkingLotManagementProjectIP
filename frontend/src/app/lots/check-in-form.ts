import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { normalizePlate, ParkingSession } from '../sessions/session.models';
import { VehicleType } from './lot.models';
import { LotsService } from './lots.service';

/** A vehicle type the lot has spaces for, and whether any of them are free. */
export interface CheckInOption {
  type: VehicleType;
  label: string;
  isFull: boolean;
}

/** Letters, digits, spaces and dashes, as on a licence plate. */
const PLATE_PATTERN = /^[A-Za-z0-9 -]+$/;

@Component({
  selector: 'app-check-in-form',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './check-in-form.html',
  styleUrl: './check-in-form.scss',
})
export class CheckInForm {
  readonly lotId = input.required<number>();
  readonly options = input.required<CheckInOption[]>();
  /** Emits the new session after a successful check-in. */
  readonly checkedIn = output<ParkingSession>();

  private readonly lotsService = inject(LotsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    licensePlate: ['', [Validators.required, Validators.maxLength(15), Validators.pattern(PLATE_PATTERN)]],
    vehicleType: ['REGULAR' as VehicleType, Validators.required],
  });

  protected readonly submitting = signal(false);
  protected readonly lastCheckIn = signal<ParkingSession | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { licensePlate, vehicleType } = this.form.getRawValue();
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.lastCheckIn.set(null);

    this.lotsService
      .checkIn(this.lotId(), licensePlate, vehicleType)
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (session) => {
          this.lastCheckIn.set(session);
          this.form.controls.licensePlate.reset('');
          this.checkedIn.emit(session);
        },
        error: (error: HttpErrorResponse) => this.errorMessage.set(this.messageFor(error, vehicleType, normalizePlate(licensePlate))),
      });
  }

  protected plateError(): string | null {
    const control = this.form.controls.licensePlate;
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Enter the licence plate.';
    }
    if (control.hasError('maxlength')) {
      return 'A licence plate has at most 15 characters.';
    }
    return 'Use only letters, digits, spaces and dashes.';
  }

  protected labelFor(type: VehicleType): string {
    return this.options().find((option) => option.type === type)?.label ?? type;
  }

  private messageFor(error: HttpErrorResponse, vehicleType: VehicleType, plate: string): string {
    switch (error.status) {
      case 409:
        // Several rules answer 409; the backend's code says which one.
        if (error.error?.code === 'ALREADY_PARKED') {
          return `${plate} is already parked. Check it out first.`;
        }
        return `No free ${this.labelFor(vehicleType).toLowerCase()} spaces left.`;
      case 400:
        return 'Check the licence plate and the vehicle type.';
      case 0:
        return 'Cannot reach the server. The vehicle was not checked in.';
      default:
        return 'Something went wrong. The vehicle was not checked in.';
    }
  }
}
