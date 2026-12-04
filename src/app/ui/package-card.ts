import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { NOW } from '../core/clock';
import { I18n, TextKey } from '../core/i18n';
import { PackageEntry } from '../core/package-store';
import { formatBytes, formatCompact, healthFlags, relativeTime, trend } from '../core/stats';

@Component({
  selector: 'app-package-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article [style.--series]="color()" [attr.aria-busy]="entry().summary.status === 'loading'">
      <header>
        <span class="swatch" aria-hidden="true"></span>
        <h3>{{ entry().name }}</h3>
        <button
          type="button"
          class="ghost"
          (click)="removed.emit(entry().name)"
          [attr.aria-label]="i18n.t('remove') + ' ' + entry().name"
        >
          ✕
        </button>
      </header>

      @switch (entry().summary.status) {
        @case ('loading') {
          <p class="muted">{{ i18n.t('loading') }}</p>
        }
        @case ('error') {
          <p class="error" role="alert">{{ errorText() }}</p>
          @if (isNetworkError()) {
            <button type="button" (click)="retried.emit(entry().name)">
              {{ i18n.t('retry') }}
            </button>
          }
        }
        @case ('ok') {
          @let s = summary()!;
          <p class="desc">{{ s.description }}</p>
          @if (flags().length) {
            <ul class="flags">
              @for (f of flags(); track f) {
                <li [class.danger]="f === 'deprecated'">{{ i18n.t(flagKey(f)) }}</li>
              }
            </ul>
          }
          <dl>
            <div class="wide">
              <dt>{{ i18n.t('weekly') }}</dt>
              <dd>
                @if (lastWeek(); as w) {
                  <span class="big">{{ compact(w) }}</span>
                  @if (change() !== null) {
                    <span class="delta" [class.up]="change()! >= 0" [class.down]="change()! < 0">
                      {{ change()! >= 0 ? '▲' : '▼' }} {{ percent(change()!) }}
                    </span>
                    <span class="muted small">{{ i18n.t('trend') }}</span>
                  }
                } @else {
                  <span class="muted">{{
                    entry().downloads.status === 'loading' ? i18n.t('loading') : '—'
                  }}</span>
                }
              </dd>
            </div>
            <div>
              <dt>{{ i18n.t('latest') }}</dt>
              <dd class="mono">{{ s.latest }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t('published') }}</dt>
              <dd [title]="s.lastPublish.toISOString()">{{ ago(s.lastPublish) }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t('license') }}</dt>
              <dd>{{ s.license }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t('deps') }}</dt>
              <dd>{{ s.dependencies }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t('size') }}</dt>
              <dd>{{ bytes(s.unpackedSize) }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t('firstRelease') }}</dt>
              <dd>{{ s.created.getUTCFullYear() }}</dd>
            </div>
          </dl>
          <footer>
            <a [href]="'https://www.npmjs.com/package/' + s.name" target="_blank" rel="noopener">{{
              i18n.t('npmPage')
            }}</a>
            @if (s.repository) {
              <a [href]="s.repository" target="_blank" rel="noopener">{{ i18n.t('repo') }}</a>
            }
          </footer>
        }
      }
    </article>
  `,
  styleUrl: './package-card.css',
})
export class PackageCard {
  protected readonly i18n = inject(I18n);
  private readonly now = inject(NOW);

  readonly entry = input.required<PackageEntry>();
  readonly color = input.required<string>();
  readonly removed = output<string>();
  readonly retried = output<string>();

  protected readonly summary = computed(() => {
    const s = this.entry().summary;
    return s.status === 'ok' ? s.value : null;
  });
  private readonly weeks = computed(() => {
    const d = this.entry().downloads;
    return d.status === 'ok' ? d.value : null;
  });
  protected readonly lastWeek = computed(() => this.weeks()?.at(-1)?.downloads ?? null);
  protected readonly change = computed(() => (this.weeks() ? trend(this.weeks()!) : null));
  protected readonly flags = computed(() =>
    this.summary() ? healthFlags(this.summary()!, this.now()) : [],
  );
  protected readonly isNetworkError = computed(() => {
    const s = this.entry().summary;
    return s.status === 'error' && s.error === 'network';
  });
  protected readonly errorText = computed(() =>
    this.i18n.t(this.isNetworkError() ? 'networkError' : 'notFound'),
  );

  protected flagKey(f: string): TextKey {
    return `flag_${f}` as TextKey;
  }
  protected compact(n: number): string {
    return formatCompact(n, this.i18n.locale());
  }
  protected bytes(n: number | null): string {
    return formatBytes(n, this.i18n.locale());
  }
  protected ago(d: Date): string {
    return relativeTime(d, this.now(), this.i18n.locale());
  }
  protected percent(x: number): string {
    return Math.abs(x).toLocaleString(this.i18n.locale(), {
      style: 'percent',
      maximumFractionDigits: 1,
    });
  }
}
