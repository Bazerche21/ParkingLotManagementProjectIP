import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { VehicleType } from '../lots/lot.models';
import { Rate } from './rate.models';

@Injectable({ providedIn: 'root' })
export class RatesService {
  private readonly http = inject(HttpClient);

  /** Every rate that is set. Attendants may read them, for the fee preview at check-out. */
  getRates(): Observable<Rate[]> {
    return this.http.get<Rate[]>(`${environment.apiUrl}/rates`);
  }

  /** Sets the hourly rate of a vehicle type, replacing the old one (managers only). */
  saveRate(vehicleType: VehicleType, hourlyRate: number): Observable<Rate> {
    return this.http.post<Rate>(`${environment.apiUrl}/rates`, { vehicleType, hourlyRate });
  }
}
