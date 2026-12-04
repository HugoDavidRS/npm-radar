import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { DownloadsRange, PackageSummary, Packument, SearchHit, WeeklyPoint } from './models';
import { summarize, weekly } from './stats';

export const REGISTRY = 'https://registry.npmjs.org';
export const DOWNLOADS = 'https://api.npmjs.org/downloads';

/** Las APIs públicas de npm permiten CORS, así que la app no necesita servidor propio. */
@Injectable({ providedIn: 'root' })
export class NpmApi {
  private readonly http = inject(HttpClient);

  summary(name: string): Observable<PackageSummary> {
    return this.http.get<Packument>(`${REGISTRY}/${encodeName(name)}`).pipe(map(summarize));
  }

  /** Descargas diarias del último año agrupadas por semana completa. */
  weeklyDownloads(name: string, today: Date): Observable<WeeklyPoint[]> {
    const end = new Date(today);
    end.setUTCDate(end.getUTCDate() - 1); // el día en curso aún no tiene datos
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 370);
    const range = `${iso(start)}:${iso(end)}`;
    return this.http.get<DownloadsRange>(`${DOWNLOADS}/range/${range}/${name}`).pipe(map(weekly));
  }

  search(text: string, size = 6): Observable<SearchHit[]> {
    const params = new HttpParams().set('text', text).set('size', size);
    return this.http
      .get<{ objects: { package: { name: string; description?: string; version: string } }[] }>(
        `${REGISTRY}/-/v1/search`,
        { params },
      )
      .pipe(
        map((r) =>
          r.objects.map(({ package: p }) => ({
            name: p.name,
            description: p.description ?? '',
            version: p.version,
          })),
        ),
      );
  }
}

/** @scope/nombre → @scope%2Fnombre, como espera el registro. */
export function encodeName(name: string): string {
  return name.startsWith('@') ? '@' + encodeURIComponent(name.slice(1)) : encodeURIComponent(name);
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
