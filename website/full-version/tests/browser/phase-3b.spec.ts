import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {shellPath,type ShellRoute} from '../../src/i18n/shell-routes';
import limits from '../../budgets.json';

const routes=['venue','experiences','beauty','restaurant','wellness','stays','music','treatment','spa',
  'nights','piano','singing','contact','enquiry','quote','upcoming','studio','vehicles','terms','privacy','legal','cookies'] as const;
const locales=['fr','en'] as const;
const themes=['light','dark'] as const;
const widths=[320,390,768,1440] as const;
const details={beautyDetail:{fr:'/fr/esthetique-coiffure/prestations/balayage-soin-coiffage',
  en:'/en/beauty-hair/treatments/balayage-soin-coiffage'},wellnessDetail:{
  fr:'/fr/bien-etre/prestations/massage-anti-stress',en:'/en/wellness/treatments/massage-anti-stress'}} as const;
const all=[...routes,'beautyDetail','wellnessDetail'] as const;
const pathFor=(locale:typeof locales[number],route:typeof all[number])=>
  route in details?details[route as keyof typeof details][locale]:shellPath(locale,route as ShellRoute);

for(const width of widths)for(const locale of locales)for(const colorScheme of themes){
  test(`Phase 3B responsive ${width} ${locale} ${colorScheme}`,async({page},info)=>{
    test.setTimeout(210_000);
    await page.setViewportSize({width,height:width<600?820:960});
    await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
    for(const route of all)await test.step(route,async()=>{
      const response=await page.goto(pathFor(locale,route));
      expect(response?.status()).toBe(200);
      const main=page.getByRole('main');
      await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
      await expect(main).not.toContainText(/Palmeraie|Aperçu de navigation|Navigation preview/);
      await expect(page.locator('html')).toHaveCSS('color-scheme',colorScheme);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
      const geometry=await main.evaluate(node=>({
        overflow:document.documentElement.scrollWidth-innerWidth,
        small:[...node.querySelectorAll<HTMLElement>('a,button,summary,input:not([type=hidden]),select,textarea')]
          .filter(control=>{
            const rect=control.getBoundingClientRect();
            return rect.width&&rect.height&&(rect.width<44||rect.height<44);
          }).map(control=>control.textContent||control.getAttribute('name')),
      }));
      expect(geometry.overflow).toBeLessThanOrEqual(0);
      expect(geometry.small).toEqual([]);
      const axe=await new AxeBuilder({page}).analyze();
      expect(axe.violations.filter(result=>result.impact==='serious'||result.impact==='critical')
        .map(result=>({id:result.id,targets:result.nodes.map(node=>node.target)}))).toEqual([]);
      await main.locator('img').evaluateAll(async images=>{
        await Promise.all(images.filter(node=>node.getClientRects().length).map(async node=>{
          const img=node as HTMLImageElement;
          img.loading='eager';
          await img.decode();
        }));
      });
      await page.screenshot({path:info.outputPath(route+'.jpg'),fullPage:true,type:'jpeg',quality:65,animations:'disabled'});
    });
  });
}

test('adjacent desktop breakpoints and normal scroll motion',async({page})=>{
  test.setTimeout(180_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const width of [1024,1240,1920]) {
    await page.setViewportSize({width,height:900});
    for(const route of all)await test.step(width+' '+route,async()=>{
      await page.goto(pathFor('fr',route));
      await page.mouse.wheel(0,680);
      await page.waitForTimeout(200);
      await expect(page.locator('[data-shell-header]')).toBeVisible();
      const geometry=await page.evaluate(()=>{
        const header=document.querySelector('[data-shell-header]')?.getBoundingClientRect();
        return {overflow:document.documentElement.scrollWidth-innerWidth,header:header?.top};
      });
      expect(geometry.overflow).toBeLessThanOrEqual(0);
      expect(geometry.header).toBeGreaterThanOrEqual(0);
    });
  }
});

test('sitemap and language alternates cover public routes and exclude booking fixtures',async({page,request})=>{
  const activity=await request.get('/sitemap.xml');
  const sitemap=await activity.text();
  for(const locale of locales)for(const route of all) expect(sitemap).toContain('<loc>https://coinparadis.com'+pathFor(locale,route)+'</loc>');
  expect(sitemap).not.toContain('<loc>https://coinparadis.com/fr/reserver</loc>');
  await page.goto(details.beautyDetail.fr);
  await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href',details.beautyDetail.en);
  await expect(page.getByRole('main')).not.toContainText('Aperçu de navigation');
});

test('a late signature font keeps the mobile wellness hero in place',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let releaseFont:()=>void=()=>{};
  const holdFont=new Promise<void>(resolve=>{releaseFont=resolve;});
  await page.route('**/cormorant-italic.*.woff2',async route=>{
    await holdFont;
    await route.continue();
  });
  try {
    await page.goto('/en/wellness',{waitUntil:'domcontentloaded'});
    await page.evaluate(async()=>{
      await Promise.all([document.fonts.load('500 48px "Cormorant Garamond"'),document.fonts.load('400 16px "DM Sans"')]);
    });
    const image=page.locator('[data-editorial-hero]');
    const before=await image.boundingBox();
    releaseFont();
    await page.evaluate(async()=>{await document.fonts.ready;});
    const after=await image.boundingBox();
    expect(Math.abs(after!.y-before!.y)).toBeLessThan(1);
  } finally {
    releaseFont();
  }
});

type Vitals={lcp:number;cls:number};
for(const locale of locales){
  test('Phase 3B cold transfer '+locale,async({browser,baseURL})=>{
    test.setTimeout(180_000);
    for(const route of [...all,'book','table'] as const)await test.step(route,async()=>{
      const page=await browser.newPage({baseURL,viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
      await page.addInitScript(()=>{
        const vitals={lcp:0,cls:0};
        Object.assign(window,{vitals});
        new PerformanceObserver(list=>{for(const entry of list.getEntries())vitals.lcp=entry.startTime;})
          .observe({type:'largest-contentful-paint',buffered:true});
        new PerformanceObserver(list=>{for(const entry of list.getEntries()){
          const shift=entry as PerformanceEntry&{hadRecentInput:boolean;value:number};
          if(!shift.hadRecentInput)vitals.cls+=shift.value;
        }}).observe({type:'layout-shift',buffered:true});
      });
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:limits.rttMs,
        downloadThroughput:limits.downKbps*1000/8,uploadThroughput:limits.upKbps*1000/8});
      const start=performance.now();
      await page.goto(route==='book'||route==='table'?shellPath(locale,route):pathFor(locale,route),{waitUntil:'commit'});
      // Capture a paint candidate before Playwright can scroll to test the primary action.
      await page.waitForFunction(()=>(window as unknown as {vitals:Vitals}).vitals.lcp>0,undefined,{timeout:limits.bookingActionMs});
      const primary=page.getByRole('main').locator(route==='table'?'a[data-time]':route==='book'?'a[href="'+shellPath(locale,'table')+'"]':'a[href],button[type="submit"],form button').first();
      await primary.click({trial:true,timeout:limits.bookingActionMs});
      const action=Math.round(performance.now()-start);
      await page.waitForLoadState('networkidle');
      const stats=await page.evaluate(()=>{
        const vitals=(window as unknown as {vitals:Vitals}).vitals;
        const entries=['navigation','resource'].flatMap(type=>performance.getEntriesByType(type) as PerformanceResourceTiming[]);
        const scriptPaths=(urls:string[])=>urls.map(url=>new URL(url))
          .filter(url=>url.origin===location.origin&&url.pathname.endsWith('.js')).map(url=>url.pathname);
        // Chromium skips Next's nomodule polyfill. Count scripts actually requested, including preloads.
        const requested=scriptPaths(entries.filter(entry=>entry.transferSize>0).map(entry=>entry.name));
        const declared=scriptPaths([...document.querySelectorAll<HTMLScriptElement>('script[src]')].map(script=>script.src));
        const heroSources=new Set([...document.querySelectorAll<HTMLImageElement>('[data-editorial-hero]')].map(image=>image.currentSrc));
        const hero=entries.filter(entry=>heroSources.has(entry.name)).reduce((sum,entry)=>sum+entry.transferSize,0);
        return {...vitals,view:entries.reduce((sum,entry)=>sum+entry.transferSize,0),requested,declared,hero};
      });
      const gzipSize=(sources:string[])=>[...new Set(sources)].reduce((total,source)=>
        total+gzipSync(readFileSync(source.startsWith('/_next/')?source.replace('/_next/','.next/'):'public'+source)).length,0);
      const gzip=gzipSize(stats.requested);
      expect(stats.requested).toContain('/shell-controls.js');
      const declaredGzip=gzipSize(stats.declared);
      console.log(JSON.stringify({route,locale,gzip,declaredGzip,view:stats.view,hero:stats.hero,lcp:stats.lcp,cls:stats.cls,action}));
      expect(gzip).toBeLessThanOrEqual(limits.jsKiB*1024);
      expect(stats.view).toBeLessThanOrEqual(limits.viewKiB*1024);
      expect(stats.hero).toBeLessThanOrEqual(limits.heroKiB*1024);
      expect(stats.lcp).toBeLessThanOrEqual(limits.lcpMs);
      expect(stats.cls).toBeLessThanOrEqual(limits.cls);
      expect(action).toBeLessThanOrEqual(limits.bookingActionMs);
      await page.close();
    });
  });
}
