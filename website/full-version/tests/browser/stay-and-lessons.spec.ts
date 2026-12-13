import {test,expect} from '@playwright/test';

test('two-month stay request works with ordinary links and no JavaScript',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:720}});
  await page.goto('/fr/hebergement/dates');
  const calendars=page.getByRole('table');
  await expect(calendars).toHaveCount(2);
  await calendars.first().getByRole('link').first().click();
  await calendars.last().getByRole('link').first().click();
  await expect(page.getByRole('link',{name:'Demander une disponibilité',exact:true})).toHaveAttribute('href',/arrival=.*departure=/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.close();
});

test('both lesson pages offer single and package enquiries',async({page})=>{
  for(const path of ['/fr/piano-chant/piano','/en/piano-singing/singing']){
    await page.goto(path);
    await expect(page.locator('#formules article')).toHaveCount(2);
    await expect(page.locator('#formules article a').last()).toHaveAttribute('href',/format=package/);
  }
});
