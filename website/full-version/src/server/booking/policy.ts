import { z } from 'zod';
import { business, sample } from '../../config/business';

const positiveInteger = z.number().int().positive();
export const bookingPolicySchema = z.strictObject({
  currency: z.literal(business.currency),
  depositPercent: positiveInteger.max(100),
  rounding: z.literal(sample.rounding),
  holdMinutes: positiveInteger.max(1440),
  version: z.string().min(1).max(64),
});

export const fixtureBookingPolicy = {
  currency: business.currency,
  depositPercent: business.depositPercent,
  rounding: sample.rounding,
  holdMinutes: sample.holdMinutes,
  version: 'sample-v1',
} as const;

export type BookingPolicy = Readonly<z.infer<typeof bookingPolicySchema>>;

export type BookingErrorCode = 'invalid_request' | 'not_found' | 'unavailable' | 'payment_unresolved' |
  'hold_inactive' | 'conflicting_request' | 'invalid_payment' | 'price_changed' | 'occupancy' |
  'no_credit' | 'credit_expired' | 'quote_superseded' | 'quote_expired' | 'quote_closed';

export class BookingError extends Error {
  constructor(readonly code: BookingErrorCode) {
    super(code);
  }
}

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new BookingError('invalid_request');
  return result.data;
}
