import { formatDuration, normalizePlate } from './session.models';

describe('normalizePlate', () => {
  it('uses capital letters and trims spaces at the ends', () => {
    expect(normalizePlate('  sk 1234 ab ')).toBe('SK 1234 AB');
  });

  it('keeps one space between the parts', () => {
    expect(normalizePlate('SK   1234\tAB')).toBe('SK 1234 AB');
  });

  it('leaves a plate without spaces as it is, in capitals', () => {
    expect(normalizePlate('sk1234ab')).toBe('SK1234AB');
  });
});

describe('formatDuration', () => {
  const start = new Date('2026-12-13T16:00:00Z');
  const after = (minutes: number) => new Date(start.getTime() + minutes * 60000);

  it('says less than a minute for a car that just arrived', () => {
    expect(formatDuration(start, after(0.5))).toBe('less than a minute');
  });

  it('counts minutes under an hour', () => {
    expect(formatDuration(start, after(45))).toBe('45 min');
  });

  it('counts hours and minutes, also past midnight', () => {
    expect(formatDuration(start, after(125))).toBe('2 h 05 min');
    expect(formatDuration(start, after(14 * 60))).toBe('14 h 00 min');
  });
});
