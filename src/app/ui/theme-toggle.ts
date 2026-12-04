import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18n } from '../core/i18n';

type Theme = 'light' | 'dark';
const KEY = 'npm-radar.theme';

@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="pill icon"
      (click)="toggle()"
      [attr.aria-label]="i18n.t('theme')"
      [attr.aria-pressed]="theme() === 'dark'"
    >
      {{ theme() === 'dark' ? '☀' : '☾' }}
    </button>
  `,
})
export class ThemeToggle {
  protected readonly i18n = inject(I18n);
  protected readonly theme = signal<Theme>(initial());

  constructor() {
    document.documentElement.dataset['theme'] = this.theme();
  }

  protected toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    document.documentElement.dataset['theme'] = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // sin almacenamiento
    }
  }
}

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // sin almacenamiento
  }
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}
