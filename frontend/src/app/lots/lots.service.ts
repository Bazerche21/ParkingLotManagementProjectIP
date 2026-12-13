import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Lot } from './lot.models';

@Injectable({ providedIn: 'root' })
export class LotsService {
  private readonly http = inject(HttpClient);

  getLots(): Observable<Lot[]> {
    return this.http.get<Lot[]>(`${environment.apiUrl}/lots`);
  }
}
