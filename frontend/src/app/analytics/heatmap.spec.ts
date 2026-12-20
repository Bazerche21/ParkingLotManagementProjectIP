import { buildHeatmap, SessionTimes } from './heatmap';

/** Monday = 0 … Sunday = 6. */
const MON = 0;
const TUE = 1;
const WED = 2;
const SUN = 6;

function stay(checkInAt: string, checkOutAt: string | null): SessionTimes {
  return { checkInAt, checkOutAt };
}

/** The [weekday, hour] cells that are not 0, with their counts. */
function filled(sessions: SessionTimes[], now = new Date('2026-12-31T00:00:00Z')): [number, number, number][] {
  const { cells } = buildHeatmap(sessions, now);
  const result: [number, number, number][] = [];
  cells.forEach((hours, day) => hours.forEach((count, hour) => count > 0 && result.push([day, hour, count])));
  return result;
}

describe('buildHeatmap', () => {
  it('counts a stay in every hour it overlaps', () => {
    // Monday 14 Dec, 10:20–12:40 Skopje time (UTC+1 in winter).
    expect(filled([stay('2026-12-14T09:20:00Z', '2026-12-14T11:40:00Z')])).toEqual([
      [MON, 10, 1],
      [MON, 11, 1],
      [MON, 12, 1],
    ]);
  });

  it('carries a stay over midnight into the next weekday', () => {
    // Monday 22:40 → Tuesday 01:10, Skopje time.
    expect(filled([stay('2026-12-14T21:40:00Z', '2026-12-15T00:10:00Z')])).toEqual([
      [MON, 22, 1],
      [MON, 23, 1],
      [TUE, 0, 1],
      [TUE, 1, 1],
    ]);
  });

  it('counts a car that is still parked up to now', () => {
    const now = new Date('2026-12-16T08:30:00Z'); // Wednesday 09:30 in Skopje
    expect(filled([stay('2026-12-16T06:15:00Z', null)], now)).toEqual([
      [WED, 7, 1],
      [WED, 8, 1],
      [WED, 9, 1],
    ]);
  });

  it('counts a stay shorter than an hour in the hour it is in', () => {
    expect(filled([stay('2026-12-14T09:10:00Z', '2026-12-14T09:35:00Z')])).toEqual([[MON, 10, 1]]);
  });

  it('counts a short stay across the turn of the hour in both hours', () => {
    expect(filled([stay('2026-12-14T09:50:00Z', '2026-12-14T10:05:00Z')])).toEqual([
      [MON, 10, 1],
      [MON, 11, 1],
    ]);
  });

  it('does not count the hour a stay ends exactly at', () => {
    expect(filled([stay('2026-12-14T09:00:00Z', '2026-12-14T10:00:00Z')])).toEqual([[MON, 10, 1]]);
  });

  it('counts a check-in and check-out in the same minute once', () => {
    expect(filled([stay('2026-12-14T09:20:00Z', '2026-12-14T09:20:00Z')])).toEqual([[MON, 10, 1]]);
  });

  it('groups by Skopje time, not UTC', () => {
    // 23:30 UTC on Monday is already Tuesday 00:30 in Skopje.
    expect(filled([stay('2026-12-14T23:30:00Z', '2026-12-14T23:45:00Z')])).toEqual([[TUE, 0, 1]]);
  });

  it('uses summer time in summer', () => {
    // 09:30 UTC in July is 11:30 in Skopje (UTC+2), a Wednesday.
    expect(filled([stay('2026-07-15T09:30:00Z', '2026-07-15T09:40:00Z')])).toEqual([[WED, 11, 1]]);
  });

  it('skips 02:00 on the night the clocks go forward', () => {
    // Sunday 29 March 2026: 01:30 → 03:30 Skopje time, which is only two real hours.
    expect(filled([stay('2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z')])).toEqual([
      [SUN, 1, 1],
      [SUN, 3, 1],
    ]);
  });

  it('counts a car once at 02:00 on the night 02:00–03:00 happens twice', () => {
    // Sunday 25 October 2026: 01:30 summer time → 02:30 winter time is three real hours.
    expect(filled([stay('2026-10-24T23:30:00Z', '2026-10-25T01:30:00Z')])).toEqual([
      [SUN, 1, 1],
      [SUN, 2, 1],
    ]);
  });

  it('adds up several cars in the same hour and reports the busiest cell', () => {
    const map = buildHeatmap(
      [
        stay('2026-12-14T09:00:00Z', '2026-12-14T09:30:00Z'),
        stay('2026-12-14T09:10:00Z', '2026-12-14T09:50:00Z'),
        stay('2026-12-21T09:05:00Z', '2026-12-21T09:15:00Z'), // the next Monday, same hour
      ],
      new Date('2026-12-31T00:00:00Z'),
    );

    expect(map.cells[MON][10]).toBe(3);
    expect(map.max).toBe(3);
  });

  it('gives an empty map with max 0 when there are no sessions', () => {
    const map = buildHeatmap([], new Date());

    expect(map.cells.length).toBe(7);
    expect(map.cells.every((hours) => hours.length === 24 && hours.every((count) => count === 0))).toBeTrue();
    expect(map.max).toBe(0);
  });

  it('skips a session whose check-out is before its check-in', () => {
    expect(filled([stay('2026-12-14T10:00:00Z', '2026-12-14T09:00:00Z')])).toEqual([]);
  });
});
