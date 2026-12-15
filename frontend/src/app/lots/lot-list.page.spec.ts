import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { SLOW_SERVER_AFTER_MS } from '../shared/timing';
import { Lot } from './lot.models';
import { LotListPage } from './lot-list.page';
import { LotsService } from './lots.service';

const NOVO_LISICE: Lot = {
  id: 1,
  name: 'Parking Novo Lisice 1',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

describe('LotListPage', () => {
  let fixture: ComponentFixture<LotListPage>;
  let getLots: jasmine.Spy<() => Observable<Lot[]>>;
  let getOccupancy: jasmine.Spy;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotListPage],
      providers: [provideRouter([]), { provide: LotsService, useValue: { getLots, getOccupancy } }],
    });
    fixture = TestBed.createComponent(LotListPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    getLots = jasmine.createSpy('getLots');
    getOccupancy = jasmine.createSpy('getOccupancy').and.returnValue(of({ REGULAR: 80, HANDICAPPED: 3, EV: 1 }));
  });

  it('shows the lots once they are loaded', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));

    const page = render();

    expect(page.querySelectorAll('app-lot-card').length).toBe(1);
    expect(page.textContent).toContain('Parking Novo Lisice 1');
  });

  it('shows how many cars are parked now, per lot and in total', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));

    const page = render();

    expect(getOccupancy).toHaveBeenCalledWith(1);
    expect(page.querySelector('.overview')?.textContent).toContain('84 parked now');
    expect(page.querySelector('.now-text')?.textContent).toContain('84');
  });

  it('still shows the lots when the occupancy cannot be loaded', () => {
    getLots.and.returnValue(of([NOVO_LISICE]));
    getOccupancy.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    const page = render();

    expect(page.textContent).toContain('Parking Novo Lisice 1');
    expect(page.querySelector('.now-text')).toBeNull();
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
});
