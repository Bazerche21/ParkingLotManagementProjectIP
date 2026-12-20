import { VehicleType } from '../lots/lot.models';
import { ParkingSession } from '../sessions/session.models';

export type StayTimes = Pick<ParkingSession, 'checkInAt' | 'checkOutAt' | 'vehicleType'>;

export interface AverageStay {
  /** How many finished stays the average is based on. */
  count: number;
  /** null when there are no finished stays for this type. */
  averageMinutes: number | null;
}

/**
 * The average stay per vehicle type, over finished sessions only: a car that is still
 * parked has no length of stay yet, and counting it up to "now" would make the average
 * change by itself every minute.
 */
export function averageStayByType(sessions: StayTimes[]): Record<VehicleType, AverageStay> {
  const totals: Record<VehicleType, { minutes: number; count: number }> = {
    REGULAR: { minutes: 0, count: 0 },
    HANDICAPPED: { minutes: 0, count: 0 },
    EV: { minutes: 0, count: 0 },
  };

  for (const session of sessions) {
    if (!session.checkOutAt) {
      continue;
    }
    const minutes = (new Date(session.checkOutAt).getTime() - new Date(session.checkInAt).getTime()) / 60000;
    if (Number.isNaN(minutes) || minutes < 0) {
      continue;
    }
    totals[session.vehicleType].minutes += minutes;
    totals[session.vehicleType].count += 1;
  }

  const result = {} as Record<VehicleType, AverageStay>;
  for (const type of Object.keys(totals) as VehicleType[]) {
    const { minutes, count } = totals[type];
    result[type] = { count, averageMinutes: count > 0 ? Math.round(minutes / count) : null };
  }
  return result;
}
