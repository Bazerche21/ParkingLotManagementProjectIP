import { Lot } from '../lots/lot.models';
import { countedTotal, isCountedLot, shareTaken, summarizeByPartOfDay } from './observed-counts';
import { OBSERVED_COUNTS, ObservedCount } from './observed-counts.data';

function count(time: string, regular: number, handicapped = 0, ev = 0): ObservedCount {
  return { date: '2026-11-23', time, regular, handicapped, ev };
}

describe('observed counts', () => {
  it('holds the 30 counts from the counting sheet, none above the capacity', () => {
    expect(OBSERVED_COUNTS.length).toBe(30);
    expect(OBSERVED_COUNTS.every((c) => c.regular <= 90 && c.handicapped <= 4 && c.ev <= 2)).toBeTrue();
    expect(countedTotal(OBSERVED_COUNTS[OBSERVED_COUNTS.length - 1])).toBe(96); // 7 Dec, 23:00: full
  });

  it('only belongs to a lot with exactly the counted spaces', () => {
    const counted: Lot = { id: 1, name: 'Any name', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };

    expect(isCountedLot(counted)).toBeTrue();
    expect(isCountedLot({ ...counted, regularCapacity: 50 })).toBeFalse();
    expect(isCountedLot({ ...counted, evCapacity: null })).toBeFalse();
  });

  it('gives the share of all 96 spaces a count found taken', () => {
    expect(shareTaken(count('08:00', 44, 3, 1))).toBe(0.5);
  });

  it('groups counts into morning, afternoon and evening', () => {
    const parts = summarizeByPartOfDay([
      count('08:45', 48), // 50%
      count('11:59', 24), // 25%
      count('12:00', 72), // 75%, afternoon starts at 12:00
      count('17:00', 96), // 100%, evening starts at 17:00
      count('23:00', 92), // about 96%
    ]);

    expect(parts.map((p) => p.counts)).toEqual([2, 1, 2]);
    expect(parts[0].average).toBeCloseTo(0.375);
    expect(parts[0].highest).toBe(0.5);
    expect(parts[2].nearlyFull).toBe(2);
  });

  it('gives null, not 0, for a part of the day without counts', () => {
    const [, afternoon] = summarizeByPartOfDay([count('08:00', 10)]);

    expect(afternoon).toEqual({ label: 'Afternoon (12:00–17:00)', counts: 0, average: null, highest: null, nearlyFull: 0 });
  });

  it('shows the real pattern: mornings half empty, evenings close to full', () => {
    const [morning, , evening] = summarizeByPartOfDay(OBSERVED_COUNTS);

    expect(morning.average!).toBeLessThan(0.6);
    expect(evening.average!).toBeGreaterThan(0.85);
  });
});
