import { test, expect } from '@playwright/test';

const viewports = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
];

for (const vp of viewports) {
  test.describe(`Responsive ${vp.name} (${vp.width}x${vp.height})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('no hay desborde horizontal', async ({ page }) => {
      await page.goto('/');
      // esperar contenido principal
      await expect(page.locator('body')).toBeVisible();
      const overflow = await page.evaluate(() => {
        const el = document.documentElement;
        return {
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          bodyScrollWidth: document.body.scrollWidth,
          bodyClientWidth: document.body.clientWidth,
        };
      });
      expect(overflow.scrollWidth, `scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth}`).toBeLessThanOrEqual(overflow.clientWidth + 2);
      expect(overflow.bodyScrollWidth).toBeLessThanOrEqual(overflow.bodyClientWidth + 2);
    });

    test('el contenido principal es visible (mobile first)', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('h1')).toBeVisible();
      const h1Box = await page.locator('h1').boundingBox();
      expect(h1Box).not.toBeNull();
      expect(h1Box!.width).toBeGreaterThan(0);
      expect(h1Box!.width).toBeLessThanOrEqual(vp.width);
    });
  });
}

test.describe('Navegación móvil usable', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('muestra control de menú en móvil y permite navegar a secciones', async ({ page }) => {
    await page.goto('/');

    // En móvil debe existir un control de menú (hamburguesa) visible.
    const menuButton = page.getByRole('button', { name: /menú|menu|abrir navegación|navegación/i }).first();
    const menuButtonAlt = page.locator('[data-menu-toggle], [aria-controls="mobile-menu"], button[aria-expanded]').first();
    const visibleMenuControl = (await menuButton.isVisible().catch(() => false)) ? menuButton : menuButtonAlt;
    await expect(visibleMenuControl).toBeVisible();

    // Abrir menú y verificar enlaces de navegación.
    await visibleMenuControl.click();
    const nav = page.locator('nav');
    await expect(nav.first()).toBeVisible();

    // Los links principales deben ser usables en móvil (visibles tras abrir menú).
    const featuresLink = page.getByRole('link', { name: /funciones/i }).first();
    const pricingLink = page.getByRole('link', { name: /precios/i }).first();
    const howLink = page.getByRole('link', { name: /cómo funciona|como funciona/i }).first();
    await expect(featuresLink).toBeVisible();
    await expect(pricingLink).toBeVisible();
    await expect(howLink).toBeVisible();

    // Navegación real a ancla de precios.
    await pricingLink.click();
    await expect(page).toHaveURL(/#precios|#planes|#pricing/);
    await expect(page.locator('#precios, #planes, [data-section="precios"]').first()).toBeVisible();
  });

  test('el CTA principal es visible y tocable en móvil', async ({ page }) => {
    await page.goto('/');
    const cta = page.getByRole('link', { name: /empezar gratis|crear cuenta gratis|probar gratis|comenzar/i }).first();
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(40); // objetivo táctil razonable
  });
});
