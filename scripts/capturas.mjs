// Genera las capturas del README contra un sitio real (por defecto, el publicado en GitHub Pages).
// Uso: node scripts/capturas.mjs [url]
// Requiere el navegador de Playwright: npx playwright install chromium
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.argv[2] ?? 'https://hugodavidrs.github.io/npm-radar/';
const out = new URL('../docs/img/', import.meta.url);
await mkdir(out, { recursive: true });

const comparar = '?p=react,vue,svelte,solid-js';
const browser = await chromium.launch();

async function abrir({ lang, scheme, url, ...ctx }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: scheme,
    ...ctx,
  });
  await context.addInitScript((l) => localStorage.setItem('npm-radar.lang', l), lang);
  const page = await context.newPage();
  await page.goto(new URL(url, base).href);
  await page.waitForSelector('app-line-chart svg path.line');
  await page.waitForTimeout(600);
  return { page, context };
}

async function captura(nombre, opciones, accion) {
  const { page, context } = await abrir(opciones);
  if (accion) await accion(page);
  await page.screenshot({
    path: new URL(nombre, out).pathname.replace(/^\/(\w:)/, '$1'),
    fullPage: opciones.fullPage ?? false,
  });
  await context.close();
  console.log('✔', nombre);
}

// 1. Vista general en español, tema claro.
await captura('tablero.png', { lang: 'es', scheme: 'light', url: comparar, fullPage: true });

// 2. Tema oscuro en inglés, escala logarítmica y tooltip activo.
await captura('oscuro-log.png', { lang: 'en', scheme: 'dark', url: comparar }, async (page) => {
  await page.getByRole('checkbox').first().check();
  const chart = page.locator('app-line-chart svg').first();
  await chart.scrollIntoViewIfNeeded();
  const box = await chart.boundingBox();
  if (box) await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.waitForTimeout(300);
});

// 3. Buscador con sugerencias.
await captura(
  'buscador.png',
  { lang: 'es', scheme: 'light', url: '?p=express,fastify' },
  async (page) => {
    await page.getByRole('combobox').fill('hono');
    await page.getByRole('option').first().waitFor();
    await page.waitForTimeout(300);
  },
);

// 4. Móvil.
await captura('movil.png', {
  lang: 'es',
  scheme: 'light',
  url: '?p=vitest,jest',
  ...devices['Pixel 7'],
});

await browser.close();
