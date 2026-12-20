import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Heatmap } from './heatmap';
import { HeatmapGrid } from './heatmap-grid';

function emptyMap(): Heatmap {
  return { cells: Array.from({ length: 7 }, () => Array<number>(24).fill(0)), max: 0 };
}

describe('HeatmapGrid', () => {
  let fixture: ComponentFixture<HeatmapGrid>;

  function render(heatmap: Heatmap): HTMLElement {
    fixture = TestBed.createComponent(HeatmapGrid);
    fixture.componentRef.setInput('heatmap', heatmap);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('draws a row per weekday from Monday and a column per hour', () => {
    const grid = render(emptyMap());

    const rows = grid.querySelectorAll('tbody tr');
    expect(rows.length).toBe(7);
    expect(rows[0].querySelector('th')?.textContent).toContain('Monday');
    expect(rows[6].querySelector('th')?.textContent).toContain('Sunday');
    expect(rows[0].querySelectorAll('td').length).toBe(24);
  });

  it('makes the busiest hour the darkest and an empty hour blank', () => {
    const map = emptyMap();
    map.cells[0][18] = 12;
    map.cells[0][9] = 3;
    map.max = 12;

    const cells = render(map).querySelectorAll<HTMLElement>('tbody tr:first-child td');

    expect(cells[18].style.getPropertyValue('--level')).toBe('1');
    expect(cells[9].style.getPropertyValue('--level')).toBe('0.25');
    expect(cells[0].style.getPropertyValue('--level')).toBe('0');
  });

  it('gives every cell its number for screen readers', () => {
    const map = emptyMap();
    map.cells[2][7] = 5;
    map.max = 5;

    const cell = render(map).querySelectorAll('tbody tr')[2].querySelectorAll('td')[7];

    expect(cell.textContent?.trim()).toBe('5');
    expect(cell.getAttribute('title')).toBe('Wednesday 07:00 – 5');
  });

  it('describes the table with its caption', () => {
    const grid = render(emptyMap());

    expect(grid.querySelector('caption')?.textContent).toContain('Cars parked per weekday and hour');
  });
});
