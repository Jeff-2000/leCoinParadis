import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('beauty catalogue filters and opens the treatment drawer',async({page})=>{
  await page.goto('/fr/esthetique-coiffure/prestations?q=balayage');
  await expect(page.getByRole('status')).toHaveText('2 prestations');
  const detail=page.getByRole('link',{name:'Balayage + soin + coiffage',exact:true});
  await detail.click();
  const drawer=page.getByRole('dialog',{name:'Balayage + soin + coiffage'});
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('radio')).toHaveCount(3);
  const a11y=await new AxeBuilder({page}).analyze();
  expect(a11y.violations.filter(item=>item.impact==='serious'||item.impact==='critical')).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(detail).toBeFocused();
  await page.locator('[data-shell-footer] a[data-shell-language]').click();
  await expect(page).toHaveURL('/en/beauty-hair/treatments?q=balayage');
  await page.goto('/en/beauty-hair/treatments/maquillage-mariage');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Bridal makeup (by quotation)');
  await expect(page.getByRole('link',{name:'Request a quote'})).toHaveAttribute('href',/quote\/request/);
});

test('wellness shows durations, filters and availability requests',async({page})=>{
  await page.goto('/fr/bien-etre/prestations?minutes=40&sort=duration');
  await expect(page.getByRole('status')).toHaveText('4 prestations');
  await page.goto('/en/wellness/treatments/massage-anti-stress');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Anti-stress massage');
  await expect(page.getByRole('link',{name:'Ask about availability'})).toHaveAttribute('href',/\/en\/contact\/enquiry/);
});
