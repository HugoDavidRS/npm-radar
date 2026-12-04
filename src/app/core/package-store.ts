import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NOW } from './clock';
import { PackageSummary, WeeklyPoint } from './models';
import { NpmApi } from './npm-api';

export type Loadable<T> =
  | { status: 'loading' }
  | { status: 'ok'; value: T }
  | { status: 'error'; error: 'not-found' | 'network' };

export interface PackageEntry {
  name: string;
  summary: Loadable<PackageSummary>;
  downloads: Loadable<WeeklyPoint[]>;
}

export const MAX_PACKAGES = 4;

/**
 * Estado de la comparación. Cada paquete se pide una sola vez aunque se quite y se vuelva a
 * agregar; los datos viven en señales para que las gráficas se actualicen solas.
 */
@Injectable({ providedIn: 'root' })
export class PackageStore {
  private readonly api = inject(NpmApi);
  private readonly now = inject(NOW);
  private readonly cache = new Map<string, ReturnType<typeof signal<PackageEntry>>>();
  private readonly names = signal<string[]>([]);

  readonly selected = this.names.asReadonly();
  readonly entries = computed(() => this.names().map((n) => this.entry(n)()));
  readonly isFull = computed(() => this.names().length >= MAX_PACKAGES);

  setAll(names: string[]): void {
    const unique = [...new Set(names)].slice(0, MAX_PACKAGES);
    unique.forEach((n) => this.entry(n));
    this.names.set(unique);
  }

  add(name: string): boolean {
    if (this.names().includes(name) || this.isFull()) return false;
    this.setAll([...this.names(), name]);
    return true;
  }

  /** Vuelve a pedir un paquete que falló (p. ej. sin conexión). */
  retry(name: string): void {
    this.cache.delete(name);
    this.entry(name);
    this.names.update((ns) => [...ns]);
  }

  remove(name: string): void {
    this.names.update((ns) => ns.filter((n) => n !== name));
  }

  private entry(name: string) {
    let s = this.cache.get(name);
    if (!s) {
      s = signal<PackageEntry>({
        name,
        summary: { status: 'loading' },
        downloads: { status: 'loading' },
      });
      this.cache.set(name, s);
      const entry = s;
      this.api.summary(name).subscribe({
        next: (value) => entry.update((e) => ({ ...e, summary: { status: 'ok', value } })),
        error: (err) => entry.update((e) => ({ ...e, summary: failure(err) })),
      });
      this.api.weeklyDownloads(name, this.now()).subscribe({
        next: (value) => entry.update((e) => ({ ...e, downloads: { status: 'ok', value } })),
        error: (err) => entry.update((e) => ({ ...e, downloads: failure(err) })),
      });
    }
    return s;
  }
}

function failure(err: unknown): { status: 'error'; error: 'not-found' | 'network' } {
  const notFound = err instanceof HttpErrorResponse && err.status === 404;
  return { status: 'error', error: notFound ? 'not-found' : 'network' };
}
