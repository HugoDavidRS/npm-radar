import { Page } from '@playwright/test';
import react from '../src/testing/fixtures/react.json' with { type: 'json' };
import solid from '../src/testing/fixtures/solid-js.json' with { type: 'json' };
import svelte from '../src/testing/fixtures/svelte.json' with { type: 'json' };
import vue from '../src/testing/fixtures/vue.json' with { type: 'json' };

const PACKUMENTS: Record<string, unknown> = { react, vue, svelte, 'solid-js': solid };
const BASE: Record<string, number> = {
  react: 6_000_000,
  vue: 1_200_000,
  svelte: 400_000,
  'solid-js': 180_000,
};
const CORS = { 'access-control-allow-origin': '*' };

/** Packuments reales grabados y descargas sintéticas (solo para pruebas). */
export async function mockNpm(page: Page, opts: { offline?: string[] } = {}): Promise<void> {
  await page.route('https://registry.npmjs.org/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/-/v1/search') {
      const text = url.searchParams.get('text') ?? '';
      const objects = Object.keys(PACKUMENTS)
        .filter((n) => n.includes(text))
        .map((name) => ({ package: { name, version: '1.0.0', description: `Paquete ${name}` } }));
      return route.fulfill({ json: { objects }, headers: CORS });
    }
    const name = decodeURIComponent(url.pathname.slice(1));
    if (opts.offline?.includes(name)) return route.abort('internetdisconnected');
    const body = PACKUMENTS[name];
    return body
      ? route.fulfill({ json: body, headers: CORS })
      : route.fulfill({ status: 404, json: { error: 'Not found' }, headers: CORS });
  });

  await page.route('https://api.npmjs.org/downloads/**', async (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const [start, end] = parts[3].split(':');
    const name = decodeURIComponent(parts.slice(4).join('/'));
    if (opts.offline?.includes(name)) return route.abort('internetdisconnected');
    if (!(name in BASE))
      return route.fulfill({ status: 404, json: { error: 'not found' }, headers: CORS });
    const downloads = [];
    for (
      let d = new Date(start + 'T00:00:00Z'), i = 0;
      d <= new Date(end + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + 1), i++
    ) {
      const weekend = d.getUTCDay() % 6 === 0;
      downloads.push({
        day: d.toISOString().slice(0, 10),
        downloads: Math.round(BASE[name] * (weekend ? 0.5 : 1) * (1 + i / 1000)),
      });
    }
    return route.fulfill({ json: { start, end, package: name, downloads }, headers: CORS });
  });
}
