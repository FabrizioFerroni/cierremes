import { test, expect } from '@playwright/test';

test.describe('Selección y validación de plan en enlaces de registro', () => {
  test('el botón del plan Gratis envía ?plan=free al registro', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const freeCta = page.locator('#precios a[data-plan="free"]').first();
    await expect(freeCta).toBeVisible();
    const href = await freeCta.getAttribute('href');
    expect(href).toBeTruthy();
    expect(href).toMatch(/\/registro\?.*plan=free(&|$)/);
  });

  test('los botones del plan Pro envían ?plan=pro al registro', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const proCtas = page.locator('#precios a[data-plan="pro"]');
    const count = await proCtas.count();
    expect(count).toBeGreaterThanOrEqual(2);

    for (let i = 0; i < count; i++) {
      const href = await proCtas.nth(i).getAttribute('href');
      expect(href).toBeTruthy();
      expect(href).toMatch(/\/registro\?.*plan=pro(&|$)/);
    }
  });

  test('acepta parámetro ?plan=pro válido en la landing', async ({ page }) => {
    await page.goto('/?plan=pro');
    await page.waitForLoadState('networkidle');

    const pricing = page.locator('#precios');
    await expect(pricing).toHaveAttribute('data-selected-plan', 'pro');
  });

  test('usa plan=free por defecto cuando el parámetro ?plan es inválido', async ({ page }) => {
    await page.goto('/?plan=invalido');
    await page.waitForLoadState('networkidle');

    const pricing = page.locator('#precios');
    await expect(pricing).toHaveAttribute('data-selected-plan', 'free');
  });

  test('usa plan=free por defecto cuando no hay parámetro ?plan', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const pricing = page.locator('#precios');
    await expect(pricing).toHaveAttribute('data-selected-plan', 'free');
  });
});
