// Private CLI harness. Never imported by the app. Only change the Fake store.
// Confirmation still requires the server to verify the evidence and capacity.
import { PrismaClient } from '@prisma/client';
import { setTimeout as pause } from 'node:timers/promises';

if (process.env.CP_PRIVATE_PROVIDER !== 'review') throw new Error('Use pnpm review:booking.');
const db = new PrismaClient();
try {
  while (true) {
    await pause(500);
    const pending = await db.paymentAttempt.findMany({
      where: {
        state: 'pending', createdAt: { lte: new Date(Date.now() - 3000) },
        hold: { window: { resource: { key: { in: ['dining-covers', 'salon-demonstration'] } } } },
      },
      select: { providerReference: true },
    });
    if (pending.length) {
      await db.simulatedPayment.updateMany({
        where: { status: 'pending', transactionId: { in: pending.map(row => row.providerReference) } },
        data: { status: 'settled' },
      });
    }
  }
} finally {
  await db.$disconnect();
}
