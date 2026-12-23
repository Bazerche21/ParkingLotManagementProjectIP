import { billedHours, DEFAULT_HOURLY_RATE, previewFee, Rate } from './rate.models';

const IN = new Date('2026-12-21T10:00:00Z');

function after(minutes: number, seconds = 0): Date {
  return new Date(IN.getTime() + minutes * 60000 + seconds * 1000);
}

describe('fee rule', () => {
  describe('billedHours', () => {
    it('charges at least one hour, even for a very short stay', () => {
      expect(billedHours(IN, after(0))).toBe(1);
      expect(billedHours(IN, after(5))).toBe(1);
    });

    it('charges every started hour', () => {
      expect(billedHours(IN, after(59))).toBe(1);
      expect(billedHours(IN, after(60))).toBe(1);
      expect(billedHours(IN, after(61))).toBe(2);
      expect(billedHours(IN, after(135))).toBe(3); // 2 h 15 min
    });

    it('counts whole minutes, like the backend: 60 min 30 s is still one hour', () => {
      expect(billedHours(IN, after(60, 30))).toBe(1);
    });

    it('counts a stay across midnight like any other', () => {
      expect(billedHours(new Date('2026-12-21T22:30:00Z'), new Date('2026-12-22T01:10:00Z'))).toBe(3);
    });
  });

  describe('previewFee', () => {
    const rates: Rate[] = [
      { id: 1, vehicleType: 'REGULAR', hourlyRate: 2.5 },
      { id: 2, vehicleType: 'EV', hourlyRate: 1.2 },
    ];

    it('multiplies the hours by the rate of the vehicle type', () => {
      expect(previewFee('REGULAR', IN, after(135), rates)).toEqual({
        minutes: 135,
        hours: 3,
        hourlyRate: 2.5,
        fee: 7.5,
        usesDefaultRate: false,
      });
    });

    it('uses the default rate for a type without a rate, and says so', () => {
      const preview = previewFee('HANDICAPPED', IN, after(30), rates);

      expect(preview.hourlyRate).toBe(DEFAULT_HOURLY_RATE);
      expect(preview.fee).toBe(2);
      expect(preview.usesDefaultRate).toBeTrue();
    });

    it('rounds to cents', () => {
      expect(previewFee('EV', IN, after(170), rates).fee).toBe(3.6); // 3 h × 1.20, not 3.5999…
    });

    it('accepts a rate the API sends as text', () => {
      const fromApi = [{ id: 1, vehicleType: 'REGULAR', hourlyRate: '2.50' as unknown as number }] as Rate[];

      expect(previewFee('REGULAR', IN, after(60), fromApi).fee).toBe(2.5);
    });
  });
});
