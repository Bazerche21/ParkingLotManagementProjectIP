import { VehicleType } from '../lots/lot.models';

/** An hourly rate as GET /rates returns it. Rates are per vehicle type and hold for every lot. */
export interface Rate {
  id: number;
  vehicleType: VehicleType;
  hourlyRate: number;
}

/** What the backend charges per hour for a vehicle type that has no rate set. */
export const DEFAULT_HOURLY_RATE = 2;

/** The highest rate the rates page accepts, to catch a typo such as 2000 for 2.00. */
export const MAX_HOURLY_RATE = 1000;

export interface FeePreview {
  /** How long the car has stayed, in whole minutes. */
  minutes: number;
  /** The hours that are charged: every started hour, at least one. */
  hours: number;
  hourlyRate: number;
  fee: number;
  /** True when no rate is set for the type and the default is used. */
  usesDefaultRate: boolean;
}

/**
 * The hours charged for a stay, the same way the backend counts them (ParkingSessionService.calculateFee):
 * whole minutes, then every started hour counts, and a stay of any length is at least one hour.
 * 45 min → 1 h, 60 min → 1 h, 61 min → 2 h, 2 h 15 min → 3 h.
 */
export function billedHours(checkInAt: Date, checkOutAt: Date): number {
  const minutes = Math.max(0, Math.floor((checkOutAt.getTime() - checkInAt.getTime()) / 60000));
  return Math.max(1, Math.floor((minutes + 59) / 60));
}

/**
 * What a car would pay if it left at `checkOutAt`. Only a preview: the backend works out the fee
 * that is charged, at the moment of the check-out, so a preview made just before a new hour starts
 * can be one hour short. The page shows the backend's fee after the check-out.
 */
export function previewFee(type: VehicleType, checkInAt: Date, checkOutAt: Date, rates: readonly Rate[]): FeePreview {
  const rate = rates.find((r) => r.vehicleType === type);
  const hourlyRate = rate ? Number(rate.hourlyRate) : DEFAULT_HOURLY_RATE;
  const hours = billedHours(checkInAt, checkOutAt);
  return {
    minutes: Math.max(0, Math.floor((checkOutAt.getTime() - checkInAt.getTime()) / 60000)),
    hours,
    hourlyRate,
    fee: Math.round(hours * hourlyRate * 100) / 100,
    usesDefaultRate: !rate,
  };
}
