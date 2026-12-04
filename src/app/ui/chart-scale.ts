/** Escala "bonita" para el eje Y: 0 a un máximo redondo con 4 o 5 marcas. */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / count;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough)!;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** Potencias de 10 que cubren [min, max] para la escala logarítmica. */
export function logTicks(min: number, max: number): number[] {
  if (!isFinite(min) || max <= 0) return [1, 10];
  const lo = Math.floor(Math.log10(min));
  const hi = Math.max(lo + 1, Math.ceil(Math.log10(max)));
  const ticks: number[] = [];
  for (let e = lo; e <= hi; e++) ticks.push(10 ** e);
  return ticks;
}

export interface Series {
  name: string;
  color: string;
  values: (number | null)[];
}

/** Paleta de 4 colores distinguibles en tema claro y oscuro (y con daltonismo común). */
export const SERIES_COLORS = ['#2f6fdb', '#d9822b', '#1f9d74', '#b54acb'];
