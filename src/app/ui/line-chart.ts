import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18n } from '../core/i18n';
import { formatCompact } from '../core/stats';
import { Series, logTicks, niceTicks } from './chart-scale';

const H = 280;
const PAD = { top: 16, right: 16, bottom: 28, left: 52 };

/**
 * Gráfica de líneas en SVG hecha a mano (sin librerías). Se adapta al ancho del contenedor,
 * muestra los valores de todas las series al pasar el cursor o el foco, y ofrece una tabla
 * con los mismos datos para lectores de pantalla.
 */
@Component({
  selector: 'app-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="frame">
      <svg
        [attr.viewBox]="'0 0 ' + width() + ' ' + height"
        [attr.width]="width()"
        [attr.height]="height"
        role="img"
        [attr.aria-label]="label()"
        tabindex="0"
        (pointermove)="onPointer($event)"
        (pointerleave)="hover.set(null)"
        (keydown)="onKey($event)"
        (blur)="hover.set(null)"
      >
        @for (t of ticks(); track t) {
          <line
            class="grid"
            [attr.x1]="pad.left"
            [attr.x2]="width() - pad.right"
            [attr.y1]="y(t)"
            [attr.y2]="y(t)"
          />
          <text class="axis" [attr.x]="pad.left - 8" [attr.y]="y(t) + 4" text-anchor="end">
            {{ compact(t) }}
          </text>
        }
        @for (l of xLabels(); track l.i) {
          <text class="axis" [attr.x]="x(l.i)" [attr.y]="height - 8" text-anchor="middle">
            {{ l.text }}
          </text>
        }
        @for (s of series(); track s.name) {
          <path class="line" [attr.d]="path(s)" [attr.stroke]="s.color" />
        }
        @if (hover() !== null) {
          @let i = hover()!;
          <line
            class="cursor"
            [attr.x1]="x(i)"
            [attr.x2]="x(i)"
            [attr.y1]="pad.top"
            [attr.y2]="height - pad.bottom"
          />
          @for (s of series(); track s.name) {
            @if (s.values[i] !== null) {
              <circle [attr.cx]="x(i)" [attr.cy]="y(s.values[i]!)" r="4" [attr.fill]="s.color" />
            }
          }
        }
      </svg>
      @if (hover() !== null) {
        @let i = hover()!;
        <div class="tip" [style.left.px]="tipLeft(i)" role="status">
          <strong>{{ labels()[i] }}</strong>
          @for (s of sortedAt(i); track s.name) {
            <span
              ><i [style.background]="s.color"></i>{{ s.name }} <b>{{ full(s.values[i]) }}</b></span
            >
          }
        </div>
      }
    </div>
    <details>
      <summary>{{ i18n.t('chartTable') }}</summary>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ xTitle() }}</th>
              @for (s of series(); track s.name) {
                <th scope="col">{{ s.name }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (l of labels(); track $index; let row = $index) {
              <tr>
                <th scope="row">{{ l }}</th>
                @for (s of series(); track s.name) {
                  <td>{{ full(s.values[row]) }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    </details>
  `,
  styleUrl: './chart.css',
})
export class LineChart {
  protected readonly i18n = inject(I18n);
  readonly series = input.required<Series[]>();
  readonly labels = input.required<string[]>();
  readonly label = input.required<string>();
  readonly xTitle = input.required<string>();
  /** Escala logarítmica: permite comparar un paquete de 50 M con uno de 500 k. */
  readonly log = input(false);

  protected readonly pad = PAD;
  protected readonly height = H;
  protected readonly width = signal(720);
  protected readonly hover = signal<number | null>(null);

  protected readonly max = computed(() =>
    Math.max(0, ...this.series().flatMap((s) => s.values.filter((v): v is number => v !== null))),
  );
  private readonly minPositive = computed(() =>
    Math.min(
      ...this.series().flatMap((s) => s.values.filter((v): v is number => v !== null && v > 0)),
      Infinity,
    ),
  );
  protected readonly ticks = computed(() =>
    this.log() ? logTicks(this.minPositive(), this.max()) : niceTicks(this.max()),
  );

  /** Una etiqueta por mes como máximo, sin que se encimen en pantallas angostas. */
  protected readonly xLabels = computed(() => {
    const labels = this.labels();
    const every = Math.max(
      1,
      Math.ceil(labels.length / Math.max(2, Math.floor(this.width() / 90))),
    );
    return labels
      .map((text, i) => ({ text: this.shortLabel(text), i }))
      .filter(({ i }) => i % every === 0);
  });

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    if (typeof ResizeObserver === 'undefined') return; // jsdom en pruebas
    const observer = new ResizeObserver(([e]) =>
      this.width.set(Math.max(280, Math.floor(e.contentRect.width))),
    );
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected x(i: number): number {
    const n = Math.max(1, this.labels().length - 1);
    return PAD.left + (i / n) * (this.width() - PAD.left - PAD.right);
  }

  protected y(v: number): number {
    const ticks = this.ticks();
    const top = ticks[ticks.length - 1] || 1;
    let ratio: number;
    if (this.log()) {
      const lo = Math.log10(ticks[0]);
      ratio = (Math.log10(Math.max(v, ticks[0])) - lo) / (Math.log10(top) - lo || 1);
    } else {
      ratio = v / top;
    }
    return PAD.top + (1 - ratio) * (H - PAD.top - PAD.bottom);
  }

  protected path(s: Series): string {
    let d = '';
    let pen = false;
    s.values.forEach((v, i) => {
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${this.x(i).toFixed(1)},${this.y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  }

  protected onPointer(ev: PointerEvent): void {
    const svg = ev.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * this.width();
    const n = this.labels().length;
    const ratio = (px - PAD.left) / (this.width() - PAD.left - PAD.right);
    this.hover.set(Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1)))));
  }

  /** Flechas izquierda/derecha recorren los puntos con el teclado. */
  protected onKey(ev: KeyboardEvent): void {
    const n = this.labels().length;
    if (!n || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
    ev.preventDefault();
    const current = this.hover() ?? (ev.key === 'ArrowLeft' ? n : -1);
    this.hover.set(Math.min(n - 1, Math.max(0, current + (ev.key === 'ArrowRight' ? 1 : -1))));
  }

  protected tipLeft(i: number): number {
    return Math.min(this.x(i) + 12, this.width() - 220);
  }

  protected sortedAt(i: number): Series[] {
    return [...this.series()].sort((a, b) => (b.values[i] ?? -1) - (a.values[i] ?? -1));
  }

  protected compact(v: number): string {
    return formatCompact(v, this.i18n.locale());
  }

  protected full(v: number | null): string {
    return v === null ? '—' : v.toLocaleString(this.i18n.locale());
  }

  private shortLabel(isoDay: string): string {
    const d = new Date(isoDay.length === 7 ? isoDay + '-01T00:00:00Z' : isoDay + 'T00:00:00Z');
    return d.toLocaleDateString(this.i18n.locale(), {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
  }
}
