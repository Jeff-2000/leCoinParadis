import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { iconIds } from '../../src/components/icon-names';
import controls from '../../src/components/controls/registry.json';
import content from '../../src/components/content/registry.json';
import booking from '../../src/components/booking/registry.json';

const ids = [...controls, ...content, ...booking].map(item=>item.id).concat(Object.values(iconIds));
const sections = ['foundations','controls','content','booking','motion','icons'];

async function open(page: Page, section: string) {
  if (page.viewportSize()!.width < 768) await page.locator('[data-index]').selectOption(section);
  else await page.locator('[data-section="'+section+'"]').click();
  await page.locator('[data-catalogue="'+section+'"]').waitFor();
  if (!['motion','foundations'].includes(section)) await page.locator('[data-master]').first().waitFor();
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
}

for(const [width,lang,theme] of [[320,'fr','light'],[390,'en','dark'],[768,'fr','dark'],[1440,'en','light']] as const) {
  test('catalogue '+width+' '+lang+' '+theme,async({page})=>{
    test.setTimeout(120000);
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.setViewportSize({width,height:800});
    await page.goto('/design?theme='+theme+'&lang='+lang);
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('html')).toHaveCSS('color-scheme',theme);
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-language]')).toBeFocused();
    await expect(page.locator(':focus')).toHaveCSS('outline-width','2px');
    await expect(page.locator(':focus')).toHaveCSS('outline-offset','2px');
    const seen = new Set<string>();
    for(const section of sections){
      await open(page,section);
      const {overflow,small,masters}=await page.evaluate(()=>{
        const small=[...document.querySelectorAll<HTMLElement>('button,input,textarea,select,summary,a[href]')].filter(node=>{
          const r=(node.closest('label')??node).getBoundingClientRect();
          return r.width && r.height && (r.width<44 || r.height<44);
        }).map(el=>el.outerHTML.slice(0,100));
        return {overflow:document.documentElement.scrollWidth-innerWidth,small,
          masters:[...document.querySelectorAll<HTMLElement>('[data-master]')].map(el=>el.dataset.master!)};
      });
      masters.forEach(id=>seen.add(id));
      expect(overflow,section).toBe(0);
      expect(small,section).toEqual([]);
      const report=await new AxeBuilder({page}).analyze();
      expect(report.violations.filter(v=>['critical','serious'].includes(v.impact??'')),section).toEqual([]);
      if(section==='foundations'){
        await expect(page.locator('[data-style]')).toHaveCount(12);
        const fonts=await page.evaluate(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.style));
        expect(fonts.join()).toContain('Cormorant Garamond');
        expect(fonts.join()).toContain('DM Sans');
        expect(fonts.join()).toContain('italic');
      }
      if(section==='motion')expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0);
      if(section==='booking'){
        const days=page.locator('[data-master="75:131"] [role=grid]').first();
        expect(await days.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
        await expect(days.locator('[aria-disabled=true]').first()).toHaveCSS('text-decoration-line','line-through');
      }
    }
    expect([...seen].sort()).toEqual(ids.toSorted());
    expect(errors).toEqual([]);
  });
}

test('keyboard, dialogs, theme, translated form and sample payment selection',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/design?section=controls');
  const field=page.locator('[data-master="75:87"] input');
  await field.fill('Test');
  const language=page.locator('[data-language]');
  await language.click();
  await page.locator('[data-appearance=dark]').click();
  await expect(field).toHaveValue('Test');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await open(page,'content');
  const launch=page.locator('[data-master="108:977"] button[aria-haspopup=dialog]').first();
  await launch.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('dialog[open] button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(launch).toBeFocused();
  await open(page,'booking');
  const activeDay=page.locator('[role=grid] button[tabindex="0"]').first();
  await activeDay.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(':focus')).toHaveAttribute('data-date','2026-12-19');
  await page.keyboard.press('PageDown');
  await expect(page.locator(':focus')).toHaveAttribute('data-date','2027-01-19');
  const methods=page.getByRole('radio');
  await expect(methods).toHaveCount(3);
  await methods.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(methods.nth(1)).toBeChecked();
  await page.locator('[data-master="75:143"] button').last().click();
  await language.click();
  await page.locator('[data-appearance=light]').click();
  await expect(methods.nth(1)).toBeChecked();
  await expect(page.locator('output').first()).toContainText('3 personnes');
  await page.locator('header select').last().selectOption('768');
  await expect(page.frameLocator('iframe').locator('[data-master="75:143"]')).toBeVisible();
});

test('motion tiers and user override',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/design?section=motion');
  const tier=page.locator('main select');
  const baseMs=()=>page.evaluate(()=>{
    const token=getComputedStyle(document.documentElement).getPropertyValue('--cp-duration-base').trim();
    return parseFloat(token)*(token.endsWith('ms')?1:1000);
  });
  for(const [mode,duration] of [['full',320],['lite',240],['reduced',0]] as const){
    await tier.selectOption(mode);
    await expect.poll(baseMs).toBe(duration);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await tier.selectOption('full');
  await expect.poll(baseMs).toBe(0);
});

test('menu opens on its close control and restores keyboard focus', async ({page}) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({width, height: 760});
    await page.goto('/design?section=controls&lang=en&theme=dark');
    const trigger = page.locator('[data-master="79:309"]').getByRole('button', {name: 'Menu', exact: true}).first();
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', {name: 'Menu'});
    await expect(dialog.getByRole('button', {name: 'Close'})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
});

test('fixed preview keeps input and synchronizes appearance and language', async ({page}) => {
  await page.goto('/design?section=controls');
  const fluidField = page.locator('[data-fluid] [data-master="75:87"] input');
  await fluidField.fill('Fluid specimen');
  const width = page.locator('header select').last();
  await width.selectOption('320');
  const preview = page.frameLocator('iframe');
  const previewField = preview.locator('[data-master="75:87"] input');
  await previewField.fill('Fixed specimen');
  await page.locator('[data-appearance=dark]').click();
  await expect(preview.locator('html')).toHaveCSS('color-scheme', 'dark');
  await page.locator('[data-language]').click();
  await expect(preview.locator('html')).toHaveAttribute('lang', 'en');
  await expect(previewField).toHaveValue('Fixed specimen');
  await preview.locator('[data-master="74:141"] button').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await width.selectOption('390');
  await expect(previewField).toHaveValue('Fixed specimen');
  await width.selectOption('0');
  await expect(fluidField).toHaveValue('Fluid specimen');
});

test('phone footer displays both approved layouts', async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto('/design?section=controls&lang=en');
  const footer = page.locator('[data-master="80:572"]');
  const hours = footer.getByText('Opening hours', {exact: true});
  const variant = page.getByRole('combobox', {name: 'Mobile footer variant'});
  await expect(footer.locator('[data-compact="true"]')).toHaveCount(1);
  await expect(hours).toBeHidden();
  await variant.selectOption('full');
  await expect(hours).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});
