import { TestBed } from '@angular/core/testing';
import { OccupancyBar } from './occupancy-bar';

describe('OccupancyBar', () => {
  function render(occupied: number, capacity: number): HTMLElement {
    TestBed.configureTestingModule({ imports: [OccupancyBar] });
    const fixture = TestBed.createComponent(OccupancyBar);
    fixture.componentRef.setInput('label', 'Regular');
    fixture.componentRef.setInput('occupied', occupied);
    fixture.componentRef.setInput('capacity', capacity);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows occupied, capacity and free spaces', () => {
    const bar = render(84, 90);

    expect(bar.textContent).toContain('84');
    expect(bar.textContent).toContain('/ 90 occupied');
    expect(bar.textContent).toContain('6 free');
    expect(bar.querySelector('[role="meter"]')?.getAttribute('aria-valuenow')).toBe('84');
  });

  it('says full when no space is left', () => {
    expect(render(90, 90).querySelector('.full')?.textContent).toContain('Full');
  });

  it('handles a type the lot has no spaces for', () => {
    const bar = render(0, 0);

    expect(bar.textContent).toContain('No spaces');
    expect(bar.querySelector('[role="meter"]')).toBeNull();
  });
});
