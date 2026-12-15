import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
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

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ParkedList],
      providers: [{ provide: SessionsService, useValue: { getParkedSessions, checkOut } }],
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

  beforeEach(() => {
    getParkedSessions = jasmine.createSpy('getParkedSessions');
    checkOut = jasmine.createSpy('checkOut');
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

    buttons(page)[0].click();
    fixture.detectChanges();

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

    buttons(page)[0].click();
    fixture.detectChanges();
    buttons(page)[1].click();

    expect(checkOut).toHaveBeenCalledTimes(1);
    expect(buttons(page).every((button) => button.disabled)).toBeTrue();
    expect(buttons(page)[0].textContent).toContain('Checking out');
  });

  it('explains a car that was already checked out and loads the list again', () => {
    getParkedSessions.and.returnValues(of([parked(1, 'SK 1111 AA')]), of([]));
    checkOut.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const page = render();

    buttons(page)[0].click();
    fixture.detectChanges();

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
});
