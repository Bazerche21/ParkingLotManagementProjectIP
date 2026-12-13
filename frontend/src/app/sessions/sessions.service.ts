import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { CheckOutRequest, ParkingSession } from './session.models';

/** The part of a Spring page that the app uses. */
interface Page<T> {
  content: T[];
  totalElements: number;
}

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

  /** Ends a session. The backend works out the fee. */
  checkOut(sessionId: number, now: Date = new Date()): Observable<ParkingSession> {
    const body: CheckOutRequest = { checkOutAt: now.toISOString() };
    return this.http.patch<ParkingSession>(`${environment.apiUrl}/sessions/${sessionId}/check-out`, body);
  }
}
