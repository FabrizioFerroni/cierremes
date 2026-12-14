import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://cierremes.app';
const OG_IMAGE_URL = `${SITE_URL}/assets/banners/banner-social-og-1200x630.png`;

const PUBLIC_PAGES = [
  { route: '/', canonical: `${SITE_URL}/` },
  { route: '/privacidad', canonical: `${SITE_URL}/privacidad` },
  { route: '/terminos', canonical: `${SITE_URL}/terminos` },
];

test.describe('SEO avanzado: Open Graph, sitemap y noindex', () => {
  for (const { route, canonical } of PUBLIC_PAGES) {
    test(`${route} tiene etiquetas OG y Twitter completas y sin noindex`, async ({ page }) => {
      await page.goto(route);

      // Sin noindex en meta robots / googlebot
      const robotsMetas = page.locator('meta[name="robots"], meta[name="googlebot"]');
      const robotsCount = await robotsMetas.count();
      for (let i = 0; i < robotsCount; i++) {
        const content = (await robotsMetas.nth(i).getAttribute('content')) ?? '';
        expect(content.toLowerCase()).not.toContain('noindex');
      }

      // Un único h1 en el documento (sin contaminación de astro-dev-toolbar)
      await expect(page.locator('astro-dev-toolbar')).toHaveCount(0);
      await expect(page.locator('h1')).toHaveCount(1);

      // Open Graph completo
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'CierreMes');
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'es_AR');
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', OG_IMAGE_URL);
      await expect(page.locator('meta[property="og:image:secure_url"]')).toHaveAttribute('content', OG_IMAGE_URL);
      await expect(page.locator('meta[property="og:image:type"]')).toHaveAttribute('content', 'image/png');
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
      await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');

      const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
      const ogDesc = await page.locator('meta[property="og:description"]').getAttribute('content');
      const ogImgAlt = await page.locator('meta[property="og:image:alt"]').getAttribute('content');
      expect(ogTitle?.trim().length).toBeGreaterThan(5);
      expect(ogDesc?.trim().length).toBeGreaterThan(20);
      expect(ogImgAlt?.trim().length).toBeGreaterThan(10);

      // Twitter Card completo
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', OG_IMAGE_URL);
      const twTitle = await page.locator('meta[name="twitter:title"]').getAttribute('content');
      const twDesc = await page.locator('meta[name="twitter:description"]').getAttribute('content');
      const twImgAlt = await page.locator('meta[name="twitter:image:alt"]').getAttribute('content');
      expect(twTitle?.trim().length).toBeGreaterThan(5);
      expect(twDesc?.trim().length).toBeGreaterThan(20);
      expect(twImgAlt?.trim().length).toBeGreaterThan(10);
    });
  }

  test('la imagen OG cumple dimensiones 1200x630 y peso <= 300 KB', async ({ request }) => {
    const imgPath = path.resolve(process.cwd(), 'public/assets/banners/banner-social-og-1200x630.png');
    const buf = fs.readFileSync(imgPath);
    expect(buf.length).toBeLessThanOrEqual(300 * 1024);
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);

    const res = await request.get('/assets/banners/banner-social-og-1200x630.png');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
  });

  test('sitemap.xml lista todas las páginas públicas con lastmod', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).toContain('<urlset');

    for (const { canonical } of PUBLIC_PAGES) {
      expect(xml).toContain(`<loc>${canonical}</loc>`);
    }

    const urlBlocks = xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
    expect(urlBlocks.length).toBeGreaterThanOrEqual(PUBLIC_PAGES.length);
    for (const block of urlBlocks) {
      expect(block).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    }
  });

  test('sitemap-index.xml responde XML válido apuntando a sitemap.xml', async ({ request }) => {
    const res = await request.get('/sitemap-index.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    expect(xml).not.toContain('<!doctype html>');
    expect(xml).toContain('<sitemapindex');
    expect(xml).toContain(`<loc>${SITE_URL}/sitemap.xml</loc>`);
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });

  test('robots.txt permite rastreo y referencia sitemap.xml', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);
    const txt = await res.text();
    expect(txt).toContain('Allow: /');
    expect(txt).not.toMatch(/Disallow:\s*\/\s*$/m);
    expect(txt).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });
});
