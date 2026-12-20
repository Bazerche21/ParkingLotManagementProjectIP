import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Params, Router, provideRouter } from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { LotsService } from '../lots/lots.service';
import { NO_FILTERS } from './session-filters';
import { ParkingSession } from './session.models';
import { FILTER_DELAY_MS, SESSIONS_PAGE_SIZE, SessionsPage } from './sessions.page';
import { Page, SessionsService } from './sessions.service';

function session(id: number, overrides: Partial<ParkingSession> = {}): ParkingSession {
  return {
    id,
    lotId: 1,
    lotName: 'Parking Novo Lisice 1',
    vehicleType: 'REGULAR',
    licensePlate: `SK ${id} AB`,
    checkInAt: '2026-12-15T15:00:00Z',
    checkOutAt: null,
    totalFee: null,
    status: 'ACTIVE',
    ...overrides,
  };
}

function page(sessions: ParkingSession[], total = sessions.length, pages = 1, number = 0): Page<ParkingSession> {
  return { content: sessions, totalElements: total, totalPages: pages, number };
}

describe('SessionsPage', () => {
  let fixture: ComponentFixture<SessionsPage>;
  let queryParams: BehaviorSubject<Params>;
  let searchSessions: jasmine.Spy;
  let navigate: jasmine.Spy;

  function render(params: Params = {}): HTMLElement {
    queryParams = new BehaviorSubject<Params>(params);
    TestBed.configureTestingModule({
      imports: [SessionsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { queryParams } },
        { provide: SessionsService, useValue: { searchSessions } },
        {
          provide: LotsService,
          useValue: { getLots: () => of([{ id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 }]) },
        },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(SessionsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function typeInto(page: HTMLElement, selector: string, value: string): void {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  beforeEach(() => {
    searchSessions = jasmine.createSpy('searchSessions').and.returnValue(of(page([session(1), session(2)])));
  });

  it('searches with the filters from the address and shows them in the form', () => {
    const view = render({ status: 'ACTIVE', plate: 'SK 1', page: '2' });

    expect(searchSessions).toHaveBeenCalledWith(
      { ...NO_FILTERS, status: 'ACTIVE', plate: 'SK 1', page: 2 },
      SESSIONS_PAGE_SIZE,
    );
    expect(view.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('SK 1');
    expect(view.querySelector<HTMLSelectElement>('select[formControlName="status"]')!.value).toBe('ACTIVE');
  });

  it('lists the sessions in a table with how many there are', () => {
    searchSessions.and.returnValue(
      of(page([session(1), session(2, { checkOutAt: '2026-12-15T16:30:00Z', totalFee: 4, status: 'CLOSED' })], 23, 2)),
    );

    const view = render();

    const rows = view.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('SK 1 AB');
    expect(rows[0].querySelector('.status')?.textContent).toContain('Parked');
    expect(rows[1].textContent).toContain('4.00');
    expect(rows[1].textContent).toContain('1 h 30 min');
    expect(view.querySelector('.summary')?.textContent).toContain('23 sessions · page 1 of 2');
  });

  it('puts a typed plate in the address once typing stops, starting again at page 1', fakeAsync(() => {
    const view = render({ page: '3' });

    typeInto(view, 'input[type="search"]', 'sk 4');
    tick(FILTER_DELAY_MS - 1);
    expect(navigate).not.toHaveBeenCalled();
    tick(1);

    expect(navigate).toHaveBeenCalledTimes(1);
    const [, extras] = navigate.calls.mostRecent().args;
    expect(extras.queryParams).toEqual({ plate: 'sk 4' });
    expect(extras.replaceUrl).toBeTrue();
  }));

  it('searches again when the address changes', () => {
    render();

    queryParams.next({ status: 'CLOSED' });

    expect(searchSessions).toHaveBeenCalledTimes(2);
    expect(searchSessions.calls.mostRecent().args[0].status).toBe('CLOSED');
  });

  it('never lets an older search replace a newer one', () => {
    const slow = new Subject<Page<ParkingSession>>();
    searchSessions.and.returnValues(slow, of(page([session(9)])));

    const view = render({ status: 'ACTIVE' });
    queryParams.next({ status: 'CLOSED' });
    slow.next(page([session(1), session(2), session(3)]));
    fixture.detectChanges();

    expect(view.querySelectorAll('tbody tr').length).toBe(1);
    expect(view.querySelector('tbody')?.textContent).toContain('SK 9 AB');
  });

  it('goes to the next page through the address', () => {
    searchSessions.and.returnValue(of(page([session(1)], 45, 3)));
    const view = render({ status: 'ACTIVE' });

    const next = Array.from(view.querySelectorAll<HTMLButtonElement>('.pages button')).find((b) =>
      b.textContent?.includes('Older'),
    )!;
    next.click();

    expect(navigate.calls.mostRecent().args[1].queryParams).toEqual({ status: 'ACTIVE', page: 2 });
  });

  it('disables "Newer" on the first page and "Older" on the last', () => {
    searchSessions.and.returnValue(of(page([session(1)], 45, 3, 2)));
    const view = render({ page: '3' });

    const [newer, older] = Array.from(view.querySelectorAll<HTMLButtonElement>('.pages button'));
    expect(newer.disabled).toBeFalse();
    expect(older.disabled).toBeTrue();
  });

  it('refuses a "from" day after the "to" day and does not search', fakeAsync(() => {
    const view = render();

    typeInto(view, 'input[formControlName="from"]', '2026-12-15');
    typeInto(view, 'input[formControlName="to"]', '2026-12-01');
    tick(FILTER_DELAY_MS);
    fixture.detectChanges();

    expect(navigate).not.toHaveBeenCalled();
    expect(view.querySelector('#date-error')?.textContent).toContain('on or before');
  }));

  it('explains an empty result and offers to clear the filters', () => {
    searchSessions.and.returnValue(of(page([])));
    const view = render({ plate: 'NOPE' });

    expect(view.textContent).toContain('No sessions match these filters');
    view.querySelector<HTMLButtonElement>('.empty button')!.click();

    expect(navigate.calls.mostRecent().args[1].queryParams).toEqual({});
  });

  it('says so when there are no sessions at all', () => {
    searchSessions.and.returnValue(of(page([])));

    expect(render().textContent).toContain('No cars have been checked in yet');
  });

  it('shows an error and tries the same search again', () => {
    searchSessions.and.returnValues(throwError(() => new HttpErrorResponse({ status: 500 })), of(page([session(5)])));
    const view = render({ status: 'ACTIVE' });

    expect(view.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
    view.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    fixture.detectChanges();

    expect(searchSessions).toHaveBeenCalledTimes(2);
    expect(searchSessions.calls.mostRecent().args[0].status).toBe('ACTIVE');
    expect(view.querySelector('tbody')?.textContent).toContain('SK 5 AB');
  });

  it('links each plate to its session', () => {
    const link = render().querySelector('tbody a.plate');

    expect(link?.getAttribute('href')).toBe('/sessions/1');
  });

  it('fills the lot drop-down with the lots', () => {
    const options = Array.from(render().querySelectorAll('select[formControlName="lot"] option'));

    expect(options.map((o) => o.textContent?.trim())).toEqual(['All lots', 'Parking Novo Lisice 1']);
  });
});
