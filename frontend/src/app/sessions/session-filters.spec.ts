import {
  endOfDayText,
  filtersFromParams,
  filtersToParams,
  hasNoFilters,
  NO_FILTERS,
  SessionFilters,
  startOfDayText,
} from './session-filters';

describe('session filters', () => {
  describe('filtersFromParams', () => {
    it('reads every filter from the URL', () => {
      const filters = filtersFromParams({
        lot: '1',
        plate: ' SK 12 ',
        type: 'EV',
        status: 'CLOSED',
        from: '2026-12-01',
        to: '2026-12-15',
        page: '3',
      });

      expect(filters).toEqual({
        lot: 1,
        plate: 'SK 12',
        type: 'EV',
        status: 'CLOSED',
        from: '2026-12-01',
        to: '2026-12-15',
        page: 3,
      });
    });

    it('gives no filters and page 1 for an empty URL', () => {
      expect(filtersFromParams({})).toEqual(NO_FILTERS);
    });

    it('ignores values that are not valid, instead of failing', () => {
      const filters = filtersFromParams({
        lot: 'abc',
        type: 'TRUCK',
        status: 'PARKED',
        from: '15.12.2026',
        to: '2026-13-45x',
        page: '-2',
      });

      expect(filters).toEqual(NO_FILTERS);
    });

    it('does not accept days that do not exist', () => {
      expect(filtersFromParams({ from: '2026-02-30', to: '2026-13-01' })).toEqual(NO_FILTERS);
    });

    it('does not accept page 0 or a page with decimals', () => {
      expect(filtersFromParams({ page: '0' }).page).toBe(1);
      expect(filtersFromParams({ page: '2.5' }).page).toBe(1);
    });
  });

  describe('filtersToParams', () => {
    it('leaves out empty filters and page 1', () => {
      expect(filtersToParams(NO_FILTERS)).toEqual({});
    });

    it('writes the filters that are set', () => {
      const filters: SessionFilters = { ...NO_FILTERS, lot: 1, plate: ' sk ', status: 'ACTIVE', page: 2 };

      expect(filtersToParams(filters)).toEqual({ lot: 1, plate: 'sk', status: 'ACTIVE', page: 2 });
    });

    it('gives back the same filters when read again', () => {
      const filters: SessionFilters = {
        lot: 4,
        plate: 'SK 1',
        type: 'HANDICAPPED',
        status: 'ACTIVE',
        from: '2026-12-01',
        to: '2026-12-02',
        page: 5,
      };

      const asStrings = Object.fromEntries(
        Object.entries(filtersToParams(filters)).map(([key, value]) => [key, String(value)]),
      );
      expect(filtersFromParams(asStrings)).toEqual(filters);
    });
  });

  it('knows when nothing is filtered, whatever the page', () => {
    expect(hasNoFilters({ ...NO_FILTERS, page: 4 })).toBeTrue();
    expect(hasNoFilters({ ...NO_FILTERS, plate: 'SK' })).toBeFalse();
  });

  it('turns a day into its first and last moment in local time', () => {
    expect(startOfDayText('2026-12-15')).toEqual(new Date(2026, 11, 15, 0, 0, 0, 0));
    expect(endOfDayText('2026-12-15')).toEqual(new Date(2026, 11, 15, 23, 59, 59, 999));
  });
});
