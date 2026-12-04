import { InjectionToken } from '@angular/core';

/** Hora actual inyectable: las pruebas usan una fecha fija. */
export const NOW = new InjectionToken<() => Date>('NOW', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
