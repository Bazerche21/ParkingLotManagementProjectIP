import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Params, Router, provideRouter } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { By } from '@angular/platform-browser';
import { Lot } from '../lots/lot.models';
import { LotsService } from '../lots/lots.service';
import { DailyRevenue } from './report.models';
import { ReportsPage } from './reports.page';
import { ReportsService } from './reports.service';

const NOW = new Date('2026-12-23T12:00:00Z');
const LOT: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };
const OTHER: Lot = { id: 2, name: 'Second lot', regularCapacity: 10, handicappedCapacity: 0, evCapacity: 0 };

const DAYS: DailyRevenue[] = [
  { date: '2026-12-21', revenue: 4, sessions: 2 },
  { date: '2026-12-22', revenue: 0, sessions: 0 },
  { date: '2026-12-23', revenue: 6.5, sessions: 3 },
];

describe('ReportsPage', () => {
  let fixture: ComponentFixture<ReportsPage>;
  let getDailyRevenue: jasmine.Spy;
  let getLots: jasmine.Spy;
  let navigate: jasmine.Spy;

  function render(params: Params = {}): HTMLElement {
    TestBed.configureTestingModule({
      imports: [ReportsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParams: new BehaviorSubject<Params>(params) } },
        { provide: ReportsService, useValue: { getDailyRevenue } },
        { provide: LotsService, useValue: { getLots } },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(ReportsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(NOW);
    getDailyRevenue = jasmine.createSpy('getDailyRevenue').and.returnValue(of(DAYS));
    getLots = jasmine.createSpy('getLots').and.returnValue(of([LOT]));
  });

  afterEach(() => jasmine.clock().uninstall());

  it('asks for the last 30 Skopje days of every lot by default', () => {
    render();

    expect(getDailyRevenue).toHaveBeenCalledWith('2026-11-24', '2026-12-23', null);
  });

  it('shows the totals above the chart', () => {
    const cards = Array.from(render().querySelectorAll('.card')).map((card) =>
      Array.from(card.children)
        .map((part) => part.textContent?.trim())
        .join(' | '),
    );

    expect(cards).toEqual([
      'Total | 10.50 | 21 Dec – 23 Dec',
      'Paid stays | 5 | Cars checked out',
      'Average per day | 3.50 | Quiet days included',
      'Best day | 6.50 | 23 Dec · 3 cars',
    ]);
  });

  it('draws one bar per day, quiet days included', () => {
    render();

    const chart = fixture.debugElement.query(By.directive(BaseChartDirective)).injector.get(BaseChartDirective);
    expect(chart.data?.labels).toEqual(['21 Dec', '22 Dec', '23 Dec']);
    expect(chart.data?.datasets[0].data).toEqual([4, 0, 6.5]);
  });

  it('describes the chart for screen readers and lists every day in a table', () => {
    const page = render();

    expect(page.querySelector('canvas')?.getAttribute('aria-label')).toContain('10.50 in total');
    expect(page.querySelectorAll('details tbody tr').length).toBe(3);
  });

  it('says so instead of an empty chart when nobody paid', () => {
    getDailyRevenue.and.returnValue(of([{ date: '2026-12-23', revenue: 0, sessions: 0 }]));
    const page = render();

    expect(page.querySelector('canvas')).toBeNull();
    expect(page.textContent).toContain('No car has paid in this period yet');
  });

  it('takes the period and the lot from the address', () => {
    getLots.and.returnValue(of([LOT, OTHER]));

    render({ days: '7', lot: '2' });

    expect(getDailyRevenue).toHaveBeenCalledWith('2026-12-17', '2026-12-23', 2);
  });

  it('falls back to 30 days and every lot for values it does not know', () => {
    render({ days: '12', lot: '99' });

    expect(getDailyRevenue).toHaveBeenCalledWith('2026-11-24', '2026-12-23', null);
  });

  it('puts a new period in the address', () => {
    const page = render();

    const select = page.querySelector<HTMLSelectElement>('.controls select')!;
    select.value = '90';
    select.dispatchEvent(new Event('change'));

    expect(navigate.calls.mostRecent().args[1].queryParams).toEqual({ days: 90, lot: null });
  });

  it('still shows the report when the lots cannot be loaded', () => {
    getLots.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    expect(render().querySelector('.cards')).not.toBeNull();
  });

  it('shows an error and can try again', () => {
    getDailyRevenue.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(DAYS));
    const page = render();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    page.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(page.querySelector('.cards')).not.toBeNull();
  });
});
