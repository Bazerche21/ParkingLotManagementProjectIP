import { HttpErrorResponse } from '@angular/common/http';
import { VehicleType } from './lot.models';

/** A typo guard: no single lot needs more spaces than this of one type. */
export const MAX_SPACES = 10000;

/** Where a save error is shown: under one field, or at the top of the form. */
export interface LotSaveError {
  field: 'name' | 'regularCapacity' | 'handicappedCapacity' | 'evCapacity' | null;
  text: string;
}

const FIELDS: LotSaveError['field'][] = ['name', 'regularCapacity', 'handicappedCapacity', 'evCapacity'];

/**
 * Turns the backend's answer to POST /lots or PUT /lots/{id} into a message for the form.
 * The backend answers 409 with a code (DUPLICATE_NAME, CAPACITY_BELOW_PARKED) and a message,
 * and 400 with one message per field.
 */
export function lotSaveError(error: HttpErrorResponse): LotSaveError {
  const body = (error.error ?? {}) as Record<string, unknown>;
  const message = typeof body['message'] === 'string' ? body['message'] : null;

  if (error.status === 409 && body['code'] === 'DUPLICATE_NAME') {
    return { field: 'name', text: message ?? 'A lot with this name already exists. Choose another name.' };
  }
  if (error.status === 409 && body['code'] === 'CAPACITY_BELOW_PARKED') {
    return {
      field: null,
      text: message ? readableTypes(message) : 'More cars are parked than the new number of spaces.',
    };
  }
  if (error.status === 400) {
    const field = FIELDS.find((name) => typeof body[name as string] === 'string');
    if (field) {
      return { field, text: body[field as string] as string };
    }
    return { field: null, text: message ?? 'The server did not accept these values. Check the fields.' };
  }
  if (error.status === 404) {
    return { field: null, text: 'This lot no longer exists. It may have been removed.' };
  }
  if (error.status === 0) {
    return { field: null, text: 'Cannot reach the server. Check your connection and try again.' };
  }
  return { field: null, text: 'The lot could not be saved. Please try again.' };
}

/** How the vehicle types read inside a sentence. */
export const IN_A_SENTENCE: Record<VehicleType, string> = { REGULAR: 'regular', HANDICAPPED: 'handicapped', EV: 'EV' };

/** "5 REGULAR cars" reads as "5 regular cars": the backend writes the vehicle types as codes. */
export function readableTypes(message: string): string {
  return message.replace(/\b(REGULAR|HANDICAPPED|EV)\b/g, (type) => IN_A_SENTENCE[type as VehicleType]);
}
