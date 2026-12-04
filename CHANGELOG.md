# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con [SemVer](https://semver.org/lang/es/).

## [1.0.0] - 2026-12-04

### Agregado

- Pruebas de punta a punta con Playwright en escritorio y móvil, con la red de npm simulada.
- CI en GitHub Actions: ESLint, Prettier, pruebas con cobertura, build y e2e.
- Publicación automática en GitHub Pages: https://hugodavidrs.github.io/npm-radar/
- Script `scripts/capturas.mjs` para regenerar las capturas del README contra el sitio real.
- Dependabot para npm y GitHub Actions.
- README con capturas, arquitectura y notas sobre los datos.

## [0.1.0] - 2026-12-04

### Agregado

- Comparación lado a lado de hasta 4 paquetes de npm con datos en vivo del registro
  (`registry.npmjs.org`) y de la API de descargas (`api.npmjs.org`).
- Tarjeta por paquete: última versión, licencia, tamaño desempaquetado, dependencias,
  año de la primera versión, repositorio y alertas de salud (deprecado, sin licencia, sin publicar hace más de un año).
- Gráfica de descargas semanales de las últimas 52 semanas, lineal o logarítmica, con tooltip,
  navegación con teclado y tabla equivalente para lectores de pantalla.
- Gráfica de versiones publicadas por mes.
- Buscador con autocompletado del registro de npm.
- Enlace compartible: la comparación viaja en la URL (`?p=react,vue`).
- Español e inglés, tema claro y oscuro.

[1.0.0]: https://github.com/HugoDavidRS/npm-radar/releases/tag/v1.0.0
[0.1.0]: https://github.com/HugoDavidRS/npm-radar/releases/tag/v0.1.0
