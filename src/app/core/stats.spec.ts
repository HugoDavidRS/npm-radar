import { PACKUMENTS, TEST_NOW, syntheticDownloads } from '../../testing/data';
import {
  formatBytes,
  formatCompact,
  healthFlags,
  isValidPackageName,
  relativeTime,
  releasesPerMonth,
  repositoryUrl,
  summarize,
  trend,
  weekOf,
  weekly,
} from './stats';

describe('summarize (packument real de react)', () => {
  const s = summarize(PACKUMENTS['react']);

  it('toma la última versión, su licencia y sus dependencias', () => {
    expect(s.name).toBe('react');
    expect(s.latest).toBe('19.3.1');
    expect(s.license).toBe('MIT');
    expect(s.dependencies).toBe(0);
    expect(s.unpackedSize).toBeGreaterThan(100_000);
    expect(s.created.getUTCFullYear()).toBe(2011);
  });

  it('solo cuenta versiones estables, ordenadas por fecha', () => {
    expect(s.stableReleases.every((r) => /^\d+\.\d+\.\d+$/.test(r.version))).toBe(true);
    expect(s.stableReleases.some((r) => r.version.includes('canary'))).toBe(false);
    const dates = s.stableReleases.map((r) => r.date.getTime());
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
    // Ordenadas por fecha, no por semver: un parche a una línea anterior (19.1.x) puede
    // publicarse después de la última versión.
    expect(s.stableReleases.map((r) => r.version)).toContain('19.3.1');
  });

  it('expone el repositorio como URL navegable', () => {
    expect(s.repository).toMatch(/^https:\/\/github\.com\//);
  });

  it('solo guarda los nombres de los mantenedores', () => {
    expect(s.maintainers).toContain('fb');
  });
});

describe('summarize con datos incompletos', () => {
  it('tolera licencia como objeto, sin dependencias ni tamaño', () => {
    const s = summarize({
      name: 'viejo',
      'dist-tags': { latest: '1.0.0' },
      time: {
        created: '2014-01-01T00:00:00Z',
        modified: '2015-01-01T00:00:00Z',
        '1.0.0': '2014-02-01T00:00:00Z',
      },
      license: { type: 'BSD-3-Clause' },
      versions: { '1.0.0': { version: '1.0.0', deprecated: 'usa otro' } },
    });
    expect(s.license).toBe('BSD-3-Clause');
    expect(s.unpackedSize).toBeNull();
    expect(s.deprecated).toBe('usa otro');
    expect(s.description).toBe('');
    expect(s.repository).toBeNull();
  });
});

describe('repositoryUrl', () => {
  it.each([
    ['git+https://github.com/vuejs/core.git', 'https://github.com/vuejs/core'],
    ['git://github.com/a/b.git', 'https://github.com/a/b'],
    ['github:a/b', 'https://github.com/a/b'],
    ['ssh://git@github.com/a/b.git', 'https://github.com/a/b'],
  ])('%s → %s', (raw, url) => {
    expect(repositoryUrl({ url: raw })).toBe(url);
  });

  it('descarta lo que no es http(s)', () => {
    expect(repositoryUrl('file:../local')).toBeNull();
    expect(repositoryUrl(undefined)).toBeNull();
  });
});

describe('semanas de descargas', () => {
  it('weekOf devuelve el lunes de la semana', () => {
    expect(weekOf('2026-12-03')).toBe('2026-11-30'); // jueves → lunes
    expect(weekOf('2026-11-30')).toBe('2026-11-30');
    expect(weekOf('2026-12-06')).toBe('2026-11-30'); // domingo
  });

  it('suma por semana y descarta las semanas incompletas de los extremos', () => {
    // del miércoles 4 de nov al martes 1 de dic: solo 3 semanas completas
    const points = weekly(syntheticDownloads('x', '2026-11-04', '2026-12-01', 1000));
    expect(points.map((p) => p.week)).toEqual(['2026-11-09', '2026-11-16', '2026-11-23']);
    expect(points[0].downloads).toBe(5 * 1000 + 2 * 500);
  });

  it('trend compara las últimas 4 semanas contra las 4 anteriores', () => {
    const flat = weekly(syntheticDownloads('x', '2026-09-07', '2026-11-29', 1000));
    expect(trend(flat)).toBe(0);
    const growing = weekly(syntheticDownloads('x', '2026-09-07', '2026-11-29', 1000, 10));
    expect(trend(growing)!).toBeGreaterThan(0);
  });

  it('trend es null sin suficientes semanas o con base cero', () => {
    expect(trend(weekly(syntheticDownloads('x', '2026-11-02', '2026-11-29')))).toBeNull();
    expect(trend(weekly(syntheticDownloads('x', '2026-09-07', '2026-11-29', 0)))).toBeNull();
  });
});

describe('releasesPerMonth', () => {
  it('devuelve 12 meses terminando en el actual, con ceros donde no hubo versiones', () => {
    const months = releasesPerMonth(
      [
        { version: '1.0.0', date: new Date('2026-12-01T00:00:00Z') },
        { version: '1.0.1', date: new Date('2026-12-02T00:00:00Z') },
        { version: '0.9.0', date: new Date('2026-01-15T00:00:00Z') },
        { version: '0.1.0', date: new Date('2020-01-15T00:00:00Z') },
      ],
      TEST_NOW,
    );
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ month: '2026-01', count: 1 });
    expect(months[11]).toEqual({ month: '2026-12', count: 2 });
    expect(months.reduce((s, m) => s + m.count, 0)).toBe(3);
  });
});

describe('healthFlags', () => {
  const base = summarize(PACKUMENTS['vue']);

  it('un paquete activo y ligero no tiene banderas', () => {
    expect(healthFlags({ ...base, lastPublish: TEST_NOW }, TEST_NOW)).toEqual([]);
  });

  it('marca obsoleto, sin versiones en un año y muchas dependencias', () => {
    const flags = healthFlags(
      {
        ...base,
        deprecated: 'usa otro',
        lastPublish: new Date('2024-01-01T00:00:00Z'),
        dependencies: 42,
      },
      TEST_NOW,
    );
    expect(flags).toEqual(['deprecated', 'stale', 'heavy-deps']);
  });
});

describe('formatos', () => {
  it('formatBytes usa unidades decimales como npm', () => {
    expect(formatBytes(null, 'es-MX')).toBe('—');
    expect(formatBytes(512, 'es-MX')).toBe('512 B');
    expect(formatBytes(178_663, 'en-US')).toBe('179 kB');
    expect(formatBytes(3_149_505, 'en-US')).toBe('3.1 MB');
  });

  it('formatCompact abrevia según el idioma', () => {
    expect(formatCompact(57_500_000, 'en-US')).toBe('57.5M');
    expect(formatCompact(1_500, 'en-US')).toBe('1.5K');
  });

  it('relativeTime habla en el idioma elegido', () => {
    const twoDaysAgo = new Date(TEST_NOW.getTime() - 2 * 86400_000);
    expect(relativeTime(twoDaysAgo, TEST_NOW, 'es-MX')).toBe('anteayer');
    expect(relativeTime(twoDaysAgo, TEST_NOW, 'en-US')).toBe('2 days ago');
    expect(relativeTime(new Date(TEST_NOW.getTime() - 400 * 86400_000), TEST_NOW, 'en-US')).toBe(
      'last year',
    );
  });
});

describe('isValidPackageName', () => {
  it.each(['react', 'solid-js', '@angular/core', 'lodash.merge', 'a_b~c'])('acepta %s', (n) => {
    expect(isValidPackageName(n)).toBe(true);
  });
  it.each([
    '',
    'React',
    '../etc/passwd',
    'a b',
    '@scope',
    '@scope/',
    'https://evil.com',
    'a'.repeat(215),
  ])('rechaza %s', (n) => {
    expect(isValidPackageName(n)).toBe(false);
  });
});
