import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Lot, Occupancy } from './lot.models';
import { LotMapView } from './lot-map-view';

const NOVO_LISICE: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };

describe('LotMapView', () => {
  let fixture: ComponentFixture<LotMapView>;

  function render(lot: Lot, occupancy: Occupancy): HTMLElement {
    fixture = TestBed.createComponent(LotMapView);
    fixture.componentRef.setInput('lot', lot);
    fixture.componentRef.setInput('occupancy', occupancy);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('draws all 96 spaces of Novo Lisice 1, with two driving lanes', () => {
    const map = render(NOVO_LISICE, { REGULAR: 0, HANDICAPPED: 0, EV: 0 });

    expect(map.querySelectorAll('.space').length).toBe(96);
    expect(map.querySelectorAll('.space.handicapped').length).toBe(4);
    expect(map.querySelectorAll('.space.ev').length).toBe(2);
    expect(map.querySelectorAll('.row.along .space').length).toBe(40);
    expect(map.querySelectorAll('.lane').length).toBe(2);
  });

  it('colours as many spaces as the occupancy says', () => {
    const map = render(NOVO_LISICE, { REGULAR: 60, HANDICAPPED: 3, EV: 1 });

    expect(map.querySelectorAll('.space.occupied').length).toBe(64);
    expect(map.querySelectorAll('.space.handicapped.occupied').length).toBe(3);
    expect(map.querySelectorAll('.space.ev.occupied').length).toBe(1);
  });

  it('describes the map in text for screen readers', () => {
    const map = render(NOVO_LISICE, { REGULAR: 80, HANDICAPPED: 3, EV: 1 });

    const image = map.querySelector('[role="img"]');
    expect(image?.getAttribute('aria-label')).toBe(
      'Lot map: 84 of 96 spaces occupied: 80 of 90 Regular, 3 of 4 Handicapped, 1 of 2 EV charging.',
    );
  });

  it('does not count more occupied spaces than the lot has', () => {
    const map = render(NOVO_LISICE, { REGULAR: 120, HANDICAPPED: 4, EV: 2 });

    expect(map.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('96 of 96 spaces occupied');
    expect(map.querySelectorAll('.space.occupied').length).toBe(96);
  });

  it('updates when new occupancy arrives', () => {
    const map = render(NOVO_LISICE, { REGULAR: 10, HANDICAPPED: 0, EV: 0 });

    fixture.componentRef.setInput('occupancy', { REGULAR: 11, HANDICAPPED: 0, EV: 0 });
    fixture.detectChanges();

    expect(map.querySelectorAll('.space.occupied').length).toBe(11);
  });

  it('draws a simple map for another lot, leaving out types it has no spaces for', () => {
    const small: Lot = { id: 5, name: 'Small lot', regularCapacity: 8, handicappedCapacity: null, evCapacity: 0 };

    const map = render(small, { REGULAR: 2, HANDICAPPED: 0, EV: 0 });

    expect(map.querySelectorAll('.space').length).toBe(8);
    expect(map.querySelectorAll('.lane').length).toBe(1);
    expect(map.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      'Lot map: 2 of 8 spaces occupied: 2 of 8 Regular.',
    );
  });

  it('can be drawn in a large size', () => {
    const map = render(NOVO_LISICE, { REGULAR: 0, HANDICAPPED: 0, EV: 0 });
    expect(map.classList).not.toContain('large');

    fixture.componentRef.setInput('size', 'large');
    fixture.detectChanges();

    expect(map.classList).toContain('large');
    expect(map.querySelectorAll('.space').length).toBe(96);
  });
});
