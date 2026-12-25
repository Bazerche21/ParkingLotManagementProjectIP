import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { NoticeService } from '../notice/notice.service';
import { Lot, LotRequest, Occupancy, VEHICLE_TYPES, VehicleType } from './lot.models';
import { IN_A_SENTENCE, LotSaveError, MAX_SPACES, lotSaveError } from './lot-form';
import { LotsService } from './lots.service';
import { LoadingMessage } from '../shared/loading-message';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';
type CapacityField = 'regularCapacity' | 'handicappedCapacity' | 'evCapacity';

const FIELD_OF: Record<VehicleType, CapacityField> = {
  REGULAR: 'regularCapacity',
  HANDICAPPED: 'handicappedCapacity',
  EV: 'evCapacity',
};

/** Whole numbers only: "12", not "12.5" or "-3". */
const WHOLE_NUMBER = /^\d+$/;

/** A lot with no spaces at all can't be used. */
function atLeastOneSpace(group: AbstractControl): ValidationErrors | null {
  const value = group.value as Partial<Record<CapacityField, number | null>>;
  const total = (value.regularCapacity ?? 0) + (value.handicappedCapacity ?? 0) + (value.evCapacity ?? 0);
  return total > 0 ? null : { noSpaces: true };
}

/**
 * Managers change a lot's name or spaces here (/lots/:id/edit). The app is built around one
 * real lot, so there is no form for adding lots. The cars parked now are loaded too, so the form
 * can say before saving that a type can't go below them. The backend checks the same rules
 * again and its answer is shown.
 */
@Component({
  selector: 'app-lot-form-page',
  imports: [ReactiveFormsModule, RouterLink, LoadingMessage],
  templateUrl: './lot-form.page.html',
  styleUrl: './lot-form.page.scss',
})
export class LotFormPage implements OnInit {
  private readonly lotsService = inject(LotsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly maxSpaces = MAX_SPACES;
  protected readonly lotId = signal(0);
  protected readonly state = signal<LoadState>('loading');
  protected readonly saving = signal(false);
  protected readonly saveError = signal<LotSaveError | null>(null);
  /** Cars parked now per type, or null when unknown. */
  protected readonly parked = signal<Occupancy | null>(null);
  protected readonly originalName = signal('');

  protected readonly form = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
      }),
      regularCapacity: this.capacityControl(),
      handicappedCapacity: this.capacityControl(),
      evCapacity: this.capacityControl(),
    },
    { validators: atLeastOneSpace },
  );

  /** One input per vehicle type, in the usual order. */
  protected readonly capacityFields = VEHICLE_TYPES.map(({ type, label }) => ({
    type,
    label,
    field: FIELD_OF[type],
  }));

  constructor() {
    // A message from the server is about the values that were sent; once they change, it goes.
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.saveError.set(null));
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.state.set('not-found');
      return;
    }
    this.lotId.set(id);
    this.load();
  }

  protected load(): void {
    const id = this.lotId();
    this.state.set('loading');
    forkJoin({
      lot: this.lotsService.getLot(id),
      // Without the parked cars the form still works; the backend then does the check alone.
      parked: this.lotsService.getOccupancy(id).pipe(catchError(() => of(null))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ lot, parked }) => {
          this.fill(lot, parked);
          this.state.set('loaded');
        },
        error: (error: HttpErrorResponse) => this.state.set(error.status === 404 ? 'not-found' : 'error'),
      });
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }
    this.saveError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const request: LotRequest = {
      name: value.name.trim().replace(/\s+/g, ' '),
      regularCapacity: Number(value.regularCapacity),
      handicappedCapacity: Number(value.handicappedCapacity),
      evCapacity: Number(value.evCapacity),
    };
    this.saving.set(true);
    this.lotsService
      .updateLot(this.lotId(), request)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lot) => {
          this.notice.show(`Changes to ${lot.name} were saved.`);
          this.router.navigate(['/lots', lot.id]);
        },
        error: (error: HttpErrorResponse) => {
          // A 403 already shows the app-wide "no access" banner.
          if (error.status !== 403) {
            this.saveError.set(lotSaveError(error));
          }
        },
      });
  }

  /** The message under the name field, or null. A duplicate name from the server goes here too. */
  protected nameError(): string | null {
    const error = this.saveError();
    if (error?.field === 'name') {
      return error.text;
    }
    const control = this.form.controls.name;
    if (!control.touched || control.valid) {
      return null;
    }
    return control.hasError('maxlength') ? 'The name can be at most 100 characters.' : 'Enter a name for the lot.';
  }

  /** The message under one capacity field, or null. */
  protected capacityError(type: VehicleType): string | null {
    const field = FIELD_OF[type];
    const error = this.saveError();
    if (error?.field === field) {
      return error.text;
    }
    const control = this.form.controls[field];
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Enter a number. Use 0 if the lot has none of these spaces.';
    }
    if (control.hasError('min')) {
      const parked = this.parkedOf(type);
      return parked > 0
        ? `${parked} ${IN_A_SENTENCE[type]} ${parked === 1 ? 'car is' : 'cars are'} parked now, so keep at least ${parked}.`
        : 'The number cannot be negative.';
    }
    if (control.hasError('max')) {
      return `At most ${MAX_SPACES}. Check for a typo.`;
    }
    return 'Use a whole number, such as 12.';
  }

  /** "A lot needs at least one space", shown once the user has tried to save. */
  protected noSpacesError(): boolean {
    return this.form.hasError('noSpaces') && this.form.controls.regularCapacity.touched;
  }

  /** The error at the top of the form (one that belongs to no single field), or null. */
  protected formError(): string | null {
    const error = this.saveError();
    return error && error.field === null ? error.text : null;
  }

  protected parkedOf(type: VehicleType): number {
    return this.parked()?.[type] ?? 0;
  }

  private fill(lot: Lot, parked: Occupancy | null): void {
    this.originalName.set(lot.name);
    this.parked.set(parked);
    this.form.setValue({
      name: lot.name,
      regularCapacity: lot.regularCapacity ?? 0,
      handicappedCapacity: lot.handicappedCapacity ?? 0,
      evCapacity: lot.evCapacity ?? 0,
    });
    // Each type can't go below the cars of that type parked now.
    for (const { type } of VEHICLE_TYPES) {
      const control = this.form.controls[FIELD_OF[type]];
      control.setValidators(this.capacityValidators(parked?.[type] ?? 0));
      control.updateValueAndValidity();
    }
  }

  private capacityControl(): FormControl<number | null> {
    return new FormControl<number | null>(null, this.capacityValidators(0));
  }

  private capacityValidators(minimum: number) {
    return [Validators.required, Validators.min(minimum), Validators.max(MAX_SPACES), Validators.pattern(WHOLE_NUMBER)];
  }
}
