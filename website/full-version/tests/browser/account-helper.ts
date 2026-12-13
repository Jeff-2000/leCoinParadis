import {expect,type Page} from '@playwright/test';

// Signs in through the real preview flow: request a link, read it from the local outbox,
// confirm it, and come back to the page that asked for the account.
export async function signIn(page:Page,email='member-'+Math.random().toString(36).slice(2,8)+'@example.test') {
  const locale=new URL(page.url()).pathname.startsWith('/en')?'en':'fr';
  if(!/\/(connexion|sign-in)/.test(page.url()))await page.goto(locale==='fr'?'/fr/mon-espace/connexion':'/en/my-bookings/sign-in');
  await page.locator('main input[name=email]').fill(email);
  await page.locator('main button[type=submit]').click();
  await expect(page).toHaveURL(/sent=1/);
  await page.goto(locale==='fr'?'/fr/mon-espace/apercu-prive/boite':'/en/my-bookings/private-preview/outbox');
  const masked=email.slice(0,1)+'***@'+email.split('@')[1];
  const message=page.locator('main section').filter({hasText:masked}).first();
  const link=await message.locator('a').first().getAttribute('href');
  await page.goto(link!);
  await page.locator('button[value=consume-link]').click();
  await page.waitForLoadState('load');
  return email;
}

// Chooses the account path at checkout, signing in first when the browser has no session.
export async function memberCheckout(page:Page) {
  const button=page.locator('button[name=intent][value=member]');
  await button.click();
  await page.waitForLoadState('load');
  if(/\/(connexion|sign-in)/.test(page.url())){
    await signIn(page);
    await button.click();
  }
}
