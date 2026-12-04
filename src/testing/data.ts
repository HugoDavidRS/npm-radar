import { DownloadsRange, Packument } from '../app/core/models';
import react from './fixtures/react.json';
import solid from './fixtures/solid-js.json';
import svelte from './fixtures/svelte.json';
import vue from './fixtures/vue.json';

/** Packuments reales del registro (recortados: solo la última versión y sin correos). */
export const PACKUMENTS: Record<string, Packument> = {
  react: react as unknown as Packument,
  vue: vue as unknown as Packument,
  svelte: svelte as unknown as Packument,
  'solid-js': solid as unknown as Packument,
};

/** Fecha fija de las pruebas: jueves 3 de diciembre de 2026, 12:00 UTC. */
export const TEST_NOW = new Date('2026-12-03T12:00:00Z');

/**
 * Descargas sintéticas con forma de la respuesta real de api.npmjs.org: `perDay` descargas
 * entre semana y la mitad en fin de semana, creciendo `growth` por día.
 */
export function syntheticDownloads(
  name: string,
  start: string,
  end: string,
  perDay = 1000,
  growth = 0,
): DownloadsRange {
  const downloads: DownloadsRange['downloads'] = [];
  for (
    let d = new Date(start + 'T00:00:00Z'), i = 0;
    d <= new Date(end + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1), i++
  ) {
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    downloads.push({
      day: d.toISOString().slice(0, 10),
      downloads: Math.round((weekend ? perDay / 2 : perDay) + growth * i),
    });
  }
  return { start, end, package: name, downloads };
}
