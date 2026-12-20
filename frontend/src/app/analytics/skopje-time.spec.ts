import { formatSkopjeClock, skopjeDayKey, toSkopjeTime } from './skopje-time';

describe('Skopje time', () => {
  it('is one hour ahead of UTC in winter', () => {
    const t = toSkopjeTime(new Date('2026-12-15T09:30:00Z'));

    expect(t.hour).toBe(10);
    expect(t.minute).toBe(30);
  });

  it('is two hours ahead of UTC in summer', () => {
    expect(toSkopjeTime(new Date('2026-07-15T09:30:00Z')).hour).toBe(11);
  });

  it('moves to the next day and weekday before UTC does', () => {
    // Tuesday 15 Dec, 23:30 UTC is already Wednesday 16 Dec, 00:30 in Skopje.
    const t = toSkopjeTime(new Date('2026-12-15T23:30:00Z'));

    expect(t.weekday).toBe(2);
    expect(t.day).toBe(16);
    expect(t.hour).toBe(0);
    expect(skopjeDayKey(new Date('2026-12-15T23:30:00Z'))).toBe('2026-12-16');
  });

  it('numbers the week from Monday', () => {
    expect(toSkopjeTime(new Date('2026-12-14T12:00:00Z')).weekday).toBe(0); // Monday
    expect(toSkopjeTime(new Date('2026-12-20T12:00:00Z')).weekday).toBe(6); // Sunday
  });

  it('follows the spring change: 02:00 jumps to 03:00 on 29 March 2026', () => {
    expect(toSkopjeTime(new Date('2026-03-29T00:59:00Z')).hour).toBe(1);
    expect(toSkopjeTime(new Date('2026-03-29T01:00:00Z')).hour).toBe(3);
  });

  it('follows the autumn change: 02:00–03:00 happens twice on 25 October 2026', () => {
    expect(toSkopjeTime(new Date('2026-10-25T00:30:00Z')).hour).toBe(2);
    expect(toSkopjeTime(new Date('2026-10-25T01:30:00Z')).hour).toBe(2);
  });

  it('writes a moment as a Skopje clock time', () => {
    expect(formatSkopjeClock(new Date('2026-12-15T17:05:00Z'))).toBe('18:05');
    expect(formatSkopjeClock(new Date('2026-07-15T17:05:00Z'))).toBe('19:05');
  });
});
