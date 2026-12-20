import { expectedFullAt, ForecastSession, typicalFlow } from './expected-full';

/**
 * The past in these tests: Mondays 7 and 14 December 2026. "Now" is Monday 21 December.
 * Skopje is UTC+1 in December, so 18:00 in Skopje is 17:00Z.
 */

/** `count` cars arriving at the given UTC time, still parked. */
function arrivals(count: number, at: string): ForecastSession[] {
  return Array.from({ length: count }, () => ({ checkInAt: at, checkOutAt: null }));
}

/** `count` cars that arrive and leave at the given UTC times. */
function visits(count: number, inAt: string, outAt: string): ForecastSession[] {
  return Array.from({ length: count }, () => ({ checkInAt: inAt, checkOutAt: outAt }));
}

/** Two past Mondays with `perMonday` cars arriving between 18:00 and 19:00 Skopje time. */
function busyMondayEvenings(perMonday: number): ForecastSession[] {
  return [...arrivals(perMonday, '2026-12-07T17:10:00Z'), ...arrivals(perMonday, '2026-12-14T17:10:00Z')];
}

describe('expectedFullAt', () => {
  it('says the lot is full now when no space is left', () => {
    const forecast = expectedFullAt({ sessions: [], capacity: 96, occupiedNow: 96, now: new Date('2026-12-21T16:00:00Z') });

    expect(forecast).toEqual({ kind: 'full-now' });
  });

  it('says there is not enough data when this weekday has never happened before', () => {
    const forecast = expectedFullAt({ sessions: [], capacity: 96, occupiedNow: 10, now: new Date('2026-12-21T16:00:00Z') });

    expect(forecast).toEqual({ kind: 'not-enough-data' });
  });

  it('expects the lot to fill when the typical arrivals reach the capacity', () => {
    // 10 cars arrive every Monday between 18:00 and 19:00; at 17:00 there are 10 of 20 spaces taken.
    const forecast = expectedFullAt({
      sessions: busyMondayEvenings(10),
      capacity: 20,
      occupiedNow: 10,
      now: new Date('2026-12-21T16:00:00Z'), // Monday 17:00 in Skopje
    });

    expect(forecast).toEqual({ kind: 'fills-at', at: new Date('2026-12-21T18:00:00Z') }); // 19:00 in Skopje
  });

  it('works out a moment inside the hour, assuming cars arrive evenly', () => {
    // 20 cars an hour and 10 spaces left at 18:00: full after half an hour.
    const forecast = expectedFullAt({
      sessions: busyMondayEvenings(20),
      capacity: 20,
      occupiedNow: 10,
      now: new Date('2026-12-21T16:00:00Z'),
    });

    expect(forecast).toEqual({ kind: 'fills-at', at: new Date('2026-12-21T17:30:00Z') }); // 18:30 in Skopje
  });

  it('only uses the part of the current hour that is left', () => {
    // At 18:30, 20 cars an hour and 5 spaces left: full 15 minutes later.
    const forecast = expectedFullAt({
      sessions: busyMondayEvenings(20),
      capacity: 20,
      occupiedNow: 15,
      now: new Date('2026-12-21T17:30:00Z'),
    });

    expect(forecast).toEqual({ kind: 'fills-at', at: new Date('2026-12-21T17:45:00Z') }); // 18:45 in Skopje
  });

  it('says "not today" when cars leave as fast as they arrive', () => {
    const sessions = [
      ...visits(10, '2026-12-07T17:10:00Z', '2026-12-07T17:50:00Z'),
      ...visits(10, '2026-12-14T17:10:00Z', '2026-12-14T17:50:00Z'),
    ];

    const forecast = expectedFullAt({ sessions, capacity: 20, occupiedNow: 10, now: new Date('2026-12-21T16:00:00Z') });

    expect(forecast).toEqual({ kind: 'not-today' });
  });

  it('stops at midnight: a busy night after midnight belongs to tomorrow', () => {
    // On past Tuesdays 30 cars arrived at 01:00; it is Monday 22:00 now.
    const sessions = [...arrivals(30, '2026-12-08T00:10:00Z'), ...arrivals(30, '2026-12-15T00:10:00Z')];

    const forecast = expectedFullAt({ sessions, capacity: 20, occupiedNow: 10, now: new Date('2026-12-21T21:00:00Z') });

    expect(forecast).toEqual({ kind: 'not-today' });
  });

  it('does not learn from today, which is not over yet', () => {
    // Only today's cars exist, so there is no past Monday to learn from.
    const forecast = expectedFullAt({
      sessions: arrivals(50, '2026-12-21T08:00:00Z'),
      capacity: 20,
      occupiedNow: 10,
      now: new Date('2026-12-21T16:00:00Z'),
    });

    expect(forecast).toEqual({ kind: 'not-enough-data' });
  });

  it('counts quiet days too, so one busy Monday is averaged over every Monday since', () => {
    // 20 cars on 7 Dec, nobody on 14 Dec: the typical Monday evening is 10 cars, not 20.
    const forecast = expectedFullAt({
      sessions: arrivals(20, '2026-12-07T17:10:00Z'),
      capacity: 20,
      occupiedNow: 10,
      now: new Date('2026-12-21T16:00:00Z'),
    });

    expect(forecast).toEqual({ kind: 'fills-at', at: new Date('2026-12-21T18:00:00Z') });
  });

  it('gives no estimate for a lot without spaces', () => {
    const forecast = expectedFullAt({ sessions: busyMondayEvenings(10), capacity: 0, occupiedNow: 0, now: new Date('2026-12-21T16:00:00Z') });

    expect(forecast).toEqual({ kind: 'not-enough-data' });
  });
});

describe('typicalFlow', () => {
  it('files arrivals and departures under their Skopje weekday and hour', () => {
    // Sunday 13 Dec, 23:30 UTC is Monday 14 Dec, 00:30 in Skopje; the car leaves at 02:15 Skopje time.
    const flow = typicalFlow(
      [{ checkInAt: '2026-12-13T23:30:00Z', checkOutAt: '2026-12-14T01:15:00Z' }],
      new Date('2026-12-21T12:00:00Z'),
    );

    expect(flow.netPerHour[0][0]).toBe(1); // +1 on Monday at 00
    expect(flow.netPerHour[0][2]).toBe(-1); // −1 on Monday at 02
    expect(flow.netPerHour[6][23]).toBe(0); // nothing on Sunday at 23 (the UTC hour)
  });

  it('counts how many days of each weekday it has seen, without today', () => {
    // From Monday 7 Dec to Sunday 20 Dec: two of every weekday.
    const flow = typicalFlow(arrivals(1, '2026-12-07T08:00:00Z'), new Date('2026-12-21T12:00:00Z'));

    expect(flow.daysSeen).toEqual([2, 2, 2, 2, 2, 2, 2]);
  });
});
