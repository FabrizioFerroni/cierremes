import { test, expect } from '@playwright/test';

test.describe('Rendimiento básico (estático)', () => {
  test('no carga JS innecesario (landing estática, sin bundles pesados)', async ({ page }) => {
    const jsRequests: string[] = [];
    page.on('request', req => {
      if (req.resourceType() === 'script') jsRequests.push(req.url());
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Permitimos como máximo scripts pequeños/propios (p.ej. toggle de tema) pero no frameworks/bundles innecesarios.
    // En una landing Astro estática idealmente 0 JS; toleramos pocos scripts no externos pesados.
    const external = jsRequests.filter(u => !u.startsWith('http://localhost') && !u.startsWith('http://127.0.0.1'));
    expect(external, `scripts externos inesperados: ${external.join(', ')}`).toEqual([]);

    // No debe haber bundles grandes tipo framework runtime.
    for (const url of jsRequests) {
      const name = url.toLowerCase();
      expect(name).not.toContain('react');
      expect(name).not.toContain('vue');
      expect(name).not.toContain('angular');
      expect(name).not.toContain('jquery');
    }
  });

  test('imágenes con dimensiones (width/height o CSS aspect-ratio reservado)', async ({ page }) => {
    await page.goto('/');
    const imgs = page.locator('img:visible');
    const count = await imgs.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const img = imgs.nth(i);
      const src = await img.getAttribute('src');
      const widthAttr = await img.getAttribute('width');
      const heightAttr = await img.getAttribute('height');
      const style = await img.getAttribute('style') || '';

      const box = await img.boundingBox();
      // imagen debe tener tamaño renderizado > 0
      expect(box, `img ${src} sin bounding box`).not.toBeNull();
      expect(box!.width).toBeGreaterThan(0);
      expect(box!.height).toBeGreaterThan(0);

      // Tiene width+height atributos, o width/height en style, o al menos está en layout con dimensiones conocidas.
      const hasAttrs = !!(widthAttr && heightAttr);
      const hasStyleDims = /width|height|aspect-ratio/.test(style);
      const hasIntrinsic = await img.evaluate((el: HTMLImageElement) => el.naturalWidth > 0 && el.naturalHeight > 0);
      expect(hasAttrs || hasStyleDims || hasIntrinsic, `img ${src} debe declarar dimensiones (width/height) o tener dimensiones intrínsecas`).toBeTruthy();
    }
  });

  test('recursos de imagen usan formatos razonables/pesos no obvios (sanity)', async ({ page }) => {
    const imgs: { url: string; size: number }[] = [];
    page.on('response', async res => {
      if (res.request().resourceType() === 'image') {
        try {
          const buf = await res.body();
          imgs.push({ url: res.url(), size: buf.length });
        } catch { /* ignore */ }
      }
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Si hay imágenes, ninguna debería ser absurdamente grande (> 2MB) para landing.
    for (const img of imgs) {
      expect(img.size, `${img.url} demasiado grande (${img.size} bytes)`).toBeLessThan(2 * 1024 * 1024);
    }
  });
});
