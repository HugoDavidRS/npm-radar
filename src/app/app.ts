import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { NOW } from './core/clock';
import { I18n } from './core/i18n';
import { PackageStore } from './core/package-store';
import { isValidPackageName, releasesPerMonth } from './core/stats';
import { BarChart } from './ui/bar-chart';
import { SERIES_COLORS, Series } from './ui/chart-scale';
import { LineChart } from './ui/line-chart';
import { PackageCard } from './ui/package-card';
import { SearchBox } from './ui/search-box';
import { ThemeToggle } from './ui/theme-toggle';

export const SUGGESTIONS = [
  ['react', 'vue', 'svelte', 'solid-js'],
  ['express', 'fastify', 'hono'],
  ['vitest', 'jest', 'mocha'],
  ['zod', 'yup', 'valibot'],
];

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SearchBox, PackageCard, LineChart, BarChart, ThemeToggle],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(PackageStore);
  private readonly router = inject(Router);
  private readonly now = inject(NOW);
  protected readonly suggestions = SUGGESTIONS;
  protected readonly copied = signal(false);
  protected readonly logScale = signal(false);

  protected readonly colorOf = computed(() => {
    const names = this.store.selected();
    return (name: string) => SERIES_COLORS[names.indexOf(name) % SERIES_COLORS.length];
  });

  /** Semanas que tienen todos los paquetes cargados; el eje X es común. */
  protected readonly downloadWeeks = computed(() => {
    const weeks = new Set<string>();
    for (const e of this.store.entries()) {
      if (e.downloads.status === 'ok') e.downloads.value.forEach((p) => weeks.add(p.week));
    }
    return [...weeks].sort().slice(-52);
  });

  protected readonly downloadSeries = computed<Series[]>(() =>
    this.store
      .entries()
      .filter((e) => e.downloads.status === 'ok')
      .map((e) => {
        const byWeek = new Map(
          e.downloads.status === 'ok' ? e.downloads.value.map((p) => [p.week, p.downloads]) : [],
        );
        return {
          name: e.name,
          color: this.colorOf()(e.name),
          values: this.downloadWeeks().map((w) => byWeek.get(w) ?? null),
        };
      }),
  );

  private readonly releaseData = computed(() =>
    this.store
      .entries()
      .filter((e) => e.summary.status === 'ok')
      .map((e) => ({
        name: e.name,
        months: releasesPerMonth(
          e.summary.status === 'ok' ? e.summary.value.stableReleases : [],
          this.now(),
        ),
      })),
  );
  protected readonly releaseMonths = computed(
    () => this.releaseData()[0]?.months.map((m) => m.month) ?? [],
  );
  protected readonly releaseSeries = computed<Series[]>(() =>
    this.releaseData().map((r) => ({
      name: r.name,
      color: this.colorOf()(r.name),
      values: r.months.map((m) => m.count),
    })),
  );

  constructor() {
    // ?p=react,vue: la comparación se puede compartir con un enlace. Se lee una vez al
    // arrancar (antes de que el router termine su primera navegación) y después el estado
    // manda sobre la URL.
    this.store.setAll(parseNames(new URLSearchParams(location.search).get('p')));
    effect(() => {
      const p = this.store.selected().join(',');
      void this.router.navigate([], { queryParams: { p: p || null }, replaceUrl: true });
    });
    effect(() => (document.documentElement.lang = this.i18n.lang()));
  }

  protected add(name: string): void {
    this.store.add(name);
  }

  protected load(names: string[]): void {
    this.store.setAll(names);
  }

  protected async share(): Promise<void> {
    try {
      await navigator.clipboard.writeText(location.href);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // sin permiso de portapapeles: el enlace sigue en la barra de direcciones
    }
  }
}

export function parseNames(param: string | null): string[] {
  return (param ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(isValidPackageName);
}
