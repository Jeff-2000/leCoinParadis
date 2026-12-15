import {memberCheckout} from './account-helper';
import { PrismaClient } from '@prisma/client';
import { expect, test, type Page } from '@playwright/test';

const db = new PrismaClient();
const intent = (page: Page, value: string) => page.locator(`button[name="intent"][value="${value}"]`);
const flow = (page: Page, state: string) => page.locator(`[data-checkout-state="${state}"]`);

test.afterAll(async () => db.$disconnect());

test('declined payment offers a new seating when retry capacity is gone', async ({ page, browser }) => {
  const seating = await db.availabilityWindow.findFirstOrThrow({
    where: { resource: { key: 'dining-covers' } },
    orderBy: { startsAt: 'desc' },
  });
  const date = seating.startsAt.toISOString().slice(0, 10);
  const time = seating.startsAt.toISOString().slice(11, 16);
  const table = '/en/restaurant/book?date=' + date;
  await page.goto(table + '&party=2');
  await page.locator(`a[data-time="${time}"]`).click();
  await intent(page, 'reserve').click();
  await expect(flow(page, 'checkout')).toBeVisible();
  const holdId = await page.locator('input[name=holdId]').inputValue();

  await memberCheckout(page);
  await intent(page, 'payment').click();
  await intent(page, 'pay').click();
  await expect(flow(page, 'pending')).toBeVisible();
  const original = await db.paymentAttempt.findFirstOrThrow({ where: { holdId } });
  await db.simulatedPayment.update({
    where: { transactionId: original.providerReference }, data: { status: 'declined' },
  });
  await intent(page, 'refresh').click();
  await expect(flow(page, 'decline')).toBeVisible();

  // The terminal refusal releases the first customer's covers. An independent
  // customer can legitimately claim the whole seating before the first retries.
  const other = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const competitor = await other.newPage();
    await competitor.goto(table + '&party=4');
    await competitor.locator(`a[data-time="${time}"]`).click();
    await intent(competitor, 'reserve').click();
    await expect(flow(competitor, 'checkout')).toBeVisible();
    const otherHoldId = await competitor.locator('input[name=holdId]').inputValue();
    expect(await db.bookingHold.findUniqueOrThrow({ where: { id: otherHoldId } })).toMatchObject({
      state: 'held', windowId: seating.id, units: 4,
    });

    const simulatedPayments = await db.simulatedPayment.count();
    await intent(page, 'retry').click();
    await expect(flow(page, 'payment')).toBeVisible();
    await intent(page, 'pay').click();
    await expect(page.getByRole('main')).toContainText(original.providerReference);
    expect(await db.paymentAttempt.count({ where: { holdId } })).toBe(1);
    expect(await db.booking.count({ where: { holdId } })).toBe(0);
    expect(await db.simulatedPayment.count()).toBe(simulatedPayments);
    await expect(page.getByRole('heading', { name: 'This seating is no longer available.' })).toBeVisible();
    await expect(intent(page, 'retry')).toHaveCount(0);

    await page.getByRole('link', { name: 'Choose another seating' }).click();
    await expect(page).toHaveURL(new RegExp('/en/restaurant/book\\?.*date=' + date));
    await expect(page.locator('#party')).toHaveValue('2');
    await expect(page.locator('a[data-time][aria-current]')).toHaveCount(0);
    await expect(intent(page, 'reserve')).toBeDisabled();
  } finally {
    await other.close();
  }
});
