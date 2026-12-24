import { skopjeDayKey } from '../analytics/skopje-time';

/** One Skopje calendar day of GET /reports/daily-revenue. */
export interface DailyRevenue {
  /** YYYY-MM-DD, a Skopje day. */
  date: string;
  revenue: number;
  /** How many cars were checked out and paid that day. */
  sessions: number;
}

export interface RevenueSummary {
  total: number;
  sessions: number;
  /** Over every day of the range, quiet days included. */
  averagePerDay: number;
  /** The day with the most revenue; null when nothing was earned. */
  bestDay: DailyRevenue | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** A "YYYY-MM-DD" day moved by a number of days (calendar days, so daylight saving does not matter). */
export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The last `count` Skopje days up to and including today, as the API's from and to. */
export function lastDays(count: number, now: Date): { from: string; to: string } {
  const to = skopjeDayKey(now);
  return { from: addDays(to, -(count - 1)), to };
}

/** Totals for the cards above the chart. */
export function summarize(days: readonly DailyRevenue[]): RevenueSummary {
  const total = round(days.reduce((sum, day) => sum + Number(day.revenue), 0));
  const sessions = days.reduce((sum, day) => sum + day.sessions, 0);
  const bestDay = days.reduce<DailyRevenue | null>(
    (best, day) => (Number(day.revenue) > 0 && (!best || Number(day.revenue) > Number(best.revenue)) ? day : best),
    null,
  );
  return { total, sessions, averagePerDay: days.length ? round(total / days.length) : 0, bestDay };
}

/** "2026-12-15" → "15 Dec", for chart labels. The date is read as a calendar day, not a moment. */
export function shortDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function round(amount: number): number {
  return Math.round(amount * 100) / 100;
}
