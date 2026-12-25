import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Lot } from './lot.models';
import { LotsService } from './lots.service';

describe('LotsService', () => {
  it('loads the lots from the API', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    let lots: Lot[] | undefined;

    TestBed.inject(LotsService).getLots().subscribe((result) => (lots = result));
    const request = http.expectOne(`${environment.apiUrl}/lots`);
    expect(request.request.method).toBe('GET');
    request.flush([
      { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 },
    ]);

    expect(lots?.length).toBe(1);
    http.verify();
  });

  it('loads one lot and its occupancy', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(LotsService);

    service.getLot(1).subscribe();
    service.getOccupancy(1).subscribe();

    http.expectOne(`${environment.apiUrl}/lots/1`).flush({});
    http.expectOne(`${environment.apiUrl}/lots/1/occupancy`).flush({ REGULAR: 0, HANDICAPPED: 0, EV: 0 });
    http.verify();
  });

  it('checks a vehicle in with a tidy plate and the current time', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(LotsService)
      .checkIn(1, ' sk 1234  ab ', 'REGULAR', new Date('2026-12-13T15:30:00Z'))
      .subscribe();

    const request = http.expectOne(`${environment.apiUrl}/lots/1/check-in`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      licensePlate: 'SK 1234 AB',
      vehicleType: 'REGULAR',
      checkInAt: '2026-12-13T15:30:00.000Z',
    });
    request.flush({});
    http.verify();
  });

  it('changes a lot with PUT', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(LotsService);
    const body = { name: 'Parking Karpos', regularCapacity: 40, handicappedCapacity: 2, evCapacity: 0 };

    service.updateLot(3, body).subscribe();

    const update = http.expectOne(`${environment.apiUrl}/lots/3`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual(body);
    update.flush({ id: 3, ...body });
    http.verify();
  });
});
