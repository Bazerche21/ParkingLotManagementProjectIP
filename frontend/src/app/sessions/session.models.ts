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
