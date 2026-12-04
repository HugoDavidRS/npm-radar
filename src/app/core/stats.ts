import { DownloadsRange, PackageSummary, Packument, WeeklyPoint } from './models';

const STABLE = /^\d+\.\d+\.\d+$/;

/** Convierte el packument completo (varios MB) en lo poco que se muestra. */
export function summarize(p: Packument): PackageSummary {
  const latest = p['dist-tags']['latest'];
  const v = p.versions[latest] ?? { version: latest };
  const stableReleases = Object.entries(p.time)
    .filter(([version]) => STABLE.test(version))
    .map(([version, iso]) => ({ version, date: new Date(iso) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  return {
    name: p.name,
    description: p.description ?? '',
    latest,
    license: licenseOf(v.license ?? p.license),
    lastPublish: new Date(p.time[latest] ?? p.time['modified']),
    created: new Date(p.time['created']),
    dependencies: Object.keys(v.dependencies ?? {}).length,
    unpackedSize: v.dist?.unpackedSize ?? null,
    maintainers: (p.maintainers ?? []).map((m) => m.name),
    deprecated: v.deprecated ?? null,
    homepage: p.homepage ?? null,
    repository: repositoryUrl(p.repository),
    stableReleases,
  };
}

function licenseOf(l: Packument['license']): string {
  if (!l) return '—';
  return typeof l === 'string' ? l : l.type;
}

/** git+https://github.com/x/y.git → https://github.com/x/y */
export function repositoryUrl(repo: Packument['repository']): string | null {
  const raw = typeof repo === 'string' ? repo : repo?.url;
  if (!raw) return null;
  const url = raw
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
    .replace(/^github:/, 'https://github.com/')
    .replace(/\.git$/, '');
  return /^https?:\/\//.test(url) ? url : null;
}

/** Lunes UTC de la semana de una fecha AAAA-MM-DD. */
export function weekOf(day: string): string {
  const d = new Date(day + 'T00:00:00Z');
  const offset = (d.getUTCDay() + 6) % 7; // lunes = 0
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

/**
 * Agrupa descargas diarias por semana. La primera y la última semana suelen estar
 * incompletas y se descartan para no dibujar una caída falsa al final de la gráfica.
 */
export function weekly(range: DownloadsRange): WeeklyPoint[] {
  const byWeek = new Map<string, { total: number; days: number }>();
  for (const { day, downloads } of range.downloads) {
    const w = weekOf(day);
    const acc = byWeek.get(w) ?? { total: 0, days: 0 };
    acc.total += downloads;
    acc.days += 1;
    byWeek.set(w, acc);
  }
  return [...byWeek.entries()]
    .filter(([, acc]) => acc.days === 7)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, acc]) => ({ week, downloads: acc.total }));
}

/** Cambio porcentual de las últimas `n` semanas contra las `n` anteriores. */
export function trend(points: WeeklyPoint[], n = 4): number | null {
  if (points.length < n * 2) return null;
  const sum = (xs: WeeklyPoint[]) => xs.reduce((s, p) => s + p.downloads, 0);
  const recent = sum(points.slice(-n));
  const previous = sum(points.slice(-2 * n, -n));
  return previous === 0 ? null : (recent - previous) / previous;
}

/** Versiones estables publicadas por mes en los últimos `months` meses (incluye el actual). */
export function releasesPerMonth(
  releases: PackageSummary['stableReleases'],
  now: Date,
  months = 12,
): { month: string; count: number }[] {
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(d.toISOString().slice(0, 7));
  }
  const counts = new Map(keys.map((k) => [k, 0]));
  for (const r of releases) {
    const k = r.date.toISOString().slice(0, 7);
    if (counts.has(k)) counts.set(k, counts.get(k)! + 1);
  }
  return keys.map((month) => ({ month, count: counts.get(month)! }));
}

export type HealthFlag = 'deprecated' | 'stale' | 'heavy-deps';

/** Señales simples para destacar en la tarjeta; no pretenden ser una calificación. */
export function healthFlags(s: PackageSummary, now: Date): HealthFlag[] {
  const flags: HealthFlag[] = [];
  if (s.deprecated) flags.push('deprecated');
  const year = 365 * 24 * 3600 * 1000;
  if (now.getTime() - s.lastPublish.getTime() > year) flags.push('stale');
  if (s.dependencies > 20) flags.push('heavy-deps');
  return flags;
}

export function formatBytes(bytes: number | null, locale: string): string {
  if (bytes === null) return '—';
  const units = ['B', 'kB', 'MB', 'GB'];
  let value = bytes;
  let i = 0;
  while (value >= 1000 && i < units.length - 1) {
    value /= 1000;
    i++;
  }
  const digits = value < 10 && i > 0 ? 1 : 0;
  return `${value.toLocaleString(locale, { maximumFractionDigits: digits })} ${units[i]}`;
}

export function formatCompact(n: number, locale: string): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export function relativeTime(date: Date, now: Date, locale: string): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const seconds = (date.getTime() - now.getTime()) / 1000;
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 86400],
    ['month', 30 * 86400],
    ['week', 7 * 86400],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return rtf.format(0, 'minute');
}

/** Nombres válidos de npm, con o sin scope. Evita meter cualquier texto de la URL en una petición. */
export function isValidPackageName(name: string): boolean {
  return /^(@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/.test(name) && name.length <= 214;
}
