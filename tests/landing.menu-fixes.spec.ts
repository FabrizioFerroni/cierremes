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

test.describe('Correcciones menú móvil (scroll/posición) - TDD', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('al abrir el menú móvil la página no se desplaza ni se mueve hacia arriba', async ({ page }) => {
    await page.goto('/');

    // Asegurar que hay contenido scrolleable y bajar un poco para detectar saltos hacia arriba
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(200);

    const before = await page.evaluate(() => {
      const header = document.querySelector('header');
      const rect = header?.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        headerTop: rect?.top ?? null,
        bodyTop: document.body.getBoundingClientRect().top,
      };
    });
    expect(before.scrollY).toBeGreaterThan(0);

    await openMobileMenu(page);
    await page.waitForTimeout(200);

    const afterOpen = await page.evaluate(() => {
      const header = document.querySelector('header');
      const rect = header?.getBoundingClientRect();
      return {
        scrollY: window.scrollY,
        headerTop: rect?.top ?? null,
        bodyTop: document.body.getBoundingClientRect().top,
      };
    });

    // La posición no debe cambiar al abrir (ni scroll ni salto del layout)
    expect(afterOpen.scrollY).toBe(before.scrollY);
    expect(afterOpen.headerTop).toBe(before.headerTop);
    expect(afterOpen.bodyTop).toBe(before.bodyTop);
  });

  test('al cerrar el menú, el contenido queda en la misma posición que antes de abrir', async ({ page }) => {
    await page.goto('/');

    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(200);

    const before = await page.evaluate(() => ({
      scrollY: window.scrollY,
      bodyTop: document.body.getBoundingClientRect().top,
    }));

    const btn = await openMobileMenu(page);
    await page.waitForTimeout(200);

    // cerrar
    await btn.click();
    await page.waitForTimeout(200);

    const afterClose = await page.evaluate(() => ({
      scrollY: window.scrollY,
      bodyTop: document.body.getBoundingClientRect().top,
    }));

    expect(afterClose.scrollY).toBe(before.scrollY);
    expect(afterClose.bodyTop).toBe(before.bodyTop);
  });
});

test.describe('Menú en páginas legales (TDD)', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  for (const path of ['/privacidad', '/terminos']) {
    test(`${path} tiene el mismo navbar y el menú muestra enlaces con destinos correctos`, async ({ page }) => {
      // Referencia: navbar de la landing
      await page.goto('/');
      const landingHeader = page.locator('header').first();
      await expect(landingHeader).toBeVisible();
      const landingNavLinks = await landingHeader.locator('a').evaluateAll((as) =>
        as.map((a) => ({ text: (a.textContent || '').trim(), href: a.getAttribute('href') || '' }))
          .filter((x) => x.text.length > 0)
      );

      await page.goto(path);
      const header = page.locator('header').first();
      await expect(header).toBeVisible();

      // Debe tener controles equivalentes (logo, toggle tema, botón menú)
      const logo = header.locator('a[href="/"], a[href="/#inicio"], [data-brand], img[alt*="CierreMes" i], svg').first();
      await expect(logo).toBeVisible();
      const themeToggle = header.locator('[data-theme-toggle], button[aria-label*="tema" i], button[aria-label*="modo" i], button[aria-label*="oscuro" i], button[aria-label*="claro" i]').first();
      await expect(themeToggle).toBeVisible();

      const btn = await openMobileMenu(page);
      await expect(btn).toHaveAttribute('aria-expanded', 'true');

      // El menú debe mostrar los enlaces esperados
      const menu = page.locator('#mobile-menu, [data-mobile-menu], nav[aria-label*="móvil" i], nav[aria-label*="mobile" i], header nav').first();
      await expect(menu).toBeVisible();

      const expected = [
        { name: /funciones/i, anchor: '#funciones' },
        { name: /cómo funciona|como funciona/i, anchor: '#como-funciona' },
        { name: /precios/i, anchor: '#precios' },
        { name: /preguntas frecuentes|faq/i, anchor: '#faq' },
      ];

      for (const item of expected) {
        const link = menu.getByRole('link', { name: item.name }).first();
        await expect(link, `${path}: falta enlace ${item.anchor}`).toBeVisible();
        const href = (await link.getAttribute('href')) || '';
        // Desde páginas legales, los anclas de la landing deben apuntar a /#ancla (no solo #ancla)
        expect(href === `/${item.anchor}` || href === `/${item.anchor.replace('#', '#')}` || href.startsWith(`/${item.anchor}`), `${path}: href de ${item.anchor} debe apuntar a /${item.anchor} (actual: ${href})`).toBeTruthy();
      }

      const login = menu.getByRole('link', { name: /iniciar sesión|inicia sesión/i }).first();
      const signup = menu.getByRole('link', { name: /crear cuenta/i }).first();
      await expect(login, `${path}: falta Iniciar sesión`).toBeVisible();
      await expect(signup, `${path}: falta Crear cuenta`).toBeVisible();

      // Mismo navbar que la landing: al menos contiene el mismo conjunto de destinos de navegación
      // (comparación laxa: los destinos de sección deben existir, apuntando a /#... desde legal)
      const legalLinks = await header.locator('a').evaluateAll((as) =>
        as.map((a) => ({ text: (a.textContent || '').trim().toLowerCase(), href: a.getAttribute('href') || '' }))
          .filter((x) => x.text.length > 0)
      );
      for (const anchor of ['#funciones', '#como-funciona', '#precios', '#faq']) {
        const has = legalLinks.some((l) => l.href === `/${anchor}` || l.href.endsWith(anchor));
        expect(has, `${path}: navbar debe incluir destino ${anchor} (como /${anchor})`).toBeTruthy();
      }
    });
  }
});
