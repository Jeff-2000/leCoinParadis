import {test,expect} from '@playwright/test';

test('two-month stay request works with ordinary links and no JavaScript',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:320,height:720}});
  await page.goto('/fr/hebergement/dates');
  const calendars=page.getByRole('table');
  await expect(calendars).toHaveCount(2);
  await calendars.first().getByRole('link').first().click();
  await calendars.last().getByRole('link').first().click();
  const request=page.getByRole('link',{name:'Demander une disponibilité',exact:true});
  await expect(request).toHaveAttribute('href',/arrival=.*departure=/);
  const target=new URL((await request.getAttribute('href'))!,baseURL);
  await expect(page.getByRole('link',{name:'Mois suivant'})).toHaveAttribute('href',/arrival=.*departure=/);
  const reversed=new URLSearchParams({arrival:target.searchParams.get('departure')!,departure:target.searchParams.get('arrival')!});
  await page.goto('/fr/hebergement/dates?'+reversed);
  await expect(page.getByRole('status')).toContainText('Le départ doit suivre l’arrivée');
  await page.getByRole('link',{name:'Effacer les dates'}).click();
  await expect(page.getByRole('status')).toHaveCount(0);
  await page.goBack();
  await page.goto(target.href);
  const summary=target.searchParams.get('arrival')+' → '+target.searchParams.get('departure');
  await expect(page.locator('#demande')).toContainText(summary);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.close();
});

test('both lesson pages offer single and package enquiries',async({page})=>{
  for(const [path,discipline,single,pack] of [
    ['/fr/piano-chant/piano','Piano','Séance individuelle','Forfait'],
    ['/en/piano-singing/singing','Singing','Single lesson','Package'],
  ] as const) {
    for(const [index,format] of [single,pack].entries()) {
      await page.goto(path);
      const options=page.locator('#formules article a');
      await expect(options).toHaveCount(2);
      await options.nth(index).click();
      await expect(page.locator('#demande')).toContainText(discipline+' · '+format);
    }
  }
});
