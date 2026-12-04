import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { I18n } from '../core/i18n';
import { SearchHit } from '../core/models';
import { NpmApi } from '../core/npm-api';
import { isValidPackageName } from '../core/stats';

/** Combobox accesible (patrón ARIA 1.2) con sugerencias de la búsqueda de npm. */
@Component({
  selector: 'app-search-box',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label for="pkg-search">{{ i18n.t('searchLabel') }}</label>
    <div class="box">
      <input
        id="pkg-search"
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        aria-autocomplete="list"
        aria-controls="pkg-options"
        aria-describedby="pkg-hint"
        [attr.aria-expanded]="open()"
        [attr.aria-activedescendant]="active() >= 0 ? 'pkg-opt-' + active() : null"
        [placeholder]="i18n.t('searchPlaceholder')"
        [value]="query()"
        [disabled]="disabled()"
        (input)="onInput($event)"
        (keydown)="onKey($event)"
        (blur)="close()"
      />
      @if (open()) {
        <ul id="pkg-options" role="listbox" [attr.aria-label]="i18n.t('searchLabel')">
          @for (hit of hits(); track hit.name; let i = $index) {
            <li
              role="option"
              [id]="'pkg-opt-' + i"
              [attr.aria-selected]="i === active()"
              [class.active]="i === active()"
              (pointerdown)="$event.preventDefault(); pick(hit.name)"
            >
              <span class="name">{{ hit.name }}</span>
              <span class="ver">{{ hit.version }}</span>
              <span class="desc">{{ hit.description }}</span>
            </li>
          }
        </ul>
      }
    </div>
    <p id="pkg-hint" class="hint">{{ disabled() ? i18n.t('full') : i18n.t('searchHint') }}</p>
  `,
  styleUrl: './search-box.css',
})
export class SearchBox {
  protected readonly i18n = inject(I18n);
  private readonly api = inject(NpmApi);

  readonly disabled = input(false);
  readonly picked = output<string>();

  protected readonly query = signal('');
  protected readonly active = signal(-1);
  private readonly dismissed = signal(false);

  protected readonly hits = toSignal(
    toObservable(this.query).pipe(
      map((q) => q.trim().toLowerCase()),
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((q) =>
        q.length < 2 ? of<SearchHit[]>([]) : this.api.search(q).pipe(catchError(() => of([]))),
      ),
    ),
    { initialValue: [] as SearchHit[] },
  );

  protected readonly open = computed(
    () => !this.dismissed() && this.query().trim().length >= 2 && this.hits().length > 0,
  );

  protected onInput(ev: Event): void {
    this.query.set((ev.target as HTMLInputElement).value);
    this.active.set(-1);
    this.dismissed.set(false);
  }

  protected onKey(ev: KeyboardEvent): void {
    const n = this.hits().length;
    switch (ev.key) {
      case 'ArrowDown':
        if (!this.open()) return;
        ev.preventDefault();
        this.active.set((this.active() + 1) % n);
        break;
      case 'ArrowUp':
        if (!this.open()) return;
        ev.preventDefault();
        this.active.set((this.active() - 1 + n) % n);
        break;
      case 'Enter': {
        ev.preventDefault();
        const chosen =
          this.open() && this.active() >= 0
            ? this.hits()[this.active()].name
            : this.query().trim().toLowerCase();
        if (chosen) this.pick(chosen);
        break;
      }
      case 'Escape':
        this.close();
        break;
    }
  }

  protected pick(name: string): void {
    if (!isValidPackageName(name)) return;
    this.picked.emit(name);
    this.query.set('');
    this.close();
  }

  protected close(): void {
    this.dismissed.set(true);
    this.active.set(-1);
  }
}
