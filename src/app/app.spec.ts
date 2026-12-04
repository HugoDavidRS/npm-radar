import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PACKUMENTS, TEST_NOW, syntheticDownloads } from '../testing/data';
import { App, SUGGESTIONS, parseNames } from './app';
import { NOW } from './core/clock';
import { I18n } from './core/i18n';
import { DOWNLOADS, REGISTRY } from './core/npm-api';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NOW, useValue: () => TEST_NOW },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(I18n).lang.set('es');
  });

  function respondAll(names: string[]): void {
    for (const n of names) {
      http.expectOne(`${REGISTRY}/${n}`).flush(PACKUMENTS[n]);
      http
        .expectOne((r) => r.url.startsWith(DOWNLOADS) && r.url.endsWith('/' + n))
        .flush(syntheticDownloads(n, '2025-11-27', '2026-12-02', 1000 * (names.indexOf(n) + 1)));
    }
  }

  it('sin paquetes muestra comparaciones sugeridas', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toBe('npm-radar');
    expect(el.querySelector('.empty h2')?.textContent).toContain('¿Qué quieres comparar?');
    expect(el.querySelectorAll('.suggestions button')).toHaveLength(SUGGESTIONS.length);
  });

  it('una sugerencia carga tarjetas y gráficas con los datos', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('.suggestions button') as HTMLButtonElement).click();
    await fixture.whenStable();
    respondAll(['react', 'vue', 'svelte', 'solid-js']);
    await fixture.whenStable();

    const cards = el.querySelectorAll('app-package-card');
    expect(cards).toHaveLength(4);
    expect(cards[1].textContent).toContain('3.5.47');
    expect(cards[1].textContent).toContain('MIT');
    expect(el.querySelectorAll('app-line-chart path.line')).toHaveLength(4);
    expect(el.querySelectorAll('app-bar-chart rect.bar').length).toBeGreaterThan(0);
    expect(el.querySelectorAll('.legend li')).toHaveLength(4);
  });

  it('quitar una tarjeta la saca de las gráficas', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelectorAll('.suggestions button')[1] as HTMLButtonElement).click();
    await fixture.whenStable();
    // express, fastify, hono no están en los fixtures: responde con vue renombrado
    for (const n of SUGGESTIONS[1]) {
      http.expectOne(`${REGISTRY}/${n}`).flush({ ...PACKUMENTS['vue'], name: n });
      http
        .expectOne((r) => r.url.endsWith('/' + n))
        .flush(syntheticDownloads(n, '2025-11-27', '2026-12-02'));
    }
    await fixture.whenStable();
    (el.querySelector('app-package-card button.ghost') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelectorAll('app-package-card')).toHaveLength(2);
    expect(el.querySelectorAll('app-line-chart path.line')).toHaveLength(2);
  });

  it('cambia de idioma', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const toggle = [...el.querySelectorAll('nav button')].find((b) =>
      b.textContent?.includes('English'),
    ) as HTMLButtonElement;
    toggle.click();
    await fixture.whenStable();
    expect(el.querySelector('.empty h2')?.textContent).toContain('What do you want to compare?');
    expect(document.documentElement.lang).toBe('en');
  });

  it('parseNames limpia la lista de la URL', () => {
    expect(parseNames('React, vue,,../x,@angular/core')).toEqual(['react', 'vue', '@angular/core']);
    expect(parseNames(null)).toEqual([]);
  });
});
