import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { POLL_INTERVAL_MS } from '../shared/timing';
import { Lot, Occupancy } from './lot.models';
import { LotMapPage } from './lot-map.page';
import { LotsService } from './lots.service';

const NOVO_LISICE: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };

describe('LotMapPage', () => {
  let fixture: ComponentFixture<LotMapPage>;
  let getLot: jasmine.Spy<(id: number) => Observable<Lot>>;
  let getOccupancy: jasmine.Spy<(id: number) => Observable<Occupancy>>;

  function render(id: string): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotMapPage],
      providers: [
        provideRouter([]),
        { provide: LotsService, useValue: { getLot, getOccupancy } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } },
      ],
    });
    fixture = TestBed.createComponent(LotMapPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    getLot = jasmine.createSpy('getLot');
    getOccupancy = jasmine.createSpy('getOccupancy');
  });

  it('shows the large map with the number of free spaces', fakeAsync(() => {
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValue(of({ REGULAR: 80, HANDICAPPED: 3, EV: 1 }));

    const page = render('1');

    expect(page.querySelector('h1')?.textContent).toContain('Parking Novo Lisice 1');
    expect(page.querySelector('.summary strong')?.textContent).toContain('12');
    expect(page.querySelector('app-lot-map')?.classList).toContain('large');
    expect(page.querySelectorAll('.space.occupied').length).toBe(84);
    fixture.destroy(); // stops the polling, so no timers are left when the test ends
  }));

  it('updates the map on every poll', fakeAsync(() => {
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValues(of({ REGULAR: 10, HANDICAPPED: 0, EV: 0 }), of({ REGULAR: 12, HANDICAPPED: 0, EV: 0 }));

    const page = render('1');
    tick(POLL_INTERVAL_MS);
    fixture.detectChanges();

    expect(page.querySelectorAll('.space.occupied').length).toBe(12);
    fixture.destroy(); // stops the polling, so no timers are left when the test ends
  }));

  it('never lets an older answer replace a newer one', fakeAsync(() => {
    const slow = new Subject<Occupancy>();
    const fast = new Subject<Occupancy>();
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValues(of({ REGULAR: 10, HANDICAPPED: 0, EV: 0 }), slow, fast);

    const page = render('1');
    tick(POLL_INTERVAL_MS);
    tick(POLL_INTERVAL_MS);
    fast.next({ REGULAR: 20, HANDICAPPED: 0, EV: 0 });
    slow.next({ REGULAR: 15, HANDICAPPED: 0, EV: 0 });
    fixture.detectChanges();

    expect(page.querySelectorAll('.space.occupied').length).toBe(20);
    fixture.destroy(); // stops the polling, so no timers are left when the test ends
  }));

  it('keeps the last map and says so when a refresh fails', fakeAsync(() => {
    getLot.and.returnValue(of(NOVO_LISICE));
    getOccupancy.and.returnValues(
      of({ REGULAR: 10, HANDICAPPED: 0, EV: 0 }),
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    const page = render('1');
    tick(POLL_INTERVAL_MS);
    fixture.detectChanges();

    expect(page.querySelectorAll('.space.occupied').length).toBe(10);
    expect(page.querySelector('.refresh-failed')).not.toBeNull();
    fixture.destroy(); // stops the polling, so no timers are left when the test ends
  }));

  it('shows "not found" for a lot that does not exist', () => {
    getLot.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    getOccupancy.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    const page = render('99');

    expect(page.textContent).toContain('Lot not found');
  });

  it('shows "not found" without asking the server when the id is not a number', () => {
    const page = render('abc');

    expect(getLot).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Lot not found');
  });

  it('offers to try again when the map could not be loaded', () => {
    getLot.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));

    const page = render('1');

    expect(page.textContent).toContain('could not be loaded');
    expect(page.querySelector('.state button')).not.toBeNull();
  });
});
