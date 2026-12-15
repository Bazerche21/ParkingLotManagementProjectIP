import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { ParkingSession } from './session.models';
import { SessionsService } from './sessions.service';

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
});
