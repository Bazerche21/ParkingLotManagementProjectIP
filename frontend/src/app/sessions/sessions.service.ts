import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { endOfDayText, SessionFilters, startOfDayText } from './session-filters';
import { CheckOutRequest, ParkingSession } from './session.models';

/** The part of a Spring page that the app uses. */
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  /** The page number, counted from 0. */
  number: number;
}

/** The most sessions Spring returns in one page (its default max-page-size). */
export const ANALYTICS_PAGE_SIZE = 2000;

/** A lot has at most a few hundred spaces, so one page holds every parked car. */
const PARKED_PAGE_SIZE = 500;

@Injectable({ providedIn: 'root' })
export class SessionsService {
  private readonly http = inject(HttpClient);

  /** The cars parked in a lot right now, newest first. */
  getParkedSessions(lotId: number): Observable<ParkingSession[]> {
    const params = new HttpParams()
      .set('lotId', lotId)
      .set('status', 'ACTIVE')
      .set('size', PARKED_PAGE_SIZE)
      .set('sort', 'checkInAt,desc');
    return this.http
      .get<Page<ParkingSession>>(`${environment.apiUrl}/sessions`, { params })
      .pipe(map((page) => page.content));
  }

  /** The latest sessions in every lot, newest check-in first, parked or not. */
  getRecentSessions(count: number): Observable<ParkingSession[]> {
    const params = new HttpParams().set('size', count).set('sort', 'checkInAt,desc');
    return this.http
      .get<Page<ParkingSession>>(`${environment.apiUrl}/sessions`, { params })
      .pipe(map((page) => page.content));
  }

  /**
   * How many cars were checked in since a moment, in every lot. Only the count is needed,
   * so the page size is 1 and the answer's totalElements is used.
   */
  countCheckInsSince(since: Date): Observable<number> {
    const params = new HttpParams().set('startDate', since.toISOString()).set('size', 1);
    return this.http
      .get<Page<ParkingSession>>(`${environment.apiUrl}/sessions`, { params })
      .pipe(map((page) => page.totalElements));
  }

  /**
   * One page of sessions matching the filters, newest check-in first. The date filters
   * look at the check-in time: "from" starts at midnight, "to" ends at the last moment of that day.
   */
  searchSessions(filters: SessionFilters, pageSize: number): Observable<Page<ParkingSession>> {
    let params = new HttpParams()
      .set('page', filters.page - 1)
      .set('size', pageSize)
      .set('sort', 'checkInAt,desc');
    if (filters.lot !== null) params = params.set('lotId', filters.lot);
    if (filters.plate) params = params.set('plate', filters.plate);
    if (filters.type) params = params.set('vehicleType', filters.type);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.from) params = params.set('startDate', startOfDayText(filters.from).toISOString());
    if (filters.to) params = params.set('endDate', endOfDayText(filters.to).toISOString());
    return this.http.get<Page<ParkingSession>>(`${environment.apiUrl}/sessions`, { params });
  }

  /**
   * The sessions of one lot that started since a moment, oldest first, for the analytics.
   * Spring caps a page at 2000 items, which is many weeks for one lot; `totalElements`
   * tells the caller if there were more than it got.
   */
  getSessionsSince(lotId: number, since: Date): Observable<Page<ParkingSession>> {
    const params = new HttpParams()
      .set('lotId', lotId)
      .set('startDate', since.toISOString())
      .set('size', ANALYTICS_PAGE_SIZE)
      .set('sort', 'checkInAt,asc');
    return this.http.get<Page<ParkingSession>>(`${environment.apiUrl}/sessions`, { params });
  }

  /** One session by its id. Deleted sessions answer 404, like sessions that never existed. */
  getSession(id: number): Observable<ParkingSession> {
    return this.http.get<ParkingSession>(`${environment.apiUrl}/sessions/${id}`);
  }

  /**
   * Deletes a session (managers only). The backend only hides it: it disappears from lists
   * and reports but stays in the database, and the audit log records who did it.
   */
  deleteSession(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/sessions/${id}`);
  }

  /** Ends a session. The backend works out the fee. */
  checkOut(sessionId: number, now: Date = new Date()): Observable<ParkingSession> {
    const body: CheckOutRequest = { checkOutAt: now.toISOString() };
    return this.http.patch<ParkingSession>(`${environment.apiUrl}/sessions/${sessionId}/check-out`, body);
  }
}
