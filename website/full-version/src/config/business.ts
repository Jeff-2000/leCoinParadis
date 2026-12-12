import { z } from 'zod';

const positive = z.number().int().positive();
export const businessSchema = z.strictObject({
  location: z.literal('Cocody, Riviera Bonoumin, Abidjan'),
  timeZone: z.literal('Africa/Abidjan'),
  currency: z.literal('XOF'),
  depositPercent: z.literal(30),
  provider: z.literal('fake'),
  holdMinutes: positive.nullable(),
  maxParty: positive.nullable(),
  capacities: z.record(z.string(), positive).nullable(),
  prices: z.record(z.string(), positive).nullable(),
  openingWindows: z.array(z.string()).nullable(),
  policies: z.strictObject({
    refund: z.string().nullable(),
    cancellation: z.string().nullable(),
    terms: z.string().nullable(),
    legalIdentity: z.string().nullable(),
  }),
  wellness: z.literal('enquiry'),
  flags: z.strictObject({
    livePayments: z.literal(false),
    onlineWellness: z.literal(false),
    expandedBookings: z.literal(false),
    house: z.literal(false),
  }),
});

export type BusinessConfig = z.infer<typeof businessSchema>;

// Null is deliberately unavailable. Never substitute demo values for missing operational data.
export const business = businessSchema.parse({
  location: 'Cocody, Riviera Bonoumin, Abidjan',
  timeZone: 'Africa/Abidjan',
  currency: 'XOF',
  provider: 'fake',
  depositPercent: 30,
  holdMinutes: null,
  maxParty: null,
  prices: null,
  capacities: null,
  openingWindows: null,
  policies: { refund: null, cancellation: null, terms: null, legalIdentity: null },
  wellness: 'enquiry',
  flags: { livePayments: false, onlineWellness: false, expandedBookings: false, house: false },
});

export const sample = {
  totalXof: 35_000,
  holdMinutes: 15,
  rounding: 'half-up',
  reference: 'CP-DEMO-0812',
} as const;
