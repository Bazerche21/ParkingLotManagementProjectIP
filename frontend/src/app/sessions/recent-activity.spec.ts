import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ParkingSession } from './session.models';
import { RecentActivity } from './recent-activity';

function session(overrides: Partial<ParkingSession>): ParkingSession {
  return {
    id: 1,
    lotId: 1,
    lotName: 'Parking Novo Lisice 1',
    vehicleType: 'REGULAR',
    licensePlate: 'SK 1234 AB',
    checkInAt: '2026-12-15T15:00:00Z',
    checkOutAt: null,
    totalFee: null,
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('RecentActivity', () => {
  let fixture: ComponentFixture<RecentActivity>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RecentActivity], providers: [provideRouter([])] });
  });

  function render(sessions: ParkingSession[], showLot = false): HTMLElement {
    fixture = TestBed.createComponent(RecentActivity);
    fixture.componentRef.setInput('sessions', sessions);
    fixture.componentRef.setInput('showLot', showLot);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('lists the sessions with their plates and types', () => {
    const list = render([session({ id: 2, licensePlate: 'SK 1 A' }), session({ id: 1, vehicleType: 'EV' })]);

    const items = list.querySelectorAll('li');
    expect(items.length).toBe(2);
    expect(items[0].querySelector('.plate')?.textContent).toContain('SK 1 A');
    expect(items[1].querySelector('.type-pill')?.textContent).toContain('EV charging');
  });

  it('says a car is still parked when it has no check-out', () => {
    const list = render([session({})]);

    expect(list.querySelector('.still-parked')?.textContent).toContain('Parked');
  });

  it('shows how long a car stayed and the fee once it has left', () => {
    const list = render([
      session({ checkOutAt: '2026-12-15T17:05:00Z', totalFee: 6, status: 'CLOSED' }),
    ]);

    const when = list.querySelector('.when')?.textContent ?? '';
    expect(when).toContain('2 h 05 min');
    expect(when).toContain('6.00');
    expect(list.querySelector('.still-parked')).toBeNull();
  });

  it('shows the lot name only when asked to', () => {
    expect(render([session({})]).querySelector('.lot')).toBeNull();
    expect(render([session({})], true).querySelector('.lot')?.textContent).toContain('Parking Novo Lisice 1');
  });

  it('says so when there are no sessions yet', () => {
    expect(render([]).textContent).toContain('No cars have been checked in yet');
  });

  it('links each plate to its session', () => {
    const link = render([session({ id: 42 })]).querySelector('a.plate');

    expect(link?.getAttribute('href')).toBe('/sessions/42');
  });
});
