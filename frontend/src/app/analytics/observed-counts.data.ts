/**
 * My own counts at Parking Novo Lisice 1 (Asnom 174, Aerodrom), from my counting sheet
 * "Parking lot counting sheet", rows 13–42, copied exactly. I counted the occupied spaces by eye;
 * no licence plates were written down. The date and time are Skopje local time, as on my watch.
 *
 * These are observations, not sessions: they say how many spaces were taken at a moment, not which
 * cars came or went, so they are shown beside the session analytics and never mixed into them.
 */
export interface ObservedCount {
  /** YYYY-MM-DD, Skopje date. */
  date: string;
  /** HH:mm, Skopje time. */
  time: string;
  regular: number;
  handicapped: number;
  ev: number;
}

/** The lot these counts are from: they only fit a lot with exactly these spaces. */
export const COUNTED_LOT_CAPACITY = { regular: 90, handicapped: 4, ev: 2 };

export const OBSERVED_COUNTS: readonly ObservedCount[] = [
  { date: '2026-11-23', time: '08:45', regular: 38, handicapped: 3, ev: 1 },
  { date: '2026-11-23', time: '21:00', regular: 87, handicapped: 4, ev: 1 },
  { date: '2026-11-24', time: '08:50', regular: 45, handicapped: 4, ev: 0 },
  { date: '2026-11-24', time: '18:15', regular: 80, handicapped: 3, ev: 2 },
  { date: '2026-11-25', time: '08:55', regular: 33, handicapped: 2, ev: 0 },
  { date: '2026-11-25', time: '20:15', regular: 84, handicapped: 4, ev: 2 },
  { date: '2026-11-26', time: '09:10', regular: 40, handicapped: 2, ev: 0 },
  { date: '2026-11-26', time: '17:20', regular: 74, handicapped: 3, ev: 1 },
  { date: '2026-11-27', time: '10:10', regular: 30, handicapped: 4, ev: 2 },
  { date: '2026-11-27', time: '17:35', regular: 82, handicapped: 3, ev: 0 },
  { date: '2026-11-28', time: '10:45', regular: 65, handicapped: 4, ev: 1 },
  { date: '2026-11-28', time: '14:55', regular: 50, handicapped: 4, ev: 2 },
  { date: '2026-11-29', time: '11:00', regular: 65, handicapped: 2, ev: 0 },
  { date: '2026-11-29', time: '19:00', regular: 80, handicapped: 4, ev: 2 },
  { date: '2026-11-30', time: '08:50', regular: 28, handicapped: 1, ev: 1 },
  { date: '2026-11-30', time: '21:30', regular: 88, handicapped: 4, ev: 2 },
  { date: '2026-12-01', time: '08:30', regular: 55, handicapped: 3, ev: 2 },
  { date: '2026-12-01', time: '18:25', regular: 81, handicapped: 4, ev: 0 },
  { date: '2026-12-02', time: '08:50', regular: 43, handicapped: 2, ev: 1 },
  { date: '2026-12-02', time: '22:05', regular: 88, handicapped: 4, ev: 2 },
  { date: '2026-12-03', time: '08:45', regular: 48, handicapped: 3, ev: 1 },
  { date: '2026-12-03', time: '17:10', regular: 77, handicapped: 4, ev: 0 },
  { date: '2026-12-04', time: '10:30', regular: 34, handicapped: 2, ev: 2 },
  { date: '2026-12-04', time: '17:20', regular: 78, handicapped: 4, ev: 2 },
  { date: '2026-12-05', time: '10:20', regular: 65, handicapped: 3, ev: 1 },
  { date: '2026-12-05', time: '15:35', regular: 43, handicapped: 3, ev: 1 },
  { date: '2026-12-06', time: '12:00', regular: 58, handicapped: 2, ev: 0 },
  { date: '2026-12-06', time: '19:05', regular: 84, handicapped: 4, ev: 2 },
  { date: '2026-12-07', time: '08:55', regular: 47, handicapped: 3, ev: 0 },
  { date: '2026-12-07', time: '23:00', regular: 90, handicapped: 4, ev: 2 },
];
