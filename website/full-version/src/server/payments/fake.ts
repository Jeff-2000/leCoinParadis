import { z } from 'zod';
import { business } from '../../config/business';
import type { PaymentEvidence, PaymentProvider, PaymentRequest, ProviderStatus } from './provider';

const requestSchema = z.strictObject({
  attemptId: z.string().regex(/^demo-[a-z0-9-]{1,64}$/),
  amountXof: z.number().int().positive(),
  currency: z.literal(business.currency),
});

// The half-up policy is for controlled tests pending B3. Integer arithmetic avoids drift.
export function fixtureDeposit(totalXof: number): number {
  if (!Number.isSafeInteger(totalXof) || totalXof <= 0) throw new RangeError('Invalid XOF total');
  return Number((BigInt(totalXof) * BigInt(business.depositPercent) + 50n) / 100n);
}

/** One in-memory fixture per test. Never mount simulate() on a public route. */
export class FakeProvider implements PaymentProvider {
  readonly #transactions = new Map<string, PaymentEvidence>();

  async create(request: PaymentRequest): Promise<PaymentEvidence> {
    const input = requestSchema.parse(request);
    const transactionId = 'fake-' + input.attemptId;
    const existing = this.#transactions.get(transactionId);
    if (existing && existing.amountXof !== input.amountXof) {
      throw new Error('Conflicting attempt');
    }
    const record: PaymentEvidence = existing ?? { ...input, transactionId, status: 'pending' };
    this.#transactions.set(transactionId, record);
    return { ...record };
  }

  async verify(transactionId: string): Promise<PaymentEvidence> {
    const record = this.#transactions.get(transactionId);
    if (!record) throw new Error('Unknown payment');
    return { ...record };
  }

  simulate(transactionId: string, status: ProviderStatus): void {
    const previous = this.#transactions.get(transactionId);
    if (!previous) throw new Error('Unknown payment');
    if (previous.status === 'settled' && status !== 'settled') return;
    this.#transactions.set(transactionId, { ...previous, status });
  }
}
