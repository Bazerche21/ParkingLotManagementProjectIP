import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Rate } from '../rates/rate.models';
import { RatesService } from '../rates/rates.service';
import { ParkingSession } from './session.models';
import { ParkedList } from './parked-list';
import { SessionsService } from './sessions.service';

function parked(id: number, plate: string): ParkingSession {
  return {
    id,
    lotId: 1,
    lotName: 'Parking Novo Lisice 1',
    vehicleType: 'REGULAR',
    licensePlate: plate,
    checkInAt: '2026-12-13T16:00:00Z',
    checkOutAt: null,
    totalFee: null,
    status: 'ACTIVE',
  };
}

describe('ParkedList', () => {
  let fixture: ComponentFixture<ParkedList>;
  let getParkedSessions: jasmine.Spy<(lotId: number) => Observable<ParkingSession[]>>;
  let checkOut: jasmine.Spy<(id: number) => Observable<ParkingSession>>;
  let emitted: ParkingSession[];
  let getRates: jasmine.Spy;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ParkedList],
      providers: [
        { provide: SessionsService, useValue: { getParkedSessions, checkOut } },
        { provide: RatesService, useValue: { getRates } },
      ],
    });
    fixture = TestBed.createComponent(ParkedList);
    fixture.componentRef.setInput('lotId', 1);
    emitted = [];
    fixture.componentInstance.checkedOut.subscribe((session) => emitted.push(session));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function buttons(page: HTMLElement): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('.parked button'));
  }

  function button(page: HTMLElement, text: string, index = 0): HTMLButtonElement {
    return buttons(page).filter((b) => b.textContent?.includes(text))[index];
  }

  /** Both steps: open the fee preview of car `index`, then confirm. */
  function checkOutCar(page: HTMLElement, index: number): void {
    button(page, 'Check out', index).click();
    fixture.detectChanges();
    button(page, 'Confirm check-out').click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    getParkedSessions = jasmine.createSpy('getParkedSessions');
    checkOut = jasmine.createSpy('checkOut');
    getRates = jasmine.createSpy('getRates').and.returnValue(of<Rate[]>([{ id: 1, vehicleType: 'REGULAR', hourlyRate: 2.5 }]));
  });

  it('lists the parked cars of the lot', () => {
    getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA'), parked(2, 'SK 2222 BB')]));

    const page = render();

    expect(getParkedSessions).toHaveBeenCalledWith(1);
    expect(page.querySelectorAll('.parked li').length).toBe(2);
    expect(page.textContent).toContain('SK 1111 AA');
    expect(buttons(page)[0].getAttribute('aria-label')).toBe('Check out SK 1111 AA');
  });

  it('says so when no car is parked', () => {
    getParkedSessions.and.returnValue(of([]));

    expect(render().textContent).toContain('No cars are parked right now');
  });

  it('checks a car out, shows the fee and tells the lot page', () => {
    const closed = {
      ...parked(1, 'SK 1111 AA'),
      checkOutAt: '2026-12-13T18:05:00Z',
      totalFee: 6,
      status: 'CLOSED' as const,
    };
    getParkedSessions.and.returnValues(of([parked(1, 'SK 1111 AA')]), of([]));
    checkOut.and.returnValue(of(closed));
    const page = render();

    checkOutCar(page, 0);

    expect(checkOut).toHaveBeenCalledWith(1);
    expect(emitted).toEqual([closed]);
    const message = page.querySelector('.success')?.textContent ?? '';
    expect(message).toContain('SK 1111 AA checked out');
    expect(message).toContain('2 h 05 min');
    expect(message).toContain('6.00');
    expect(page.textContent).toContain('No cars are parked right now');
  });

  it('cannot check out two cars at the same time', () => {
    getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA'), parked(2, 'SK 2222 BB')]));
    checkOut.and.returnValue(new Subject<ParkingSession>());
    const page = render();

    checkOutCar(page, 0);
    buttons(page)[1].click();

    expect(checkOut).toHaveBeenCalledTimes(1);
    expect(buttons(page).every((b) => b.disabled)).toBeTrue();
    expect(buttons(page)[0].textContent).toContain('Checking out');
  });

  it('explains a car that was already checked out and loads the list again', () => {
    getParkedSessions.and.returnValues(of([parked(1, 'SK 1111 AA')]), of([]));
    checkOut.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const page = render();

    checkOutCar(page, 0);

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('SK 1111 AA was already checked out');
    expect(getParkedSessions).toHaveBeenCalledTimes(2);
    expect(emitted).toEqual([]);
  });

  it('shows an error when the list cannot be loaded, and tries again', () => {
    getParkedSessions.and.returnValues(
      throwError(() => new HttpErrorResponse({ status: 500 })),
      of([parked(1, 'SK 1111 AA')]),
    );
    const page = render();
    expect(page.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(page.textContent).toContain('SK 1111 AA');
  });

  describe('fee preview', () => {
    beforeEach(() => {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date('2026-12-13T18:15:00Z')); // 2 h 15 min after the check-in
    });

    afterEach(() => jasmine.clock().uninstall());

    it('shows what the car will pay before anything is checked out', () => {
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      const page = render();

      button(page, 'Check out').click();
      fixture.detectChanges();

      const preview = page.querySelector('.preview')?.textContent?.replace(/\s+/g, ' ') ?? '';
      expect(preview).toContain('Parked 2 h 15 min → 3 hours × 2.50 = 7.50');
      expect(checkOut).not.toHaveBeenCalled();
    });

    it('says when the default rate is used', () => {
      getRates.and.returnValue(of([]));
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      const page = render();

      button(page, 'Check out').click();
      fixture.detectChanges();

      expect(page.querySelector('.preview')?.textContent).toContain('6.00');
      expect(page.querySelector('.preview')?.textContent).toContain('default rate');
    });

    it('checks nothing out when cancelled', () => {
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      const page = render();

      button(page, 'Check out').click();
      fixture.detectChanges();
      button(page, 'Cancel').click();
      fixture.detectChanges();

      expect(checkOut).not.toHaveBeenCalled();
      expect(page.querySelector('.confirm')).toBeNull();
      expect(button(page, 'Check out')).toBeDefined();
    });

    it('still lets the car be checked out when the rates could not be loaded', () => {
      getRates.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      checkOut.and.returnValue(new Subject<ParkingSession>());
      const page = render();

      button(page, 'Check out').click();
      fixture.detectChanges();
      expect(page.querySelector('.preview')?.textContent).toContain('worked out at check-out');

      button(page, 'Confirm check-out').click();
      expect(checkOut).toHaveBeenCalledWith(1);
    });
  });

  describe('keyboard', () => {
    it('moves focus to "Confirm check-out", which reads out the fee', () => {
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      const page = render();

      button(page, 'Check out').click();
      fixture.detectChanges();

      const confirm = button(page, 'Confirm check-out');
      expect(document.activeElement).toBe(confirm);
      const preview = document.getElementById(confirm.getAttribute('aria-describedby')!);
      expect(preview?.classList).toContain('preview');
    });

    it('closes the confirm step with Escape and goes back to "Check out"', () => {
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA')]));
      const page = render();
      button(page, 'Check out').click();
      fixture.detectChanges();

      page.querySelector('.confirm')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      fixture.detectChanges();

      expect(page.querySelector('.confirm')).toBeNull();
      expect(document.activeElement).toBe(button(page, 'Check out'));
      expect(checkOut).not.toHaveBeenCalled();
    });

    it('goes back to "Check out" after Cancel too', () => {
      getParkedSessions.and.returnValue(of([parked(1, 'SK 1111 AA'), parked(2, 'SK 2222 BB')]));
      const page = render();
      button(page, 'Check out', 1).click();
      fixture.detectChanges();

      button(page, 'Cancel').click();
      fixture.detectChanges();

      expect(document.activeElement?.getAttribute('aria-label')).toBe('Check out SK 2222 BB');
    });

    it('puts focus on the "Parked now" heading once the car is checked out', () => {
      getParkedSessions.and.returnValues(of([parked(1, 'SK 1111 AA')]), of([]));
      checkOut.and.returnValue(of({ ...parked(1, 'SK 1111 AA'), status: 'CLOSED' as const, checkOutAt: '2026-12-13T18:00:00Z', totalFee: 5 }));
      const page = render();

      checkOutCar(page, 0);
      fixture.detectChanges();

      expect(document.activeElement?.id).toBe('parked-title');
    });
  });
});
