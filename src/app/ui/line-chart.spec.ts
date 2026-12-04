import { TestBed } from '@angular/core/testing';
import { I18n } from '../core/i18n';
import { LineChart } from './line-chart';

describe('LineChart', () => {
  async function render(values: (number | null)[][], log = false) {
    TestBed.configureTestingModule({ imports: [LineChart] });
    TestBed.inject(I18n).lang.set('es');
    const fixture = TestBed.createComponent(LineChart);
    fixture.componentRef.setInput(
      'series',
      values.map((v, i) => ({ name: `p${i}`, color: '#000', values: v })),
    );
    fixture.componentRef.setInput('labels', ['2026-11-02', '2026-11-09', '2026-11-16']);
    fixture.componentRef.setInput('label', 'Descargas');
    fixture.componentRef.setInput('xTitle', 'Semana');
    fixture.componentRef.setInput('log', log);
    await fixture.whenStable();
    return fixture;
  }

  it('dibuja una línea por serie y corta donde faltan datos', async () => {
    const fixture = await render([
      [10, 20, 30],
      [5, null, 15],
    ]);
    const paths = [...fixture.nativeElement.querySelectorAll('path.line')].map(
      (p: Element) => p.getAttribute('d') ?? '',
    );
    expect(paths[0].match(/[ML]/g)).toEqual(['M', 'L', 'L']);
    expect(paths[1].match(/[ML]/g)).toEqual(['M', 'M']);
  });

  it('ofrece los mismos datos en una tabla', async () => {
    const fixture = await render([[1000, 2000, 3000]]);
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(3);
    expect(rows[2].textContent).toContain('3,000');
  });

  it('se recorre con el teclado y anuncia los valores', async () => {
    const fixture = await render([[1, 2, 3]]);
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('role')).toBe('img');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.tip')?.textContent).toContain('p0');
    svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    await fixture.whenStable();
    // en el primer punto (índice 0) el tooltip también debe mostrarse
    expect(fixture.nativeElement.querySelector('.tip')).not.toBeNull();
  });

  it('en escala logarítmica usa potencias de 10 en el eje', async () => {
    const fixture = await render([[1_500_000, 2_000_000, 57_000_000]], true);
    const labels = [...fixture.nativeElement.querySelectorAll('text.axis')].map((t: Element) =>
      t.textContent?.replace(/\u00a0/g, ' ').trim(),
    );
    expect(labels).toEqual(expect.arrayContaining(['1 M', '10 M', '100 M']));
  });
});
