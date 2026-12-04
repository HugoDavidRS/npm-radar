import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { REGISTRY } from '../core/npm-api';
import { SearchBox } from './search-box';

describe('SearchBox', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchBox],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function setup() {
    const fixture = TestBed.createComponent(SearchBox);
    const picked: string[] = [];
    fixture.componentInstance.picked.subscribe((n) => picked.push(n));
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await new Promise((r) => setTimeout(r, 300));
      fixture.detectChanges();
    };
    const key = (k: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, input, picked, type, key };
  }

  it('espera a que se deje de escribir y muestra sugerencias accesibles', async () => {
    const { fixture, input, type } = await setup();
    await type('rea');
    http
      .expectOne((r) => r.url === `${REGISTRY}/-/v1/search` && r.params.get('text') === 'rea')
      .flush({
        objects: [
          { package: { name: 'react', version: '19.3.1' } },
          { package: { name: 'react-dom', version: '19.3.1' } },
        ],
      });
    fixture.detectChanges();
    const options = fixture.nativeElement.querySelectorAll('[role=option]');
    expect(options).toHaveLength(2);
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('no busca con menos de 2 letras', async () => {
    const { type } = await setup();
    await type('r');
    http.expectNone(() => true);
  });

  it('las flechas eligen una opción y Enter la agrega', async () => {
    const { fixture, input, picked, type, key } = await setup();
    await type('rea');
    http
      .expectOne(() => true)
      .flush({
        objects: [
          { package: { name: 'react', version: '1' } },
          { package: { name: 'react-dom', version: '1' } },
        ],
      });
    fixture.detectChanges();
    key('ArrowDown');
    key('ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe('pkg-opt-1');
    key('Enter');
    expect(picked).toEqual(['react-dom']);
    expect(input.value).toBe('');
  });

  it('Enter sin elegir opción agrega el texto escrito, si es un nombre válido', async () => {
    const { picked, type, key } = await setup();
    await type('Left-Pad');
    http.expectOne(() => true).flush({ objects: [] });
    key('Enter');
    expect(picked).toEqual(['left-pad']);
    await type('no válido');
    http.expectOne(() => true).flush({ objects: [] });
    key('Enter');
    expect(picked).toEqual(['left-pad']);
  });

  it('Escape cierra la lista', async () => {
    const { fixture, input, type, key } = await setup();
    await type('vue');
    http.expectOne(() => true).flush({ objects: [{ package: { name: 'vue', version: '3' } }] });
    fixture.detectChanges();
    key('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });
});
