import { Injectable, computed, signal } from '@angular/core';

export type Lang = 'es' | 'en';

const ES = {
  tagline: 'Compara paquetes de npm con datos en vivo del registro',
  searchLabel: 'Agregar paquete',
  searchPlaceholder: 'Busca un paquete, p. ej. react',
  searchHint: 'Hasta 4 paquetes. Enter agrega el texto tal cual.',
  full: 'Ya hay 4 paquetes; quita uno para agregar otro.',
  remove: 'Quitar',
  retry: 'Reintentar',
  emptyTitle: '¿Qué quieres comparar?',
  emptyBody: 'Escribe el nombre de un paquete o prueba con una de estas comparaciones:',
  latest: 'Última versión',
  published: 'Publicada',
  license: 'Licencia',
  deps: 'Dependencias',
  size: 'Tamaño sin comprimir',
  maintainers: 'Mantenedores',
  weekly: 'Descargas semanales',
  trend: 'vs. 4 semanas previas',
  firstRelease: 'Primera versión',
  notFound: 'No existe en npm.',
  networkError: 'No se pudo consultar npm.',
  loading: 'Cargando…',
  downloadsTitle: 'Descargas por semana',
  downloadsSub: 'Últimas 52 semanas completas, fuente: api.npmjs.org',
  releasesTitle: 'Versiones estables por mes',
  releasesSub: 'Últimos 12 meses, sin versiones preliminares (alpha, beta, rc, canary)',
  chartTable: 'Ver datos en tabla',
  logScale: 'Escala logarítmica',
  week: 'Semana',
  month: 'Mes',
  noData: 'Sin datos todavía',
  flag_deprecated: 'Obsoleto',
  flag_stale: 'Sin versiones en más de un año',
  'flag_heavy-deps': 'Más de 20 dependencias',
  repo: 'Repositorio',
  npmPage: 'Ver en npm',
  footer:
    'Datos públicos de registry.npmjs.org y api.npmjs.org. Las descargas incluyen CI y espejos, úsalas como tendencia, no como usuarios.',
  theme: 'Cambiar tema',
  language: 'English',
  share: 'Copiar enlace',
  copied: 'Enlace copiado',
};

const EN: typeof ES = {
  tagline: 'Compare npm packages with live registry data',
  searchLabel: 'Add package',
  searchPlaceholder: 'Search a package, e.g. react',
  searchHint: 'Up to 4 packages. Enter adds the text as typed.',
  full: 'There are already 4 packages; remove one to add another.',
  remove: 'Remove',
  retry: 'Retry',
  emptyTitle: 'What do you want to compare?',
  emptyBody: 'Type a package name or try one of these comparisons:',
  latest: 'Latest version',
  published: 'Published',
  license: 'License',
  deps: 'Dependencies',
  size: 'Unpacked size',
  maintainers: 'Maintainers',
  weekly: 'Weekly downloads',
  trend: 'vs. previous 4 weeks',
  firstRelease: 'First release',
  notFound: 'Not found on npm.',
  networkError: 'Could not reach npm.',
  loading: 'Loading…',
  downloadsTitle: 'Weekly downloads',
  downloadsSub: 'Last 52 full weeks, source: api.npmjs.org',
  releasesTitle: 'Stable releases per month',
  releasesSub: 'Last 12 months, excluding pre-releases (alpha, beta, rc, canary)',
  chartTable: 'Show data as a table',
  logScale: 'Log scale',
  week: 'Week',
  month: 'Month',
  noData: 'No data yet',
  flag_deprecated: 'Deprecated',
  flag_stale: 'No release in over a year',
  'flag_heavy-deps': 'More than 20 dependencies',
  repo: 'Repository',
  npmPage: 'View on npm',
  footer:
    'Public data from registry.npmjs.org and api.npmjs.org. Downloads include CI and mirrors: read them as a trend, not as users.',
  theme: 'Toggle theme',
  language: 'Español',
  share: 'Copy link',
  copied: 'Link copied',
};

export type TextKey = keyof typeof ES;
const DICT: Record<Lang, typeof ES> = { es: ES, en: EN };
const STORAGE_KEY = 'npm-radar.lang';

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(initialLang());
  readonly locale = computed(() => (this.lang() === 'es' ? 'es-MX' : 'en-US'));

  t(key: TextKey): string {
    return DICT[this.lang()][key];
  }

  toggle(): void {
    const next: Lang = this.lang() === 'es' ? 'en' : 'es';
    this.lang.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // modo privado: el idioma simplemente no se recuerda
    }
    document.documentElement.lang = next;
  }
}

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // sin almacenamiento
  }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('en') ? 'en' : 'es';
}
