import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {shellPath,shellRouteAt} from '../../src/i18n/shell-routes';
import {locales} from '../../src/i18n/locales';
import {treatmentAt} from '../../src/content/catalogue';
import limits from '../../budgets.json';

const publicPages=['home','experiences','venue','restaurant','beauty','wellness','stays','music','upcoming','contact'] as const;
const widths=[1440,768,390,320] as const;
type LabVitals={lcp:number; cls:number};

for (const width of widths) for (const locale of locales) for (const colorScheme of ['light','dark'] as const) {
  test(`public pages · ${width} · ${locale} · ${colorScheme}`,async ({page},info)=>{
    test.setTimeout(150_000);
    await page.setViewportSize({width,height:width===320?568:width===390?844:960});
    await page.emulateMedia({colorScheme});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    for (const route of publicPages) {
      await test.step(route,async ()=>{
        const url=shellPath(locale,route);
        expect((await page.goto(url))?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang',locale);
        await expect(page.locator('html')).toHaveCSS('color-scheme',colorScheme);
        const main=page.getByRole('main');
        await expect(main).toHaveAttribute('data-public-page',route);
        await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
        await expect(main).not.toContainText(/Riviera Palmeraie|MISSING_MESSAGE/);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const links=await main.locator('a[href]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('href')!));
        expect(links.length).toBeGreaterThan(0);
        for(const href of links.filter(href=>href.startsWith('/'+locale+'/')||href==='/'+locale)) {
          const path=new URL(href,'http://127.0.0.1').pathname;
          expect(shellRouteAt(locale,path)??treatmentAt(locale,path,'treatment')??treatmentAt(locale,path,'spa'),href).toBeTruthy();
        }
        const smallTargets=await main.locator('a, button, summary').evaluateAll(nodes=>nodes.flatMap(node=>{
          const rect=node.getBoundingClientRect();
          return rect.width && rect.height && (rect.width<44 || rect.height<44)?[node.textContent]:[];
        }));
        expect(smallTargets).toEqual([]);
        for(const caption of await main.locator('figure[data-generated] figcaption').all()) {
          await expect(caption).toHaveText('Visuel généré / Generated visual');
        }
        if (route==='wellness'||route==='stays'||route==='music') {
          await expect(main.locator('figure[data-generated]')).toBeVisible();
        }
        const axe=await new AxeBuilder({page}).analyze();
        expect(axe.violations.filter(v=>['serious','critical'].includes(v.impact??'')).map(v=>({
          id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})),
        }))).toEqual([]);
        await main.locator('img').evaluateAll(async images=>{
          await Promise.all(images.filter(node=>node.getClientRects().length).map(async node=>{
            const img=node as HTMLImageElement;
            img.loading='eager';
            await img.decode();
          }));
        });
        await page.screenshot({path:info.outputPath(route+'.png'),fullPage:true,animations:'disabled'});
      });
    }
    expect(errors).toEqual([]);
  });
}

test('no JavaScript or WebGL needed for public booking entry',async ({browser,baseURL})=>{
  const page=await browser.newPage({javaScriptEnabled:false,baseURL,viewport:{width:320,height:568}});
  const paths=[
    ['home','book'],['restaurant','table'],['beauty','treatment'],['wellness','spa'],
    ['stays','nights'],['music','piano'],['music','singing'],['contact','enquiry'],
    ['upcoming','studio'],['upcoming','vehicles'],
  ] as const;
  for (const locale of locales) for (const [from,to] of paths) {
    await page.goto(shellPath(locale,from));
    const href=shellPath(locale,to);
    if(to==='enquiry') {
      await expect(page.getByRole('main').locator('form')).toBeVisible();
      await page.goto(href);
    } else await page.getByRole('main').locator(`a[href="${href}"]`).first().click();
    await expect(page).toHaveURL(href);
    if (to==='book'||to==='table') await expect(page.getByRole('main')).toContainText(locale==='fr'?'Données fictives':'Sample data');
    else await expect(page.getByRole('main')).not.toContainText(locale==='fr'?'Aperçu de navigation':'Navigation preview');
  }
  await page.close();
});

test('editorial reveals follow scroll and retain a static reduced-motion view',async ({page})=>{
  const section=page.locator('#carte [data-reveal]').first();
  const opacity=()=>section.evaluate(node=>Number(getComputedStyle(node).opacity));
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/fr/restaurant');
  await expect(section).toHaveCSS('opacity','1');
  await expect(page.locator('.cp-cursor')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.reload();
  await expect(page.getByRole('heading',{level:1})).toHaveCSS('animation-name','none');
  await expect(page.locator('#carte [data-watermark]')).toHaveAttribute('aria-hidden','true');
  await expect(page.locator('.cp-cursor')).toHaveCount(1);
  await expect.poll(opacity).toBeLessThan(.05);
  await section.evaluate(node=>node.scrollIntoView({block:'center'}));
  await expect.poll(opacity).toBeGreaterThan(.98);
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect.poll(opacity).toBeLessThan(.05);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
});

test('gallery focus returns, reduced motion is static, locale keeps the theme and destination',async ({page})=>{
  await page.goto('/fr/restaurant#carte');
  const open=page.getByRole('link',{name:'Explorer le visuel d’ambiance'});
  await open.focus();
  await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog',{name:'Visuel d’ambiance'});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Fermer'})).toBeFocused();
  await expect(dialog).toHaveCSS('animation-name','none');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await page.evaluate(()=>sessionStorage.setItem('cp-shell-appearance','dark'));
  await page.locator('[data-shell-footer] a[data-shell-language]').click();
  await expect(page).toHaveURL('/en/restaurant#carte');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
  expect(await page.evaluate(()=>document.createElement('canvas').getContext('webgl2')===null)).toBeTruthy();
});

for (const locale of locales) {
  test('cold public route transfers · '+locale,async ({browser,baseURL})=>{
    test.setTimeout(150_000);
    for(const route of publicPages) await test.step(route,async ()=>{
      const page=await browser.newPage({baseURL,viewport:{width:390,height:844},deviceScaleFactor:2});
      await page.addInitScript(()=>{
        const vitals={lcp:0,cls:0};
        Object.assign(window,{editorialVitals:vitals});
        new PerformanceObserver(list=>{
          for (const entry of list.getEntries()) vitals.lcp=entry.startTime;
        }).observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(list=>{
          for (const entry of list.getEntries()) {
            const shift=entry as PerformanceEntry & {value:number;hadRecentInput:boolean};
            if (!shift.hadRecentInput) vitals.cls+=shift.value;
          }
        }).observe({type:'layout-shift',buffered:true});
      });
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',{
        offline:false,latency:limits.rttMs,
        downloadThroughput:limits.downKbps*1000/8,uploadThroughput:limits.upKbps*1000/8,
      });
      const start=performance.now();
      await page.goto(shellPath(locale,route),{waitUntil:'commit'});
      const primary={home:'table',restaurant:'table',beauty:'treatment',wellness:'spa',stays:'nights',music:'enquiry'} as const;
      // Capture a paint candidate before Playwright can scroll to test the primary action.
      await page.waitForFunction(()=>(window as unknown as {editorialVitals:LabVitals}).editorialVitals.lcp>0,
        undefined,{timeout:limits.bookingActionMs});
      let actionMs:number|undefined;
      if (route in primary) {
        const href=shellPath(locale,primary[route as keyof typeof primary]);
        await page.getByRole('main').locator(`a[href="${href}"]`).first().click({trial:true,timeout:limits.bookingActionMs});
        actionMs=Math.round(performance.now()-start);
        expect(actionMs).toBeLessThanOrEqual(limits.bookingActionMs);
      }
      await page.waitForLoadState('networkidle');
      const stats=await page.evaluate(()=>{
        const entries=['navigation','resource'].flatMap(type=>performance.getEntriesByType(type) as PerformanceResourceTiming[]);
        const hero=(document.querySelector('[data-editorial-hero]') as HTMLImageElement|null)?.currentSrc;
        return {
          view:entries.reduce((sum,entry)=>sum+entry.transferSize,0),
          js:entries.filter(entry=>new URL(entry.name).pathname.endsWith('.js')).reduce((sum,entry)=>sum+entry.transferSize,0),
          hero:entries.find(entry=>entry.name===hero)?.transferSize??0,
          ...(window as unknown as {editorialVitals:LabVitals}).editorialVitals,
        };
      });
      console.log({route,locale,...stats,actionMs});
      expect(stats.js).toBeGreaterThan(0);
      expect(stats.js).toBeLessThanOrEqual(limits.jsKiB*1024);
      expect(stats.view).toBeLessThanOrEqual(limits.viewKiB*1024);
      expect(stats.hero).toBeLessThanOrEqual(limits.heroKiB*1024);
      expect(stats.lcp).toBeGreaterThan(0);
      expect(stats.lcp).toBeLessThanOrEqual(limits.lcpMs);
      expect(stats.cls).toBeLessThanOrEqual(limits.cls);
      if (['home','restaurant','beauty'].includes(route)) expect(stats.hero).toBeGreaterThan(0);
      await page.close();
    });
  });
}
