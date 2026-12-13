import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('venue chapters, values and gallery work by keyboard',async({page})=>{
  await page.goto('/fr/le-lieu');
  const rail=page.getByRole('navigation',{name:'Chapitres du lieu'});
  await rail.getByRole('link',{name:'Les valeurs'}).click();
  await expect(rail.getByRole('link',{name:'Les valeurs'})).toHaveAttribute('aria-current','location');
  const value=page.locator('#valeurs summary').first();
  await value.focus();
  await value.press('Enter');
  await expect(value.locator('..')).toHaveAttribute('open','');
  await value.press('Space');
  await expect(value.locator('..')).not.toHaveAttribute('open','');
  const image=page.getByRole('link',{name:'Visuel d’ambiance 1'});
  await image.focus();
  await image.press('Enter');
  await expect(page.getByRole('dialog',{name:'Visuel d’ambiance 1'})).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog',{name:'Visuel d’ambiance 2'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(image).toBeFocused();
  const a11y=await new AxeBuilder({page}).analyze();
  expect(a11y.violations.filter(item=>item.impact==='serious'||item.impact==='critical')).toEqual([]);
});

test('the chapter rail and anchor headings clear the sticky shell',async({page})=>{
  for(const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:780});
    await page.goto('/fr/le-lieu');
    const rail=page.getByRole('navigation',{name:'Chapitres du lieu'});
    await rail.getByRole('link',{name:'Les valeurs'}).click();
    await expect(rail.getByRole('link',{name:'Les valeurs'})).toHaveAttribute('aria-current','location');
    const box={
      header:await page.locator('[data-shell-header]').boundingBox(),
      rail:await rail.boundingBox(),
      heading:await page.locator('#valeurs h2').boundingBox(),
    };
    expect(box.rail!.y).toBeGreaterThanOrEqual(box.header!.y+box.header!.height);
    expect(box.heading!.y).toBeGreaterThanOrEqual(box.rail!.y+box.rail!.height);
  }
});

test('the story follows each of its five chapters and the gallery has a native fallback',async({page,browser,baseURL})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/en/the-venue');
  const story=page.locator('[data-story]');
  const chapters=story.locator('[data-story-step]');
  await expect(chapters).toHaveCount(5);
  for(let i=0;i<5;i++) {
    await chapters.nth(i).evaluate(chapter=>chapter.scrollIntoView({block:'center'}));
    await expect(story).toHaveAttribute('data-story-progress',String(i+1));
    await expect(story.locator('[data-story-letter][data-reached]')).toHaveCount(i+1);
  }
  const fallback=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    await fallback.goto('/fr/le-lieu#galerie');
    await expect(fallback.locator('#galerie figcaption:visible')).toHaveCount(2);
    await fallback.getByRole('link',{name:/Visuel d’ambiance 1/}).click();
    await expect(fallback).toHaveURL(/\/editorial\/home\.webp$/);
  } finally {
    await fallback.close();
  }
});
