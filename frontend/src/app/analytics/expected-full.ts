import { ParkingSession } from '../sessions/session.models';
import { skopjeDayKey, toSkopjeTime, Weekday } from './skopje-time';

export type ForecastSession = Pick<ParkingSession, 'checkInAt' | 'checkOutAt'>;

/** The four honest answers to "when will the lot be full today?". */
export type FullForecast =
  | { kind: 'full-now' }
  | { kind: 'fills-at'; at: Date }
  | { kind: 'not-today' }
  | { kind: 'not-enough-data' };

export interface ForecastInput {
  /** Past and current sessions of ONE lot. */
  sessions: ForecastSession[];
  /** All spaces of that lot. */
  capacity: number;
  /** Cars parked in that lot right now. */
  occupiedNow: number;
  now: Date;
}

/**
 * Typical cars in and out per weekday and Skopje hour, averaged over the past days of that weekday.
 * netPerHour[weekday][hour] = average arrivals − average departures.
 */
export interface TypicalFlow {
  netPerHour: number[][];
  /** How many past days of each weekday the averages are based on. */
  daysSeen: number[];
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Builds the typical flow from COMPLETED Skopje days only, so today's half-finished day does not
 * pull the averages down. A weekday counts as seen on every such day from the first check-in on,
 * including quiet days with no cars: a Monday with nobody is still a Monday.
 */
export function typicalFlow(sessions: ForecastSession[], now: Date): TypicalFlow {
  const arrivals = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  const departures = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  const today = skopjeDayKey(now);
  let firstDay: string | null = null;

  for (const session of sessions) {
    const checkIn = new Date(session.checkInAt);
    if (Number.isNaN(checkIn.getTime())) {
      continue;
    }
    const inDay = skopjeDayKey(checkIn);
    if (firstDay === null || inDay < firstDay) {
      firstDay = inDay;
    }
    if (inDay < today) {
      const t = toSkopjeTime(checkIn);
      arrivals[t.weekday][t.hour] += 1;
    }
    if (session.checkOutAt) {
      const checkOut = new Date(session.checkOutAt);
      if (!Number.isNaN(checkOut.getTime()) && skopjeDayKey(checkOut) < today) {
        const t = toSkopjeTime(checkOut);
        departures[t.weekday][t.hour] += 1;
      }
    }
  }

  const daysSeen = Array<number>(7).fill(0);
  if (firstDay !== null) {
    for (const weekday of daysBetween(firstDay, today)) {
      daysSeen[weekday] += 1;
    }
  }

  const netPerHour = arrivals.map((hours, weekday) =>
    hours.map((arrived, hour) =>
      daysSeen[weekday] > 0 ? (arrived - departures[weekday][hour]) / daysSeen[weekday] : 0,
    ),
  );
  return { netPerHour, daysSeen };
}

/**
 * When is the lot expected to be full today? Starting from the cars parked now, it adds the
 * typical change of each remaining Skopje hour of today (only the part of the current hour that
 * is left) and reports the moment the count reaches the capacity, assuming cars come and go
 * evenly within an hour. It is an estimate from past days, not a promise, and "not today" is a
 * normal answer: most days a lot never fills.
 */
export function expectedFullAt({ sessions, capacity, occupiedNow, now }: ForecastInput): FullForecast {
  if (capacity > 0 && occupiedNow >= capacity) {
    return { kind: 'full-now' };
  }
  const flow = typicalFlow(sessions, now);
  const todayWeekday: Weekday = toSkopjeTime(now).weekday;
  if (capacity <= 0 || flow.daysSeen[todayWeekday] === 0) {
    return { kind: 'not-enough-data' };
  }

  const today = skopjeDayKey(now);
  let cars = occupiedNow;
  let from = now.getTime();
  // Each step is the rest of one Skopje hour: up to the next whole UTC hour, which is also the next Skopje hour.
  while (skopjeDayKey(new Date(from)) === today) {
    const hourEnd = (Math.floor(from / HOUR_MS) + 1) * HOUR_MS;
    const local = toSkopjeTime(new Date(from));
    const perMs = flow.netPerHour[local.weekday][local.hour] / HOUR_MS;
    const change = perMs * (hourEnd - from);
    if (perMs > 0 && cars + change >= capacity) {
      return { kind: 'fills-at', at: new Date(from + (capacity - cars) / perMs) };
    }
    cars = Math.max(0, cars + change);
    from = hourEnd;
  }
  return { kind: 'not-today' };
}

/** The weekday of every Skopje day from `firstDay` up to, but not including, `untilDay` (both "YYYY-MM-DD"). */
function daysBetween(firstDay: string, untilDay: string): Weekday[] {
  const weekdays: Weekday[] = [];
  const end = utcMidnight(untilDay);
  for (let day = utcMidnight(firstDay); day < end; day += DAY_MS) {
    // A calendar date has the same weekday everywhere; getUTCDay counts from Sunday = 0.
    weekdays.push(((new Date(day).getUTCDay() + 6) % 7) as Weekday);
  }
  return weekdays;
}

function utcMidnight(dayKey: string): number {
  const [year, month, day] = dayKey.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}
