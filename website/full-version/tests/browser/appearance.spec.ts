import { expect, test } from '@playwright/test';

test('masked icon follows the system foreground in forced colors', async ({page}) => {
  await page.emulateMedia({forcedColors: 'active'});
  await page.goto('/design?section=controls');
  const inverseButton = page.locator('[data-master="74:112"] button').last();
  const icon = inverseButton.locator('[data-icon]');

  await expect(icon).toHaveCSS('forced-color-adjust', 'preserve-parent-color');
  await expect(icon).toHaveCSS('background-color', await inverseButton.evaluate(
    button => getComputedStyle(button).color,
  ));
});

test('glass chrome uses an opaque surface when reduced transparency is requested', async ({page, context}) => {
  await page.goto('/design?section=controls&theme=light');
  const glassBar = page.locator('[data-master="79:309"] [data-surface="glass"] > div').first();
  await expect(glassBar).toHaveCSS('backdrop-filter', 'blur(20px)');
  await expect(glassBar).toHaveCSS('background-color', /rgba\(/);

  const session = await context.newCDPSession(page);
  await session.send('Emulation.setEmulatedMedia', {
    features: [{name: 'prefers-reduced-transparency', value: 'reduce'}],
  });
  await expect(glassBar).toHaveCSS('backdrop-filter', 'none');
  await expect(glassBar).toHaveCSS('background-color', 'rgb(252, 247, 235)');
  await expect(glassBar).toHaveCSS('border-top-color', 'rgb(186, 165, 135)');
});
