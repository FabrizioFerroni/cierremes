import { test, expect } from '@playwright/test';

test.describe('SEO básico', () => {
  test('tiene un único h1 y jerarquía visible', async ({ page }) => {
    await page.goto('/');
    const h1s = page.locator('h1');
    await expect(h1s).toHaveCount(1);
    await expect(h1s.first()).toBeVisible();
    await expect(h1s.first()).not.toBeEmpty();
  });

  test('title y meta description presentes y únicos', async ({ page }) => {
    await page.goto('/');
    const title = await page.title();
    expect(title).toBeTruthy();
    expect(title.length).toBeGreaterThan(10);
    expect(title.toLowerCase()).toContain('cierremes');

    const descriptions = page.locator('meta[name="description"]');
    await expect(descriptions).toHaveCount(1);
    const content = await descriptions.first().getAttribute('content');
    expect(content).toBeTruthy();
    expect(content!.length).toBeGreaterThan(30);
    expect(content!.length).toBeLessThanOrEqual(170);
  });

  test('html lang es español y canonical presente', async ({ page }) => {
    await page.goto('/');
    const lang = await page.locator('html').getAttribute('lang');
    expect(lang).toBe('es');

    const canonicals = page.locator('link[rel="canonical"]');
    await expect(canonicals).toHaveCount(1);
    const href = await canonicals.first().getAttribute('href');
    expect(href).toBeTruthy();
    expect(href).toMatch(/^https?:\/\//);
  });

  test('Open Graph y Twitter cards', async ({ page }) => {
    await page.goto('/');
    const ogTitle = page.locator('meta[property="og:title"]');
    const ogDesc = page.locator('meta[property="og:description"]');
    const ogImage = page.locator('meta[property="og:image"]');
    const ogUrl = page.locator('meta[property="og:url"]');
    const ogType = page.locator('meta[property="og:type"]');

    await expect(ogTitle).toHaveCount(1);
    await expect(ogDesc).toHaveCount(1);
    await expect(ogImage).toHaveCount(1);
    await expect(ogUrl).toHaveCount(1);
    await expect(ogType).toHaveCount(1);

    expect((await ogTitle.getAttribute('content'))?.length).toBeGreaterThan(5);
    expect((await ogDesc.getAttribute('content'))?.length).toBeGreaterThan(20);
    expect((await ogImage.getAttribute('content'))).toMatch(/^https?:\/\/|^\//);
    expect((await ogUrl.getAttribute('content'))).toMatch(/^https?:\/\//);

    const twCard = page.locator('meta[name="twitter:card"]');
    const twTitle = page.locator('meta[name="twitter:title"]');
    const twDesc = page.locator('meta[name="twitter:description"]');
    const twImage = page.locator('meta[name="twitter:image"]');
    await expect(twCard).toHaveCount(1);
    await expect(twTitle).toHaveCount(1);
    await expect(twDesc).toHaveCount(1);
    await expect(twImage).toHaveCount(1);
    expect(await twCard.getAttribute('content')).toMatch(/summary_large_image|summary/);
  });

  test('JSON-LD SoftwareApplication válido', async ({ page }) => {
    await page.goto('/');
    const scripts = page.locator('script[type="application/ld+json"]');
    const count = await scripts.count();
    expect(count).toBeGreaterThan(0);

    const contents: any[] = [];
    for (let i = 0; i < count; i++) {
      const raw = await scripts.nth(i).textContent();
      expect(raw).toBeTruthy();
      contents.push(JSON.parse(raw!));
    }
    // aplanar @graph si existe
    const all = contents.flatMap(c => Array.isArray(c) ? c : (c['@graph'] ? c['@graph'] : [c]));
    const app = all.find(x => x['@type'] === 'SoftwareApplication' || x['@type']?.includes?.('SoftwareApplication'));
    expect(app, 'debe existir JSON-LD SoftwareApplication').toBeTruthy();
    expect(app.name).toMatch(/CierreMes/i);
    expect(app.applicationCategory).toBeTruthy();
    expect(app.operatingSystem).toBeTruthy();
    expect(app.description).toBeTruthy();
    // offers / precio (Free + Pro) deben estar representados
    const offers = Array.isArray(app.offers) ? app.offers : (app.offers ? [app.offers] : []);
    expect(offers.length).toBeGreaterThanOrEqual(1);
  });

  test('todas las imágenes tienen alt', async ({ page }) => {
    await page.goto('/');
    const imgs = page.locator('img');
    const count = await imgs.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const img = imgs.nth(i);
      const alt = await img.getAttribute('alt');
      const ariaHidden = await img.getAttribute('aria-hidden');
      const role = await img.getAttribute('role');
      // decorativa: aria-hidden o role=presentation; si no, alt no vacío
      const decorative = ariaHidden === 'true' || role === 'presentation';
      if (!decorative) {
        expect(alt, `img #${i} src=${await img.getAttribute('src')} debe tener alt`).toBeTruthy();
        expect(alt!.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('enlaces tienen texto descriptivo (no "click aquí")', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('a[href]');
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const a = links.nth(i);
      if (!(await a.isVisible().catch(() => false))) continue;
      const text = ((await a.textContent()) || '').trim();
      const aria = (await a.getAttribute('aria-label')) || '';
      const titleAttr = (await a.getAttribute('title')) || '';
      const hasImgAlt = await a.locator('img[alt]').count() > 0;
      const label = (text || aria || titleAttr).trim();
      expect(label.length > 0 || hasImgAlt, `link #${i} href=${await a.getAttribute('href')} sin texto`).toBeTruthy();
      expect(label.toLowerCase()).not.toBe('click aquí');
      expect(label.toLowerCase()).not.toBe('aquí');
    }
  });
});

test.describe('Archivos SEO', () => {
  test('robots.txt existe y referencia sitemap', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body.toLowerCase()).toContain('user-agent');
    expect(body.toLowerCase()).toContain('sitemap');
  });

  test('sitemap.xml existe y contiene la URL principal', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain('<urlset');
    expect(body).toMatch(/<loc>.*\/?<\/loc>/);
    expect(body.toLowerCase()).toContain('cierremes');
  });
});
