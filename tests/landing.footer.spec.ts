import { test, expect, type Locator } from '@playwright/test';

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

async function expectContrastAA(locator: Locator, label: string) {
  const styles = await locator.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight };
  });
  const fg = parseColor(styles.color);
  const bg = await getEffectiveBackground(locator);
  const ratio = contrastRatio(fg, bg);
  expect(ratio, `${label} contraste ${ratio.toFixed(2)}:1 debe cumplir WCAG AA (>=4.5) fg=${styles.color} bg=rgba(${bg.join(',')})`).toBeGreaterThanOrEqual(4.5);
}

const viewports = [
  { name: 'móvil', width: 360, height: 800 },
  { name: 'escritorio', width: 1280, height: 800 },
];

for (const vp of viewports) {
  for (const theme of ['light', 'dark'] as const) {
    test.describe(`Footer NoxSoft (${vp.name}, ${theme})`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`muestra aclaración de NoxSoft con enlace correcto y contraste AA (${vp.name}, ${theme})`, async ({ page }) => {
        await page.goto('/');
        await page.locator('html').evaluate((el, t) => el.setAttribute('data-theme', t), theme);

        const footer = page.locator('footer').first();
        await expect(footer).toBeVisible();

        // Aclaración visible de que la landing fue hecha por NoxSoft
        const note = footer.getByText(/hecha por\s+NoxSoft|hecho por\s+NoxSoft|desarrollad[ao] por\s+NoxSoft|landing hecha por\s+NoxSoft/i).first();
        await expect(note, 'debe existir aclaración visible de que la landing fue hecha por NoxSoft').toBeVisible();

        // Enlace a NoxSoft
        const link = footer.getByRole('link', { name: /noxsoft/i }).first();
        await expect(link, 'debe existir enlace a NoxSoft').toBeVisible();
        await expect(link).toHaveAttribute('href', 'https://noxsoft.tech');
        await expect(link).toHaveAttribute('target', '_blank');
        const rel = (await link.getAttribute('rel')) || '';
        expect(rel).toContain('noopener');
        expect(rel).toContain('noreferrer');

        // Contraste AA del texto de la aclaración y del enlace
        await expectContrastAA(note, `aclaración NoxSoft (${vp.name}, ${theme})`);
        await expectContrastAA(link, `enlace NoxSoft (${vp.name}, ${theme})`);
      });
    });
  }
}

test.describe('Footer NoxSoft - accesibilidad del enlace', () => {
  test('el enlace de NoxSoft tiene texto descriptivo (no "clic aquí")', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer').first();
    const link = footer.getByRole('link', { name: /noxsoft/i }).first();
    await expect(link).toBeVisible();

    const text = ((await link.innerText()) || '').trim().toLowerCase();
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toBe('clic aquí');
    expect(text).not.toBe('click aquí');
    expect(text).not.toBe('aquí');
    expect(text).not.toBe('aqui');
    // texto descriptivo: menciona NoxSoft
    expect(text).toContain('noxsoft');
  });
});
