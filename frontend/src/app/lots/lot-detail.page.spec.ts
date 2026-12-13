import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Lot, Occupancy } from './lot.models';
import { LotDetailPage } from './lot-detail.page';
import { LotsService } from './lots.service';

const ASNOM: Lot = {
  id: 1,
  name: 'Parking Asnom 174',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

describe('LotDetailPage', () => {
  let fixture: ComponentFixture<LotDetailPage>;
  let getLot: jasmine.Spy<(id: number) => Observable<Lot>>;
  let getOccupancy: jasmine.Spy<(id: number) => Observable<Occupancy>>;

  function render(id: string): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotDetailPage],
      providers: [
        provideRouter([]),
        { provide: LotsService, useValue: { getLot, getOccupancy } },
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
  });

  it('shows the lot with occupied and free spaces per type', () => {
    getLot.and.returnValue(of(ASNOM));
    getOccupancy.and.returnValue(of({ REGULAR: 84, HANDICAPPED: 4, EV: 1 }));

    const page = render('1');

    expect(getLot).toHaveBeenCalledWith(1);
    expect(page.querySelector('h1')?.textContent).toContain('Parking Asnom 174');
    expect(page.querySelector('.summary')?.textContent).toContain('89');
    expect(page.querySelector('.summary')?.textContent).toContain('of 96 spaces occupied');
    expect(page.querySelector('.summary')?.textContent).toContain('7 free');
    expect(page.querySelectorAll('app-occupancy-bar').length).toBe(3);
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

  it('shows an error and loads again when asked', () => {
    getLot.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(ASNOM));
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));

    const page = render('1');
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(page.querySelector('h1')?.textContent).toContain('Parking Asnom 174');
  });
});
