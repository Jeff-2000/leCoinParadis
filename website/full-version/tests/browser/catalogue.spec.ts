import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('beauty catalogue filters and opens the treatment drawer',async({page})=>{
  const path='/fr/esthetique-coiffure/prestations';
  await page.goto(path);
  await page.getByRole('searchbox',{name:'Rechercher',exact:true}).fill('balayage');
  await page.getByRole('button',{name:'Appliquer',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('2 prestations');
  await page.reload();
  await expect(page.getByRole('searchbox',{name:'Rechercher',exact:true})).toHaveValue('balayage');
  const detail=page.getByRole('link',{name:'Balayage + soin + coiffage',exact:true});
  const direct=await detail.getAttribute('href');
  await detail.click();
  const drawer=page.getByRole('dialog',{name:'Balayage + soin + coiffage'});
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('radio')).toHaveCount(3);
  const a11y=await new AxeBuilder({page}).analyze();
  expect(a11y.violations.filter(item=>item.impact==='serious'||item.impact==='critical')).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(detail).toBeFocused();
  await page.goto(direct!);
  await expect(page.getByRole('heading',{level:1})).toHaveText('Balayage + soin + coiffage');
  await expect(page.getByRole('radio')).toHaveCount(3);
  await page.goBack();
  await expect(page.getByRole('status')).toHaveText('2 prestations');
  await page.locator('[data-shell-footer] a[data-shell-language]').click();
  await expect(page).toHaveURL(url=>url.pathname==='/en/beauty-hair/treatments'&&url.searchParams.get('q')==='balayage');
  await page.goto('/en/beauty-hair/treatments/maquillage-mariage');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Bridal makeup (by quotation)');
  await expect(page.getByRole('link',{name:'Request a quote'})).toHaveAttribute('href',/quote\/request/);
});

test('beauty recovers from an empty result and combines audience, length and sorting',async({page})=>{
  await page.goto('/fr/esthetique-coiffure/prestations');
  await page.getByRole('navigation',{name:'Catégories de prestations'}).getByRole('link',{name:'Femmes',exact:true}).click();
  await page.getByRole('combobox',{name:'Longueur de cheveux'}).selectOption('M');
  await page.getByRole('combobox',{name:'Trier par'}).selectOption('price');
  await page.getByRole('button',{name:'Appliquer',exact:true}).click();
  await expect(page).toHaveURL(/audience=women.*length=M.*sort=price/);
  await expect(page.getByRole('status')).not.toHaveText('0 prestations');
  await page.getByRole('searchbox',{name:'Rechercher',exact:true}).fill('aucun résultat fictif');
  await page.getByRole('button',{name:'Appliquer',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Aucun résultat'})).toBeVisible();
  await page.getByRole('link',{name:'Effacer les filtres'}).click();
  await expect(page.getByRole('status')).toHaveText('70 prestations');
});

test('wellness shows durations, filters and availability requests',async({page})=>{
  await page.goto('/fr/bien-etre/prestations?minutes=40&sort=duration');
  await expect(page.getByRole('status')).toHaveText('4 prestations');
  await page.getByRole('link',{name:'Filtres et tri'}).click();
  await expect(page.getByRole('dialog').getByRole('spinbutton',{name:'Durée maximale (min)'})).toHaveValue('40');
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/en/wellness/treatments');
  await page.getByRole('link',{name:'Anti-stress massage',exact:true}).click();
  const sheet=page.getByRole('dialog',{name:'Anti-stress massage'});
  const heading=await sheet.getByRole('heading',{name:'Anti-stress massage'}).boundingBox();
  const price=await sheet.getByText('Price to be confirmed',{exact:true}).boundingBox();
  const action=await sheet.getByRole('link',{name:'Ask about availability'}).boundingBox();
  expect(price!.y).toBeGreaterThan(heading!.y+heading!.height);
  expect(action!.width).toBeGreaterThan(300);
  await page.goto('/en/wellness/treatments/massage-anti-stress');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Anti-stress massage');
  await expect(page.getByRole('link',{name:'Ask about availability'})).toHaveAttribute('href',/\/en\/contact\/enquiry/);
});

test('each wellness treatment passes its name to the review enquiry',async({page})=>{
  await page.goto('/en/wellness/treatments');
  const treatments=await page.locator('main a[data-shell-dialog^="catalogue-"]').evaluateAll(links=>
    links.filter(link=>link.getAttribute('href')?.includes('/treatments/')).map(link=>link.getAttribute('href')!));
  expect(treatments).toHaveLength(8);
  for(const path of treatments) {
    await page.goto(path);
    const heading=await page.getByRole('heading',{level:1}).innerText();
    await expect(page.getByText('Price to be confirmed',{exact:true})).toBeVisible();
    await page.getByRole('link',{name:'Ask about availability'}).click();
    await expect(page.locator('#demande')).toContainText(heading);
  }
});
