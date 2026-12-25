/** A parking lot as GET /lots returns it. A capacity is null if none is set for that type. */
export interface Lot {
  id: number;
  name: string;
  regularCapacity: number | null;
  handicappedCapacity: number | null;
  evCapacity: number | null;
}

/** What POST /lots and PUT /lots/{id} take: a name and the spaces per vehicle type. */
export interface LotRequest {
  name: string;
  regularCapacity: number;
  handicappedCapacity: number;
  evCapacity: number;
}

export function totalCapacity(lot: Lot): number {
  return (lot.regularCapacity ?? 0) + (lot.handicappedCapacity ?? 0) + (lot.evCapacity ?? 0);
}

export type VehicleType = 'REGULAR' | 'HANDICAPPED' | 'EV';

/** Occupied spaces per vehicle type, as GET /lots/{id}/occupancy returns it. */
export type Occupancy = Record<VehicleType, number>;

/** The vehicle types in display order, with their label and where the lot keeps their capacity. */
export const VEHICLE_TYPES: { type: VehicleType; label: string; capacity: (lot: Lot) => number | null }[] = [
  { type: 'REGULAR', label: 'Regular', capacity: (lot) => lot.regularCapacity },
  { type: 'HANDICAPPED', label: 'Handicapped', capacity: (lot) => lot.handicappedCapacity },
  { type: 'EV', label: 'EV charging', capacity: (lot) => lot.evCapacity },
];
