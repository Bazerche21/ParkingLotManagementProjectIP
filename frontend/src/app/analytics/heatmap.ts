import { ParkingSession } from '../sessions/session.models';
import { skopjeDayKey, toSkopjeTime } from './skopje-time';

/** What the analytics need from a session. */
export type SessionTimes = Pick<ParkingSession, 'checkInAt' | 'checkOutAt'>;

/**
 * cells[weekday][hour]: in how many session-hours a car was parked, Monday = 0, hours in Skopje time.
 * Summed over the whole period, so a busy Monday 18:00 across three weeks counts three times.
 */
export interface Heatmap {
  cells: number[][];
  /** The largest cell, to scale the colours; 0 when there is no data. */
  max: number;
}

const HOUR_MS = 60 * 60 * 1000;

/**
 * Counts every session in every Skopje-time hour it overlaps.
 *
 * - A car from 22:40 to 01:10 counts in 22, 23, 00 and 01, and the last two land on the next weekday.
 * - A car still parked (no check-out) counts up to `now`.
 * - A stay shorter than an hour still counts in the hour, or two hours, it touches.
 * - The end is exclusive: 10:00–11:00 counts only in 10.
 *
 * Skopje is a whole number of hours away from UTC, so every UTC hour is exactly one Skopje
 * hour; walking UTC hours and reading their Skopje clock handles the daylight-saving days too.
 * In autumn 02:00–03:00 happens twice; a car parked through both still counts there once.
 * In spring 02:00 does not exist, so nobody is counted at 02:00 that night.
 */
export function buildHeatmap(sessions: SessionTimes[], now: Date): Heatmap {
  const cells = Array.from({ length: 7 }, () => Array<number>(24).fill(0));

  for (const session of sessions) {
    const start = new Date(session.checkInAt).getTime();
    const end = session.checkOutAt ? new Date(session.checkOutAt).getTime() : now.getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
      continue;
    }
    const counted = new Set<string>();
    // From the start of the hour the car arrived in, one hour at a time, while the car is still there.
    // A check-out in the same minute as the check-in still counts once, in that hour.
    for (let hour = Math.floor(start / HOUR_MS) * HOUR_MS; hour < Math.max(end, start + 1); hour += HOUR_MS) {
      const moment = new Date(hour);
      const local = toSkopjeTime(moment);
      const key = `${skopjeDayKey(moment)} ${local.hour}`;
      if (!counted.has(key)) {
        counted.add(key);
        cells[local.weekday][local.hour] += 1;
      }
    }
  }

  return { cells, max: Math.max(0, ...cells.flat()) };
}
