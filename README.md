# CierreMes — Landing Page

Sitio público estático de **CierreMes** (`https://cierremes.app`), construido con **Astro** y verificado con una suite automatizada de **Playwright**.

## ¿Qué es CierreMes y qué incluye este repositorio?

**CierreMes** es una aplicación web de finanzas personales mensuales sin planillas. Permite centralizar en un solo libro mensual:

- Ingresos, egresos y transferencias internas o externas.
- Cuentas multimoneda con conversión automática o manual a la moneda base.
- Tarjetas de crédito con compras en cuotas (`1/N`), fechas de cierre y vencimiento mes a mes, recordatorios y conciliación de resúmenes.
- Suscripciones y gastos recurrentes mensuales.
- Presupuestos por categoría con alertas al 80 % y al 100 %, reportes e importación/exportación en Excel/CSV.

**Este repositorio contiene exclusivamente la landing pública** (`https://cierremes.app`), aislada de la aplicación principal (`https://app.cierremes.app`, que vive en su propio repositorio). Su objetivo es:

- Posicionamiento orgánico en buscadores (**SEO** técnico completo, metadatos Open Graph / Twitter Cards, `robots.txt`, `sitemap.xml` y datos estructurados JSON-LD `SoftwareApplication`).
- Carga instantánea (**Core Web Vitals**): HTML estático pre-renderizado, hojas de estilo inlineadas en el build, precarga de la imagen LCP, `<picture>` con variantes WebP responsivas y menos de 5 KiB de JavaScript inline propio (sin frameworks de cliente).
- **Accesibilidad WCAG 2.1 AA**, navegación completa por teclado, soporte `prefers-reduced-motion` y selector de tema claro/oscuro sin destello inicial (*FOUC*).
- Páginas legales estáticas (`/privacidad` y `/terminos`) y lectura de configuración pública en tiempo de ejecución desde `/config.json` (sin secretos ni variables acopladas en tiempo de compilación).

---

## Stack tecnológico

| Capa | Tecnología | Uso en el proyecto |
| --- | --- | --- |
| Generador estático (SSG) | [Astro 5](https://astro.build/) (`^5.7.0`) | Renderizado estático HTML/CSS sin hidratación JS innecesaria e inlineado de CSS (`inlineStylesheets: 'always'`). |
| Estilos e interfaz | HTML5 semántico + CSS moderno | Diseño *mobile-first* desde `360px`, variables CSS para modo claro/oscuro y componentes accesibles. |
| Tipado y utilidades | TypeScript | Configuración estricta de Astro y normalización/validación de planes (`?plan=free` / `?plan=pro`). |
| Testing E2E y calidad | [Playwright](https://playwright.dev/) (`^1.52.0`) | Pruebas de diseño responsive, SEO, contenido, navegación móvil y presupuesto de rendimiento sobre Chromium. |
| Auditoría de accesibilidad | [`@axe-core/playwright`](https://github.com/dequelabs/axe-core-npm) (`^4.10.2`) | Validación automática de reglas WCAG 2A y WCAG 2AA sin violaciones críticas ni serias. |
| Integración continua | GitHub Actions | Pipeline de validación automática (`npm ci`, build y suite completa de Playwright) en cada Pull Request. |

---

## Requisitos previos

- **Node.js:** `22.x LTS` o `20.x LTS` recomendado (versión mínima requerida por Astro 5: `>= 20.3.0`, `>= 22.0.0` o `18.20.8`).
- **npm:** `>= 9.6.5` (incluido con Node.js LTS).

Verifica tus versiones locales:

```bash
node -v
npm -v
```

---

## Instalación

1. Clona el repositorio e ingresa a la carpeta del proyecto:

```bash
git clone <URL_DEL_REPOSITORIO>
cd cierremes
```

2. Instala las dependencias exactas definidas en `package-lock.json`:

```bash
npm ci
```

*(Si necesitas agregar o actualizar paquetes durante el desarrollo, usa `npm install`).*

3. Instala los navegadores requeridos por Playwright y sus dependencias del sistema:

```bash
npx playwright install --with-deps
```

---

## Desarrollo, compilación y vista previa

### Servidor de desarrollo (`dev`)

```bash
npm run dev
```

Levanta el servidor de desarrollo de Astro con recarga en caliente en `http://localhost:4321` (el script ejecuta `astro dev --host`).

### Compilación a producción (`build`)

```bash
npm run build
```

Genera el sitio estático optimizado dentro del directorio `dist/` (`index.html`, `privacidad/index.html`, `terminos/index.html` y activos públicos).

### Previsualización del build (`preview`)

```bash
npm run preview
```

Sirve localmente la carpeta `dist/` ya compilada en `http://localhost:4321` (ejecuta `astro preview --host`) para validar el resultado exacto de producción antes de publicar.

### Ver la landing desde el celular en la red local (`--host`)

Tanto `npm run dev` como `npm run preview` incluyen el flag `--host` por defecto para escuchar en todas las interfaces de red local (también puedes invocarlo explícitamente con `npx astro dev --host` o `npx astro preview --host`):

1. Conecta tu computadora y tu celular a la **misma red Wi-Fi / LAN**.
2. Ejecuta `npm run dev` (o `npm run preview` tras correr `npm run build`).
3. En la salida de la terminal verás dos direcciones similares a estas *(datos de ejemplo)*:
   ```text
   ┃ Local    http://localhost:4321/
   ┃ Network  http://192.168.1.50:4321/
   ```
4. Asegúrate de que el firewall local de tu equipo permita conexiones entrantes al puerto `4321/tcp` en la red privada y abre la URL de **Network** (`http://<IP_LOCAL_DE_TU_EQUIPO>:4321/`) en el navegador del celular.

---

## Ejecución de tests (Playwright)

Playwright levanta automáticamente el servidor local en `http://127.0.0.1:4321` si no hay uno activo.

### Suite completa

```bash
# Ejecución estándar (genera además reporte HTML en playwright-report/)
npm test

# Ejecución con salida compacta línea por línea (usada en CI)
npm run test:report

# Abrir el último reporte HTML interactivo
npx playwright show-report
```

### Ejecutar tests por categoría

Puedes correr cada familia de pruebas de forma aislada según lo que estés modificando:

| Categoría | Qué verifica | Comando |
| --- | --- | --- |
| **Responsive y navegación móvil** | Vistas `360×800`, `768×1024` y `1280×800` sin desborde horizontal, menú hamburguesa en overlay sin desplazar el scroll, CTA principal tocable, botón *volver arriba* y barra de navegación en páginas legales. | `npx playwright test tests/landing.responsive.spec.ts tests/landing.menu-fixes.spec.ts tests/landing.fixes.spec.ts` |
| **SEO** | Único `<h1>` y jerarquía semántica, `<title>` y `<meta name="description">`, `lang="es"`, enlace `canonical`, etiquetas Open Graph y Twitter Cards, JSON-LD `SoftwareApplication`, texto `alt` en imágenes, enlaces descriptivos, `robots.txt` y `sitemap.xml`. | `npx playwright test tests/landing.seo.spec.ts` |
| **Contenido y planes** | Secciones Hero + CTA, funciones/pilares, cómo funciona (3 pasos), tabla de precios (Plan Gratis y Plan Pro), propagación y validación de `?plan=free` y `?plan=pro` hacia el registro, preguntas frecuentes (FAQ), capturas, footer y rutas `/privacidad` y `/terminos`. | `npx playwright test tests/landing.content.spec.ts tests/landing.plans.spec.ts` |
| **Accesibilidad (a11y)** | Escaneo con `axe-core` (`wcag2a` y `wcag2aa`) sin violaciones críticas ni serias, nombres accesibles en controles interactivos, navegación por teclado, contraste AA en claro/oscuro, respeto a `prefers-reduced-motion` y cambio de tema claro/oscuro. | `npx playwright test tests/landing.a11y.spec.ts` |
| **Rendimiento** | Ausencia de bundles JS externos innecesarios, JS inline propio `< 5 KiB`, imagen LCP del hero `< 120 KiB` precargada con `fetchpriority="high"`, etiquetas `<picture>` WebP responsivas con `loading="lazy"` bajo el pliegue y dimensiones explícitas para evitar saltos de layout (CLS). | `npx playwright test tests/landing.performance.spec.ts tests/landing.perf-budget.spec.ts` |

---

## Estructura de carpetas

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml                       # Pipeline de CI en Pull Requests (build + Playwright)
├── public/
│   ├── assets/
│   │   ├── banners/                     # Imágenes Open Graph y cabeceras sociales
│   │   ├── imagenes/                    # Ilustraciones por función (claro/oscuro en PNG y WebP)
│   │   ├── logos/                       # Isotipos e iconos SVG
│   │   └── mockups/                     # Capturas del hero (claro/oscuro en PNG y WebP 640w/1100w)
│   ├── config.json                      # Configuración pública leída en runtime (URLs de la app)
│   ├── robots.txt                       # Directivas de rastreo para buscadores
│   └── sitemap.xml                      # Mapa de URLs públicas indexables
├── src/
│   ├── components/
│   │   ├── BackToTop.astro              # Botón flotante para volver al inicio
│   │   ├── Faq.astro                    # Preguntas frecuentes con acordeones nativos
│   │   ├── Features.astro               # Pilares funcionales de CierreMes
│   │   ├── FinalCta.astro               # Llamado a la acción de cierre
│   │   ├── Footer.astro                 # Pie de página con identidad y enlaces legales
│   │   ├── Header.astro                 # Barra superior, selector de tema y menú móvil
│   │   ├── Hero.astro                   # Propuesta de valor principal, CTAs y mockup LCP
│   │   ├── HowItWorks.astro             # Flujo de uso en 3 pasos
│   │   ├── Pricing.astro                # Comparativa Plan Gratis vs. Plan Pro
│   │   └── Showcase.astro               # Muestra visual de cierres, cuotas y suscripciones
│   ├── lib/
│   │   └── plan.ts                      # Normalización del parámetro ?plan=free|pro
│   ├── pages/
│   │   ├── index.astro                  # Página principal de la landing (/)
│   │   ├── privacidad.astro             # Política de privacidad (/privacidad)
│   │   └── terminos.astro               # Términos y condiciones (/terminos)
│   └── styles/
│       └── landing.css                  # Variables de tema claro/oscuro y estilos responsive
├── tests/
│   ├── landing.a11y.spec.ts             # Accesibilidad WCAG 2A/2AA y modo claro/oscuro
│   ├── landing.content.spec.ts          # Contenido de secciones clave
│   ├── landing.fixes.spec.ts            # Contraste móvil, páginas legales, menú y volver arriba
│   ├── landing.menu-fixes.spec.ts       # Estabilidad de scroll en menú móvil y navbar legal
│   ├── landing.perf-budget.spec.ts      # Presupuesto Web Vitals (LCP, WebP y peso de JS)
│   ├── landing.performance.spec.ts      # Sanity de recursos estáticos y dimensiones de imagen
│   ├── landing.plans.spec.ts            # Enlaces de registro con ?plan=free y ?plan=pro
│   ├── landing.responsive.spec.ts       # Mobile-first 360/768/1280 y usabilidad móvil
│   └── landing.seo.spec.ts              # Metadatos SEO, JSON-LD, robots.txt y sitemap.xml
├── astro.config.mjs                     # Configuración de Astro (site URL e inlineStylesheets)
├── package.json                         # Scripts y dependencias de desarrollo
├── package-lock.json                    # Lockfile determinista para npm ci
├── playwright.config.ts                 # Configuración del runner y servidor local de Playwright
└── tsconfig.json                        # Configuración TypeScript estricta de Astro
```

---

## Flujo de ramas, Pull Requests y protección

El repositorio sigue un flujo de ramas cortas e integración controlada por entornos:

1. **Ramas de trabajo cortas:** todo cambio parte en una rama específica (`feature/*`, `fix/*`, `docs/*`, `ci/*`, `chore/*`, `test/*`) con commits pequeños, atómicos (siguiendo *Conventional Commits*) y firmados.
2. **Ramas de entorno protegidas (`dev`, `stg` y `prod`):**
   - `dev`: integración continua de desarrollo.
   - `stg`: validación de pre-producción en paridad con producción.
   - `prod`: versión pública estable *(durante la puesta en marcha inicial del repositorio se opera contra `main` hasta habilitar la promoción completa entre `dev` → `stg` → `prod`)*.
3. **Reglas de protección y bloqueo de merge:**
   - Prohibido hacer *push* directo, *force-push* o eliminar ramas protegidas.
   - Todo cambio entra exclusivamente mediante **Pull Request** con al menos **1 aprobación**, rama actualizada respecto a la base y todos los checks de CI en verde.
   - La GitHub Action **CI** (`.github/workflows/ci.yml`, job `Build & Playwright Tests`) se ejecuta automáticamente en cada `pull_request`: instala dependencias con `npm ci`, instala los navegadores de Playwright, ejecuta `npm run build` y corre `npm run test:report`. **Si cualquier paso falla, el PR queda bloqueado hasta corregirlo.**
   - Las promociones hacia `stg` y `prod` requieren confirmación explícita previa, además de aprobación manual en las reglas de protección del entorno `prod` en GitHub.
4. **Seguridad y secretos:** no se almacenan claves, tokens, direcciones IP internas ni datos personales en el repositorio ni en el bundle estático. `public/config.json` solo expone rutas públicas de navegación hacia la aplicación.

---

## Despliegue

- **Plataforma destino:** **Cloudflare Pages**, sirviendo el dominio raíz **`https://cierremes.app`** (con redirección de `www.cierremes.app` a `cierremes.app`), separado de la aplicación web (`https://app.cierremes.app`) para optimizar la indexación en buscadores y la entrega desde CDN global.
- **Estado actual:** **pendiente de configurar**. El workflow actual de GitHub Actions (`.github/workflows/ci.yml`) valida únicamente `pull_request` y **no realiza despliegues automáticos ni utiliza secretos de producción**.
- **Parámetros previstos al conectar Cloudflare Pages:**
  - Comando de compilación: `npm run build`
  - Directorio de salida: `dist`
  - Versión de Node.js: `22`
