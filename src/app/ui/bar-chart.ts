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
import { Series, niceTicks } from './chart-scale';

const H = 220;
const PAD = { top: 16, right: 12, bottom: 28, left: 36 };

/** Barras agrupadas por mes (una barra por paquete), con título nativo por barra y tabla. */
@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="frame">
      <svg
        [attr.viewBox]="'0 0 ' + width() + ' ' + height"
        [attr.width]="width()"
        [attr.height]="height"
        role="img"
        [attr.aria-label]="label()"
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
            {{ t }}
          </text>
        }
        @for (l of labels(); track $index; let gi = $index) {
          @for (s of series(); track s.name; let si = $index) {
            @let v = s.values[gi] ?? 0;
            @if (v > 0) {
              <rect
                class="bar"
                [attr.x]="barX(gi, si)"
                [attr.y]="y(v)"
                [attr.width]="barW()"
                [attr.height]="y(0) - y(v)"
                [attr.fill]="s.color"
                rx="2"
              >
                <title>{{ s.name }} · {{ month(l) }}: {{ v }}</title>
              </rect>
            }
          }
          @if (gi % labelEvery() === 0) {
            <text
              class="axis"
              [attr.x]="groupX(gi) + groupW() / 2"
              [attr.y]="height - 8"
              text-anchor="middle"
            >
              {{ month(l) }}
            </text>
          }
        }
      </svg>
    </div>
    <details>
      <summary>{{ i18n.t('chartTable') }}</summary>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ i18n.t('month') }}</th>
              @for (s of series(); track s.name) {
                <th scope="col">{{ s.name }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (l of labels(); track $index; let row = $index) {
              <tr>
                <th scope="row">{{ month(l) }}</th>
                @for (s of series(); track s.name) {
                  <td>{{ s.values[row] ?? '—' }}</td>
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
export class BarChart {
  protected readonly i18n = inject(I18n);
  readonly series = input.required<Series[]>();
  readonly labels = input.required<string[]>();
  readonly label = input.required<string>();

  protected readonly pad = PAD;
  protected readonly height = H;
  protected readonly width = signal(720);

  protected readonly ticks = computed(() =>
    niceTicks(Math.max(1, ...this.series().flatMap((s) => s.values.map((v) => v ?? 0)))),
  );
  protected readonly groupW = computed(
    () => (this.width() - PAD.left - PAD.right) / Math.max(1, this.labels().length),
  );
  protected readonly barW = computed(() =>
    Math.max(2, (this.groupW() * 0.8) / Math.max(1, this.series().length) - 1),
  );
  protected readonly labelEvery = computed(() =>
    Math.max(1, Math.ceil(this.labels().length / Math.floor(this.width() / 60))),
  );

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([e]) =>
      this.width.set(Math.max(280, Math.floor(e.contentRect.width))),
    );
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  protected groupX(i: number): number {
    return PAD.left + i * this.groupW();
  }

  protected barX(group: number, s: number): number {
    return this.groupX(group) + this.groupW() * 0.1 + s * (this.barW() + 1);
  }

  protected y(v: number): number {
    const top = this.ticks()[this.ticks().length - 1] || 1;
    return PAD.top + (1 - v / top) * (H - PAD.top - PAD.bottom);
  }

  protected month(isoMonth: string): string {
    return new Date(isoMonth + '-01T00:00:00Z').toLocaleDateString(this.i18n.locale(), {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
  }
}
