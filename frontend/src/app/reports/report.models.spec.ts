import { addDays, DailyRevenue, lastDays, shortDay, summarize } from './report.models';

function day(date: string, revenue: number, sessions: number): DailyRevenue {
  return { date, revenue, sessions };
}

describe('report helpers', () => {
  it('moves a day forward and back, across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts calendar days over the daylight-saving change', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });

  it('gives the last days up to today in Skopje, not in UTC', () => {
    // 23:30 UTC on 22 Dec is already 23 Dec in Skopje.
    expect(lastDays(7, new Date('2026-12-22T23:30:00Z'))).toEqual({ from: '2026-12-17', to: '2026-12-23' });
  });

  it('adds up the days and finds the best one', () => {
    const summary = summarize([day('2026-12-21', 4, 2), day('2026-12-22', 0, 0), day('2026-12-23', 6.5, 3)]);

    expect(summary.total).toBe(10.5);
    expect(summary.sessions).toBe(5);
    expect(summary.averagePerDay).toBe(3.5);
    expect(summary.bestDay?.date).toBe('2026-12-23');
  });

  it('has no best day when nothing was earned', () => {
    const summary = summarize([day('2026-12-21', 0, 0)]);

    expect(summary.bestDay).toBeNull();
    expect(summary.total).toBe(0);
  });

  it('accepts amounts the API sends as text', () => {
    expect(summarize([{ date: '2026-12-21', revenue: '2.50' as unknown as number, sessions: 1 }]).total).toBe(2.5);
  });

  it('writes a day short for the chart', () => {
    expect(shortDay('2026-12-15')).toBe('15 Dec');
  });
});
