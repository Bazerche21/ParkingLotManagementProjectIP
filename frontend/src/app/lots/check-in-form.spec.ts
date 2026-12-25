import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ParkingSession } from '../sessions/session.models';
import { VehicleType } from './lot.models';
import { CheckInForm, CheckInOption } from './check-in-form';
import { LotsService } from './lots.service';

const OPTIONS: CheckInOption[] = [
  { type: 'REGULAR', label: 'Regular', isFull: false },
  { type: 'HANDICAPPED', label: 'Handicapped', isFull: false },
  { type: 'EV', label: 'EV charging', isFull: true },
];

const SESSION: ParkingSession = {
  id: 7,
  lotId: 1,
  lotName: 'Parking Novo Lisice 1',
  vehicleType: 'REGULAR',
  licensePlate: 'SK 1234 AB',
  checkInAt: '2026-12-13T15:30:00Z',
  checkOutAt: null,
  totalFee: null,
  status: 'ACTIVE',
};

describe('CheckInForm', () => {
  let fixture: ComponentFixture<CheckInForm>;
  let checkIn: jasmine.Spy<(lotId: number, plate: string, type: VehicleType) => Observable<ParkingSession>>;
  let emitted: ParkingSession[];

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [CheckInForm],
      providers: [{ provide: LotsService, useValue: { checkIn } }],
    });
    fixture = TestBed.createComponent(CheckInForm);
    fixture.componentRef.setInput('lotId', 1);
    fixture.componentRef.setInput('options', OPTIONS);
    emitted = [];
    fixture.componentInstance.checkedIn.subscribe((session) => emitted.push(session));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function typePlate(page: HTMLElement, plate: string): void {
    const input = page.querySelector<HTMLInputElement>('#licence-plate')!;
    input.value = plate;
    input.dispatchEvent(new Event('input'));
  }

  function submit(page: HTMLElement): void {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    checkIn = jasmine.createSpy('checkIn');
  });

  it('asks for a licence plate before sending anything', () => {
    const page = render();

    submit(page);

    expect(checkIn).not.toHaveBeenCalled();
    expect(page.querySelector('#licence-plate-error')?.textContent).toContain('Enter the licence plate');
  });

  it('refuses a plate that is not Macedonian, like 00234', () => {
    const page = render();

    for (const plate of ['00234', 'SK@1234', 'SK 12 AB', 'SK 12345 AB', '1234 SK']) {
      typePlate(page, plate);
      submit(page);

      expect(checkIn).withContext(plate).not.toHaveBeenCalled();
      expect(page.querySelector('#licence-plate-error')?.textContent).toContain('Use a Macedonian plate, like SK 1234 AB');
    }
  });

  it('sends the plate as "SK 1234 AB", however it was typed', () => {
    checkIn.and.returnValue(of(SESSION));
    const page = render();

    typePlate(page, 'sk-1234-ab');
    submit(page);

    expect(checkIn).toHaveBeenCalledWith(1, 'SK 1234 AB', 'REGULAR');
  });

  it('checks the vehicle in, reports it and clears the plate for the next car', () => {
    checkIn.and.returnValue(of(SESSION));
    const page = render();

    typePlate(page, 'sk 1234 ab');
    submit(page);

    expect(checkIn).toHaveBeenCalledWith(1, 'SK 1234 AB', 'REGULAR');
    expect(emitted).toEqual([SESSION]);
    expect(page.querySelector('.success')?.textContent).toContain('SK 1234 AB checked in');
    expect(page.querySelector<HTMLInputElement>('#licence-plate')!.value).toBe('');
  });

  it('says so when that type has no free spaces', () => {
    checkIn.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { code: 'LOT_FULL', message: 'Parking type full' } })),
    );
    const page = render();

    typePlate(page, 'SK 1234 AB');
    submit(page);

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('No free regular spaces left');
    expect(emitted).toEqual([]);
  });

  it('says so when the car is already parked', () => {
    checkIn.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { code: 'ALREADY_PARKED', message: 'Already parked' } })),
    );
    const page = render();

    typePlate(page, 'sk 1234 ab');
    submit(page);

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('SK 1234 AB is already parked. Check it out first.');
    expect(emitted).toEqual([]);
  });

  it('marks a full type', () => {
    const page = render();
    const labels = Array.from(page.querySelectorAll('.type'));

    expect(labels[2].textContent).toContain('full');
    expect(labels[0].textContent).not.toContain('full');
  });

  it('cannot be sent twice while waiting for the answer', () => {
    checkIn.and.returnValue(new Subject<ParkingSession>());
    const page = render();

    typePlate(page, 'SK 1234 AB');
    submit(page);
    submit(page);

    expect(checkIn).toHaveBeenCalledTimes(1);
    expect(page.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBeTrue();
  });
});
