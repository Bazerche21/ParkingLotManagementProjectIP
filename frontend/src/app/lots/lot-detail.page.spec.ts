import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/auth.models';
import { RatesService } from '../rates/rates.service';
import { ParkedList } from '../sessions/parked-list';
import { ParkingSession } from '../sessions/session.models';
import { SessionsService } from '../sessions/sessions.service';
import { CheckInForm } from './check-in-form';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { Lot, Occupancy } from './lot.models';
import { LotDetailPage } from './lot-detail.page';
import { LotsService } from './lots.service';

const NOVO_LISICE: Lot = {
  id: 1,
  name: 'Parking Novo Lisice 1',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

describe('LotDetailPage', () => {
  let fixture: ComponentFixture<LotDetailPage>;
  let getLot: jasmine.Spy<(id: number) => Observable<Lot>>;
  let getOccupancy: jasmine.Spy<(id: number) => Observable<Occupancy>>;
  let getParkedSessions: jasmine.Spy<(lotId: number) => Observable<ParkingSession[]>>;

  function render(id: string, role: UserRole = 'ATTENDANT'): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotDetailPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { hasRole: (...roles: UserRole[]) => roles.includes(role) } },
        { provide: LotsService, useValue: { getLot, getOccupancy } },
        { provide: SessionsService, useValue: { getParkedSessions, checkOut: jasmine.createSpy('checkOut') } },
        { provide: RatesService, useValue: { getRates: () => of([]) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } },
      ],
    });
    fixture = TestBed.createComponent(LotDetailPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    getLot = jasmine.createSpy('getLot');
    getOccupancy = jasmine.createSpy('getOccupancy');
    getParkedSessions = jasmine.createSpy('getParkedSessions').and.returnValue(of([]));
  });

  it('shows the lot with occupied and free spaces per type', () => {
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValue(of({ REGULAR: 84, HANDICAPPED: 4, EV: 1 }));

    const page = render('1');

    expect(getLot).toHaveBeenCalledWith(1);
    expect(page.querySelector('h1')?.textContent).toContain('Parking Novo Lisice 1');
    expect(page.querySelector('.stat-total .value')?.textContent).toContain('96');
    expect(page.querySelector('.stat-occupied .value')?.textContent).toContain('89');
    expect(page.querySelector('.stat-available .value')?.textContent).toContain('7');
    expect(page.querySelector('.stat-percent .value')?.textContent).toContain('93%');
    expect(page.querySelectorAll('app-occupancy-bar').length).toBe(3);
    expect(page.querySelectorAll('app-lot-map .space.occupied').length).toBe(89);
    expect(page.querySelector('.map-link')?.getAttribute('href')).toBe('/lots/1/map');
  });

  it('says so when the lot does not exist', () => {
    getLot.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));

    expect(render('99').textContent).toContain('Lot not found');
  });

  it('does not call the API for an id that is not a number', () => {
    const page = render('abc');

    expect(getLot).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Lot not found');
  });

  describe('live occupancy', () => {
    function regular(page: HTMLElement): string {
      return page.querySelector('.stat-occupied .value')?.textContent ?? '';
    }

    it('refreshes the numbers every 15 seconds', fakeAsync(() => {
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValues(
        of({ REGULAR: 80, HANDICAPPED: 0, EV: 0 }),
        of({ REGULAR: 81, HANDICAPPED: 0, EV: 0 }),
      );

      const page = render('1');
      expect(regular(page)).toContain('80');
      expect(page.querySelector('.updated')?.textContent).toContain('Last updated');

      tick(POLL_INTERVAL_MS);
      fixture.detectChanges();
      expect(getOccupancy).toHaveBeenCalledTimes(2);
      expect(regular(page)).toContain('81');

      fixture.destroy();
    }));

    it('never lets an old answer overwrite a newer one', fakeAsync(() => {
      const slowPoll = new Subject<Occupancy>();
      const fastPoll = new Subject<Occupancy>();
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValues(of({ REGULAR: 83, HANDICAPPED: 0, EV: 0 }), slowPoll, fastPoll);

      const page = render('1');
      tick(POLL_INTERVAL_MS); // poll 1 is sent and answers slowly
      tick(POLL_INTERVAL_MS); // poll 2 is sent

      fastPoll.next({ REGULAR: 85, HANDICAPPED: 0, EV: 0 });
      fixture.detectChanges();
      expect(regular(page)).toContain('85');

      slowPoll.next({ REGULAR: 84, HANDICAPPED: 0, EV: 0 }); // old news
      fixture.detectChanges();
      expect(regular(page)).toContain('85');
      expect(regular(page)).not.toContain('84');

      fixture.destroy();
    }));

    it('keeps the last numbers and says so when a refresh fails', fakeAsync(() => {
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValues(
        of({ REGULAR: 80, HANDICAPPED: 0, EV: 0 }),
        throwError(() => new HttpErrorResponse({ status: 0 })),
        of({ REGULAR: 82, HANDICAPPED: 0, EV: 0 }),
      );

      const page = render('1');
      tick(POLL_INTERVAL_MS);
      fixture.detectChanges();
      expect(regular(page)).toContain('80');
      expect(page.querySelector('.refresh-failed')?.textContent).toContain("Couldn't refresh");

      tick(POLL_INTERVAL_MS);
      fixture.detectChanges();
      expect(regular(page)).toContain('82');
      expect(page.querySelector('.refresh-failed')).toBeNull();

      fixture.destroy();
    }));

    it('refreshes the numbers right after a check-in', () => {
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValues(
        of({ REGULAR: 80, HANDICAPPED: 0, EV: 0 }),
        of({ REGULAR: 81, HANDICAPPED: 0, EV: 0 }),
      );
      const page = render('1');

      const form = fixture.debugElement.query(By.directive(CheckInForm)).componentInstance as CheckInForm;
      form.checkedIn.emit({ id: 7 } as ParkingSession);
      fixture.detectChanges();

      expect(getOccupancy).toHaveBeenCalledTimes(2);
      expect(regular(page)).toContain('81');
      expect(getParkedSessions).toHaveBeenCalledTimes(2);
    });

    it('refreshes the numbers right after a check-out', () => {
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValues(
        of({ REGULAR: 81, HANDICAPPED: 0, EV: 0 }),
        of({ REGULAR: 80, HANDICAPPED: 0, EV: 0 }),
      );
      const page = render('1');

      const list = fixture.debugElement.query(By.directive(ParkedList)).componentInstance as ParkedList;
      list.checkedOut.emit({ id: 7 } as ParkingSession);
      fixture.detectChanges();

      expect(regular(page)).toContain('80');
    });

    it('stops asking once the page is closed', fakeAsync(() => {
      getLot.and.returnValue(of(NOVO_LISICE));
      getOccupancy.and.returnValue(of({ REGULAR: 80, HANDICAPPED: 0, EV: 0 }));

      render('1');
      fixture.destroy();
      tick(POLL_INTERVAL_MS * 3);

      expect(getOccupancy).toHaveBeenCalledTimes(1);
    }));
  });

  it('shows an error and loads again when asked', () => {
    getLot.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(NOVO_LISICE));
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));

    const page = render('1');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(page.querySelector('h1')?.textContent).toContain('Parking Novo Lisice 1');
  });

  it('shows "Edit lot" to managers only', () => {
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));

    expect(render('1', 'ATTENDANT').querySelector('.edit-lot')).toBeNull();
    fixture.destroy();

    TestBed.resetTestingModule();
    const link = render('1', 'MANAGER').querySelector('.edit-lot');
    expect(link?.getAttribute('href')).toBe('/lots/1/edit');
    fixture.destroy();
  });
});
