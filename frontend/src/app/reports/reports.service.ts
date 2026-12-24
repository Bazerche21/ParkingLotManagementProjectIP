import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DailyRevenue } from './report.models';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly http = inject(HttpClient);

  /**
   * Revenue per Skopje day from `from` to `to` (both "YYYY-MM-DD", both included), every day listed,
   * also those that earned nothing. Managers only. Without `lotId`, every lot counts.
   */
  getDailyRevenue(from: string, to: string, lotId: number | null): Observable<DailyRevenue[]> {
    let params = new HttpParams().set('from', from).set('to', to);
    if (lotId !== null) {
      params = params.set('lotId', lotId);
    }
    return this.http.get<DailyRevenue[]>(`${environment.apiUrl}/reports/daily-revenue`, { params });
  }
}
