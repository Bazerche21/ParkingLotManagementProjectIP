import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { NO_FILTERS } from './session-filters';
import { ParkingSession } from './session.models';
import { ANALYTICS_PAGE_SIZE, SessionsService } from './sessions.service';

describe('SessionsService', () => {
  let http: HttpTestingController;
  let service: SessionsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(SessionsService);
  });

  afterEach(() => http.verify());

  it('asks only for the active sessions of a lot, newest first', () => {
    let parked: ParkingSession[] | undefined;

    service.getParkedSessions(1).subscribe((result) => (parked = result));
    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`);
    expect(request.request.params.get('lotId')).toBe('1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('sort')).toBe('checkInAt,desc');
    request.flush({ content: [{ id: 7 }], totalElements: 1 });

    expect(parked?.map((session) => session.id)).toEqual([7]);
  });

  it('checks a car out at the current time', () => {
    service.checkOut(7, new Date('2026-12-13T18:00:00Z')).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/sessions/7/check-out`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ checkOutAt: '2026-12-13T18:00:00.000Z' });
    request.flush({});
  });

  it('asks for the latest sessions in every lot, newest first', () => {
    let recent: ParkingSession[] | undefined;

    service.getRecentSessions(8).subscribe((result) => (recent = result));
    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`);
    expect(request.request.params.get('size')).toBe('8');
    expect(request.request.params.get('sort')).toBe('checkInAt,desc');
    expect(request.request.params.has('lotId')).toBeFalse();
    expect(request.request.params.has('status')).toBeFalse();
    request.flush({ content: [{ id: 9 }, { id: 8 }], totalElements: 40 });

    expect(recent?.map((session) => session.id)).toEqual([9, 8]);
  });

  it('counts the check-ins since a moment using the total of a one-item page', () => {
    let count: number | undefined;

    service.countCheckInsSince(new Date('2026-12-14T23:00:00Z')).subscribe((result) => (count = result));
    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`);
    expect(request.request.params.get('startDate')).toBe('2026-12-14T23:00:00.000Z');
    expect(request.request.params.get('size')).toBe('1');
    request.flush({ content: [{ id: 3 }], totalElements: 17 });

    expect(count).toBe(17);
  });

  it('searches with only the filters that are set, turning page 1 into page 0 for the API', () => {
    service.searchSessions({ ...NO_FILTERS, status: 'ACTIVE' }, 20).subscribe();

    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`);
    expect(request.request.params.keys().sort()).toEqual(['page', 'size', 'sort', 'status']);
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('20');
    request.flush({ content: [], totalElements: 0, totalPages: 0, number: 0 });
  });

  it('sends every filter, with whole days as start and end moments', () => {
    service
      .searchSessions(
        { lot: 1, plate: 'SK 1', type: 'EV', status: 'CLOSED', from: '2026-12-01', to: '2026-12-15', page: 3 },
        20,
      )
      .subscribe();

    const params = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`).request.params;
    expect(params.get('page')).toBe('2');
    expect(params.get('lotId')).toBe('1');
    expect(params.get('plate')).toBe('SK 1');
    expect(params.get('vehicleType')).toBe('EV');
    expect(params.get('status')).toBe('CLOSED');
    expect(params.get('startDate')).toBe(new Date(2026, 11, 1).toISOString());
    expect(params.get('endDate')).toBe(new Date(2026, 11, 15, 23, 59, 59, 999).toISOString());
  });

  it('gets one session by its id', () => {
    let found: ParkingSession | undefined;

    service.getSession(7).subscribe((result) => (found = result));
    const request = http.expectOne(`${environment.apiUrl}/sessions/7`);
    expect(request.request.method).toBe('GET');
    request.flush({ id: 7 });

    expect(found?.id).toBe(7);
  });

  it('deletes a session', () => {
    service.deleteSession(7).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/sessions/7`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('asks for the sessions of one lot since a moment, oldest first, in one big page', () => {
    service.getSessionsSince(1, new Date('2026-11-01T00:00:00Z')).subscribe();

    const params = http.expectOne((r) => r.url === `${environment.apiUrl}/sessions`).request.params;
    expect(params.get('lotId')).toBe('1');
    expect(params.get('startDate')).toBe('2026-11-01T00:00:00.000Z');
    expect(params.get('size')).toBe(String(ANALYTICS_PAGE_SIZE));
    expect(params.get('sort')).toBe('checkInAt,asc');
  });
});
