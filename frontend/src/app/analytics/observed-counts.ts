import { Lot } from '../lots/lot.models';
import { COUNTED_LOT_CAPACITY, ObservedCount } from './observed-counts.data';

/** "Nearly full" from this share of all spaces on: one or two free spaces in a lot of 96. */
export const NEARLY_FULL = 0.95;

export interface PartOfDay {
  label: string;
  /** The counts made in this part of the day. */
  counts: number;
  /** Average share of spaces taken, 0–1; null when there were no counts. */
  average: number | null;
  /** The fullest count, 0–1; null when there were no counts. */
  highest: number | null;
  /** How many counts found the lot nearly full. */
  nearlyFull: number;
}

const PARTS = [
  { label: 'Morning (before 12:00)', from: 0, to: 12 },
  { label: 'Afternoon (12:00–17:00)', from: 12, to: 17 },
  { label: 'Evening (from 17:00)', from: 17, to: 24 },
];

/** True when the counts were made at this lot: they only make sense for a lot with exactly those spaces. */
export function isCountedLot(lot: Lot): boolean {
  return (
    lot.regularCapacity === COUNTED_LOT_CAPACITY.regular &&
    lot.handicappedCapacity === COUNTED_LOT_CAPACITY.handicapped &&
    lot.evCapacity === COUNTED_LOT_CAPACITY.ev
  );
}

export function countedTotal(count: ObservedCount): number {
  return count.regular + count.handicapped + count.ev;
}

/** The share of all spaces a count found taken, 0–1. */
export function shareTaken(count: ObservedCount): number {
  const capacity = COUNTED_LOT_CAPACITY.regular + COUNTED_LOT_CAPACITY.handicapped + COUNTED_LOT_CAPACITY.ev;
  return countedTotal(count) / capacity;
}

/** The counts grouped into morning, afternoon and evening, by the time on the count (Skopje time). */
export function summarizeByPartOfDay(counts: readonly ObservedCount[]): PartOfDay[] {
  return PARTS.map(({ label, from, to }) => {
    const shares = counts
      .filter((count) => {
        const hour = Number(count.time.slice(0, 2));
        return hour >= from && hour < to;
      })
      .map(shareTaken);
    return {
      label,
      counts: shares.length,
      average: shares.length ? shares.reduce((sum, share) => sum + share, 0) / shares.length : null,
      highest: shares.length ? Math.max(...shares) : null,
      nearlyFull: shares.filter((share) => share >= NEARLY_FULL).length,
    };
  });
}
