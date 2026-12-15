import {test,expect} from '@playwright/test';

test('experiences filter is native and persists in the URL',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false});
  await page.goto('/en/experiences');
  await page.getByRole('navigation',{name:'Explore by interest'}).getByRole('link',{name:'On request · 3'}).click();
  await expect(page).toHaveURL(/category=request/);
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(3);
  await page.reload();
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(3);
  await expect(page.getByRole('heading',{name:'How does it work?'})).toBeVisible();
  await page.close();
});
test('beauty index and restaurant dessert menu use the approved selection',async({page})=>{
  await page.goto('/fr/esthetique-coiffure');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Un moment pour soi.');
  await expect(page.locator('#familles li')).toHaveCount(11);
  await page.goto('/fr/restaurant#carte');
  await expect(page.locator('#carte li')).toHaveCount(4);
  await expect(page.locator('#carte').getByText('Tarifs à valider par la direction.')).toHaveCount(1);
});

test('legal pages provide contents and a readable print layout',async({page})=>{
  await page.goto('/en/cookies');
  const contents=page.getByRole('navigation',{name:'Contents'});
  await expect(contents.getByRole('link')).toHaveCount(4);
  await expect(contents.getByRole('link',{name:'Interactive map'})).toHaveAttribute('href','#carte');
  // The page lists the cookies the booking flow really sets; appearance stays in tab storage.
  await expect(page.getByRole('main')).toContainText('cp-visit');
  await expect(page.getByRole('main')).toContainText('Your appearance preference is kept only in the current tab’s storage, not in a cookie.');
  await expect(page.locator('#carte')).toContainText('loads external content when you choose to open it');
  await page.emulateMedia({media:'print'});
  await expect(page.locator('[data-shell-header]')).toBeHidden();
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
});
