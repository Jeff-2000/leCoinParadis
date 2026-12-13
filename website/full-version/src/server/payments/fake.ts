import { z } from 'zod';
import { business } from '../../config/business';
import { paymentMethods, type PaymentEvidence, type PaymentProvider, type PaymentRequest } from './provider';

const requestSchema = z.strictObject({
  attemptId: z.string().regex(/^demo-[a-z0-9-]{1,64}$/),
  amountXof: z.number().int().positive(),
  currency: z.literal(business.currency),
  method: z.enum(paymentMethods),
});

// The half-up policy is for controlled tests pending B3. Integer arithmetic avoids drift.
export function fixtureDeposit(totalXof: number, percent: number = business.depositPercent): number {
  if (!Number.isSafeInteger(totalXof) || totalXof <= 0) throw new RangeError('Invalid XOF total');
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) throw new RangeError('Invalid deposit percentage');
  return Number((BigInt(totalXof) * BigInt(percent) + 50n) / 100n);
}

export interface FakePaymentStore {
  initialize(record: PaymentEvidence): Promise<PaymentEvidence>;
  find(reference: string): Promise<PaymentEvidence | null>;
}

function memoryStore(): FakePaymentStore {
  const records = new Map<string, PaymentEvidence>();
  return {
    async initialize(record) {
      if (!records.has(record.transactionId)) records.set(record.transactionId, record);
      return records.get(record.transactionId)!;
    },
    async find(reference) {
      return records.get(reference) ?? null;
    },
  };
}

export class FakeProvider implements PaymentProvider {
  constructor(private readonly store: FakePaymentStore = memoryStore()) {}

  async create(request: PaymentRequest): Promise<PaymentEvidence> {
    const input = requestSchema.parse(request);
    const record = await this.store.initialize({ ...input, transactionId: 'fake-' + input.attemptId, status: 'pending' });
    if (record.amountXof !== input.amountXof || record.method !== input.method || record.currency !== input.currency) {
      throw new Error('Conflicting attempt');
    }
    return { ...record };
  }

  async verify(transactionId: string): Promise<PaymentEvidence> {
    const record = await this.store.find(transactionId);
    if (!record) throw new Error('Unknown payment');
    return { ...record };
  }

}
