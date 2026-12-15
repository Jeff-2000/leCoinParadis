import {memberCheckout} from './account-helper';
import { PrismaClient, type PaymentMethod } from '@prisma/client';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { stagePath } from '../../src/i18n/restaurant-routes';

const db = new PrismaClient();
test.afterAll(async () => { await db.$disconnect(); });

const intent = (page: Page, name: string) => page.locator('button[name=intent][value="'+name+'"]');
const state = (page: Page, name: string) => expect(page.locator('[data-checkout-state="'+name+'"]')).toBeVisible();
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({page}).analyze();
  expect(violations.filter(v => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

// Assign dates in the last half of the review cluster to these tests. The UI
// still selects the seating, with a normal HTML form and an owned guest cookie.
async function table(page: Page, offset: number, locale: 'fr'|'en' = 'fr') {
  const window = await db.availabilityWindow.findFirstOrThrow({
    where:{ resource:{ key:'dining-covers' } }, orderBy:{ startsAt:'asc' }, skip: 72 + offset * 3,
  });
  const date = window.startsAt.toISOString().slice(0,10);
  await page.goto(stagePath(locale, 'table') + '?date=' + date);
  await page.locator('a[data-time="12:30"]').click();
  await expect(intent(page,'reserve')).toBeEnabled();
  await intent(page,'reserve').click();
  await state(page,'checkout');
  return page.locator('input[name=holdId]').inputValue();
}

async function pay(page: Page, method: PaymentMethod, member = false) {
  if (member) await memberCheckout(page);
  else { await intent(page,'guest').click(); await intent(page,'details').click(); }
  await intent(page,'payment').click();
  await state(page,'payment');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.locator('input[name=method][value="'+method+'"]').check();
  if(method==='wave' && page.viewportSize()!.width===390){
    const edit=page.getByRole('link',{name:'Modifier la sélection'});
    expect((await edit.boundingBox())!.y).toBeGreaterThan((await intent(page,'pay').boundingBox())!.y);
    await intent(page,'pay').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button',{name:/Confidentialité/}).first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(edit).toBeFocused();
  }
  await intent(page,'pay').click();
  await state(page,'pending');
}

// The private harness controls only the Fake provider store. A real form
// submission is required for the server to check it and issue a receipt.
async function fake(holdId: string, status: 'settled'|'expired'|'declined', mismatch=false) {
  const attempt = await db.paymentAttempt.findFirstOrThrow({where:{holdId, state:'pending'}});
  await db.simulatedPayment.update({
    where:{transactionId:attempt.providerReference},
    data:{status,...(mismatch ? {amountXof:attempt.expectedXof+1} : {})},
  });
  return attempt;
}

for (const [index,method] of (['card','wave','orange_money'] as const).entries()) {
  test(method+' · simulated checkout, verified receipt and private status',async ({page,browser})=>{
    const locale = method==='wave'?'fr':'en';
    await page.setViewportSize({width:[1440,390,768][index]!,height:900});
    await page.emulateMedia({colorScheme:index===0?'light':'dark'});
    const holdId = await table(page,index,locale);
    await expect(page.getByRole('timer')).toHaveText(/^\d+:\d{2}$/);
    const widths = await page.getByRole('timer').evaluate(el=>{
      const active=el.getBoundingClientRect().width;
      const before=el.cloneNode(false) as HTMLElement;
      before.textContent='\u00a0';
      el.replaceWith(before);
      const initial=before.getBoundingClientRect().width;
      before.replaceWith(el);
      return {active,initial};
    });
    expect(widths.initial).toBe(widths.active);
    const deadline = await page.locator('[data-deadline]').getAttribute('data-deadline');
    await page.reload();
    await expect(page.locator('[data-deadline]')).toHaveAttribute('data-deadline',deadline!);
    await pay(page,method,index===2);
    const attempt = await fake(holdId,'settled');
    expect(attempt).toMatchObject({method, expectedXof:3750, currency:'XOF'});
    await page.reload();
    await state(page,'pending');
    await expect(page.getByRole('main')).toContainText(attempt.providerReference);
    await intent(page,'refresh').click();
    await state(page,'confirmed');
    const receipt = await db.booking.findUniqueOrThrow({where:{holdId}});
    const summary = page.getByRole('main');
    await expect(summary).toContainText(receipt.reference);
    for (const amount of [/12[\s,]500/, /3[\s,]750/, /8[\s,]750/]) await expect(summary).toContainText(amount);
    await page.reload();
    await expect(summary).toContainText(receipt.reference);
    expect(await db.paymentAttempt.count({where:{holdId}})).toBe(1);
    const confirmationUrl = page.url();
    const receiptLink = summary.getByRole('link',{name:locale==='fr'?'Voir le récapitulatif':'View booking summary'});
    await receiptLink.click();
    await expect(page).toHaveURL(/#booking-summary$/);
    await expect(summary.locator('#booking-summary')).toBeFocused();
    if(index===0) {
      await audit(page);
      const other = await browser.newContext();
      try {
        const outsider = await other.newPage();
        const origin = new URL(page.url()).origin;
        await outsider.goto(origin+stagePath(locale,'table'));
        const mutation=await other.request.post(origin+'/'+locale+'/reservation-action',{
          headers:{origin},form:{intent:'refresh',holdId},
        });
        expect(mutation.status()).toBe(404);
        await outsider.goto(confirmationUrl+'?reference='+receipt.reference);
        await expect(outsider.locator('[data-checkout-state=confirmed]')).toHaveCount(0);
        await expect(outsider.locator('body')).not.toContainText(receipt.reference);
      } finally { await other.close(); }
    }
  });
}

for (const [index,exception] of (['declined','expired','late','conflict'] as const).entries()) {
  test('Fake exception · '+exception,async ({page})=>{
    const holdId = await table(page,index+4);
    await pay(page,'wave');
    if (exception==='declined'||exception==='expired') {
      await fake(holdId,exception);
      await intent(page,'refresh').click();
      await expect(intent(page,'retry')).toBeVisible();
      await intent(page,'retry').click();
      await intent(page,'pay').click();
      await state(page,'pending');
      await fake(holdId,'settled');
      await intent(page,'refresh').click();
      await state(page,'confirmed');
      expect(await db.paymentAttempt.count({where:{holdId}})).toBe(2);
      return;
    }
    if (exception==='late') {
      // The actual deadline boundary is tested with the PostgreSQL test clock.
      await db.bookingHold.update({where:{id:holdId},data:{state:'expired'}});
      await page.reload();
      await state(page,'uncertain');
    }
    const first = await fake(holdId,'settled',exception==='conflict');
    await intent(page,'refresh').click();
    const result = exception==='late'?'late':'staff';
    await state(page,result);
    await expect(page.getByRole('main')).toContainText(first.providerReference);
    await expect(intent(page,'pay')).toHaveCount(0);
    const origin=new URL(page.url()).origin;
    const windowId=(await db.bookingHold.findUniqueOrThrow({where:{id:holdId}})).windowId;
    const retryForms:Record<string,string>[] = [
      {intent:'reserve',windowId,quantity:'2',requestKey:'reselect'},
      {intent:'pay',holdId,method:'card',lastAttemptId:first.id},
    ];
    for(const form of retryForms) {
      const response=await page.request.post(origin+'/fr/reservation-action',{headers:{origin},form,maxRedirects:0});
      expect(response.status()).toBe(303);
    }
    await page.reload();
    await state(page,result);
    expect(await db.paymentAttempt.count({where:{holdId}})).toBe(1);
    expect(await db.booking.count({where:{holdId}})).toBe(0);
  });
}

test('keyboard, contact correction, alternative day and quote boundary',async ({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/en/restaurant/book');
  await page.locator('a[href*="choose=1"]').click();
  await expect(page.getByRole('heading',{name:'Your party'})).toBeVisible();
  await page.getByRole('main').locator('a[href*="party=3"]').click();
  await expect(page.locator('#party')).toHaveValue('3');
  for (const size of [1,3,4,5]) {
    const party = page.locator('#party');
    await party.fill(String(size));
    await party.press('Enter');
    await expect(page).toHaveURL(new RegExp('party='+size));
    if(size===5) break;
    await expect(party).toHaveValue(String(size));
    await expect(intent(page,'reserve')).toBeDisabled();
  }
  await expect(page.getByRole('link',{name:'Request a quote'})).toHaveAttribute('href',/party=5/);
  const full = await db.bookingHold.findFirstOrThrow({where:{policyVersion:'fixture-blackout'}});
  await page.goto('/en/restaurant/book?date='+full.startsAt.toISOString().slice(0,10));
  await expect(page.getByRole('main')).toContainText('Sold out for this party');
  const alternative = page.getByRole('link',{name:/Alternative/});
  const month = page.getByRole('heading',{name:'Choose a date'});
  expect((await alternative.boundingBox())!.y).toBeLessThan((await month.boundingBox())!.y);
  await page.getByRole('link',{name:/Alternative/}).click();
  await expect(page.locator('a[data-time]').first()).toBeVisible();
  await table(page,9,'en');
  await intent(page,'guest').focus();
  await page.keyboard.press('Enter');
  await page.locator('#email').fill('invalid');
  await intent(page,'details').click();
  await state(page,'emailError');
  await expect(page.locator('#checkout-error')).toBeFocused();
  await audit(page);
  await page.locator('#email').fill('alex@example.com');
  await intent(page,'details').click();
  await state(page,'guest');
});

test.describe('native form fallback',()=>{
  test.use({javaScriptEnabled:false,viewport:{width:320,height:568},colorScheme:'dark'});
  test('complete a simulated mobile booking without scripts',async ({page})=>{
    const holdId=await table(page,10);
    await pay(page,'orange_money');
    await fake(holdId,'settled');
    await intent(page,'refresh').click();
    await state(page,'confirmed');
  });
});

test('checkout switches preserve the hold, selected method and pending reference',async ({page})=>{
  await page.setViewportSize({width:1440,height:960});
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const holdId = await table(page,11);
  await expect(page.getByRole('timer')).toHaveText(/^\d+:\d{2}$/);
  const deadline = await page.locator('[data-deadline]').getAttribute('data-deadline');
  await intent(page,'guest').click();
  await intent(page,'details').click();
  await intent(page,'payment').click();
  await page.locator('input[name=method][value=orange_money]').check();
  const switchLocale = async (target:'fr'|'en')=>{
    await page.locator('[data-shell-dialog=language-dialog]').click();
    await page.locator('#language-dialog a[lang='+target+']').click();
    await expect(page.locator('html')).toHaveAttribute('lang',target);
    await expect(page.locator('[data-deadline]')).toHaveAttribute('data-deadline',deadline!);
    await expect(page.locator('input[name=holdId]')).toHaveValue(holdId);
  };
  await switchLocale('en');
  await expect(page.locator('input[name=method][value=orange_money]')).toBeChecked();
  await page.locator('[data-shell-dialog=appearance-dialog]').click();
  await page.locator('#appearance-dialog [data-shell-mode=dark]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await intent(page,'pay').click();
  await state(page,'pending');
  const attempt = await db.paymentAttempt.findFirstOrThrow({where:{holdId}});
  expect(attempt.method).toBe('orange_money');
  await switchLocale('fr');
  await state(page,'pending');
  await expect(page.getByRole('main')).toContainText(attempt.providerReference);
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.goBack();
  await state(page,'pending');
  expect(errors).toEqual([]);
  await expect(page.getByRole('main')).toContainText(attempt.providerReference);
  expect(await db.paymentAttempt.count({where:{holdId}})).toBe(1);
});
