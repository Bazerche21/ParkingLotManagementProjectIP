import { HttpErrorResponse } from '@angular/common/http';
import { lotSaveError, readableTypes } from './lot-form';

function answer(status: number, error: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('lotSaveError', () => {
  it('puts a duplicate name under the name field, with the server message', () => {
    const error = lotSaveError(
      answer(409, { code: 'DUPLICATE_NAME', message: 'A lot called "Parking Karpos" already exists.' }),
    );

    expect(error).toEqual({ field: 'name', text: 'A lot called "Parking Karpos" already exists.' });
  });

  it('shows capacity below the parked cars at the top, in plain words', () => {
    const error = lotSaveError(
      answer(409, {
        code: 'CAPACITY_BELOW_PARKED',
        message: '12 REGULAR cars are parked now, so this lot needs at least 12 REGULAR spaces.',
      }),
    );

    expect(error).toEqual({
      field: null,
      text: '12 regular cars are parked now, so this lot needs at least 12 regular spaces.',
    });
  });

  it('has its own words when the server sends no message', () => {
    expect(lotSaveError(answer(409, { code: 'DUPLICATE_NAME' })).text).toContain('already exists');
    expect(lotSaveError(answer(409, { code: 'CAPACITY_BELOW_PARKED' })).text).toContain('parked');
  });

  it('puts a 400 field message under that field', () => {
    const error = lotSaveError(answer(400, { evCapacity: 'EV capacity cannot be negative' }));

    expect(error).toEqual({ field: 'evCapacity', text: 'EV capacity cannot be negative' });
  });

  it('explains a deleted lot, a lost connection and anything else', () => {
    expect(lotSaveError(answer(404, null)).text).toContain('no longer exists');
    expect(lotSaveError(answer(0, null)).text).toContain('Cannot reach the server');
    expect(lotSaveError(answer(500, null))).toEqual({
      field: null,
      text: 'The lot could not be saved. Please try again.',
    });
  });
});

describe('readableTypes', () => {
  it('writes the vehicle type codes as words', () => {
    expect(readableTypes('2 HANDICAPPED and 1 EV')).toBe('2 handicapped and 1 EV');
  });

  it('leaves other words alone', () => {
    expect(readableTypes('REGULARLY parked')).toBe('REGULARLY parked');
  });
});
