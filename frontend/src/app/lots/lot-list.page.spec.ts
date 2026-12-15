import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ParkingSession } from '../sessions/session.models';
import { SessionsService } from '../sessions/sessions.service';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot } from './lot.models';
import { LotListPage, RECENT_ACTIVITY_COUNT, startOfDay } from './lot-list.page';
import { LotsService } from './lots.service';

const NOVO_LISICE: Lot = {
  id: 1,
  name: 'Parking Novo Lisice 1',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

const PARKED: ParkingSession = {
  id: 3,
  lotId: 1,
  lotName: 'Parking Novo Lisice 1',
  vehicleType: 'REGULAR',
  licensePlate: 'SK 1234 AB',
  checkInAt: '2026-12-15T15:00:00Z',
  checkOutAt: null,
  totalFee: null,
  status: 'ACTIVE',
};

describe('LotListPage', () => {
  let fixture: ComponentFixture<LotListPage>;
  let getLots: jasmine.Spy<() => Observable<Lot[]>>;
  let getOccupancy: jasmine.Spy;
  let getRecentSessions: jasmine.Spy;
  let countCheckInsSince: jasmine.Spy;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotListPage],
      providers: [
        provideRouter([]),
        { provide: LotsService, useValue: { getLots, getOccupancy } },
        { provide: SessionsService, useValue: { getRecentSessions, countCheckInsSince } },
      ],
    });
    fixture = TestBed.createComponent(LotListPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    getLots = jasmine.createSpy('getLots');
    getOccupancy = jasmine.createSpy('getOccupancy').and.returnValue(of({ REGULAR: 80, HANDICAPPED: 3, EV: 1 }));
    getRecentSessions = jasmine.createSpy('getRecentSessions').and.returnValue(of([PARKED]));
    countCheckInsSince = jasmine.createSpy('countCheckInsSince').and.returnValue(of(5));
  });

  it('shows the lots once they are loaded', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));

    const page = render();

    expect(page.querySelectorAll('app-lot-overview').length).toBe(1);
    expect(page.textContent).toContain('Parking Novo Lisice 1');
  });

  it('shows how many cars are parked now, per lot and in total', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));

    const page = render();

    expect(getOccupancy).toHaveBeenCalledWith(1);
    expect(page.querySelector('.overview')?.textContent).toContain('84 parked now');
    expect(page.querySelector('app-lot-overview dd.occupied')?.textContent).toContain('84');
    expect(page.querySelectorAll('app-lot-map .space.occupied').length).toBe(84);
  });

  it('still shows the lots when the occupancy cannot be loaded', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));
    getOccupancy.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    const page = render();

    expect(page.textContent).toContain('Parking Novo Lisice 1');
    expect(page.querySelector('app-lot-overview dd.occupied')).toBeNull();
    expect(page.textContent).toContain('could not be loaded');
    expect(page.querySelector('.overview')?.textContent).not.toContain('parked now');
  });

  it('says so when there are no lots', () => {
    getLots.and.returnValue(of([]));

    expect(render().textContent).toContain('There are no parking lots yet');
  });

  it('shows a loading message and explains a slow server', fakeAsync(() => {
    const pending = new Subject<Lot[]>();
    getLots.and.returnValue(pending);

    const page = render();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('Loading lots');
    expect(page.textContent).not.toContain('Waking up the server');

    tick(SLOW_SERVER_AFTER_MS);
    fixture.detectChanges();
    expect(page.textContent).toContain('Waking up the server');

    pending.next([NOVO_LISICE]);
    pending.complete();
    fixture.detectChanges();
    expect(page.querySelector('[role="status"]')).toBeNull();
  }));

  it('shows an error and loads again when asked', () => {
    getLots.and.returnValues(
      throwError(() => new HttpErrorResponse({ status: 500 })),
      of([NOVO_LISICE]),
    );

    const page = render();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(getLots).toHaveBeenCalledTimes(2);
    expect(page.textContent).toContain('Parking Novo Lisice 1');
  });

  it('says when the server cannot be reached', () => {
    getLots.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    expect(render().querySelector('[role="alert"]')?.textContent).toContain('Cannot reach the server');
  });

  describe('recent activity', () => {
    it('lists the latest sessions and how many cars came in today', () => {
      getLots.and.returnValue(of([NOVO_LISICE]));

      const page = render();

      expect(getRecentSessions).toHaveBeenCalledWith(RECENT_ACTIVITY_COUNT);
      expect(page.querySelector('app-recent-activity')?.textContent).toContain('SK 1234 AB');
      expect(page.querySelector('.overview .today')?.textContent).toContain('5 check-ins today');
    });

    it('counts the check-ins from midnight today', () => {
      getLots.and.returnValue(of([NOVO_LISICE]));

      render();

      const since = countCheckInsSince.calls.mostRecent().args[0] as Date;
      expect(since.getHours()).toBe(0);
      expect(since.getMinutes()).toBe(0);
      expect(since.toDateString()).toBe(new Date().toDateString());
    });

    it('keeps the lots on screen when the activity fails, and can load it again', () => {
      getLots.and.returnValue(of([NOVO_LISICE]));
      getRecentSessions.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of([PARKED]));

      const page = render();
      expect(page.querySelector('app-lot-overview')).not.toBeNull();
      expect(page.querySelector('.activity [role="alert"]')?.textContent).toContain('could not be loaded');
      expect(page.querySelector('.overview .today')).toBeNull();

      page.querySelector<HTMLButtonElement>('.activity [role="alert"] button')!.click();
      fixture.detectChanges();

      expect(page.querySelector('app-recent-activity')?.textContent).toContain('SK 1234 AB');
    });
  });

  describe('startOfDay', () => {
    it('returns midnight of the same day', () => {
      const start = startOfDay(new Date(2026, 11, 15, 17, 46, 12));

      expect(start).toEqual(new Date(2026, 11, 15, 0, 0, 0, 0));
    });
  });
});
