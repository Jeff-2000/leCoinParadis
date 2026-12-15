import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const stay='/en/stays/dates?month=2026-12&arrival=2026-12-16&departure=2027-01-19#calendar';
const dates='arrival=2026-12-16&departure=2027-01-19';
const message='Arrival: 16 December 2026\nDeparture: 19 January 2027';

test('the stay selection prefills exactly once and edits survive a failed review submission',async({page})=>{
  await page.goto(stay);
  await page.locator('a[href^="/en/contact/enquiry?"]').click();
  const input=page.getByLabel('Your message');
  await expect(input).toHaveValue(message);
  await page.reload();
  await expect(input).toHaveValue(message);
  const edited=message+'\nPlease include a quiet room in the fictional enquiry.';
  await input.fill(edited);
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  await expect(page.getByText('Check the fields below.')).toBeVisible();
  await expect(input).toHaveValue(edited);
  await page.getByLabel('Full name').fill('Awa Example');
  await page.getByLabel('Email address').fill('failed@example.invalid');
  await page.getByRole('button',{name:'Submit enquiry'}).click();
  await expect(page.getByText('The preview failed. Please try again.')).toBeVisible();
  await expect(input).toHaveValue(edited);
  expect(new URL(page.url()).searchParams.has('message')).toBe(false);
  expect(new URL(page.url()).searchParams.has('email')).toBe(false);
  await page.getByLabel('Email address').fill('awa@example.invalid');
  await page.getByRole('button',{name:'Try again'}).click();
  await expect(page.getByText('Preview · Your enquiry was validated.')).toBeVisible();
});

test('the EN and FR contact forms validate the selection and support native navigation',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false});
  try {
    await page.goto('/en/contact/enquiry?'+dates+'#demande');
    await expect(page.getByLabel('Your message')).toHaveValue(message);
    await expect(page.locator('footer a[data-shell-language]')).toHaveAttribute('href','/fr/contact/demande?'+dates+'#demande');
    await page.locator('footer a[data-shell-language]').click();
    await expect(page.locator('textarea')).toHaveValue('Arrivée : 16 décembre 2026\nDépart : 19 janvier 2027');
    for(const url of ['/en/contact','/en/contact/enquiry?arrival=2027-01-19&departure=2026-12-16','/en/contact/enquiry?arrival=2026-02-30&departure=2027-01-19']) {
      await page.goto(url);
      await expect(page.getByLabel('Your message')).toHaveValue('');
    }
    await expect(page.getByRole('link',{name:'Get directions',exact:true}).first()).toBeVisible();
    await expect(page.locator('[data-contact-map] iframe:visible')).toHaveCount(0);
  } finally {
    await page.close();
  }
});

test('Contact activates the map on demand and retains independent directions',async({page})=>{
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function (this:HTMLCanvasElement,...args) {
      return args[0]==='webgl2'?{getExtension:()=>null}:Reflect.apply(original,this,args);
    } as typeof original;
  });
  const mapRequests:string[]=[];
  await page.route('https://www.openstreetmap.org/**',async route=>{
    mapRequests.push(route.request().url());
    await route.fulfill({contentType:'text/html',body:'<title>Fixture map</title><p>Map fixture</p>'});
  });
  for(const {locale,width,theme,label,close} of [
    {locale:'en',width:1440,theme:'light',label:'Load interactive map',close:'Close interactive map'},
    {locale:'fr',width:320,theme:'dark',label:'Charger la carte interactive',close:'Fermer la carte interactive'},
  ] as const) {
    await page.setViewportSize({width,height:850});
    await page.emulateMedia({colorScheme:theme});
    const count=mapRequests.length;
    await page.goto(`/${locale}/contact`);
    const load=page.getByRole('button',{name:label});
    const stage=page.locator('[data-map-fallback]');
    const before=(await stage.boundingBox())!.height;
    expect(mapRequests).toHaveLength(count);
    await load.focus();
    await load.press('Enter');
    const frame=page.locator('#contact-map-live iframe');
    await expect(frame).toBeVisible();
    await expect(frame.contentFrame().getByText('Map fixture')).toBeVisible();
    expect(mapRequests).toHaveLength(count+1);
    expect(new URL(mapRequests.at(-1)!).searchParams.get('marker')).toBe('5.355662,-3.972913');
    expect((await stage.boundingBox())!.height).toBe(before);
    await expect(page.locator('main a[href^="https://maps.google.com/"]').first()).toBeVisible();
    await page.getByRole('button',{name:close}).click();
    await expect(frame).toHaveCount(0);
    await expect(load).toBeFocused();
  }
});

test('Contact keeps the directions card when the interactive map cannot render',async({page})=>{
  await page.goto('/en/contact');
  await page.getByRole('button',{name:'Load interactive map'}).click();
  await expect(page.getByRole('status').filter({hasText:'The interactive map is unavailable'})).toBeVisible();
  await expect(page.locator('#contact-map-live iframe')).toHaveCount(0);
  await expect(page.locator('[data-map-fallback] a')).toBeVisible();
});

test('My bookings is a keyboard-ready desktop panel and mobile disclosure',async({page,browser,baseURL})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/en/my-bookings');
  const trigger=page.locator('[data-bookings-trigger]');
  await expect(trigger).toHaveAttribute('aria-current','page');
  await trigger.focus();
  await trigger.press('Enter');
  const panel=page.getByRole('dialog',{name:'My bookings'});
  await expect(panel.getByRole('link',{name:/Sign in/})).toHaveAttribute('href','/en/my-bookings/sign-in');
  await expect(panel.getByRole('link',{name:/Find a booking/})).toBeVisible();
  await expect(panel.getByRole('link',{name:/My lessons/})).toBeVisible();
  await expect(panel.getByRole('link',{name:/Sign in/})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel.getByRole('link',{name:/Find a booking/})).toBeFocused();
  const box=(await panel.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(1440);
  await expect.poll(async()=>await panel.locator('a').evaluateAll(links=>links.every(link=>link.getBoundingClientRect().height>=44))).toBe(true);
  const axe=await new AxeBuilder({page}).analyze();
  expect(axe.violations.filter(issue=>issue.impact==='serious'||issue.impact==='critical')).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(panel).toBeVisible();
  await page.locator('main h1').click();
  await expect(panel).toBeHidden();

  for(const width of [768,390,320]) {
    await page.setViewportSize({width,height:740});
    await page.goto('/fr');
    await page.getByRole('link',{name:'Menu',exact:true}).click();
    const menu=page.getByRole('dialog',{name:'Menu'});
    await menu.locator('[data-bookings-details] summary').click();
    await expect(menu.getByRole('link',{name:/Se connecter/})).toHaveAttribute('href','/fr/mon-espace/connexion');
    await expect(menu.getByRole('link',{name:/Retrouver une réservation/})).toHaveAttribute('href','/fr/mon-espace/sans-compte');
    await expect(menu.getByRole('link',{name:/Mes cours/})).toHaveAttribute('href','/fr/mon-espace/cours');
    await menu.getByRole('link',{name:/Retrouver une réservation/}).click();
    await expect(page).toHaveURL(/\/fr\/mon-espace\/sans-compte$/);
  }
  const fallback=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:1440,height:900}});
  try {
    await fallback.goto('/en');
    await fallback.locator('[data-bookings-trigger]').click();
    await expect(fallback).toHaveURL(/\/en\/my-bookings$/);
  } finally {
    await fallback.close();
  }
});

test('My bookings uses its landing link when the private dropdown is unavailable',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/booking-preview',route=>route.fulfill({status:200}));
  await page.goto('/en');
  await page.locator('[data-bookings-trigger]').click();
  await expect(page).toHaveURL(/\/en\/my-bookings$/);
  await expect(page.locator('#bookings-dialog')).toBeHidden();
});

test('Le lieu carries the complete story, gallery and chapter links across the review matrix',async({page})=>{
  for (const width of [1440,768,390,320]) for (const locale of ['fr','en']) for (const theme of ['light','dark'] as const) {
    await page.setViewportSize({width,height:850});
    await page.emulateMedia({colorScheme:theme});
    await page.goto(locale==='fr'?'/fr/le-lieu':'/en/the-venue');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('[data-story-step]')).toHaveCount(5);
    await expect(page.locator('#valeurs summary')).toHaveCount(4);
    await expect(page.locator('#galerie [data-gallery-slide]')).toHaveCount(5);
    await expect(page.locator('#video video')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Riviera Palmeraie');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    if (width===1440) {
      const chapter=page.locator('main a[href="#chapitre-3"]');
      await chapter.click();
      const title=await page.locator('#chapitre-3').boundingBox();
      const header=await page.locator('[data-shell-header]').boundingBox();
      expect(title!.y).toBeGreaterThanOrEqual(header!.y+header!.height);
      expect(title!.y).toBeLessThan(850);
    }
  }
});
