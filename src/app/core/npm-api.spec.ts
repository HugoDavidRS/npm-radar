import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { PACKUMENTS, TEST_NOW, syntheticDownloads } from '../../testing/data';
import { DOWNLOADS, NpmApi, REGISTRY, encodeName } from './npm-api';

describe('NpmApi', () => {
  let api: NpmApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(NpmApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('codifica la diagonal de los paquetes con scope', () => {
    expect(encodeName('@angular/core')).toBe('@angular%2Fcore');
    expect(encodeName('react')).toBe('react');
  });

  it('pide el packument y lo resume', async () => {
    const result = firstValueFrom(api.summary('vue'));
    http.expectOne(`${REGISTRY}/vue`).flush(PACKUMENTS['vue']);
    const s = await result;
    expect(s.latest).toBe('3.5.47');
    expect(s.repository).toBe('https://github.com/vuejs/core');
  });

  it('pide el último año de descargas hasta ayer y las agrupa por semana', async () => {
    const result = firstValueFrom(api.weeklyDownloads('vue', TEST_NOW));
    const req = http.expectOne((r) => r.url.startsWith(`${DOWNLOADS}/range/`));
    expect(req.request.url).toBe(`${DOWNLOADS}/range/2025-11-27:2026-12-02/vue`);
    req.flush(syntheticDownloads('vue', '2025-11-27', '2026-12-02'));
    const weeks = await result;
    expect(weeks).toHaveLength(52);
    expect(weeks.at(-1)?.week).toBe('2026-11-23');
  });

  it('busca y devuelve solo nombre, descripción y versión', async () => {
    const result = firstValueFrom(api.search('reac', 3));
    const req = http.expectOne((r) => r.url === `${REGISTRY}/-/v1/search`);
    expect(req.request.params.get('text')).toBe('reac');
    expect(req.request.params.get('size')).toBe('3');
    req.flush({
      objects: [
        { package: { name: 'react', version: '19.3.1', description: 'UI' } },
        { package: { name: 'reac', version: '0.0.0' } },
      ],
    });
    expect(await result).toEqual([
      { name: 'react', version: '19.3.1', description: 'UI' },
      { name: 'reac', version: '0.0.0', description: '' },
    ]);
  });
});
