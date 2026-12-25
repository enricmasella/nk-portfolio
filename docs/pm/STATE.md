# STATE — portfolio_NK

Actualizado: 2026-12-15 (PM). Fuente: el código y `git log` del repo. [V] verificado · [N] sin verificar.

## Dónde estamos
- **Último commit:** `21c6e2c` (ronda 38). 121 commits en `main`. Remoto: `github.com/enricmasella/nk-portfolio`. [V]
- **Sitio estático**, sin framework (al publicar solo se minifica, ver ARCHITECTURE): `index.html` + `js/*.js` + `style.css` + `stage.css`, y la página aparte `simple.html` + `simple.css` + `js/simple.js`. [V]
- **Trilingüe:** CA / ES / EN (`js/translations.js`). [V]

## Qué funciona (hecho)
- **Landing:** hero y selector de 3 modos (simple / experience / chat). Loader real al arrancar. Nav inferior con selector de corchetes (`[trabajo_]`); las teclas 1–5 funcionan.
- **Modo experience:** vuelo ASCII por los mundos:
  - work: anillo de proyectos (`ring.js`);
  - skills: constelación;
  - contact;
  - brújula y "siguiente mundo" (`compass.js`);
  - terminal con `/` (`term.js`);
  - atrás del navegador (`nav.js`).
- **Modo simple:** el portfolio como página normal (`simple.html`).
- **Modo chat:** una barra y las respuestas (`chat.js`). Un modelo en el navegador (`ask.js`, 54 MB, con loader) entiende la pregunta y elige entre las respuestas escritas; sin él, reglas. Datos expuestos por WebMCP (`tools.js`).
- **Sonido opcional** en toda la web (`sound.js`), apagado por defecto: música de fondo, botones, transiciones, letras y secretos.

## Calidad
- **Tests:** Playwright E2E (`flow.cjs`, unos 300 tests). **No están en el repo**: viven en el entorno de Claude; hay copias antiguas en el Project (`tools/flow*.cjs`). [V]
- **Última suite completa:** ronda 34 → 289 ok. Fallaron "form 20" (inestable desde antes) y "hero 25 (small)" (arreglado).
- **Rondas 35–38:** solo subconjuntos (boss, chat, eye, layout, phone 18, a11y), todos en verde.
- **Rendimiento en el PC de NK** (modo chat): sin medir desde que es minimalista.

## Deploy [V] (conector de Vercel, solo lectura, 2026-12-15)
- **Proyecto:** `nk_portfolio` (equipo "NK's projects").
- **Producción:** activa, estado READY, en el commit `21c6e2c` (ronda 38).
- **Dominio:** `nk-dev.site`. También responden `nkportfolio-nk-dev-projects.vercel.app` y la rama main.
- **Despliegue automático:** cada push a `main` sale a producción. `docs/` y la configuración no se publican (`build.mjs`).
- **Protección SSO:** activa en todo salvo en los dominios propios.

## Roadmap
Ver `ROADMAP.md`. Features aprobadas, en orden:
1. tests al repo;
2. limpieza de código muerto (hecha el 2026-12-22);
3. sonido en toda la web (hecha el 2026-12-24, sin los tests, que siguen fuera del repo).

El escenario ASCII del chat se descartó el 2026-12-23: el chat es minimalista.

Aparte, textos BORRADOR. **Ninguna en curso.**

## Avisos abiertos
1. **No hay `CLAUDE.md`** en el repo. Se crea en la feature tests-al-repo.
2. **El repo de GitHub es público:** `docs/pm/` ya no está en la web, pero ahí se puede leer.
3. **56 claves de texto BORRADOR** pendientes de NK. → `features/textos-borrador.md`.
4. **Binarios al PC:** `device_commit_files` los corrompe; pasarlos en base64.
5. **Datos de contenido sin verificar:** Lighthouse y red real; Safari e iPhone reales (sus motores, probados el 2026-12-24).

## Hecho el 2026-12-15 (PM)
- Creado `docs/pm/`.
- Commit con el borrado de las 6 imágenes `assets/*.webp` que NK quitó.
- `PROJECT_CONTEXT.md` migrado a `ARCHITECTURE.md` y borrado del disco. Estaba en `.gitignore`, así que no tiene commit.
