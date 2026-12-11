import { test, expect, type Locator, type Page } from '@playwright/test';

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

async function borderInfo(locator: Locator) {
  return locator.evaluate((el) => {
    const cs = getComputedStyle(el);
    const widths = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map((v) => parseFloat(v));
    return {
      widths,
      borderStyle: cs.borderStyle,
      borderColor: cs.borderColor,
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      outlineColor: cs.outlineColor,
      boxShadow: cs.boxShadow,
    };
  });
}

function hasNoBorder(s: Awaited<ReturnType<typeof borderInfo>>) {
  return s.widths.every((w) => w === 0) || s.borderStyle === 'none';
}

test.describe('Pulido UI landing (tanda 2) - TDD', () => {
  test('botón de cambio de tema sin borde en TODOS los estados (normal/hover/focus/active)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');

    const themeToggle = page.locator('[data-theme-toggle], button[aria-label*="tema" i], button[aria-label*="modo" i]').first();
    await expect(themeToggle).toBeVisible();

    // Normal
    const normal = await borderInfo(themeToggle);
    expect(hasNoBorder(normal), `normal: border-widths=${normal.widths.join(',')} style=${normal.borderStyle}`).toBeTruthy();
    // sin box-shadow verde ni outline de borde en normal
    expect(normal.boxShadow === 'none' || !/rgb\(\s*0\s*,\s*128\s*,\s*0\s*\)|green/i.test(normal.boxShadow), `normal: no box-shadow verde (${normal.boxShadow})`).toBeTruthy();

    // Hover
    await themeToggle.hover();
    await page.waitForTimeout(100);
    const hover = await borderInfo(themeToggle);
    expect(hasNoBorder(hover), `hover: border-widths=${hover.widths.join(',')} style=${hover.borderStyle}`).toBeTruthy();
    expect(hover.boxShadow === 'none' || !/rgb\(\s*0\s*,\s*128\s*,\s*0\s*\)|green/i.test(hover.boxShadow), `hover: no box-shadow verde/borde coloreado (${hover.boxShadow})`).toBeTruthy();
    const hoverOutlineWidth = parseFloat(hover.outlineWidth || '0');
    const hoverHasColoredOutline = hover.outlineStyle !== 'none' && hoverOutlineWidth > 0;
    // en hover no debe aparecer un borde/outline de color (el foco visible se mide con contorno de teclado)
    expect(hoverHasColoredOutline, `hover: no debe mostrar outline de borde al pasar el mouse (outline=${hover.outlineStyle}/${hover.outlineWidth})`).toBeFalsy();

    // Focus (teclado) - foco visible con contorno de teclado, no con borde
    await themeToggle.focus();
    await page.waitForTimeout(100);
    const focus = await borderInfo(themeToggle);
    expect(hasNoBorder(focus), `focus: border-widths=${focus.widths.join(',')} style=${focus.borderStyle} (el foco visible debe ser contorno, no borde)`).toBeTruthy();
    expect(focus.boxShadow === 'none' || !/rgb\(\s*0\s*,\s*128\s*,\s*0\s*\)|green/i.test(focus.boxShadow), `focus: no box-shadow verde (${focus.boxShadow})`).toBeTruthy();
    // foco visible: contorno de teclado (outline) presente
    const focusOutlineWidth = parseFloat(focus.outlineWidth || '0');
    const focusHasOutline = focus.outlineStyle !== 'none' && focusOutlineWidth > 0;
    expect(focusHasOutline, `focus: debe tener contorno de teclado visible (outline=${focus.outlineStyle}/${focus.outlineWidth})`).toBeTruthy();

    // Active (mouse down)
    const box = await themeToggle.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(100);
    const active = await borderInfo(themeToggle);
    expect(hasNoBorder(active), `active: border-widths=${active.widths.join(',')} style=${active.borderStyle}`).toBeTruthy();
    expect(active.boxShadow === 'none' || !/rgb\(\s*0\s*,\s*128\s*,\s*0\s*\)|green/i.test(active.boxShadow), `active: no box-shadow verde (${active.boxShadow})`).toBeTruthy();
    await page.mouse.up();
  });

  test('botones Iniciar sesión y Crear cuenta gratis tienen la misma altura en navbar móvil (360px)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await openMobileMenu(page);

    const menu = page.locator('#mobile-menu, [data-mobile-menu]').first();
    await expect(menu).toBeVisible();

    const login = menu.getByRole('link', { name: /iniciar sesión|inicia sesión/i }).first();
    const signup = menu.getByRole('link', { name: /crear cuenta gratis|crear cuenta/i }).first();
    await expect(login).toBeVisible();
    await expect(signup).toBeVisible();

    const loginBox = await login.boundingBox();
    const signupBox = await signup.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(signupBox).not.toBeNull();

    const diff = Math.abs(Math.round(loginBox!.height) - Math.round(signupBox!.height));
    expect(diff, `alturas deben ser iguales en móvil: login=${loginBox!.height} signup=${signupBox!.height}`).toBe(0);
  });

  test('botones Iniciar sesión y Crear cuenta gratis tienen la misma altura en escritorio', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const header = page.locator('header').first();
    const login = header.getByRole('link', { name: /iniciar sesión|inicia sesión/i }).first();
    const signup = header.getByRole('link', { name: /crear cuenta gratis|crear cuenta/i }).first();
    await expect(login).toBeVisible();
    await expect(signup).toBeVisible();

    const loginBox = await login.boundingBox();
    const signupBox = await signup.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(signupBox).not.toBeNull();

    const diff = Math.abs(Math.round(loginBox!.height) - Math.round(signupBox!.height));
    expect(diff, `alturas deben ser iguales en escritorio: login=${loginBox!.height} signup=${signupBox!.height}`).toBe(0);
  });
});
