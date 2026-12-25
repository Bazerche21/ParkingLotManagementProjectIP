import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CheckInRequest, ParkingSession, normalizePlate } from '../sessions/session.models';
import { Lot, LotRequest, Occupancy, VehicleType } from './lot.models';

@Injectable({ providedIn: 'root' })
export class LotsService {
  private readonly http = inject(HttpClient);

  getLots(): Observable<Lot[]> {
    return this.http.get<Lot[]>(`${environment.apiUrl}/lots`);
  }

  getLot(id: number): Observable<Lot> {
    return this.http.get<Lot>(`${environment.apiUrl}/lots/${id}`);
  }

  /**
   * Changes a lot's name or spaces (managers only), never below the cars parked now.
   * The backend refuses a name that another lot already has.
   */
  updateLot(id: number, request: LotRequest): Observable<Lot> {
    return this.http.put<Lot>(`${environment.apiUrl}/lots/${id}`, request);
  }

  getOccupancy(lotId: number): Observable<Occupancy> {
    return this.http.get<Occupancy>(`${environment.apiUrl}/lots/${lotId}/occupancy`);
  }

  /** Starts a parking session. The check-in time is the moment of the call. */
  checkIn(
    lotId: number,
    licensePlate: string,
    vehicleType: VehicleType,
    now: Date = new Date(),
  ): Observable<ParkingSession> {
    const body: CheckInRequest = {
      licensePlate: normalizePlate(licensePlate),
      vehicleType,
      checkInAt: now.toISOString(),
    };
    return this.http.post<ParkingSession>(`${environment.apiUrl}/lots/${lotId}/check-in`, body);
  }
}
