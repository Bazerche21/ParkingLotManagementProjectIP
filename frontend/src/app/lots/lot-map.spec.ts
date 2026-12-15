import { Lot, Occupancy } from './lot.models';
import { NOVO_LISICE_1_ROWS, buildRow, countSpaces, fillSpaces, MapRow, rowsForLot } from './lot-map';

const novoLisice: Lot = { id: 1, name: 'Parking Novo Lisice 1', regularCapacity: 90, handicappedCapacity: 4, evCapacity: 2 };

function occupancy(regular: number, handicapped = 0, ev = 0): Occupancy {
  return { REGULAR: regular, HANDICAPPED: handicapped, EV: ev };
}

function occupiedIds(rows: MapRow[], counts: Occupancy): string[] {
  return fillSpaces(rows, counts)
    .filter((space) => space.occupied)
    .map((space) => space.id);
}

describe('lot map', () => {
  describe('buildRow', () => {
    it('puts special spaces at positions counted from either end', () => {
      const row = buildRow('straight', 5, { 0: 'HANDICAPPED', [-1]: 'EV' });

      expect(row.spaces).toEqual(['HANDICAPPED', 'REGULAR', 'REGULAR', 'REGULAR', 'EV']);
    });
  });

  describe('Novo Lisice 1 layout', () => {
    it('has exactly the 96 spaces of the real lot', () => {
      expect(countSpaces(NOVO_LISICE_1_ROWS)).toEqual(occupancy(90, 4, 2));
    });

    it('has a handicapped pair at each end of the top row', () => {
      const top = NOVO_LISICE_1_ROWS[0].spaces;

      expect(top.slice(0, 2)).toEqual(['HANDICAPPED', 'HANDICAPPED']);
      expect(top.slice(-2)).toEqual(['HANDICAPPED', 'HANDICAPPED']);
    });
  });

  describe('rowsForLot', () => {
    it('uses the real layout for a lot with the capacities of Novo Lisice 1', () => {
      expect(rowsForLot(novoLisice)).toBe(NOVO_LISICE_1_ROWS);
    });

    it('builds a simple layout with the same capacities for any other lot', () => {
      const other: Lot = { id: 7, name: 'Test lot', regularCapacity: 11, handicappedCapacity: 2, evCapacity: 1 };

      const rows = rowsForLot(other);

      expect(countSpaces(rows)).toEqual(occupancy(11, 2, 1));
      expect(rows.length).toBe(2);
    });

    it('treats a missing capacity as no spaces', () => {
      const other: Lot = { id: 8, name: 'Small lot', regularCapacity: 3, handicappedCapacity: null, evCapacity: null };

      expect(countSpaces(rowsForLot(other))).toEqual(occupancy(3));
    });

    it('draws no rows for a lot without spaces', () => {
      const empty: Lot = { id: 9, name: 'Empty', regularCapacity: 0, handicappedCapacity: 0, evCapacity: 0 };

      expect(rowsForLot(empty)).toEqual([]);
    });
  });

  describe('fillSpaces', () => {
    it('marks exactly as many spaces occupied as the counts say, per type', () => {
      const spaces = fillSpaces(NOVO_LISICE_1_ROWS, occupancy(60, 3, 1));

      const occupied = (type: string) => spaces.filter((s) => s.type === type && s.occupied).length;
      expect(occupied('REGULAR')).toBe(60);
      expect(occupied('HANDICAPPED')).toBe(3);
      expect(occupied('EV')).toBe(1);
    });

    it('fills from both entrances, so the end spaces go first and the middle last', () => {
      const row: MapRow[] = [buildRow('straight', 6)];

      expect(occupiedIds(row, occupancy(2))).toEqual(['0-0', '0-5']);
      expect(occupiedIds(row, occupancy(4))).toEqual(['0-0', '0-1', '0-4', '0-5']);
    });

    it('fills the handicapped space next to the left entrance first', () => {
      expect(occupiedIds(NOVO_LISICE_1_ROWS, occupancy(0, 1))).toEqual(['0-0']);
    });

    it('fills nothing for an empty lot', () => {
      expect(occupiedIds(NOVO_LISICE_1_ROWS, occupancy(0))).toEqual([]);
    });

    it('fills every space when the lot is full', () => {
      const spaces = fillSpaces(NOVO_LISICE_1_ROWS, occupancy(90, 4, 2));

      expect(spaces.every((space) => space.occupied)).toBeTrue();
    });

    it('does not break on counts above the capacity or below zero', () => {
      const spaces = fillSpaces(NOVO_LISICE_1_ROWS, occupancy(500, -3, 2));

      expect(spaces.filter((s) => s.type === 'REGULAR').every((s) => s.occupied)).toBeTrue();
      expect(spaces.filter((s) => s.type === 'HANDICAPPED').some((s) => s.occupied)).toBeFalse();
    });

    it('gives every space a unique id', () => {
      const ids = fillSpaces(NOVO_LISICE_1_ROWS, occupancy(0)).map((s) => s.id);

      expect(new Set(ids).size).toBe(96);
    });
  });
});
