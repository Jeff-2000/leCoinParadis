import { expect, test } from '@playwright/test';

test('the public site has no simulation or settlement endpoint', async ({ request }) => {
  for (const path of ['/api/booking/simulate', '/api/payments/webhook', '/api/payments/settle']) {
    const response = await request.post(path, { data: { reference: 'CP-DEMO-0812', status: 'settled' } });
    expect([404, 405]).toContain(response.status());
  }
});

test('calendar month chooser keeps keyboard focus and restores it on Escape', async ({page}) => {
  await page.setViewportSize({width:320,height:720});
  await page.goto('/design?section=booking&lang=fr&theme=dark');
  const calendar=page.locator('[data-master="105:1053"]');
  const heading=calendar.getByRole('button',{name:'décembre 2026',exact:true});
  await heading.focus();
  await page.keyboard.press('Enter');
  const december=calendar.locator('[data-month="2026-12-01"]');
  await expect(december).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(heading).toBeFocused();
  await page.keyboard.press('Enter');
  await calendar.locator('[data-month="2026-02-01"]').focus();
  await page.keyboard.press('Enter');
  await expect(calendar.locator('[data-date="2026-02-01"]')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(calendar.locator('[data-date="2026-01-26"]')).toBeFocused();
  await page.keyboard.press('End');
  await expect(calendar.locator('[data-date="2026-02-01"]')).toBeFocused();
  await expect(calendar.locator('[role="gridcell"][aria-selected="true"]')).toHaveCount(0);
});

test('booking sample keeps statuses, ticket and payment affordances in sync', async ({page}) => {
  await page.goto('/design?section=booking&lang=en&theme=light');
  await page.setViewportSize({width:390,height:844});
  const picker=page.locator('select').filter({has:page.locator('option[value="pending"]')});
  const card=page.locator('[data-master="77:233"]');
  const ticket=page.locator('[data-master="435:1353"]');
  await expect(page.getByRole('radio',{name:'Wave'})).toHaveAccessibleDescription(/Wave/);
  await card.getByRole('button').click();
  await expect(card.locator('[aria-live]')).toContainText(/pay again/i);
  for(const [value,target,tone] of [['failed','-payment','info'],['expired','-dates','info'],['confirmed','-ticket','success']] as const) {
    await picker.selectOption(value);
    await expect(card.getByRole('link')).toHaveAttribute('href',new RegExp(target+'$'));
    await expect(ticket.locator('[data-tone]')).toHaveAttribute('data-tone',tone);
    await expect(card).toContainText('CP-DEMO-0812');
    await expect(ticket).toContainText('CP-DEMO-0812');
  }
  await picker.selectOption('review');
  await expect(page.locator('[data-master="435:1167"] [data-state="issue"]')).toHaveCount(1);
  await expect(card.getByRole('button')).toHaveAccessibleName(/contact/i);
});

test('range rejects unavailable nights and preserves localized selection on 320px',async({page})=>{
  await page.setViewportSize({width:320,height:668});
  await page.goto('/design?section=booking&lang=fr&theme=light');
  await page.getByRole('button',{name:'Séjour',exact:true}).click();
  const calendar=page.locator('[data-master="105:1053"]');
  const output=calendar.locator('[data-range-error]');
  const confirm=calendar.getByRole('button',{name:'Valider les dates'});
  await expect(output).toHaveText(/10 nuits/);
  await calendar.locator('[data-date="2026-12-15"]').click();
  await calendar.locator('[data-date="2026-12-17"]').click();
  await expect(output).toHaveAttribute('data-range-error','true');
  await expect(confirm).toBeDisabled();
  await page.locator('[data-language]').click();
  await expect(output).toHaveText(/16 Dec/);
  await calendar.locator('[data-date="2026-12-15"]').click();
  await calendar.locator('[data-date="2026-12-14"]').click();
  await calendar.locator('[data-date="2026-12-15"]').click();
  await expect(output).toHaveText(/1 night$/);
  await calendar.getByRole('button',{name:'Confirm dates'}).click();
  await expect(calendar.getByText('Dates selected',{exact:true})).toBeVisible();
  const sizes=await calendar.getByRole('grid').evaluateAll(grids=>grids.map(grid=>grid.scrollWidth-grid.clientWidth));
  expect(sizes).toEqual([0,0]);
});
