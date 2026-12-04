# npm-radar

[![CI](https://github.com/HugoDavidRS/npm-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/HugoDavidRS/npm-radar/actions/workflows/ci.yml)
[![GitHub Pages](https://github.com/HugoDavidRS/npm-radar/actions/workflows/pages.yml/badge.svg)](https://hugodavidrs.github.io/npm-radar/)
![Angular 22](https://img.shields.io/badge/Angular-22-dd0031)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)

Tablero para **comparar paquetes de npm lado a lado** con datos en vivo del registro: descargas semanales
del último año, ritmo de versiones, licencia, tamaño, dependencias y alertas de salud.

**Demo:** https://hugodavidrs.github.io/npm-radar/?p=react,vue,svelte,solid-js

![Tablero comparando react, vue, svelte y solid-js](docs/img/tablero.png)

## Qué hace

- Compara hasta **4 paquetes** a la vez, con una tarjeta por paquete: última versión y fecha, licencia,
  tamaño sin comprimir, dependencias, año de la primera versión, repositorio y tendencia contra las 4 semanas previas.
- **Alertas de salud:** paquete deprecado, sin licencia o sin publicar desde hace más de un año.
- **Descargas semanales** de las últimas 52 semanas completas, en escala lineal o logarítmica,
  con tooltip que se puede mover con el teclado.
- **Versiones estables por mes** (sin alfas, betas ni RC).
- **Buscador** con autocompletado del registro de npm.
- **Enlace compartible:** la comparación vive en la URL (`?p=express,fastify,hono`).
- Español e inglés, tema claro y oscuro, y diseño que funciona en el celular.

| Tema oscuro, escala logarítmica y tooltip                             | Buscador                                              | Móvil                                   |
| --------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------- |
| ![Gráfica en escala logarítmica con tooltip](docs/img/oscuro-log.png) | ![Autocompletado del buscador](docs/img/buscador.png) | ![Vista en celular](docs/img/movil.png) |

## Cómo está hecho

| Parte         | Decisión                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Framework     | Angular 22 **sin zone.js**, componentes standalone y **signals** para todo el estado                                          |
| Datos         | `registry.npmjs.org` (metadatos y búsqueda) y `api.npmjs.org` (descargas). Ambas permiten CORS, así que no hay backend        |
| Estado        | `PackageStore` con signals: caché por paquete, peticiones en paralelo, error y reintento por tarjeta                          |
| Cálculos      | Funciones puras en `core/stats.ts` (semanas completas, tendencia, versiones por mes, alertas), fáciles de probar              |
| Gráficas      | SVG propio, sin librerías: marcas "bonitas" 1‑2‑5, escala log, `ResizeObserver` y tabla equivalente para lectores de pantalla |
| Accesibilidad | Combobox ARIA 1.2, navegación con teclado en las gráficas, colores pensados para tema claro y oscuro                          |
| Calidad       | ESLint (angular-eslint), Prettier, Vitest con cobertura y Playwright en escritorio y móvil                                    |
| Despliegue    | GitHub Actions publica en GitHub Pages en cada push a `main`                                                                  |

```text
src/app
├── core/          modelos, cliente HTTP de npm, cálculos puros, estado con signals, i18n
├── ui/            gráfica de líneas, gráfica de barras, buscador, tarjeta, tema
└── app.*          composición del tablero y sincronización con la URL
e2e/               pruebas de Playwright con la red de npm simulada
scripts/           generador de capturas del README
```

## Correrlo en local

Requiere Node.js 22 o superior.

```powershell
git clone https://github.com/HugoDavidRS/npm-radar.git
cd npm-radar
npm ci
npm start                 # http://localhost:4200
```

## Pruebas

```powershell
npm run lint              # ESLint
npm run test:coverage     # 57 pruebas unitarias (Vitest), ~92 % de líneas
npx ng build
npx playwright install chromium
npm run e2e               # 14 pruebas de punta a punta (escritorio y Pixel 7)
```

Las pruebas de punta a punta corren contra el build de producción y simulan la red de npm con
`page.route` y respuestas reales grabadas del registro, así que no dependen de internet ni de las cifras del día.

Para regenerar las capturas del README contra el sitio publicado:

```powershell
node scripts/capturas.mjs https://hugodavidrs.github.io/npm-radar/
```

## Notas sobre los datos

- Las descargas de npm incluyen CI, espejos y bots: sirven como **tendencia**, no como número de usuarios.
- Solo se cuentan semanas completas (lunes a domingo); la semana en curso se descarta para no mostrar una caída falsa.
- La API de descargas devuelve como máximo 18 meses por consulta; el tablero pide 370 días.

## Versiones

Ver [CHANGELOG.md](CHANGELOG.md) y las [releases](https://github.com/HugoDavidRS/npm-radar/releases).

## Licencia

[MIT](LICENSE) © Hugo David Rosas Labra
