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
  await value.click();
  await expect(value.locator('..')).toHaveAttribute('open','');
  await value.locator('..').getByRole('button',{name:'Retour au recto'}).click();
  await expect(value.locator('..')).not.toHaveAttribute('open','');
  await expect(value).toBeFocused();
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
      heading:await page.locator('#valeurs h2').boundingBox(),
    };
    expect(box.heading!.y).toBeGreaterThanOrEqual(box.header!.y+box.header!.height);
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
    await expect(story.locator('[data-story-face]').nth(i)).toBeVisible();
  }
  const fallback=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    await fallback.goto('/fr/le-lieu#galerie');
    await expect(fallback.locator('#galerie [data-gallery-slide]')).toHaveCount(5);
    await fallback.getByRole('link',{name:/Visuel d’ambiance 1/}).click();
    await expect(fallback).toHaveURL(/\/editorial\/home\.webp$/);
  } finally {
    await fallback.close();
  }
});

test('coverflow changes the centered slide and the logo rail can be paused',async({page})=>{
  await page.setViewportSize({width:1440,height:950});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/en/the-venue');
  const gallery=page.locator('[data-coverflow]');
  await gallery.scrollIntoViewIfNeeded();
  const third=gallery.getByRole('button',{name:'Concept image 3'});
  await third.click();
  await expect(third).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>gallery.locator('[data-gallery-slide]').nth(2).evaluate(slide=>
    Number.parseFloat(getComputedStyle(slide).getPropertyValue('--slide-scale')))).toBeGreaterThan(1.035);
  const pause=page.getByRole('button',{name:'Pause logo motion'});
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed','true');
});

test('the venue map loads Google only on demand and calculates location distance locally',async({page,context})=>{
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({latitude:5.36,longitude:-3.98});
  let requests=0;
  await page.route('https://maps.google.com/**',route=>{
    requests++;
    return route.fulfill({contentType:'text/html',body:'<title>Google Maps fixture</title>'});
  });
  await page.goto('/en/the-venue#visite');
  const map=page.locator('[data-venue-map]');
  await expect(map.locator('iframe')).toHaveCount(0);
  expect(requests).toBe(0);
  await map.getByRole('button',{name:'Use my location'}).click();
  await expect(map.locator('iframe')).toHaveAttribute('src',/^https:\/\/maps\.google\.com\/maps\?/);
  await expect(map.getByRole('status')).toContainText('straight-line');
  await expect(map.locator('[data-venue-distance]')).toContainText('Your location');
  await expect(map.locator('[data-venue-distance]')).toContainText('Le Coin Paradis');
  expect(requests).toBe(1);
});

test('the keyed Google map uses the active theme, two pins and a distance on the line',async({page,context})=>{
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({latitude:5.36,longitude:-3.98});
  await page.route('**/en/the-venue', async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text()).replace(' data-map-embed=',' data-map-key="fixture" data-map-embed=')});
  });
  await page.route('https://maps.googleapis.com/maps/api/js?**',route=>route.fulfill({
    contentType:'text/javascript',
    body:`
      class MapFixture {
        constructor(surface,options) { this.surface=surface; surface.dataset.scheme=options.colorScheme; }
        fitBounds() {}
      }
      class MarkerFixture {
        constructor({map,title}) { this.map=map; this.title=title; }
        append(content) {
          if (this.title) {
            const pin=document.createElement('span'); pin.dataset.pin=this.title; this.map.surface.append(pin);
          } else this.map.surface.append(content);
        }
      }
      window.google={maps:{
        importLibrary:async id=>id==='maps'?{Map:MapFixture}:{AdvancedMarkerElement:MarkerFixture,PinElement:class{}},
        Polyline:class {constructor({map}) {map.surface.dataset.line='true';}},
        LatLngBounds:class {extend(){}},
        geometry:{spherical:{interpolate:()=>({lat:5.357831,lng:-3.9764565})}},
        event:{addListenerOnce(){}}
      }};
      window.__cpVenueMapsReady();`,
  }));
  await page.emulateMedia({colorScheme:'dark'});
  await page.goto('/en/the-venue#visite');
  const map=page.locator('[data-venue-map]');
  await map.getByRole('button',{name:'Use my location'}).click();
  const surface=map.locator('[data-google-surface]');
  await expect(surface).toHaveAttribute('data-scheme','DARK');
  await expect(surface).toHaveAttribute('data-line','true');
  await expect(surface.locator('[data-pin]')).toHaveCount(2);
  await expect(surface).toContainText('921 m');
  await page.evaluate(()=>{document.documentElement.dataset.theme='light';});
  await expect(surface).toHaveAttribute('data-scheme','LIGHT');
  await expect(surface.locator('[data-pin]')).toHaveCount(2);
});
