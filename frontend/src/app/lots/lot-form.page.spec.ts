import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { NoticeService } from '../notice/notice.service';
import { Lot, LotRequest, Occupancy } from './lot.models';
import { LotFormPage } from './lot-form.page';
import { LotsService } from './lots.service';

const NOVO_LISICE: Lot = {
  id: 1,
  name: 'Parking Novo Lisice 1',
  regularCapacity: 90,
  handicappedCapacity: 4,
  evCapacity: 2,
};

describe('LotFormPage', () => {
  let fixture: ComponentFixture<LotFormPage>;
  let getLot: jasmine.Spy<(id: number) => Observable<Lot>>;
  let getOccupancy: jasmine.Spy<(id: number) => Observable<Occupancy>>;
  let updateLot: jasmine.Spy<(id: number, request: LotRequest) => Observable<Lot>>;
  let navigate: jasmine.Spy;
  let notice: NoticeService;

  function render(id: string): HTMLElement {
    TestBed.configureTestingModule({
      imports: [LotFormPage],
      providers: [
        provideRouter([]),
        { provide: LotsService, useValue: { getLot, getOccupancy, updateLot } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id }) } },
        },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    notice = TestBed.inject(NoticeService);
    fixture = TestBed.createComponent(LotFormPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function type(page: HTMLElement, selector: string, value: string): void {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function fillLot(page: HTMLElement, name: string, regular: string, handicapped: string, ev: string): void {
    type(page, '#lot-name', name);
    type(page, '#capacity-REGULAR', regular);
    type(page, '#capacity-HANDICAPPED', handicapped);
    type(page, '#capacity-EV', ev);
  }

  function submit(page: HTMLElement): void {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function errors(page: HTMLElement): string[] {
    return Array.from(page.querySelectorAll('.form-error')).map((el) => el.textContent!.trim());
  }

  beforeEach(() => {
    getLot = jasmine.createSpy('getLot').and.returnValue(of(NOVO_LISICE));
    getOccupancy = jasmine.createSpy('getOccupancy').and.returnValue(of({ REGULAR: 12, HANDICAPPED: 0, EV: 1 }));
    updateLot = jasmine.createSpy('updateLot');
  });

  it('says what is missing instead of sending an empty form', () => {
    const page = render('1');
    fillLot(page, '', '', '', '');

    submit(page);

    expect(errors(page)).toContain('Enter a name for the lot.');
    expect(errors(page)).toContain('Enter a number. Use 0 if the lot has none of these spaces.');
    expect(updateLot).not.toHaveBeenCalled();
  });

  it('refuses a lot without any spaces', () => {
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));
    const page = render('1');
    fillLot(page, 'Parking Novo Lisice 1', '0', '0', '0');

    submit(page);

    expect(errors(page)).toContain('A lot needs at least one space.');
    expect(updateLot).not.toHaveBeenCalled();
  });

  it('refuses half spaces, negative numbers and only spaces as the name', () => {
    getOccupancy.and.returnValue(of({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }));
    const page = render('1');
    fillLot(page, '   ', '12.5', '-1', '0');

    submit(page);

    expect(errors(page)).toEqual([
      'Enter a name for the lot.',
      'Use a whole number, such as 12.',
      'The number cannot be negative.',
    ]);
    expect(updateLot).not.toHaveBeenCalled();
  });

  it('shows a duplicate name under the name field until the name changes', () => {
    updateLot.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { code: 'DUPLICATE_NAME', message: 'A lot called "Parking Karpos" already exists.' },
          }),
      ),
    );
    const page = render('1');
    type(page, '#lot-name', 'Parking Karpos');

    submit(page);
    expect(page.querySelector('#lot-name-error')?.textContent).toContain('already exists');
    expect(page.querySelector('#lot-name')?.getAttribute('aria-invalid')).toBe('true');
    expect(navigate).not.toHaveBeenCalled();

    type(page, '#lot-name', 'Parking Karpos 2');
    fixture.detectChanges();
    expect(page.querySelector('#lot-name-error')).toBeNull();
  });

  describe('editing a lot', () => {
    it('fills in the lot and shows how many cars are parked per type', () => {
      const page = render('1');

      expect(getLot).toHaveBeenCalledWith(1);
      expect(page.querySelector('h1')?.textContent).toContain('Edit Parking Novo Lisice 1');
      expect(page.querySelector<HTMLInputElement>('#lot-name')?.value).toBe('Parking Novo Lisice 1');
      expect(page.querySelector<HTMLInputElement>('#capacity-REGULAR')?.value).toBe('90');
      expect(page.querySelector('#capacity-hint-REGULAR')?.textContent).toContain('12 parked now');
      expect(page.querySelector('#capacity-hint-HANDICAPPED')).toBeNull();
    });

    it('does not let a type go below the cars parked in it', () => {
      const page = render('1');
      type(page, '#capacity-REGULAR', '10');
      type(page, '#capacity-EV', '0');

      submit(page);

      expect(errors(page)).toEqual([
        '12 regular cars are parked now, so keep at least 12.',
        '1 EV car is parked now, so keep at least 1.',
      ]);
      expect(updateLot).not.toHaveBeenCalled();
    });

    it('saves the changes and goes back to the lot', () => {
      updateLot.and.returnValue(of({ ...NOVO_LISICE, regularCapacity: 88 }));
      const page = render('1');
      type(page, '#capacity-REGULAR', '88');

      submit(page);

      expect(updateLot).toHaveBeenCalledOnceWith(1, {
        name: 'Parking Novo Lisice 1',
        regularCapacity: 88,
        handicappedCapacity: 4,
        evCapacity: 2,
      });
      expect(notice.message()).toBe('Changes to Parking Novo Lisice 1 were saved.');
      expect(navigate).toHaveBeenCalledWith(['/lots', 1]);
    });

    it('cleans up the name before saving a rename', () => {
      updateLot.and.returnValue(of({ ...NOVO_LISICE, name: 'Parking Novo Lisice 2' }));
      const page = render('1');
      type(page, '#lot-name', '  Parking   Novo Lisice 2 ');

      submit(page);

      expect(updateLot.calls.mostRecent().args[1].name).toBe('Parking Novo Lisice 2');
      expect(notice.message()).toBe('Changes to Parking Novo Lisice 2 were saved.');
    });

    it('shows the server refusing a capacity below the parked cars at the top of the form', () => {
      updateLot.and.returnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                code: 'CAPACITY_BELOW_PARKED',
                message: '14 REGULAR cars are parked now, so this lot needs at least 14 REGULAR spaces.',
              },
            }),
        ),
      );
      const page = render('1');
      type(page, '#capacity-REGULAR', '13'); // allowed by the 12 cars the form knew about

      submit(page);

      const alert = page.querySelector('.message.error[role="alert"]');
      expect(alert?.textContent).toContain('14 regular cars are parked now');
      expect(navigate).not.toHaveBeenCalled();
    });

    it('still works when the parked cars cannot be loaded; the server then checks alone', () => {
      getOccupancy.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      updateLot.and.returnValue(of(NOVO_LISICE));
      const page = render('1');

      expect(page.querySelector<HTMLInputElement>('#lot-name')?.value).toBe('Parking Novo Lisice 1');
      type(page, '#capacity-REGULAR', '0');
      submit(page);

      expect(updateLot).toHaveBeenCalled();
    });

    it('says when the lot does not exist', () => {
      getLot.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

      const page = render('99');

      expect(page.querySelector('[role="alert"] h1')?.textContent).toContain('Lot not found');
      expect(page.querySelector('form')).toBeNull();
    });

    it('offers to try again when the lot cannot be loaded', () => {
      getLot.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(NOVO_LISICE));
      const page = render('1');
      expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

      page.querySelector<HTMLButtonElement>('.state button')!.click();
      fixture.detectChanges();

      expect(page.querySelector<HTMLInputElement>('#lot-name')?.value).toBe('Parking Novo Lisice 1');
    });
  });
});
