import { test, expect, type Page } from '@playwright/test';

async function openMobileMenu(page: Page) {
  const menuButton = page
    .getByRole('button', { name: /menú|menu|abrir navegación|navegación|abrir menú/i })
    .first();
  const fallback = page.locator('[data-menu-toggle], button[aria-expanded], button[aria-controls]').first();
  const btn = (await menuButton.isVisible().catch(() => false)) ? menuButton : fallback;
  await expect(btn).toBeVisible();
  await btn.click();
  return btn;
}

test.describe('Pulido UI landing (TDD)', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('al navegar a una sección por el menú/ancla, el título no queda tapado por el navbar fijo', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header').first();
    await expect(header).toBeVisible();
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
    const headerHeight = headerBox!.height;

    // Navegar por el menú móvil a la sección Precios
    await openMobileMenu(page);
    const menu = page.locator('#mobile-menu, [data-mobile-menu], nav[aria-label*="móvil" i], nav[aria-label*="mobile" i], header nav').first();
    const pricingLink = menu.getByRole('link', { name: /precios/i }).first();
    await expect(pricingLink).toBeVisible();
    await pricingLink.click();
    await page.waitForTimeout(300);

    // El título/encabezado visible de la sección debe quedar debajo del header
    const section = page.locator('#precios, [data-section="precios"]').first();
    await expect(section).toBeVisible();
    const heading = section.locator('h2, h1').first();
    const target = (await heading.count()) > 0 ? heading : section;
    const box = await target.boundingBox();
    expect(box).not.toBeNull();
    const headerBottom = (await header.boundingBox())!.y + (await header.boundingBox())!.height;

    // La parte superior del título debe estar por debajo del borde inferior del header (con pequeño margen)
    expect(box!.y, `título de sección y=${box!.y} debe quedar debajo del header bottom=${headerBottom}`).toBeGreaterThanOrEqual(headerBottom - 2);

    // Y la sección debe tener compensación de scroll para anclas (scroll-margin-top >= alto del header)
    const scrollMarginTop = await section.evaluate((el) => parseFloat(getComputedStyle(el).scrollMarginTop || '0'));
    expect(scrollMarginTop, `#precios debe tener scroll-margin-top >= altura del header (${headerHeight}px) para que el ancla no quede tapada`).toBeGreaterThanOrEqual(Math.floor(headerHeight) - 2);
  });

  test('al navegar por ancla directa, el título de sección no queda tapado por el navbar fijo', async ({ page }) => {
    await page.goto('/#funciones');
    await page.waitForTimeout(300);

    const header = page.locator('header').first();
    const headerBox = await header.boundingBox();
    expect(headerBox).not.toBeNull();
    const headerHeight = headerBox!.height;
    const headerBottom = headerBox!.y + headerBox!.height;

    const section = page.locator('#funciones, [data-section="funciones"]').first();
    await expect(section).toBeVisible();
    const heading = section.locator('h2, h1').first();
    const target = (await heading.count()) > 0 ? heading : section;
    const box = await target.boundingBox();
    expect(box).not.toBeNull();

    expect(box!.y, `título de sección y=${box!.y} debe quedar debajo del header bottom=${headerBottom}`).toBeGreaterThanOrEqual(headerBottom - 2);

    const scrollMarginTop = await section.evaluate((el) => parseFloat(getComputedStyle(el).scrollMarginTop || '0'));
    expect(scrollMarginTop, `#funciones debe tener scroll-margin-top >= altura del header (${headerHeight}px)`).toBeGreaterThanOrEqual(Math.floor(headerHeight) - 2);
  });

  test('botones CTA del hero tienen el mismo ancho en móvil', async ({ page }) => {
    await page.goto('/');
    const ctas = page.locator('.lp-cta-row .btn, .lp-cta-row a.btn, .lp-cta-row button');
    const count = await ctas.count();
    expect(count, 'el hero debe tener al menos 2 CTAs').toBeGreaterThanOrEqual(2);

    const widths: number[] = [];
    for (let i = 0; i < count; i++) {
      const el = ctas.nth(i);
      if (!(await el.isVisible())) continue;
      const box = await el.boundingBox();
      if (box) widths.push(Math.round(box.width));
    }
    expect(widths.length).toBeGreaterThanOrEqual(2);
    // Todos los CTAs visibles del hero en la misma disposición móvil deben tener el mismo ancho
    const unique = Array.from(new Set(widths));
    expect(unique.length, `anchos de CTAs hero deben ser iguales, got: ${widths.join(', ')}`).toBe(1);
  });

  test('botones de CTA de la barra superior (menú) tienen el mismo ancho entre sí y consistente con hero en móvil', async ({ page }) => {
    // En móvil los CTAs de la barra superior viven dentro del menú; deben tener mismo ancho.
    await page.goto('/');

    // medir CTAs del hero
    const heroCtas = page.locator('.lp-cta-row .btn, .lp-cta-row a.btn');
    const heroWidths: number[] = [];
    for (let i = 0; i < await heroCtas.count(); i++) {
      const el = heroCtas.nth(i);
      if (await el.isVisible()) { const b = await el.boundingBox(); if (b) heroWidths.push(Math.round(b.width)); }
    }

    await openMobileMenu(page);
    const menu = page.locator('#mobile-menu, [data-mobile-menu]').first();
    await expect(menu).toBeVisible();

    const ctas = menu.locator('.mobile-menu-actions .btn, .mobile-menu-actions a');
    const count = await ctas.count();
    expect(count, 'el menú móvil debe tener al menos 2 CTAs').toBeGreaterThanOrEqual(2);

    const widths: number[] = [];
    for (let i = 0; i < count; i++) {
      const el = ctas.nth(i);
      if (!(await el.isVisible())) continue;
      const box = await el.boundingBox();
      if (box) widths.push(Math.round(box.width));
    }
    expect(widths.length).toBeGreaterThanOrEqual(2);
    const unique = Array.from(new Set(widths));
    expect(unique.length, `anchos de CTAs en barra superior/menú deben ser iguales, got: ${widths.join(', ')}`).toBe(1);

    // y deben coincidir con el ancho de los CTAs del hero (misma medida de CTA en móvil)
    const heroUnique = Array.from(new Set(heroWidths));
    expect(heroUnique.length, `anchos de CTAs hero deben ser iguales, got: ${heroWidths.join(', ')}`).toBe(1);
    expect(widths[0], `ancho CTA menú (${widths[0]}) debe coincidir con CTA hero (${heroUnique[0]}) en móvil`).toBe(heroUnique[0]);
  });

  test('botón de cambio de tema no tiene borde y mantiene foco visible', async ({ page }) => {
    await page.goto('/');
    const themeToggle = page.locator('[data-theme-toggle], button[aria-label*="tema" i], button[aria-label*="modo" i]').first();
    await expect(themeToggle).toBeVisible();

    const styles = await themeToggle.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        borderTopWidth: cs.borderTopWidth,
        borderRightWidth: cs.borderRightWidth,
        borderBottomWidth: cs.borderBottomWidth,
        borderLeftWidth: cs.borderLeftWidth,
        borderStyle: cs.borderStyle,
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
      };
    });

    const borderWidths = [styles.borderTopWidth, styles.borderRightWidth, styles.borderBottomWidth, styles.borderLeftWidth].map((v) => parseFloat(v));
    const hasNoBorder = borderWidths.every((w) => w === 0) || styles.borderStyle === 'none';
    expect(hasNoBorder, `el botón de tema no debe tener borde, got border-widths=${borderWidths.join(',')} border-style=${styles.borderStyle}`).toBeTruthy();

    // Debe mantener estado de foco visible (al recibir foco por teclado)
    await themeToggle.focus();
    const focusStyles = await themeToggle.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
        outlineColor: cs.outlineColor,
        boxShadow: cs.boxShadow,
      };
    });
    const outlineWidth = parseFloat(focusStyles.outlineWidth || '0');
    const hasOutline = focusStyles.outlineStyle !== 'none' && outlineWidth > 0;
    const hasBoxShadow = !!focusStyles.boxShadow && focusStyles.boxShadow !== 'none';
    expect(hasOutline || hasBoxShadow, `el botón de tema debe tener foco visible (outline o box-shadow), got outline=${focusStyles.outlineStyle}/${focusStyles.outlineWidth} box-shadow=${focusStyles.boxShadow}`).toBeTruthy();
  });
});
