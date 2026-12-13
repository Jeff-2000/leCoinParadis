import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('contact returns focus, preserves failed submissions and confirms a preview',async({page})=>{
  await page.goto('/en/contact');
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  const status=page.getByRole('status').filter({hasText:'Check the fields'});
  await expect(status).toBeFocused();
  await page.getByLabel('Full name').fill('Awa Example');
  await page.getByLabel('Email address').fill('failed@example.invalid');
  await page.getByLabel('Your message').fill('A fictional enquiry for the preview.');
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  await expect(page.getByText('The preview failed. Please try again.')).toBeVisible();
  await expect(page.getByLabel('Your message')).toHaveValue('A fictional enquiry for the preview.');
  await page.getByLabel('Email address').fill('awa@example.invalid');
  await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.getByText('Preview · Your enquiry was validated.')).toBeVisible();
  const results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter(item=>item.impact==='serious'||item.impact==='critical')).toEqual([]);
});

test('enquiry posts and reports errors without JavaScript',async({browser,baseURL})=>{
  const page=await browser.newPage({javaScriptEnabled:false,baseURL});
  await page.goto('/en/contact/enquiry');
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  await expect(page.getByText('Check the fields below.')).toBeVisible();
  await page.close();
});

test('each upcoming alert validates consent and simulates duplicates',async({page})=>{
  await page.goto('/en/coming-soon');
  const studio=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Music studio'})});
  const vehicles=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Vehicle hire'})});
  await studio.getByLabel('Email address').fill('duplicate@example.invalid');
  await studio.getByRole('button',{name:'Keep me informed'}).click();
  await expect(studio.getByText('Confirm your consent to continue.')).toBeVisible();
  await studio.getByRole('checkbox').check();
  await studio.getByRole('button',{name:'Keep me informed'}).click();
  await expect(studio.getByText('Preview · This address is already subscribed to this alert.')).toBeVisible();
  await vehicles.getByLabel('Email address').fill('guest@example.invalid');
  await vehicles.getByRole('checkbox').check();
  await vehicles.getByRole('button',{name:'Keep me informed'}).click();
  await expect(vehicles.getByText('Preview · Your alert request was validated.')).toBeVisible();
});

test('contact shows the sending state while the review action is pending',async({page})=>{
  await page.goto('/en/contact');
  await page.getByLabel('Full name').fill('Awa Example');
  await page.getByLabel('Email address').fill('awa@example.invalid');
  await page.getByLabel('Your message').fill('A fictional enquiry for the preview.');
  await page.route('**/en/contact',async route=>{
    if(route.request().method()==='POST')await new Promise(resolve=>setTimeout(resolve,400));
    await route.continue();
  });
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  await expect(page.getByRole('button',{name:'Validating…'})).toBeDisabled();
  await expect(page.getByText('Preview · Your enquiry was validated.')).toBeVisible();
});

test('alerts are stored once per list and stay distinct between Studio and Vehicles',async({page})=>{
  const email='alerts-'+Date.now()+'@example.test';
  const subscribe=async(name:string)=>{
    await page.goto('/en/coming-soon');
    const card=page.getByRole('article').filter({has:page.getByRole('heading',{name})});
    await card.getByLabel('Email address').fill(email);
    await card.getByRole('checkbox').check();
    await card.getByRole('button',{name:'Keep me informed'}).click();
    return card;
  };
  await expect((await subscribe('Music studio')).getByText('Preview · Your alert request was validated.')).toBeVisible();
  await expect((await subscribe('Music studio')).getByText('Preview · This address is already subscribed to this alert.')).toBeVisible();
  await expect((await subscribe('Vehicle hire')).getByText('Preview · Your alert request was validated.')).toBeVisible();
  await page.goto('/en/my-bookings/private-preview/outbox');
  await expect(page.getByRole('main')).toContainText('Studio alert on');
  await expect(page.getByRole('main')).not.toContainText(email);
});
