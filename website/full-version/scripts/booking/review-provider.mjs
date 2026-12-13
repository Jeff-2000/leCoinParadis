// Private CLI harness. Never imported by the app. Only change the Fake store.
// Confirmation still requires the server to verify the evidence and capacity.
import { PrismaClient } from '@prisma/client';
import { setTimeout as pause } from 'node:timers/promises';

if (process.env.CP_PRIVATE_PROVIDER !== 'review') throw new Error('Use pnpm review:booking.');
const db = new PrismaClient();
const settles = ['dining-covers', 'salon-demonstration', 'room-jardin', 'room-suite', 'teacher-piano', 'teacher-singing'];
try {
  while (true) {
    await pause(500);
    const pending = await db.paymentAttempt.findMany({
      where: {
        state: 'pending', createdAt: { lte: new Date(Date.now() - 3000) },
        // Wellness stays manual for its exception walkthrough. Expanded journeys settle like dining.
        OR: [
          { hold: { window: { resource: { key: { in: settles } } } } },
          { hold: { claims: { some: { window: { resource: { key: { in: settles } } } } } } },
        ],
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
