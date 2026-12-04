import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PACKUMENTS, TEST_NOW, syntheticDownloads } from '../../testing/data';
import { NOW } from './clock';
import { DOWNLOADS, REGISTRY } from './npm-api';
import { MAX_PACKAGES, PackageStore } from './package-store';

describe('PackageStore', () => {
  let store: PackageStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: NOW, useValue: () => TEST_NOW },
      ],
    });
    store = TestBed.inject(PackageStore);
    http = TestBed.inject(HttpTestingController);
  });

  function respond(name: string): void {
    http.expectOne(`${REGISTRY}/${name}`).flush(PACKUMENTS[name]);
    http
      .expectOne((r) => r.url.startsWith(DOWNLOADS) && r.url.endsWith('/' + name))
      .flush(syntheticDownloads(name, '2025-11-27', '2026-12-02'));
  }

  it('empieza cargando y pasa a ok con ambos datos', () => {
    store.add('vue');
    expect(store.entries()[0].summary.status).toBe('loading');
    respond('vue');
    const e = store.entries()[0];
    expect(e.summary.status).toBe('ok');
    expect(e.downloads.status).toBe('ok');
  });

  it('no repite paquetes ni pasa del máximo', () => {
    store.setAll(['react', 'vue', 'vue', 'svelte', 'solid-js', 'preact']);
    expect(store.selected()).toEqual(['react', 'vue', 'svelte', 'solid-js']);
    expect(store.isFull()).toBe(true);
    expect(store.add('preact')).toBe(false);
    expect(store.selected()).toHaveLength(MAX_PACKAGES);
    ['react', 'vue', 'svelte', 'solid-js'].forEach(respond);
  });

  it('no vuelve a pedir un paquete que se quitó y se agregó de nuevo', () => {
    store.add('vue');
    respond('vue');
    store.remove('vue');
    expect(store.selected()).toEqual([]);
    store.add('vue');
    http.expectNone(`${REGISTRY}/vue`);
    expect(store.entries()[0].summary.status).toBe('ok');
  });

  it('distingue paquete inexistente de error de red y permite reintentar', () => {
    store.setAll(['no-existe-xyz', 'vue']);
    http
      .expectOne(`${REGISTRY}/no-existe-xyz`)
      .flush({ error: 'Not found' }, { status: 404, statusText: 'Not Found' });
    http
      .expectOne((r) => r.url.endsWith('/no-existe-xyz'))
      .flush({}, { status: 404, statusText: 'Not Found' });
    http.expectOne(`${REGISTRY}/vue`).error(new ProgressEvent('error'));
    http.expectOne((r) => r.url.endsWith('/vue')).error(new ProgressEvent('error'));

    const [missing, offline] = store.entries();
    expect(missing.summary).toEqual({ status: 'error', error: 'not-found' });
    expect(offline.summary).toEqual({ status: 'error', error: 'network' });

    store.retry('vue');
    respond('vue');
    expect(store.entries()[1].summary.status).toBe('ok');
  });
});
