import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { business } from '../../src/config/business';
import { locales, paths } from '../../src/i18n/locales';
import limits from '../../budgets.json';

for (const width of [320,390,768,1440]) {
  for (const locale of locales) {
    for (const colorScheme of ['light','dark'] as const) {
      test([width,locale,colorScheme].join('-'), async ({page}, info) => {
        const errors: string[] = [];
        page.on('pageerror', err => errors.push(err.message));
        await page.setViewportSize({width,height:width === 320 ? 568 : 960});
        await page.emulateMedia({colorScheme});
        const response = await page.goto(paths[locale]);
        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang',locale);
        await expect(page.locator('html')).toHaveCSS('color-scheme',colorScheme);
        await expect(page.locator('main')).toContainText(business.location);
        await expect(page.getByRole('main').getByRole('heading',{level:1})).toBeVisible();
        const link = page.getByRole('main').getByRole('link').first();
        await page.keyboard.press('Tab');
        const skip = page.locator('a[href="#main-content"]');
        await expect(skip).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('main')).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        await expect(link).toHaveCSS('outline-offset','2px');
        await expect(link).toHaveCSS('outline-width','2px');
        const rect = await link.boundingBox();
        expect(rect?.width).toBeGreaterThanOrEqual(44);
        expect(rect?.height).toBeGreaterThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const axe = await new AxeBuilder({page}).analyze();
        expect(axe.violations.filter(v => ['critical','serious'].includes(v.impact ?? ''))).toEqual([]);
        await page.screenshot({path:info.outputPath('fixture.png')});
        await page.keyboard.press('Enter');
        if (width === 320 || width === 768) await expect(page.locator('[data-book-chooser]')).toBeVisible();
        else await expect(page).toHaveURL(locale==='fr'?'/fr/restaurant/reserver':'/en/restaurant/book');
        expect(errors).toEqual([]);
      });
    }
  }
}
test('native FR entry and language link without JS', async ({browser,baseURL}) => {
  const page = await browser.newPage({javaScriptEnabled:false,baseURL});
  await page.goto('/');
  await expect(page).toHaveURL('/fr');
  await page.locator('[data-shell-footer] a[data-shell-language]').click();
  await expect(page).toHaveURL('/en');
  await expect(page.getByRole('main')).toHaveAttribute('data-public-page','home');
  await page.close();
});

for (const locale of locales) {
  test('cold transfer on 4G ' + locale, async ({page}) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    await cdp.send('Network.emulateNetworkConditions',{
      offline:false,latency:limits.rttMs,
      downloadThroughput:limits.downKbps*1000/8,uploadThroughput:limits.upKbps*1000/8,
    });
    await page.goto(paths[locale],{waitUntil:'networkidle'});
    const stats = await page.evaluate(() => {
      const entries = ['navigation','resource'].flatMap(t => performance.getEntriesByType(t) as PerformanceResourceTiming[]);
      return entries.map(e => ({path:new URL(e.name).pathname,bytes:e.transferSize}));
    });
    const total = stats.reduce((sum,e) => sum+e.bytes,0);
    const js = stats.filter(e=>e.path.endsWith('.js')).reduce((sum,e)=>sum+e.bytes,0);
    console.log({locale, total, js});
    expect(js).toBeGreaterThan(0);
    expect(js).toBeLessThanOrEqual(limits.jsKiB*1024);
    expect(total).toBeLessThanOrEqual(limits.viewKiB*1024);
    expect(stats.some(e=>/\.(glb|gltf|ktx2)$/.test(e.path))).toBe(false);
  });
}
