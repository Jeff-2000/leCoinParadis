import {expect, test} from '@playwright/test';

for (const [width, locale] of [[320, 'fr'], [390, 'en'], [768, 'fr'], [1440, 'en']] as const) {
  test(`Restaurant focus stays visible after skipping to content at ${width}px`, async ({page}) => {
    const french = locale === 'fr';
    await page.setViewportSize({width, height: width === 320 ? 568 : 900});
    await page.goto(french ? '/fr/restaurant/reserver' : '/en/restaurant/book');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', {name: french ? 'Aller au contenu' : 'Skip to content'})).toBeFocused();
    await page.keyboard.press('Enter');
    const main = page.getByRole('main');
    await expect(main).toBeFocused();
    await page.keyboard.press('Tab');
    const back = main.getByRole('link', {name: french ? 'Retour' : 'Back', exact: true});
    await expect(back).toBeFocused();
    await expect.poll(() => back.evaluate(link => {
      const bounds = link.getBoundingClientRect();
      const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
      return link.contains(hit);
    })).toBe(true);

    await page.evaluate(() => window.scrollTo(0, 0));
    const dialogId = width < 600 ? 'mobile-dialog' : 'appearance-dialog';
    const trigger = page.locator('[data-shell-dialog="' + dialogId + '"]');
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('#' + dialogId);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();

    if (width >= 600) {
      await page.locator('[data-shell-dialog="language-dialog"]').click();
      const languages = page.locator('#language-dialog');
      const currentName = french ? 'Français' : 'English';
      const current = languages.locator('[aria-current="true"]');
      await expect(current).toContainText(currentName);
      await expect(languages.getByRole('link', {name: new RegExp(currentName)})).toHaveCount(0);
      const other = languages.getByRole('link', {name: french ? /English/ : /Français/});
      await expect(other).toHaveAttribute('href', french ? '/en/restaurant/book' : '/fr/restaurant/reserver');
      await other.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('html')).toHaveAttribute('lang', french ? 'en' : 'fr');
      await expect(page).toHaveURL(french ? '/en/restaurant/book#main-content' : '/fr/restaurant/reserver#main-content');
    }
  });
}
