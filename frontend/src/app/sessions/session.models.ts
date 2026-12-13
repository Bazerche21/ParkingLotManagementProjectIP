import { VehicleType } from '../lots/lot.models';

export type SessionStatus = 'ACTIVE' | 'CLOSED';

/** A parking session as the API returns it. Dates are ISO date-times; totalFee is null until check-out. */
export interface ParkingSession {
  id: number;
  lotId: number;
  lotName: string;
  vehicleType: VehicleType;
  licensePlate: string;
  checkInAt: string;
  checkOutAt: string | null;
  totalFee: number | null;
  status: SessionStatus;
}

/** What POST /lots/{id}/check-in expects. */
export interface CheckInRequest {
  licensePlate: string;
  vehicleType: VehicleType;
  checkInAt: string;
}

/**
 * Writes a licence plate the same way every time: no spaces at the ends, one space between
 * parts and capital letters, so "sk 1234  ab" and "SK 1234 AB" are the same car.
 */
export function normalizePlate(plate: string): string {
  return plate.trim().replace(/\s+/g, ' ').toUpperCase();
}

/** What PATCH /sessions/{id}/check-out expects. */
export interface CheckOutRequest {
  checkOutAt: string;
}

/** How long a car has been parked, for example "45 min" or "2 h 05 min". */
export function formatDuration(from: Date, to: Date): string {
  const minutes = Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60000));
  if (minutes < 1) {
    return 'less than a minute';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, '0');
  return `${hours} h ${rest} min`;
}
