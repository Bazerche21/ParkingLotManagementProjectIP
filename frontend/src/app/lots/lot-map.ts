import { Lot, Occupancy, VehicleType } from './lot.models';

/**
 * How the spaces of one row sit next to the driving lane:
 * 'straight' spaces point at the lane, 'along-lane' spaces lie parallel to it.
 */
export type SpaceOrientation = 'straight' | 'along-lane';

/** One row of spaces, from the left end of the lot to the right end. */
export interface MapRow {
  orientation: SpaceOrientation;
  spaces: VehicleType[];
}

/** One space as the map draws it. */
export interface MapSpace {
  id: string;
  row: number;
  index: number;
  type: VehicleType;
  occupied: boolean;
}

/**
 * Builds a row of `count` regular spaces, with some positions set to another type.
 * A negative position counts from the right end: -1 is the last space.
 */
export function buildRow(
  orientation: SpaceOrientation,
  count: number,
  special: Record<number, VehicleType> = {},
): MapRow {
  const spaces: VehicleType[] = Array.from({ length: count }, () => 'REGULAR');
  for (const [key, type] of Object.entries(special)) {
    const position = Number(key);
    spaces[position < 0 ? count + position : position] = type;
  }
  return { orientation, spaces };
}

/**
 * Parking Novo Lisice 1 as it really is: straight spaces on both edges, two rows lying
 * along the lanes in the middle, two handicapped spaces at each end of the top row
 * (one next to each entrance) and the two EV spaces together in the bottom row.
 * The split between the rows is drawn to look right, not counted space by space.
 */
export const NOVO_LISICE_1_ROWS: MapRow[] = [
  buildRow('straight', 28, { 0: 'HANDICAPPED', 1: 'HANDICAPPED', [-2]: 'HANDICAPPED', [-1]: 'HANDICAPPED' }),
  buildRow('along-lane', 20),
  buildRow('along-lane', 20),
  buildRow('straight', 28, { 13: 'EV', 14: 'EV' }),
];

/** How many spaces of each type a set of rows has. */
export function countSpaces(rows: MapRow[]): Occupancy {
  const counts: Occupancy = { REGULAR: 0, HANDICAPPED: 0, EV: 0 };
  for (const row of rows) {
    for (const type of row.spaces) {
      counts[type] += 1;
    }
  }
  return counts;
}

/**
 * The rows to draw for a lot. If the lot has exactly the capacities of Novo Lisice 1, it
 * gets the real layout; any other lot gets two simple rows built from its capacities,
 * so a lot a manager adds later still has a map.
 */
export function rowsForLot(lot: Lot): MapRow[] {
  const capacity: Occupancy = {
    REGULAR: lot.regularCapacity ?? 0,
    HANDICAPPED: lot.handicappedCapacity ?? 0,
    EV: lot.evCapacity ?? 0,
  };
  const novoLisice = countSpaces(NOVO_LISICE_1_ROWS);
  if (
    capacity.REGULAR === novoLisice.REGULAR &&
    capacity.HANDICAPPED === novoLisice.HANDICAPPED &&
    capacity.EV === novoLisice.EV
  ) {
    return NOVO_LISICE_1_ROWS;
  }

  // Simple layout: handicapped spaces start the top row, EV spaces start the bottom row,
  // and the regular spaces are split so both rows end up about the same length.
  const total = capacity.REGULAR + capacity.HANDICAPPED + capacity.EV;
  const topLength = Math.ceil(total / 2);
  const topRegular = Math.max(topLength - capacity.HANDICAPPED, 0);
  const top: VehicleType[] = [
    ...Array<VehicleType>(capacity.HANDICAPPED).fill('HANDICAPPED'),
    ...Array<VehicleType>(Math.min(topRegular, capacity.REGULAR)).fill('REGULAR'),
  ];
  const bottom: VehicleType[] = [
    ...Array<VehicleType>(capacity.EV).fill('EV'),
    ...Array<VehicleType>(capacity.REGULAR - Math.min(topRegular, capacity.REGULAR)).fill('REGULAR'),
  ];
  return [top, bottom]
    .filter((spaces) => spaces.length > 0)
    .map((spaces) => ({ orientation: 'straight' as const, spaces }));
}

/**
 * How far a space is from the nearest entrance. The entrances are at the left and right
 * ends, so a space at either end gets 0 and a space in the middle of a row gets 0.5.
 * Positions are taken as a share of the row's length because the rows are not equally long.
 */
function distanceFromEntrance(index: number, rowLength: number): number {
  // Measured from the middle of the space; written this way so both ends give exactly equal numbers.
  return Math.min(index + 0.5, rowLength - index - 0.5) / rowLength;
}

/**
 * Marks which spaces to draw as occupied. The backend only knows HOW MANY cars of each
 * type are parked, not where, so for every type the spaces closest to an entrance are
 * filled first, the way drivers really park. The map shows the count, not real positions.
 * Counts below 0 are treated as 0, and counts above the number of spaces fill every space.
 */
export function fillSpaces(rows: MapRow[], occupancy: Occupancy): MapSpace[] {
  const spaces: (MapSpace & { distance: number })[] = rows.flatMap((row, rowNumber) =>
    row.spaces.map((type, index) => ({
      id: `${rowNumber}-${index}`,
      row: rowNumber,
      index,
      type,
      occupied: false,
      distance: distanceFromEntrance(index, row.spaces.length),
    })),
  );

  for (const type of ['REGULAR', 'HANDICAPPED', 'EV'] as const) {
    const closestFirst = spaces
      .filter((space) => space.type === type)
      .sort((a, b) => a.distance - b.distance || a.row - b.row || a.index - b.index);
    const toFill = Math.max(occupancy[type] ?? 0, 0);
    closestFirst.slice(0, toFill).forEach((space) => (space.occupied = true));
  }

  return spaces.map(({ distance, ...space }) => space);
}
