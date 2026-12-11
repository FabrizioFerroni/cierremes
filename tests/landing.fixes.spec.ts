import { test, expect, type Locator, type Page } from '@playwright/test';

function luminance(r: number, g: number, b: number) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function parseColor(color: string): [number, number, number, number] {
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return [0, 0, 0, 1];
  const parts = m[1].split(',').map((p) => parseFloat(p.trim()));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

function contrastRatio(fg: [number, number, number, number], bg: [number, number, number, number]) {
  // blend fg over bg if semi-transparent
  const alpha = fg[3];
  const blended: [number, number, number] = [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
  const l1 = luminance(blended[0], blended[1], blended[2]);
  const l2 = luminance(bg[0], bg[1], bg[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

async function getEffectiveBackground(locator: Locator): Promise<[number, number, number, number]> {
  return locator.evaluate((el) => {
    function parse(c: string): [number, number, number, number] {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return [255, 255, 255, 1];
      const p = m[1].split(',').map((x) => parseFloat(x.trim()));
      return [p[0] ?? 255, p[1] ?? 255, p[2] ?? 255, p[3] ?? 1];
    }
    let node: Element | null = el as Element;
    while (node) {
      const bg = parse(getComputedStyle(node).backgroundColor);
      if (bg[3] > 0.01) return bg;
      node = node.parentElement;
    }
    return [255, 255, 255, 1];
  });
}

async function expectVisibleTextWithContrast(locator: Locator, name: string) {
  const count = await locator.count();
  expect(count, `${name}: se esperaba al menos 1 elemento`).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const el = locator.nth(i);
    if (!(await el.isVisible().catch(() => false))) continue;
    const text = ((await el.innerText().catch(() => '')) || (await el.textContent().catch(() => '')) || '').trim();
    expect(text.length, `${name} #${i} debe tener texto visible`).toBeGreaterThan(0);

    const styles = await el.evaluate((node) => {
      const cs = getComputedStyle(node as Element);
      return {
        color: cs.color,
        opacity: cs.opacity,
        visibility: cs.visibility,
        fontSize: cs.fontSize,
      };
    });
    expect(styles.visibility, `${name} #${i} no debe ser hidden`).not.toBe('hidden');
    expect(parseFloat(styles.opacity), `${name} #${i} no debe ser transparente`).toBeGreaterThan(0.1);

    const fg = parseColor(styles.color);
    const bg = await getEffectiveBackground(el);
    const ratio = contrastRatio(fg, bg);
    expect(ratio, `${name} #${i} ("${text}") contraste ${ratio.toFixed(2)}:1 debe cumplir WCAG AA (>=4.5) fg=${styles.color} bg=rgba(${bg.join(',')})`).toBeGreaterThanOrEqual(4.5);
  }
}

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

test.describe('Correcciones landing móvil (TDD)', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('menú móvil abierto: textos visibles y contraste AA en claro', async ({ page }) => {
    await page.goto('/');
    await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'light'));
    await openMobileMenu(page);

    const menu = page.locator('#mobile-menu, [data-mobile-menu], nav[aria-label*="móvil" i], nav[aria-label*="mobile" i], header nav').first();
    await expect(menu).toBeVisible();

    const items = menu.locator('a:visible, button:visible');
    const count = await items.count();
    expect(count, 'el menú abierto debe tener enlaces/botones').toBeGreaterThan(0);

    // cada item con texto visible y contraste suficiente
    for (let i = 0; i < count; i++) {
      await expectVisibleTextWithContrast(items.nth(i), `menu item ${i}`);
    }

    // específicamente el CTA "Crear cuenta gratis" debe tener texto visible
    const cta = menu.getByRole('link', { name: /crear cuenta gratis|empezar gratis|comenzar gratis|registr/i }).first();
    await expect(cta).toBeVisible();
    const ctaText = ((await cta.innerText()).trim());
    expect(ctaText.length).toBeGreaterThan(0);
    expect(ctaText.toLowerCase()).toContain(/crear|empezar|comenzar|registr/.exec(ctaText.toLowerCase())![0]);
  });

  test('menú móvil abierto: textos visibles y contraste AA en oscuro', async ({ page }) => {
    await page.goto('/');
    await page.locator('html').evaluate((el) => el.setAttribute('data-theme', 'dark'));
    await openMobileMenu(page);

    const menu = page.locator('#mobile-menu, [data-mobile-menu], nav[aria-label*="móvil" i], nav[aria-label*="mobile" i], header nav').first();
    await expect(menu).toBeVisible();

    const items = menu.locator('a:visible, button:visible');
    const count = await items.count();
    expect(count, 'el menú abierto debe tener enlaces/botones').toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      await expectVisibleTextWithContrast(items.nth(i), `menu item dark ${i}`);
    }

    const cta = menu.getByRole('link', { name: /crear cuenta gratis|empezar gratis|comenzar gratis|registr/i }).first();
    await expect(cta).toBeVisible();
    const ctaText = ((await cta.innerText()).trim());
    expect(ctaText.length).toBeGreaterThan(0);
  });

  test('navbar en 360px solo tiene logo, cambio de tema y botón de menú (sin login/crear cuenta)', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header').first();
    await expect(header).toBeVisible();

    // Debe tener logo
    const logo = header.locator('a[href="/"], a[href="#"], [data-brand], img[alt*="CierreMes" i], svg').first();
    await expect(logo).toBeVisible();

    // Debe tener toggle de tema
    const themeToggle = header.locator('[data-theme-toggle], button[aria-label*="tema" i], button[aria-label*="modo" i], button[aria-label*="oscuro" i], button[aria-label*="claro" i]').first();
    await expect(themeToggle).toBeVisible();

    // Debe tener botón de menú
    const menuButton = header.getByRole('button', { name: /menú|menu|abrir navegación|navegación|abrir menú/i }).first();
    const menuFallback = header.locator('[data-menu-toggle], button[aria-expanded], button[aria-controls]').first();
    const btn = (await menuButton.isVisible().catch(() => false)) ? menuButton : menuFallback;
    await expect(btn).toBeVisible();

    // NO debe contener "Iniciar sesión" ni "Crear cuenta gratis" en el navbar
    await expect(header.getByRole('link', { name: /iniciar sesión|inicia sesión/i })).toHaveCount(0);
    await expect(header.getByRole('link', { name: /crear cuenta gratis|crear cuenta/i })).toHaveCount(0);
  });

  test('login y crear cuenta están dentro del menú móvil (no en navbar)', async ({ page }) => {
    await page.goto('/');
    await openMobileMenu(page);
    const menu = page.locator('#mobile-menu, [data-mobile-menu], nav[aria-label*="móvil" i], nav[aria-label*="mobile" i], header nav').first();
    await expect(menu.getByRole('link', { name: /iniciar sesión|inicia sesión/i }).first()).toBeVisible();
    await expect(menu.getByRole('link', { name: /crear cuenta gratis|crear cuenta/i }).first()).toBeVisible();
  });
});

test.describe('Footer y páginas legales (TDD)', () => {
  test('footer no repite navegación principal y tiene logo, texto, legales y contacto', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer').first();
    await expect(footer).toBeVisible();

    // No debe repetir navegación principal
    await expect(footer.getByRole('link', { name: /^funciones$/i })).toHaveCount(0);
    await expect(footer.getByRole('link', { name: /cómo funciona|como funciona/i })).toHaveCount(0);
    await expect(footer.getByRole('link', { name: /^precios$/i })).toHaveCount(0);
    await expect(footer.getByRole('link', { name: /^faq$/i })).toHaveCount(0);
    // tampoco por href a anclas de secciones
    expect(await footer.locator('a[href="#funciones"], a[href="#como-funciona"], a[href="#precios"], a[href="#faq"]').count()).toBe(0);

    // Debe tener logo
    const logo = footer.locator('img[alt*="CierreMes" i], svg, [data-brand], a[href="/"] img, a[href="/"] svg').first();
    await expect(logo).toBeVisible();

    // Texto corto
    const footerText = ((await footer.innerText()) || '').trim();
    expect(footerText.length).toBeGreaterThan(20);

    // Enlaces legales
    const privacidad = footer.getByRole('link', { name: /política de privacidad|politica de privacidad|privacidad/i }).first();
    const terminos = footer.getByRole('link', { name: /términos y condiciones|terminos y condiciones|términos|terminos/i }).first();
    await expect(privacidad).toBeVisible();
    await expect(terminos).toBeVisible();
    await expect(privacidad).toHaveAttribute('href', /\/privacidad/);
    await expect(terminos).toHaveAttribute('href', /\/terminos/);

    // Contacto
    const contacto = footer.getByRole('link', { name: /contacto|contactar|soporte|email/i }).first();
    await expect(contacto).toBeVisible();
    const href = (await contacto.getAttribute('href')) || '';
    expect(href).toMatch(/mailto:|\/contacto|contact/i);
  });

  test('página /privacidad existe con contenido real y enlace desde footer', async ({ page, request }) => {
    const res = await request.get('/privacidad');
    expect(res.status()).toBe(200);

    await page.goto('/privacidad');
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/privacidad/i);

    // Contenido real: secciones básicas + fecha de última actualización
    await expect(page.locator('body')).toContainText(/última actualización|ultima actualizacion/i);
    // Secciones básicas mínimas
    const headings = page.locator('h2, h3');
    expect(await headings.count()).toBeGreaterThanOrEqual(2);
    await expect(page.locator('body')).toContainText(/datos|información|informacion/i);

    // Enlace desde footer de la home
    await page.goto('/');
    const footer = page.locator('footer');
    const link = footer.getByRole('link', { name: /política de privacidad|politica de privacidad|privacidad/i }).first();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/privacidad\/?$/);
  });

  test('página /terminos existe con contenido real y enlace desde footer', async ({ page, request }) => {
    const res = await request.get('/terminos');
    expect(res.status()).toBe(200);

    await page.goto('/terminos');
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/términos|terminos/i);

    // Contenido real: secciones básicas + fecha de última actualización
    await expect(page.locator('body')).toContainText(/última actualización|ultima actualizacion/i);
    const headings = page.locator('h2, h3');
    expect(await headings.count()).toBeGreaterThanOrEqual(2);
    await expect(page.locator('body')).toContainText(/uso|servicio|cuenta/i);

    // Enlace desde footer de la home
    await page.goto('/');
    const footer = page.locator('footer');
    const link = footer.getByRole('link', { name: /términos y condiciones|terminos y condiciones|términos|terminos/i }).first();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/terminos\/?$/);
  });
});

test.describe('Menú hamburguesa y volver arriba (TDD)', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('botón de menú alterna aria-expanded y cambia icono (hamburguesa <-> X) al abrir/cerrar', async ({ page }) => {
    await page.goto('/');
    const menuButton = page
      .getByRole('button', { name: /menú|menu|abrir navegación|navegación|abrir menú/i })
      .first();
    const fallback = page.locator('[data-menu-toggle], button[aria-controls="mobile-menu"]').first();
    const btn = (await menuButton.isVisible().catch(() => false)) ? menuButton : fallback;
    await expect(btn).toBeVisible();

    // Estado inicial: cerrado
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    const initialIconState = await btn.evaluate((el) => {
      const svg = el.querySelector('svg');
      const lines = el.querySelectorAll('path, line, rect');
      return {
        html: el.innerHTML,
        className: (el as HTMLElement).className?.toString() || '',
        svgClass: svg?.getAttribute('class') || '',
        ariaExpanded: el.getAttribute('aria-expanded'),
        lineCount: lines.length,
        paths: Array.from(lines).map((n) => (n.getAttribute('d') || n.getAttribute('y') || n.getAttribute('x1') || '')).join('|'),
        dataState: el.getAttribute('data-state') || svg?.getAttribute('data-state') || '',
      };
    });

    // Abrir
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    const openIconState = await btn.evaluate((el) => {
      const svg = el.querySelector('svg');
      const lines = el.querySelectorAll('path, line, rect');
      return {
        html: el.innerHTML,
        className: (el as HTMLElement).className?.toString() || '',
        svgClass: svg?.getAttribute('class') || '',
        ariaExpanded: el.getAttribute('aria-expanded'),
        lineCount: lines.length,
        paths: Array.from(lines).map((n) => (n.getAttribute('d') || n.getAttribute('y') || n.getAttribute('x1') || '')).join('|'),
        dataState: el.getAttribute('data-state') || svg?.getAttribute('data-state') || '',
      };
    });

    // El icono/estado visual debe cambiar al abrir (hamburguesa -> X)
    const changedOnOpen =
      initialIconState.html !== openIconState.html ||
      initialIconState.className !== openIconState.className ||
      initialIconState.svgClass !== openIconState.svgClass ||
      initialIconState.paths !== openIconState.paths ||
      initialIconState.dataState !== openIconState.dataState;
    expect(changedOnOpen, 'al abrir, el icono debe cambiar de hamburguesa a X').toBeTruthy();

    // Cerrar
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    const closedIconState = await btn.evaluate((el) => {
      const svg = el.querySelector('svg');
      const lines = el.querySelectorAll('path, line, rect');
      return {
        html: el.innerHTML,
        className: (el as HTMLElement).className?.toString() || '',
        svgClass: svg?.getAttribute('class') || '',
        ariaExpanded: el.getAttribute('aria-expanded'),
        lineCount: lines.length,
        paths: Array.from(lines).map((n) => (n.getAttribute('d') || n.getAttribute('y') || n.getAttribute('x1') || '')).join('|'),
        dataState: el.getAttribute('data-state') || svg?.getAttribute('data-state') || '',
      };
    });

    // Vuelve al estado inicial (X -> hamburguesa)
    const returnedToInitial =
      closedIconState.html === initialIconState.html ||
      (closedIconState.className === initialIconState.className && closedIconState.paths === initialIconState.paths && closedIconState.dataState === initialIconState.dataState);
    expect(returnedToInitial, 'al cerrar, el icono debe volver a hamburguesa').toBeTruthy();
  });

  test('animación del icono del menú respeta prefers-reduced-motion', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');

    const menuButton = page
      .getByRole('button', { name: /menú|menu|abrir navegación|navegación|abrir menú/i })
      .first();
    const fallback = page.locator('[data-menu-toggle], button[aria-controls="mobile-menu"]').first();
    const btn = (await menuButton.isVisible().catch(() => false)) ? menuButton : fallback;
    await expect(btn).toBeVisible();

    // Con prefers-reduced-motion: reduce, no debe haber transición/animación efectiva en el icono
    const motion = await btn.evaluate((el) => {
      const targets = [el, ...Array.from(el.querySelectorAll('svg, path, line, rect, span'))] as Element[];
      const animated = targets.filter((node) => {
        const cs = getComputedStyle(node);
        const dur = cs.transitionDuration.split(',').map(s => parseFloat(s));
        const adur = cs.animationDuration.split(',').map(s => parseFloat(s));
        const hasTransition = dur.some((d) => d > 0);
        const hasAnimation = adur.some((d) => d > 0) && cs.animationName !== 'none';
        return hasTransition || hasAnimation;
      });
      return { animatedCount: animated.length };
    });
    expect(motion.animatedCount, 'con prefers-reduced-motion: reduce no debe animar el icono').toBe(0);
    await context.close();
  });

  test('botón volver arriba: oculto al inicio, aparece al bajar, vuelve al top al pulsarlo', async ({ page }) => {
    await page.goto('/');

    const backToTop = page.getByRole('button', { name: /volver arriba|ir arriba|subir|back to top/i }).first();
    const backToTopFallback = page.locator('[data-back-to-top], a[href="#top"], a[href="#inicio"]').first();
    const btn = (await backToTop.count()) > 0 ? backToTop : backToTopFallback;

    // No visible al inicio
    if (await btn.count() > 0) {
      await expect(btn).not.toBeVisible();
    } else {
      // debe existir en el DOM cuando se implemente; por ahora forzamos fallo explícito
      expect(await btn.count(), 'debe existir un botón/link de volver arriba').toBeGreaterThan(0);
    }

    // Desplazar hacia abajo
    await page.evaluate(() => window.scrollTo(0, Math.max(document.body.scrollHeight, 1200)));
    await page.waitForTimeout(300);

    await expect(btn).toBeVisible();
    const label = (await btn.getAttribute('aria-label')) || (await btn.textContent()) || '';
    expect(label.trim().length, 'debe tener aria-label o texto accesible').toBeGreaterThan(0);
    expect((await btn.getAttribute('aria-label')) || '', 'debe tener aria-label').toMatch(/volver arriba|ir arriba|subir|inicio|top/i);

    // Click y volver al inicio
    await btn.click();
    await page.waitForTimeout(300);
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeLessThanOrEqual(5);
  });
});
