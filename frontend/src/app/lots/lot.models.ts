/** A parking lot as GET /lots returns it. A capacity is null if none is set for that type. */
export interface Lot {
  id: number;
  name: string;
  regularCapacity: number | null;
  handicappedCapacity: number | null;
  evCapacity: number | null;
}

export function totalCapacity(lot: Lot): number {
  return (lot.regularCapacity ?? 0) + (lot.handicappedCapacity ?? 0) + (lot.evCapacity ?? 0);
}
