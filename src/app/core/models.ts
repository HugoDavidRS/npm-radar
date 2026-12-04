/** Subconjunto del "packument" que devuelve https://registry.npmjs.org/<paquete>. */
export interface Packument {
  name: string;
  description?: string;
  'dist-tags': Record<string, string>;
  time: Record<string, string>;
  license?: string | { type: string };
  maintainers?: { name: string }[];
  homepage?: string;
  repository?: string | { url?: string };
  versions: Record<string, PackumentVersion>;
}

export interface PackumentVersion {
  version: string;
  license?: string | { type: string };
  dependencies?: Record<string, string>;
  deprecated?: string;
  dist?: { unpackedSize?: number; fileCount?: number };
}

/** Respuesta de https://api.npmjs.org/downloads/range/<inicio>:<fin>/<paquete>. */
export interface DownloadsRange {
  start: string;
  end: string;
  package: string;
  downloads: { day: string; downloads: number }[];
}

/** Lo que la interfaz necesita de un paquete, ya calculado. */
export interface PackageSummary {
  name: string;
  description: string;
  latest: string;
  license: string;
  lastPublish: Date;
  created: Date;
  dependencies: number;
  unpackedSize: number | null;
  maintainers: string[];
  deprecated: string | null;
  homepage: string | null;
  repository: string | null;
  stableReleases: { version: string; date: Date }[];
}

export interface WeeklyPoint {
  /** Lunes (UTC) de la semana, AAAA-MM-DD. */
  week: string;
  downloads: number;
}

export interface SearchHit {
  name: string;
  description: string;
  version: string;
}
