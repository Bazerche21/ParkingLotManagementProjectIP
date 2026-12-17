import { Params } from '@angular/router';
import { VehicleType } from '../lots/lot.models';
import { SessionStatus } from './session.models';

/**
 * The filters of the sessions page. They live in the URL (for example
 * /sessions?lot=1&status=ACTIVE&page=2), so a filtered view survives a refresh and can be shared.
 * Dates are whole days written as YYYY-MM-DD; empty text means "no filter".
 */
export interface SessionFilters {
  lot: number | null;
  plate: string;
  type: VehicleType | null;
  status: SessionStatus | null;
  from: string;
  to: string;
  /** Counted from 1, as people say it. The API counts from 0. */
  page: number;
}

export const NO_FILTERS: SessionFilters = {
  lot: null,
  plate: '',
  type: null,
  status: null,
  from: '',
  to: '',
  page: 1,
};

const TYPES: VehicleType[] = ['REGULAR', 'HANDICAPPED', 'EV'];
const STATUSES: SessionStatus[] = ['ACTIVE', 'CLOSED'];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Reads the filters from the URL's query parameters. Anything missing or invalid
 * (a typed-in "page=abc" or "status=PARKED") falls back to "no filter", so a broken
 * link still opens the page instead of an error.
 */
export function filtersFromParams(params: Params): SessionFilters {
  const lot = Number(params['lot']);
  const page = Number(params['page']);
  const type = params['type'];
  const status = params['status'];
  return {
    lot: Number.isInteger(lot) && lot > 0 ? lot : null,
    plate: typeof params['plate'] === 'string' ? params['plate'].trim() : '',
    type: TYPES.includes(type) ? type : null,
    status: STATUSES.includes(status) ? status : null,
    from: isDay(params['from']) ? params['from'] : '',
    to: isDay(params['to']) ? params['to'] : '',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The query parameters for a set of filters. Empty filters and page 1 are left out to keep the URL short. */
export function filtersToParams(filters: SessionFilters): Params {
  const params: Params = {};
  if (filters.lot !== null) params['lot'] = filters.lot;
  if (filters.plate.trim()) params['plate'] = filters.plate.trim();
  if (filters.type) params['type'] = filters.type;
  if (filters.status) params['status'] = filters.status;
  if (filters.from) params['from'] = filters.from;
  if (filters.to) params['to'] = filters.to;
  if (filters.page > 1) params['page'] = filters.page;
  return params;
}

/** True when nothing is filtered (the page number does not count). */
export function hasNoFilters(filters: SessionFilters): boolean {
  return (
    filters.lot === null && !filters.plate && !filters.type && !filters.status && !filters.from && !filters.to
  );
}

/** Midnight at the start of a YYYY-MM-DD day, in the browser's time zone. */
export function startOfDayText(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 0, 0, 0, 0);
}

/** The last millisecond of a YYYY-MM-DD day, so "to 15 Dec" includes everything checked in on the 15th. */
export function endOfDayText(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 23, 59, 59, 999);
}

/** A real calendar day: JavaScript would quietly turn "2026-02-30" into 2 March, so check it comes back the same. */
function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY.test(value)) {
    return false;
  }
  const [year, month, date] = value.split('-').map(Number);
  const day = startOfDayText(value);
  return day.getFullYear() === year && day.getMonth() === month - 1 && day.getDate() === date;
}
