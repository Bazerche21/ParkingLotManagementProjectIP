import { normalizePlate } from './session.models';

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
