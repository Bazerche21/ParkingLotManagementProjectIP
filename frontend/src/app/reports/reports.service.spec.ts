import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let http: HttpTestingController;
  let service: ReportsService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ReportsService);
  });

  afterEach(() => http.verify());

  it('asks for the revenue of whole days, for every lot', () => {
    service.getDailyRevenue('2026-12-01', '2026-12-23', null).subscribe();

    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/reports/daily-revenue`);
    expect(request.request.params.get('from')).toBe('2026-12-01');
    expect(request.request.params.get('to')).toBe('2026-12-23');
    expect(request.request.params.has('lotId')).toBeFalse();
    request.flush([]);
  });

  it('can ask for one lot', () => {
    service.getDailyRevenue('2026-12-01', '2026-12-23', 4).subscribe();

    const request = http.expectOne((r) => r.url === `${environment.apiUrl}/reports/daily-revenue`);
    expect(request.request.params.get('lotId')).toBe('4');
    request.flush([]);
  });
});
