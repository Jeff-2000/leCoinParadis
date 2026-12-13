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
  await expect(page.locator('#carte').getByText('Tarif à valider')).toHaveCount(4);
});
