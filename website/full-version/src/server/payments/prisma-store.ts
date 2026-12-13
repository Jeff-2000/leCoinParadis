import type { Prisma } from '@prisma/client';
import type { FakePaymentStore } from './fake';

export function persistedFakeStore(tx: Prisma.TransactionClient): FakePaymentStore {
  return {
    initialize: record => tx.simulatedPayment.upsert({
      where: { attemptId: record.attemptId },
      update: {},
      create: record,
    }),
    find: transactionId => tx.simulatedPayment.findUnique({ where: { transactionId } }),
  };
}
