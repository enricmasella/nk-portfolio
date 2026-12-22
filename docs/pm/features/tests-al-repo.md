# FEATURE — tests al repo

- **Objetivo:** que los tests E2E (unos 300, Playwright) vivan en el repo y cualquiera pueda lanzarlos con un solo comando.
- **Situación actual:** `flow.cjs` (2449 líneas) y `serve.sh` están solo en el entorno de Claude (`/home/claude/tests`). Hay copias antiguas en el Project (`tools/flow*.cjs`).

## Alcance
- **`tests/e2e/flow.cjs`** con los tests actuales.
  - Hoy depende de `NODE_PATH` global y de `pngjs` en `/home/claude/audit`. Hay que cambiarlo a dependencias del repo.
  - Las URLs pasan a configurarse con `BASE` y un puerto por defecto.
- **Servidor local para los tests:** `npx serve .` (ya está en `package.json`) o equivalente.
- **Scripts nuevos en `package.json`:**
  - `test:e2e`, con un filtro opcional: `npm run test:e2e -- "boss"`;
  - `test:e2e:full`.
- **`devDependencies` nuevas:** `playwright`, `pngjs`.
- **Instrucciones** en `CLAUDE.md`, que se crea en esta feature (cómo lanzar, tiempos, tests inestables).
- **Que Vercel no publique `tests/` ni `docs/`.** *(Hecho el 2026-12-22 con `build.mjs`.)* Cada push a `main` despliega en nk-dev.site. Se resuelve con `.vercelignore` o equivalente. *Toca la configuración del deploy: necesita aprobación.*

## Fuera de alcance
Arreglar los tests inestables (solo se documentan) y montar CI.

## Criterios de aceptación
1. `npm i && npx playwright install chromium && npm run test:e2e -- "boss 38"` pasa en el PC de NK (Windows) y en Linux.
2. `npm run test:e2e:full` termina y da un resumen de ok/fallos. Los inestables conocidos ("form 20", "travel 16") quedan listados en `CLAUDE.md`.
3. Ninguna ruta absoluta de Claude (`/home/claude`, `/mnt/...`) dentro de `tests/`.
4. Después del siguiente deploy, `nk-dev.site/tests/…` y `nk-dev.site/docs/…` dan 404.

## Dependencias
Ninguna. Desbloquea las features 2–4, que tienen que validarse con estos tests.

## Estado
Aprobada (1.ª en el roadmap).
