import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Params, Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { Lot, Occupancy } from '../lots/lot.models';
import { LotsService } from '../lots/lots.service';
import { ParkingSession } from '../sessions/session.models';
import { ANALYTICS_PAGE_SIZE, Page, SessionsService } from '../sessions/sessions.service';
import { AnalyticsPage } from './analytics.page';

const NOW = new Date('2026-12-21T16:00:00Z'); // Monday 17:00 in Skopje
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const SMALL_LOT: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 18, handicappedCapacity: 1, evCapacity: 1 };
const OTHER_LOT: Lot = { id: 2, name: 'Second lot', regularCapacity: 10, handicappedCapacity: 0, evCapacity: 0 };

function session(checkInAt: string, checkOutAt: string | null, overrides: Partial<ParkingSession> = {}): ParkingSession {
  return {
    id: 1,
    lotId: 1,
    lotName: SMALL_LOT.name,
    vehicleType: 'REGULAR',
    licensePlate: 'SK 1 AB',
    checkInAt,
    checkOutAt,
    totalFee: null,
    status: checkOutAt ? 'CLOSED' : 'ACTIVE',
    ...overrides,
  };
}

/** 10 cars arriving between 18:00 and 19:00 on the two Mondays before NOW, still parked. */
function busyMondays(): ParkingSession[] {
  return Array.from({ length: 20 }, (_, i) => session(i < 10 ? '2026-12-07T17:10:00Z' : '2026-12-14T17:10:00Z', null));
}

function page(sessions: ParkingSession[], total = sessions.length): Page<ParkingSession> {
  return { content: sessions, totalElements: total, totalPages: 1, number: 0 };
}

describe('AnalyticsPage', () => {
  let fixture: ComponentFixture<AnalyticsPage>;
  let getLots: jasmine.Spy;
  let getOccupancy: jasmine.Spy;
  let getSessionsSince: jasmine.Spy;
  let navigate: jasmine.Spy;

  function render(params: Params = {}): HTMLElement {
    TestBed.configureTestingModule({
      imports: [AnalyticsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParams: new BehaviorSubject<Params>(params) } },
        { provide: LotsService, useValue: { getLots, getOccupancy } },
        { provide: SessionsService, useValue: { getSessionsSince } },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(AnalyticsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    jasmine.clock().install();
    jasmine.clock().mockDate(NOW);
    getLots = jasmine.createSpy('getLots').and.returnValue(of([SMALL_LOT]));
    getOccupancy = jasmine.createSpy('getOccupancy').and.returnValue(of<Occupancy>({ REGULAR: 10, HANDICAPPED: 0, EV: 0 }));
    getSessionsSince = jasmine.createSpy('getSessionsSince').and.returnValue(of(page(busyMondays())));
  });

  afterEach(() => jasmine.clock().uninstall());

  it('loads the first lot over the last 8 weeks by default', () => {
    render();

    const [lotId, since] = getSessionsSince.calls.mostRecent().args;
    expect(lotId).toBe(1);
    expect((since as Date).getTime()).toBe(NOW.getTime() - 8 * WEEK_MS);
  });

  it('estimates when the lot will be full, in Skopje time', () => {
    const view = render();

    const card = view.querySelector('.forecast')?.textContent ?? '';
    expect(card).toContain('About 19:00');
    expect(card).toContain('10 of 20 spaces are taken now');
    expect(card).toContain('typical Monday');
  });

  it('says when there is not enough history for today', () => {
    getSessionsSince.and.returnValue(of(page([])));

    expect(render().querySelector('.forecast')?.textContent).toContain('Not enough data yet');
  });

  it('still shows the history when the live numbers fail, just no estimate', () => {
    getOccupancy.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    const view = render();

    expect(view.querySelector('.forecast')?.textContent).toContain('could not be loaded');
    expect(view.querySelector('app-heatmap-grid')).not.toBeNull();
  });

  it('shows the average stay per type, and "No data" for types without finished stays', () => {
    getSessionsSince.and.returnValue(
      of(page([session('2026-12-14T09:00:00Z', '2026-12-14T10:30:00Z'), session('2026-12-14T09:00:00Z', null, { vehicleType: 'EV' })])),
    );

    const stays = Array.from(render().querySelectorAll('.stays li')).map((li) => li.textContent?.replace(/\s+/g, ' ').trim());

    expect(stays[0]).toContain('Regular');
    expect(stays[0]).toContain('1 h 30 min');
    expect(stays[0]).toContain('(1 stay)');
    expect(stays[2]).toContain('EV charging');
    expect(stays[2]).toContain('No data');
  });

  it('draws the heatmap, with the busy Monday evening in it', () => {
    const cells = render().querySelectorAll('app-heatmap-grid tbody tr')[0].querySelectorAll('td');

    // These cars never leave, so the ones from 7 Dec are still there at 17:00 on 14 Dec (10),
    // but 18:00 adds the new arrivals of both Mondays on top (30).
    expect(Number(cells[17].textContent)).toBe(10);
    expect(Number(cells[18].textContent)).toBe(30);
  });

  it('says so instead of an empty heatmap when there were no cars', () => {
    getSessionsSince.and.returnValue(of(page([])));

    const view = render();

    expect(view.querySelector('app-heatmap-grid')).toBeNull();
    expect(view.textContent).toContain('No cars were parked in this period yet');
  });

  it('takes the lot and the period from the address', () => {
    getLots.and.returnValue(of([SMALL_LOT, OTHER_LOT]));

    const view = render({ lot: '2', weeks: '4' });

    const [lotId, since] = getSessionsSince.calls.mostRecent().args;
    expect(lotId).toBe(2);
    expect((since as Date).getTime()).toBe(NOW.getTime() - 4 * WEEK_MS);
    expect(view.querySelector('.lot-line')?.textContent).toContain('Second lot');
  });

  it('falls back to the first lot and 8 weeks for values it does not know', () => {
    render({ lot: '99', weeks: '5' });

    const [lotId, since] = getSessionsSince.calls.mostRecent().args;
    expect(lotId).toBe(1);
    expect((since as Date).getTime()).toBe(NOW.getTime() - 8 * WEEK_MS);
  });

  it('puts a new period in the address', () => {
    const view = render();

    const select = view.querySelectorAll('select');
    const periodSelect = select[select.length - 1];
    periodSelect.value = '12';
    periodSelect.dispatchEvent(new Event('change'));

    expect(navigate.calls.mostRecent().args[1].queryParams).toEqual({ lot: 1, weeks: 12 });
  });

  it('warns when there were more sessions than could be loaded', () => {
    getSessionsSince.and.returnValue(of(page(busyMondays(), ANALYTICS_PAGE_SIZE + 1)));

    expect(render().querySelector('.warning')?.textContent).toContain('the oldest are left out');
  });

  it('shows an error and can try again', () => {
    getSessionsSince.and.returnValues(throwError(() => new HttpErrorResponse({ status: 0 })), of(page(busyMondays())));

    const view = render();
    expect(view.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');

    view.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(view.querySelector('.forecast')).not.toBeNull();
  });

  it('says there is nothing to analyse without lots', () => {
    getLots.and.returnValue(of([]));

    expect(render().textContent).toContain('There are no parking lots yet');
    expect(getSessionsSince).not.toHaveBeenCalled();
  });

  it('shows my hand counts for the lot they were made at, and not for another lot', () => {
    const counted: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };
    getLots.and.returnValue(of([counted, OTHER_LOT]));

    expect(render({ lot: '1' }).querySelector('app-observed-counts-card')).not.toBeNull();
  });

  it('does not show the hand counts for a lot with other spaces', () => {
    expect(render().querySelector('app-observed-counts-card')).toBeNull();
  });
});
