import { test, expect } from '@playwright/test';

test.describe('Contenido de la landing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('hero con propuesta de valor y CTA principal', async ({ page }) => {
    await expect(page.locator('h1')).toContainText(/cierre|mes|finanzas|gastos|entendé|entiende/i);
    // CTA principal visible
    const cta = page.getByRole('link', { name: /empezar gratis|crear cuenta gratis|probar gratis|comenzar gratis/i }).first();
    await expect(cta).toBeVisible();
  });

  test('sección de funciones/pilares presente', async ({ page }) => {
    const section = page.locator('#funciones, #features, [data-section="funciones"]').first();
    await expect(section).toBeVisible();
    // al menos 4 features/pilares según el diseño
    const items = section.locator('article, .feature, .feat-item, li, [data-feature]');
    expect(await items.count()).toBeGreaterThanOrEqual(4);
    await expect(section).toContainText(/tarjeta|cuota/i);
    await expect(section).toContainText(/presupuesto/i);
  });

  test('sección cómo funciona con 3 pasos', async ({ page }) => {
    const section = page.locator('#como-funciona, #how-it-works, [data-section="como-funciona"]').first();
    await expect(section).toBeVisible();
    await expect(section).toContainText(/1/);
    await expect(section).toContainText(/2/);
    await expect(section).toContainText(/3/);
    // 3 pasos/tarjetas
    const steps = section.locator('.step, .step-box, [data-step], article, li');
    expect(await steps.count()).toBeGreaterThanOrEqual(3);
  });

  test('sección de precios con plan Free y plan Pro', async ({ page }) => {
    const section = page.locator('#precios, #planes, #pricing, [data-section="precios"]').first();
    await expect(section).toBeVisible();

    // Plan Free / Gratis
    await expect(section).toContainText(/gratis|free/i);
    // Plan Pro
    await expect(section).toContainText(/pro/i);

    // Debe mostrar límite del plan gratis (3 cuentas / moneda base) según requisito
    await expect(section).toContainText(/3\s*cuentas|tres cuentas/i);

    // Precios Pro (USD 4,90 mensual / USD 49 anual según diseño/requisito)
    await expect(section).toContainText(/4[,.]90|4\.9/);
    await expect(section).toContainText(/49/);

    // CTA por plan
    const ctas = section.getByRole('link', { name: /empezar|comenzar|probar|elegir|crear cuenta/i });
    expect(await ctas.count()).toBeGreaterThanOrEqual(2);
  });

  test('sección FAQ presente con preguntas', async ({ page }) => {
    const section = page.locator('#faq, #preguntas, [data-section="faq"]').first();
    await expect(section).toBeVisible();
    const questions = section.locator('button, summary, h3, [data-faq-q]');
    expect(await questions.count()).toBeGreaterThanOrEqual(3);
  });

  test('footer con identidad y enlaces legales/básicos', async ({ page }) => {
    const footer = page.locator('footer');
    await expect(footer).toBeVisible();
    await expect(footer).toContainText(/CierreMes/i);
  });

  test('capturas/imagenes de producto presentes', async ({ page }) => {
    // la landing debe mostrar producto (mockups/imagenes)
    const imgs = page.locator('img[src*="mockup"], img[src*="imagen"], img[src*="screenshot"], img[src*="cierremes"]');
    expect(await imgs.count()).toBeGreaterThanOrEqual(2);
  });
});
