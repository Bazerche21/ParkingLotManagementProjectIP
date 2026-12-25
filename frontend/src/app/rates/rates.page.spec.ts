import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { Rate } from './rate.models';
import { RatesPage } from './rates.page';
import { RatesService } from './rates.service';

describe('RatesPage', () => {
  let fixture: ComponentFixture<RatesPage>;
  let getRates: jasmine.Spy;
  let saveRate: jasmine.Spy;

  function render(): HTMLElement {
    TestBed.configureTestingModule({
      imports: [RatesPage],
      providers: [{ provide: RatesService, useValue: { getRates, saveRate } }],
    });
    fixture = TestBed.createComponent(RatesPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function rows(page: HTMLElement): HTMLElement[] {
    return Array.from(page.querySelectorAll<HTMLElement>('.rates > li'));
  }

  function setRate(row: HTMLElement, value: string): void {
    const input = row.querySelector<HTMLInputElement>('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    row.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  beforeEach(() => {
    getRates = jasmine.createSpy('getRates').and.returnValue(of<Rate[]>([{ id: 1, vehicleType: 'REGULAR', hourlyRate: 2.5 }]));
    saveRate = jasmine.createSpy('saveRate');
  });

  it('shows a row per vehicle type with its current rate, or the default when none is set', () => {
    const [regular, handicapped] = rows(render());

    expect(regular.textContent).toContain('Now 2.50 per hour');
    expect(regular.querySelector('input')!.value).toBe('2.5');
    expect(handicapped.textContent).toContain('the default of 2.00 per hour is used');
  });

  it('saves a new rate for one type and shows it', () => {
    saveRate.and.returnValue(of<Rate>({ id: 1, vehicleType: 'REGULAR', hourlyRate: 3 }));
    const page = render();

    setRate(rows(page)[0], '3');

    expect(saveRate).toHaveBeenCalledWith('REGULAR', 3);
    expect(rows(page)[0].textContent).toContain('Now 3.00 per hour');
    expect(rows(page)[0].querySelector('.message.success')?.textContent).toContain('Regular now costs 3.00 per hour');
  });

  it('refuses a rate of zero, a negative rate, too many decimals and a huge typo', () => {
    const page = render();
    const [row] = rows(page);

    for (const [value, error] of [
      ['0', 'at least 0.01'],
      ['-2', 'at least 0.01'],
      ['2.555', 'at most two decimals'],
      ['20000', 'at most 1000'],
      ['', 'Enter an hourly rate'],
    ]) {
      setRate(row, value);
      expect(row.querySelector('.form-error')?.textContent).withContext(value).toContain(error);
    }
    expect(saveRate).not.toHaveBeenCalled();
  });

  it('disables saving while a rate is being saved', () => {
    saveRate.and.returnValue(new Subject<Rate>());
    const page = render();

    setRate(rows(page)[0], '3');

    expect(rows(page).every((row) => row.querySelector('button')!.disabled)).toBeTrue();
    expect(rows(page)[0].querySelector('button')!.textContent).toContain('Saving');
  });

  it('says so when the rate could not be saved', () => {
    saveRate.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const page = render();

    setRate(rows(page)[1], '1.5');

    expect(rows(page)[1].querySelector('[role="alert"]')?.textContent).toContain('could not be saved');
  });

  it('explains the fee rule with examples', () => {
    const rule = render().querySelector('.rule')?.textContent?.replace(/\s+/g, ' ') ?? '';

    expect(rule).toContain('Every started hour counts');
    expect(rule).toContain('5 min → 1 hour → 2.00');
    expect(rule).toContain('1 h 01 min → 2 hours → 4.00');
    expect(rule).toContain('2 h 15 min → 3 hours → 6.00');
  });

  it('offers to try again when the rates could not be loaded', () => {
    getRates.and.returnValues(throwError(() => new HttpErrorResponse({ status: 0 })), of([]));
    const page = render();

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(rows(page).length).toBe(3);
  });

  it('names the vehicle type in each input label, for screen readers', () => {
    const [regular, , ev] = rows(render());

    expect(regular.querySelector('label')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('New rate per hour for Regular');
    expect(ev.querySelector('label')!.textContent).toContain('for EV');
  });
});
