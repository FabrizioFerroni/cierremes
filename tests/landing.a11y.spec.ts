import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accesibilidad básica', () => {
  test('home sin violaciones críticas/serias de axe', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    const results = await new AxeBuilder({ page })
      // enfocamos reglas base; excludes none por ahora
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    const serious = results.violations.filter(v => ['critical', 'serious'].includes(v.impact || ''));
    expect(serious, JSON.stringify(serious.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })), null, 2)).toEqual([]);
  });

  test('controles interactivos tienen nombre accesible', async ({ page }) => {
    await page.goto('/');
    const buttons = page.locator('button:visible');
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const btn = buttons.nth(i);
      const name = (await btn.getAttribute('aria-label')) || (await btn.textContent())?.trim() || (await btn.getAttribute('title')) || '';
      expect(name.length, `button #${i} sin nombre accesible`).toBeGreaterThan(0);
    }
  });

  test('navegación por teclado llega al contenido/CTA', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement;
      return { tag: el?.tagName?.toLowerCase(), text: (el?.textContent || '').trim().slice(0, 40) };
    });
    expect(['a', 'button', 'input', 'summary']).toContain(focused.tag);
  });
});

test.describe('Modo claro / oscuro', () => {
  test('respeta preferencia de color y/o permite alternar tema', async ({ page }) => {
    await page.goto('/');

    // Debe existir mecanismo de tema: atributo data-theme o clase dark o botón toggle.
    const html = page.locator('html');
    const initialTheme = await html.getAttribute('data-theme');
    const toggle = page.locator('[data-theme-toggle], [aria-label*="tema" i], [aria-label*="modo" i], button:has-text("Oscuro"), button:has-text("Claro")').first();

    const hasThemeAttr = initialTheme === 'light' || initialTheme === 'dark';
    const hasToggle = await toggle.isVisible().catch(() => false);
    expect(hasThemeAttr || hasToggle, 'debe haber data-theme en html o un toggle de tema visible').toBeTruthy();

    if (hasToggle) {
      const before = await html.getAttribute('data-theme');
      await toggle.click();
      const after = await html.getAttribute('data-theme');
      expect(after).toBeTruthy();
      if (before) expect(after).not.toBe(before);
      // persiste en localStorage
      const stored = await page.evaluate(() => localStorage.getItem('theme') || localStorage.getItem('cierremes_theme') || localStorage.getItem('misgastos_theme'));
      expect(stored).toBeTruthy();
    } else {
      // al menos soporta el atributo (puede venir por prefers-color-scheme)
      expect(['light', 'dark']).toContain(initialTheme);
    }
  });

  test('modo oscuro aplica estilo oscuro (background distinto)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    // forzar dark si hay toggle
    const toggle = page.locator('[data-theme-toggle], [aria-label*="tema" i], [aria-label*="modo" i]').first();
    if (await toggle.isVisible().catch(() => false)) {
      const html = page.locator('html');
      const current = await html.getAttribute('data-theme');
      if (current !== 'dark') await toggle.click();
    }
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    // dark background should not be white (rgb(255, 255, 255)) / paper light
    expect(bg).not.toBe('rgb(255, 255, 255)');
    expect(bg).not.toBe('rgb(247, 246, 242)');
  });
});
