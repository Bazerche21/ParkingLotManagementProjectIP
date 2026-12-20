import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OBSERVED_COUNTS } from './observed-counts.data';
import { ObservedCountsCard } from './observed-counts-card';

describe('ObservedCountsCard', () => {
  let fixture: ComponentFixture<ObservedCountsCard>;

  function render(): HTMLElement {
    fixture = TestBed.createComponent(ObservedCountsCard);
    fixture.componentRef.setInput('counts', OBSERVED_COUNTS);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('says what the counts are and when they were made', () => {
    const text = render().textContent ?? '';

    expect(text).toContain('30 counts made by hand, 23 Nov – 7 Dec 2026');
    expect(text).toContain('not which cars came or went');
  });

  it('summarises the counts per part of the day', () => {
    const rows = render().querySelectorAll('.parts tbody tr');

    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('Morning');
    expect(rows[2].textContent).toContain('Evening');
  });

  it('lists every count, with the full lot of 7 December at 23:00', () => {
    const rows = Array.from(render().querySelectorAll('.all tbody tr'));

    expect(rows.length).toBe(30);
    const last = rows[rows.length - 1].textContent ?? '';
    expect(last).toContain('7 Dec');
    expect(last).toContain('23:00');
    expect(last).toContain('96');
    expect(last).toContain('100%');
  });
});
