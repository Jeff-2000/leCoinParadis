import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import limits from '../../budgets.json';

const widths=[320,390,768,1440] as const;
const languages=['fr','en'] as const;
const themes=['light','dark'] as const;

async function axe(page:Page) {
  const results=await new AxeBuilder({page}).analyze();
  expect(results.violations.filter(v=>v.impact==='critical'||v.impact==='serious')).toEqual([]);
}

async function checkGeometry(page:Page,width:number) {
  const measurements=await page.evaluate(()=>{
    const tooSmall=[...document.querySelectorAll<HTMLElement>(
      '[data-shell-header] :is(a,button), [data-shell-footer] :is(a,button), [data-book-chooser] :is(a,button)'
    )].filter(el=>{
      const rect=el.getBoundingClientRect();
      return rect.height>0 && (rect.width<44 || rect.height<44);
    }).map(el=>({text:el.textContent, label:el.getAttribute('aria-label'), width:el.offsetWidth,height:el.offsetHeight}));
    return {pageWidth:document.documentElement.scrollWidth,tooSmall};
  });
  expect(measurements.pageWidth).toBeLessThanOrEqual(width);
  expect(measurements.tooSmall).toEqual([]);
}

for(const width of widths)for(const locale of languages)for(const theme of themes) {
  test('shell '+width+' '+locale+' '+theme,async({page},info)=>{
    const fr=locale==='fr';
    await page.setViewportSize({width,height:width===320?568:960});
    // Check System mode follows the OS through the actual layout.
    await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'});
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/'+locale);
    await expect(page.locator('html')).toHaveCSS('color-scheme',theme);
    await expect(page.getByRole('main')).toContainText('Cocody, Riviera Bonoumin, Abidjan');
    await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute('href',/\/en$/);
    await expect(page.locator('link[rel=alternate][hreflang=fr]')).toHaveAttribute('href',/\/fr$/);
    await checkGeometry(page,width);
    await axe(page);
    const header=page.locator('[data-shell-header]');
    const footer=page.locator('[data-shell-footer]');
    await page.evaluate(()=>document.fonts.ready);
    await header.screenshot({path:info.outputPath('header.png')});
    await footer.screenshot({path:info.outputPath('footer-full.png')});

    const book=header.getByRole('link',{name:fr?'Réserver':'Book',exact:true});
    await book.focus();
    await page.keyboard.press('Enter');
    const chooser=page.locator('dialog[data-book-chooser]');
    await expect(chooser).toBeVisible();
    // From 600px the chooser is a dropdown: no Close button, the first choice takes focus.
    const dropdown=width>=600;
    const close=chooser.getByRole('button',{name:fr?'Fermer':'Close'});
    const first=dropdown?chooser.getByRole('link',{name:fr?'Réserver une table':'Book a table'}):close;
    await expect(close).toBeVisible({visible:!dropdown});
    expect(await chooser.evaluate(el=>el.matches(':modal'))).toBe(!dropdown);
    await expect(first).toBeFocused();
    await expect(first).toHaveCSS('outline-width','2px');
    await expect(first).toHaveCSS('outline-offset','2px');
    await axe(page);
    await chooser.screenshot({path:info.outputPath('chooser.png')});
    await page.keyboard.press('Escape');
    await expect(book).toBeFocused();
    if(width<1240){
      const trigger=header.getByRole('link',{name:'Menu',exact:true});
      await trigger.focus();
      await page.keyboard.press('Enter');
      const menu=header.getByRole('dialog',{name:'Menu'});
      if(dropdown) await expect(menu.getByRole('link',{name:fr?'Accueil':'Home',exact:true})).toBeFocused();
      else await expect(menu.getByRole('link').first()).toBeFocused();
      await menu.screenshot({path:info.outputPath('menu.png')});
      await checkGeometry(page,width);
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }

    await page.goto(fr?'/fr/restaurant/reserver':'/en/restaurant/book');
    await checkGeometry(page,width);
    await expect(footer.locator('[data-compact=true]')).toBeVisible();
    await footer.screenshot({path:info.outputPath('footer-compact.png')});
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/);
    expect(errors).toEqual([]);
  });
}

test('appearance changes preserve task, focus, route and reload preference',async({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/en/restaurant/book?review=1#main-content');
  const task=page.getByRole('spinbutton');
  await task.fill('5');
  const header=page.locator('[data-shell-header]');
  await header.getByRole('button',{name:'System'}).click();
  const dialog=header.getByRole('dialog',{name:'Theme'});
  const dark=dialog.getByRole('button',{name:'Dark'});
  await dark.focus();
  await page.keyboard.press('Space');
  await expect(dark).toBeFocused();
  await expect(dark).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page).toHaveURL(/\/en\/restaurant\/book\?review=1#main-content$/);
  await expect(task).toHaveValue('5');
  await page.keyboard.press('Escape');
  await expect(header.getByRole('button',{name:'Dark'})).toBeFocused();
  await header.getByRole('link',{name:'EN · Language'}).click();
  await header.getByRole('dialog',{name:'Language'}).getByRole('link',{name:'Français'}).click();
  await expect(page).toHaveURL(/\/fr\/restaurant\/reserver\?review=1#main-content$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await header.getByRole('button',{name:'Sombre'}).click();
  await header.getByRole('dialog',{name:'Thème'}).getByRole('button',{name:'Clair'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await header.getByRole('dialog',{name:'Thème'}).getByRole('button',{name:'Système'}).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme',/./);
  await expect(page.locator('html')).toHaveCSS('--cp-duration-base',/^(0ms|0s)$/);
});

for(const width of [768,1440]) test('header stays in view and its panels are dropdowns at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/fr/restaurant');
  const header=page.locator('[data-shell-header]');
  await page.mouse.wheel(0,1200);
  await expect(header).toHaveAttribute('data-scrolled','');
  await expect(header).toBeInViewport();
  const names={'language-dialog':'FR · Langue','book-dialog':'Réserver',...(width<1240&&{'mobile-dialog':'Menu'})};
  const triggers=[...Object.entries(names).map(([id,name])=>[id,header.getByRole('link',{name,exact:true})] as const),
    ['appearance-dialog',header.locator('[data-shell-dialog=appearance-dialog]')] as const];
  for(const [id,trigger] of triggers) {
    const panel=page.locator('#'+id);
    await trigger.click();
    await expect(panel).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
    expect(await panel.evaluate(el=>el.matches(':modal'))).toBe(false);
    const [button,box]=[await trigger.boundingBox(),await panel.boundingBox()];
    expect(box!.y).toBeGreaterThanOrEqual(button!.y+button!.height);
    expect(box!.y-button!.y-button!.height).toBeLessThan(32);
    expect(Math.abs(box!.x+box!.width-button!.x-button!.width)).toBeLessThan(2);
    expect(box!.x).toBeGreaterThanOrEqual(0);
  }
  // Same trigger closes, outside press closes, Escape closes and returns focus, Tab leaves.
  const theme=triggers.at(-1)![1], panel=page.locator('#appearance-dialog');
  await theme.click();
  await expect(panel).toBeHidden();
  await expect(theme).toHaveAttribute('aria-expanded','false');
  await theme.click();
  await page.mouse.click(40,700);
  await expect(panel).toBeHidden();
  await theme.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(theme).toBeFocused();
  await page.keyboard.press('Enter');
  for(let i=0;i<3;i++) await page.keyboard.press('Tab');
  await expect(panel).toBeHidden();
});

test('reduced transparency keeps header chrome opaque',async({page,context})=>{
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});
  await page.goto('/fr');
  const surface=page.locator('[data-shell-header] [data-surface=glass] > div');
  await expect(surface).toHaveCSS('backdrop-filter','none');
  await expect(surface).toHaveCSS('background-color','rgb(252, 247, 235)');
});

test('mobile navigation, locale and booking links work without scripting',async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,baseURL,viewport:{width:320,height:568}});
  const page=await context.newPage();
  try {
    await page.goto('/fr');
    const header=page.locator('[data-shell-header]');
    await header.getByRole('link',{name:'Menu',exact:true}).click();
    await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Restaurant'}).click();
    await expect(page).toHaveURL(/\/fr\/restaurant$/);
    await header.getByRole('link',{name:'Réserver',exact:true}).click();
    await expect(page).toHaveURL(/\/fr\/reserver$/);
    await page.getByRole('main').getByRole('link',{name:'Réserver une table'}).click();
    await expect(page).toHaveURL(/\/fr\/restaurant\/reserver$/);
    await page.locator('[data-shell-footer]').getByRole('link',{name:/FR \/ EN/}).click();
    await expect(page).toHaveURL(/\/en\/restaurant\/book$/);
  } finally {await context.close();}
});

test('localized missing destination supplies a recovery link',async({page})=>{
  const response=await page.goto('/en/missing-review-destination');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('main').getByRole('heading')).toHaveText('Page not found');
  await expect(page.getByRole('link',{name:'Back to home'})).toHaveAttribute('href','/en');
});

test('the saved tab preference applies before the interaction script loads',async({page})=>{
  await page.emulateMedia({colorScheme:'light'});
  await page.addInitScript(()=>{sessionStorage.setItem('cp-shell-appearance','dark');});
  await page.route('**/shell-controls.js',route=>route.abort());
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
});

test('first booking action stays within 4 seconds on emulated 4G',async({page},info)=>{
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Network.emulateNetworkConditions',{
    offline:false,latency:limits.rttMs,
    downloadThroughput:limits.downKbps*1000/8,uploadThroughput:limits.upKbps*1000/8,
  });
  await page.setViewportSize({width:390,height:844});
  const start=Date.now();
  await page.goto('/fr',{waitUntil:'domcontentloaded'});
  const book=page.locator('[data-shell-header]').getByRole('link',{name:'Réserver',exact:true});
  await book.click();
  // Native booking index also counts as a working first action before hydration.
  await expect.poll(async()=>page.url().endsWith('/fr/reserver')||await page.locator('dialog[data-book-chooser]').isVisible()).toBe(true);
  const elapsedMs=Date.now()-start;
  console.log({shellBookingActionMs:elapsedMs});
  expect(elapsedMs).toBeLessThanOrEqual(limits.bookingActionMs);
  await info.attach('entry-feedback.json',{body:JSON.stringify({elapsedMs}),contentType:'application/json'});
});
