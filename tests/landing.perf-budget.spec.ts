import { test, expect } from '@playwright/test';

test.describe('Presupuesto de rendimiento (LCP, imágenes WebP y JS mínimo)', () => {
  test('precarga la imagen LCP del hero con preload y fetchpriority=high', async ({ page }) => {
    await page.goto('/');

    const preload = page.locator('head link[rel="preload"][as="image"]').first();
    await expect(preload).toHaveCount(1);
    const href = await preload.getAttribute('href');
    expect(href).toMatch(/mockup-hero-suite.*\.webp/);

    const heroImg = page.locator('.hero-mockup img.illus-light').first();
    await expect(heroImg).toHaveAttribute('fetchpriority', 'high');
    await expect(heroImg).toHaveAttribute('width', /\d+/);
    await expect(heroImg).toHaveAttribute('height', /\d+/);
  });

  test('el hero y las ilustraciones usan <picture> con WebP responsivo y lazy-loading debajo del pliegue', async ({ page }) => {
    await page.goto('/');

    const heroWebpSource = page.locator('.hero-mockup picture source[type="image/webp"]').first();
    await expect(heroWebpSource).toHaveCount(1);
    const srcset = await heroWebpSource.getAttribute('srcset');
    const sizes = await heroWebpSource.getAttribute('sizes');
    expect(srcset).toMatch(/\.webp\s+\d+w/);
    expect(sizes).toBeTruthy();

    const showcaseSources = page.locator('.illus-frame picture source[type="image/webp"]');
    expect(await showcaseSources.count()).toBeGreaterThanOrEqual(4);

    const showcaseImgs = page.locator('.illus-frame img');
    const count = await showcaseImgs.count();
    expect(count).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < count; i++) {
      await expect(showcaseImgs.nth(i)).toHaveAttribute('loading', 'lazy');
    }
  });

  test('la imagen WebP del hero pesa menos de 120 KiB', async ({ request }) => {
    const res = await request.get('/assets/mockups/mockup-hero-suite-1100.webp');
    expect(res.status()).toBe(200);
    const body = await res.body();
    expect(body.length, `mockup-hero-suite-1100.webp pesa ${body.length} bytes`).toBeLessThan(120 * 1024);
  });

  test('el JS inline propio de la página pesa menos de 5 KiB', async ({ page }) => {
    await page.goto('/');
    const inlineJsBytes = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('script:not([src]):not([type="application/ld+json"])'))
        .reduce((sum, s) => sum + (s.textContent || '').length, 0);
    });
    expect(inlineJsBytes).toBeGreaterThan(0);
    expect(inlineJsBytes).toBeLessThan(5 * 1024);
  });
});
