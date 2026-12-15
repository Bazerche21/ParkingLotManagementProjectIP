import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Lot, Occupancy } from './lot.models';
import { LotOverview } from './lot-overview';

const NOVO_LISICE: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };

describe('LotOverview', () => {
  let fixture: ComponentFixture<LotOverview>;

  function render(occupancy: Occupancy | null): HTMLElement {
    TestBed.configureTestingModule({ imports: [LotOverview], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(LotOverview);
    fixture.componentRef.setInput('lot', NOVO_LISICE);
    fixture.componentRef.setInput('occupancy', occupancy);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the lot with how many spaces are taken and free now', () => {
    const panel = render({ REGULAR: 80, HANDICAPPED: 3, EV: 1 });

    expect(panel.querySelector('h2')?.textContent).toContain('Parking Novo Lisice 1');
    expect(panel.querySelector('dd.occupied')?.textContent).toContain('84');
    expect(panel.querySelector('dd.free')?.textContent).toContain('12');
    expect(panel.querySelector('.numbers')?.textContent).toContain('88%');
  });

  it('shows a preview of the lot map', () => {
    const panel = render({ REGULAR: 10, HANDICAPPED: 0, EV: 0 });

    expect(panel.querySelectorAll('app-lot-map .space.occupied').length).toBe(10);
  });

  it('links to checking a car in and to the full map', () => {
    const links = Array.from(render({ REGULAR: 0, HANDICAPPED: 0, EV: 0 }).querySelectorAll('.actions a'));

    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/lots/1', '/lots/1/map']);
  });

  it('says so when the live numbers are unknown, and draws no map', () => {
    const panel = render(null);

    expect(panel.textContent).toContain('could not be loaded');
    expect(panel.querySelector('app-lot-map')).toBeNull();
    expect(panel.querySelector('.actions a')).not.toBeNull();
  });
});
