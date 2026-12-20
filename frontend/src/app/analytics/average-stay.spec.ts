import { averageStayByType, StayTimes } from './average-stay';

function stay(type: StayTimes['vehicleType'], checkInAt: string, checkOutAt: string | null): StayTimes {
  return { vehicleType: type, checkInAt, checkOutAt };
}

describe('averageStayByType', () => {
  it('averages the finished stays of each type', () => {
    const result = averageStayByType([
      stay('REGULAR', '2026-12-14T09:00:00Z', '2026-12-14T10:00:00Z'), // 60 min
      stay('REGULAR', '2026-12-14T09:00:00Z', '2026-12-14T12:00:00Z'), // 180 min
      stay('EV', '2026-12-14T09:00:00Z', '2026-12-14T09:45:00Z'), // 45 min
    ]);

    expect(result.REGULAR).toEqual({ count: 2, averageMinutes: 120 });
    expect(result.EV).toEqual({ count: 1, averageMinutes: 45 });
  });

  it('leaves out cars that are still parked', () => {
    const result = averageStayByType([
      stay('REGULAR', '2026-12-14T09:00:00Z', '2026-12-14T09:30:00Z'),
      stay('REGULAR', '2026-12-10T09:00:00Z', null),
    ]);

    expect(result.REGULAR).toEqual({ count: 1, averageMinutes: 30 });
  });

  it('includes stays across midnight and shorter than an hour', () => {
    const result = averageStayByType([
      stay('HANDICAPPED', '2026-12-14T22:30:00Z', '2026-12-15T01:30:00Z'), // 180 min, over midnight
      stay('HANDICAPPED', '2026-12-14T10:00:00Z', '2026-12-14T10:20:00Z'), // 20 min
    ]);

    expect(result.HANDICAPPED).toEqual({ count: 2, averageMinutes: 100 });
  });

  it('gives null, not 0, for a type with no finished stays', () => {
    const result = averageStayByType([stay('EV', '2026-12-14T09:00:00Z', null)]);

    expect(result.EV).toEqual({ count: 0, averageMinutes: null });
    expect(result.HANDICAPPED).toEqual({ count: 0, averageMinutes: null });
  });

  it('rounds to whole minutes', () => {
    const result = averageStayByType([
      stay('REGULAR', '2026-12-14T09:00:00Z', '2026-12-14T09:10:00Z'),
      stay('REGULAR', '2026-12-14T09:00:00Z', '2026-12-14T09:11:00Z'),
    ]);

    expect(result.REGULAR.averageMinutes).toBe(11); // 10.5 rounds up
  });
});
