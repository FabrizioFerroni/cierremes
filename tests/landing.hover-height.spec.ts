import { test, expect } from '@playwright/test';

test.describe('Botón de tema sin borde en hover/click y altura igual de CTAs del navbar', () => {
  test('el botón de tema no muestra borde, box-shadow ni outline verde en hover ni tras click con mouse', async ({ page }) => {
    await page.goto('/');
    const themeBtn = page.locator('[data-theme-toggle]').first();
    await expect(themeBtn).toBeVisible();

    // Hover real con Playwright
    await themeBtn.hover();
    const hoverStyles = await themeBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        borderTopWidth: parseFloat(cs.borderTopWidth),
        borderRightWidth: parseFloat(cs.borderRightWidth),
        borderBottomWidth: parseFloat(cs.borderBottomWidth),
        borderLeftWidth: parseFloat(cs.borderLeftWidth),
        boxShadow: cs.boxShadow,
        outlineStyle: cs.outlineStyle,
      };
    });
    expect(hoverStyles.borderTopWidth).toBe(0);
    expect(hoverStyles.borderRightWidth).toBe(0);
    expect(hoverStyles.borderBottomWidth).toBe(0);
    expect(hoverStyles.borderLeftWidth).toBe(0);
    expect(hoverStyles.boxShadow).toBe('none');
    expect(hoverStyles.outlineStyle).toBe('none');

    // Tras click con mouse + hover, tampoco debe quedar outline verde (:focus-visible solo teclado)
    await themeBtn.click();
    await themeBtn.hover();
    const afterClickStyles = await themeBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        borderWidth: parseFloat(cs.borderTopWidth),
        boxShadow: cs.boxShadow,
        outlineStyle: cs.outlineStyle,
      };
    });
    expect(afterClickStyles.borderWidth).toBe(0);
    expect(afterClickStyles.boxShadow).toBe('none');
    expect(afterClickStyles.outlineStyle).toBe('none');
  });

  test('en desktop los botones Iniciar sesión y Crear cuenta gratis del navbar tienen exactamente la misma altura', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const loginBtn = page.locator('header .nav-login-desktop').first();
    const signupBtn = page.locator('header .nav-cta-desktop').first();
    await expect(loginBtn).toBeVisible();
    await expect(signupBtn).toBeVisible();

    const loginBox = await loginBtn.boundingBox();
    const signupBox = await signupBtn.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(signupBox).not.toBeNull();
    expect(Math.round(loginBox!.height)).toBe(Math.round(signupBox!.height));
  });

  test('en móvil los botones Iniciar sesión y Crear cuenta gratis del menú tienen exactamente la misma altura', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');

    await page.locator('[data-menu-toggle]').first().click();
    const loginBtn = page.locator('#mobile-menu .mobile-menu-actions a').nth(0);
    const signupBtn = page.locator('#mobile-menu .mobile-menu-actions a').nth(1);
    await expect(loginBtn).toBeVisible();
    await expect(signupBtn).toBeVisible();

    const loginBox = await loginBtn.boundingBox();
    const signupBox = await signupBtn.boundingBox();
    expect(loginBox).not.toBeNull();
    expect(signupBox).not.toBeNull();
    expect(Math.round(loginBox!.height)).toBe(Math.round(signupBox!.height));
  });
});
