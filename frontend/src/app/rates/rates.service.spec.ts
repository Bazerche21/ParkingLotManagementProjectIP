import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Rate } from './rate.models';
import { RatesService } from './rates.service';

describe('RatesService', () => {
  let http: HttpTestingController;
  let service: RatesService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(RatesService);
  });

  afterEach(() => http.verify());

  it('gets the rates', () => {
    let rates: Rate[] | undefined;

    service.getRates().subscribe((result) => (rates = result));
    http.expectOne(`${environment.apiUrl}/rates`).flush([{ id: 1, vehicleType: 'EV', hourlyRate: 1.5 }]);

    expect(rates?.[0].hourlyRate).toBe(1.5);
  });

  it('saves a rate for one vehicle type', () => {
    service.saveRate('REGULAR', 2.5).subscribe();

    const request = http.expectOne(`${environment.apiUrl}/rates`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ vehicleType: 'REGULAR', hourlyRate: 2.5 });
    request.flush({ id: 1, vehicleType: 'REGULAR', hourlyRate: 2.5 });
  });
});
