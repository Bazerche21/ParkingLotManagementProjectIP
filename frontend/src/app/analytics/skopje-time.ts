/**
 * Times in the lot's own time zone. The API sends UTC instants; an operator in Skopje
 * thinks in local time, and local time moves by an hour twice a year (last Sunday of
 * March and of October). The browser's Intl API knows those rules, so no library is needed.
 */
export const LOT_TIME_ZONE = 'Europe/Skopje';

/** Monday = 0 … Sunday = 6, the way a European week is read. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

/** A moment as a clock and calendar in Skopje would show it. */
export interface SkopjeTime {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  weekday: Weekday;
  /** 0–23 */
  hour: number;
  minute: number;
}

const WEEKDAYS: Record<string, Weekday> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

// Creating a formatter is slow, so there is one for the whole app.
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: LOT_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  hour: 'numeric',
  minute: 'numeric',
});

/** What a clock in Skopje shows at this moment. */
export function toSkopjeTime(moment: Date): SkopjeTime {
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(moment)) {
    parts[part.type] = part.value;
  }
  return {
    year: Number(parts['year']),
    month: Number(parts['month']),
    day: Number(parts['day']),
    weekday: WEEKDAYS[parts['weekday']],
    hour: Number(parts['hour']),
    minute: Number(parts['minute']),
  };
}

/** The Skopje calendar day of a moment, as "YYYY-MM-DD". */
export function skopjeDayKey(moment: Date): string {
  const t = toSkopjeTime(moment);
  return `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`;
}

const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: LOT_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** A moment as "HH:mm" on a clock in Skopje, whatever time zone the browser is in. */
export function formatSkopjeClock(moment: Date): string {
  return clockFormatter.format(moment);
}
