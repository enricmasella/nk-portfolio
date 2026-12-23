# ARCHITECTURE — portfolio_NK

Sin framework. En el repo no hay nada que compilar; al publicar, `build.mjs` minifica (ver Deploy). Scripts clásicos con `defer`, en este orden (`index.html`):
`translations → data → core → tools → world → flight → ring → contact → logo → sound → stage → chat → nav → term → compass → main`.

## Capas
| Archivo | Papel |
|---|---|
| `js/core.js` | Motor `NK`: viewport y clases (`tall`/`short`/`hs`), calidad (`NK.quality.tier`, `dpr`), input (`NK.mouse`, `NK.touch`), bucle (`NK.onFrame`), ASCII denso (`NK.glyphs(fs, snap, heavy)`, `NK.stamp`, `NK.charAtlas`, `NK.glyphQuads` en GPU), dock |
| `js/solids.js` | Dibujos de los tres modos como cuerpos sólidos en ASCII (selector, explicación y 404); `NK.art` le pasa los tipos `page`, `tunnel` y `chat` |
| `js/translations.js` | Todo el texto, en CA/ES/EN, con las mismas claves en las tres |
| `js/data.js` | Datos que no son texto: nombres, enlaces, números |
| `js/shots.js` + `shots.css` | Capturas de los proyectos y su visor (`<dialog>`), en las dos páginas. Imágenes en `assets/shots/<proyecto>-<n>.webp` (1600x1000) y `-s.webp` (720x450); cuántas tiene cada uno, `shots` en `data.js`; textos `shot.*` |
| `js/case.js` + `case.css` | Un proyecto contado como caso (problema, qué hice, cómo ha quedado y vídeo). En `simple.html` va dentro del proyecto; en el vuelo y el chat lo abre un botón en un `<dialog>`. Se activa con `case` en `data.js`; textos `case.<proyecto>.*`; vídeos en `assets/case/`, que no se descargan hasta pulsarlos |
| `js/play.js` + `play.css`, `js/band.js`, `js/duel.js` | Las dos últimas paradas de "sobre mí": batería y piano, y la partida de ajedrez (ver "Tocar y jugar") |
| `js/vendor/chess.js`, `assets/engine/` | De otros: reglas del ajedrez (chess.js 1.4.0, BSD-2) y motor (Stockfish.js 19.0.2 lite de un hilo, GPL-3.0, tal como se publicó en npm) |
| `js/world.js`, `js/flight.js` | Modo experience: cielo, cámara e ítems colgados a su profundidad |
| `js/ring.js`, `js/contact.js`, `js/compass.js` | Mundos work y contact, y la orientación |
| `js/stage.js` | Del landing a un modo (simple / experience / chat) |
| `js/nav.js`, `js/term.js` | Atrás del navegador; terminal con `/` |
| `js/secrets.js` + `secrets.css` | Secretos: la lista, el contador, el aviso y los que se encuentran mirando la web |
| `js/eggs.js`, `js/wreck.js` | Comandos escondidos del terminal; la página hecha pedazos (`rm -rf /`, `corona`) |
| `js/logo.js` | La marca de la esquina (cornicello + corona) |
| `js/sound.js` | Sonido (solo en el chat) |
| `js/chat.js`, `chat.css`, `api/`, `js/tools.js` | Chat (IA en el servidor, reglas y Prompt API) y herramientas WebMCP (`document.modelContext`) |
| `system.css` | Botones, flechas, corchetes y textos pequeños, iguales en las dos páginas; se carga la última |
| `js/simple.js` + `simple.html` | Modo simple: página plana con el mismo texto y los mismos datos |
| `404.html` + `js/notfound.js` | Página 404 con ???; todas sus rutas empiezan por `/` porque responde a cualquier profundidad |
| `js/main.js` | Arranque: construye cuando están la foto y las fuentes, y abre el stage |

## Reglas técnicas vigentes
- **Visual:** paleta negro / blanco / rojo `#ff1a1a`; fuentes Tektur (`--disp`) y Share Tech Mono (`--mono`).
- **Movimiento reducido:** `NK.reduced` en JS y `prefers-reduced-motion` en CSS.
- **Calidad:** tier ≥ 1 (los móviles empiezan ahí) significa menos partículas, menos rayos y re-bake más lento.

## Deploy
- **Dónde:** Vercel, proyecto `nk_portfolio`, dominio `nk-dev.site`. Push a `main` = producción.
- **Cómo:** `vercel.json` lanza `npm run build` (`build.mjs`), que copia el repo a `dist/` y minifica js y css con esbuild. Se publica `dist/`. Los archivos de `api/` los convierte Vercel en funciones.
- **Qué no se publica:** la lista `PRIVATE` de `build.mjs` (`docs/`, `tests/`, `api/`, configuración), los `.md` y los archivos que empiezan por punto. Todo lo demás sale solo.
- **Para verlo como en producción:** `npm install` una vez y `npm run preview`. `npm run dev` sirve el repo sin minificar.
- **Fuentes:** se guardan un año en el navegador; si una cambia, tiene que cambiar de nombre.
- **Analítica:** `@vercel/analytics` en `package.json`.

## Heredado de PROJECT_CONTEXT.md (9-nov) que sigue siendo válido
La arquitectura que describía (`src/`, `build.mjs`, three.js + Lenis, bloques sticky) ya no existe y no se copia aquí. Se conserva esto:
- **Contenido honesto** [D]:
  - No inventar clientes, métricas, tráfico, fechas, empleos ni titulaciones.
  - No afirmar backend avanzado, DevOps ni infraestructura de producción que no estén en el CV.
  - PKC es un proyecto destacado, no el único eje de la web.
- **PKC** [D]:
  - Full-stack hecho por Enric: base de datos, backend PHP (MVC), frontend React + TypeScript y SEO.
  - Protecsol le da permiso para mostrarlo.
  - "Empuriabrava" solo aparece como el lugar de PKC: no se publica el trabajo en el Karting d'Empuriabrava.
- **Textos ES/CA:** tienen que sonar nativos, no a traducción literal. CA, ES y EN con las mismas claves (`translations.js`).
- **Datos de contacto:** viven en `js/data.js` (email, GitHub, Instagram, LinkedIn y CV). Nota: el 9-nov LinkedIn se omitía; hoy `data.js` lo incluye.
- **Privacidad:** `docs/avatar-references-PRIVATE/` (fotos de Enric) no se publica nunca.
- **PKC:** 8 Grandes Premios [D] (confirmado por NK el 2026-12-15; `data.js` ya lo tiene bien).
- **Sin verificar:** Lighthouse y peso en red real; Safari, Firefox y Android reales.

## Reparto en pantallas rápidas
`NK.fastScreen` (core.js) se activa cuando la pantalla va a más de unos 95 Hz. Entonces, en el selector de mundos, el portal y el planeta se dibujan en un fotograma, y los nombres y las estrellas en el siguiente (`SPL` y `onLayer` en `flight.js`); el resto va en todos. A 60 Hz no cambia nada.

## El chat (js/chat.js, api/chat.js)
Una barra para escribir y las respuestas encima, en una columna. Sin personaje. Vacío, la barra está en el centro; con la primera pregunta baja al pie (`dock`).
- **La línea (`Line`):** el subrayado de la barra es una cuerda de caracteres. Se mueve donde escribes, un pulso rojo la recorre mientras llega la respuesta y solo se dibuja si algo se mueve.
- **Entrada (`fall`):** los trozos del ??? del selector caen y forman esa línea. Es una función pura del avance, así que al salir hace lo mismo al revés.
- **Quién contesta:** los botones, siempre los datos de la web. Lo que se escribe va primero a la IA del servidor; si está apagada o falla, a las reglas (`reply`), y si nada encaja, a la IA del navegador (Prompt API, solo es/en).
- **La IA del servidor (`api/chat.js`):** una función de Vercel, sin servidor aparte. Recibe la pregunta, el idioma y las seis últimas, y devuelve `{ say, show }`: sus palabras y el nombre de lo que hay que enseñar. Lo que se enseña lo hace la página con sus datos (`VIEW`), así que la IA no puede inventar enlaces.
- **Lo que sabe (`api/_facts.js`):** los datos y frases de la web, leídos con las mismas herramientas que ofrece WebMCP (`tools.js`). No hay una segunda copia que mantener.
- **Variables en Vercel:** `AI_MODEL`, `AI_API_KEY` y `AI_BASE_URL` (cualquier proveedor con la API de OpenAI). Si falta una, la IA está apagada. Las claves nunca van en el repo.
- **Proveedor elegido:** Cloudflare Workers AI, modelo `@cf/google/gemma-4-26b-a4b-it`, dirección `https://api.cloudflare.com/client/v4/accounts/<cuenta>/ai/v1`. Plan gratis: 10.000 neuronas al día, unas 250 preguntas; al acabarse da error y no cobra. No usa lo escrito para entrenar.
- **Contra abusos**, de fuera adentro. Si algo de esto corta el paso, el chat contesta por reglas:
  - Vercel para solo los ataques DDoS, también en el plan gratis.
  - En el cortafuegos de Vercel va una regla que pone NK en el panel: `POST /api/chat`, 20 por minuto y por IP.
  - La función rechaza lo que no viene de la propia web, lo que no es JSON, más de 8000 letras en total y más de 10 preguntas por minuto o 40 al día y visitante (60 por minuto entre todos). Cada copia de la función cuenta por su lado.
  - BotID (`botid`, nivel básico, gratis) comprueba que pregunta un navegador de verdad. `build.mjs` crea `js/botid.js`, que solo se carga con la IA encendida. Si no se puede comprobar, no se pregunta a la IA.
  - Pregunta de 300 letras, respuesta de 300 tokens y 400 letras, 9 segundos de espera.
  - Lo hablado antes llega del navegador y se puede falsear: va a la IA como texto para leer, nunca como palabras suyas.
  - El cupo gratis del proveedor es el tope de verdad: sin tarjeta no hay gasto posible.
- **Aviso:** con la IA encendida se dice que responde una IA y que lo escrito sale del navegador (`chat.privacy.ai`, `chat.ai.web`).
- **Probarlo en local:** `npm run dev` no ejecuta `api/`, así que el chat va por reglas.

## Letras que giran (js/flight.js)
Una palabra en letras macizas que rueda alrededor de algo. `ringGeo` coloca las letras, `ringCells` dibuja con caracteres las paredes y las letras de detrás, y `ringFaces` dibuja las caras de delante. Se usa en cuatro sitios:
- **Selector de mundos** (`drawNames`): el nombre de cada mundo, alrededor de su miniatura. El nombre está siempre entero de frente y solo gira al arrastrar. `B.nameBox` da el hueco que ocupa y `B.sysPad` (world.js) se lo reserva en la órbita.
- **Sobre mí** (`drawTitles`): los dos titulares, en dos líneas un poco curvadas.
- **Contacto** (`drawCall`): la llamada, alrededor del correo. `hello3` da sus medidas; `--up` y `--dn` son el hueco que deja la página.
- **Portada** (`drawHero`): el nombre, alrededor de NK y del retrato.

La página plana (movimiento reducido) no las usa: conserva las letras del HTML y el "escríbeme" de píxeles.

## La portada (js/flight.js, `drawHero`)
- `heroLay` decide dónde va cada cosa (retrato, NK, nombre y textos) según la pantalla.
- **Retrato** (`faceGeo`, `drawFace`): sale de `assets/face.webp`, un mapa de luz de 384 px en gris y sin fondo. La foto original no está en el repositorio.
  Se dibuja en la tarjeta gráfica (`GLS.face` en `core.js`): las celdas se suben una vez y cada fotograma solo cambia la luz. Sin WebGL2, `drawFace` hace lo mismo celda a celda.
- **Altura de los ojos:** `eyed()` en `js/flight.js` los dibuja un poco más altos que en `assets/face.webp` (mismo ancho, gafas en su sitio; el mapa no se toca). Se ajusta con `TALLER`.
- **Glitch de los ojos** (`tears`, `drawShards`): cada pocos segundos, durante medio segundo, las franjas a la altura de los ojos saltan de lado con trozos en rojo y vuelven a su sitio.
- **Luz:** el puntero ilumina caras, paredes, retrato y sombra de NK. Sin puntero, la luz se mueve sola.
- **Letras vivas** (`openCells`): las caras se abren en caracteres al entrar, con la onda, al pasar el puntero y al bajar.
- **Salida** (`swarm`): los caracteres de las letras vuelan hasta formar las figuras de los modos (`pts` en solids.js, `form` en stage.js).

## Entrar en un modo con un clic (js/stage.js)
No hay pregunta ni pantalla intermedia. `pick` aparta las otras tarjetas y `commit` sigue sin parar hasta el modo. La figura de experience no se mueve ni crece: se deshace donde está y sus trozos forman el anillo (ver "El polvo"). Las de chat y simple van al centro (`measure`): el ??? se suelta celda a celda (`plates[i].loosen`) y cae en la línea del chat, y a la página de simple se la lleva la línea roja. Escape en el primer tramo vuelve atrás (`back`). Con `?mode=chat` o `#chat` (404, recargar) no se enseña el selector: empieza ya con la figura en el centro (`take`). Desde dentro de la experiencia se entra con `open` (ver "De una pantalla a otra").

## El polvo: de qué se forma el anillo (js/flight.js, `grains`)
El anillo del selector nunca aparece de la nada: unos miles de granos salen de lo que se deja, giran juntos y aterrizan en su sitio, y la roca solo se ve donde ya han llegado (`shown`). Todo depende de un solo reloj `c` (0 a 1). Esto es solo la primera vez que se forma; de una pantalla a otra, ver "De una pantalla a otra".
- **Entrar en experience (`cells`):** los trozos son las celdas de la figura (`loosen` en solids.js), que empieza a deshacerse por donde se ha pulsado. El anillo pequeño forma el grande, sus cuatro bolas son los cuatro mundos y la del centro, el rayo. El reloj lo lleva stage.js (`B.cross`), y al llegar ya está todo hecho: no se añade tiempo a la entrada.
- **Llegar directo (`space`):** los granos salen de todo el cielo.
- `B.warm` prepara el anillo y el planeta mientras se miran los modos, para que no haya un tirón al pulsar.

En el trabajo, el rojo toma el trozo del proyecto celda a celda (`HEAT` en ring.js), y el texto de antes se va antes de que entre el nuevo (`pdGo`).

## De una pantalla a otra (js/dust.js)
La pantalla que se deja se deshace en granos y esos mismos granos construyen la siguiente. Vale para la portada, los mundos y sus cuatro destinos, se llegue por botón, tecla, terminal o atrás y adelante del navegador.
- **Dos fotos:** `photo(clave)` (flight.js) dibuja cada pantalla en reposo, una sola vez, con el mismo `frame` de siempre (`still` dice cuál). dust.js las lee como celdas: cada grano sale de una y aterriza en otra. Las palabras de la página (DOM) entran y salen con `wv`.
- **Un reloj, `c`:** 0 es toda la primera pantalla y 1 toda la segunda. La vuelta es la misma transición con el reloj hacia atrás, así que cada pareja se escribe una vez, en `WAYS`:

| | mundos | sobre mí | trabajo | habilidades | contacto |
|---|---|---|---|---|---|
| **portada** | se desenrosca y se enrolla en el anillo | gira sobre sí y es la hélice | se abre en abanico en cinco trozos | cae a un punto y estalla en grupos | el nombre cae, se voltea y rodea el correo |
| **mundos** | | el anillo se corta y se retuerce | se parte en cinco | estalla y cada piedra busca su grupo | se voltea como una moneda |
| **sobre mí** | | | la hélice se enrolla como una rueda | las barras cruzan a su altura | se derrama y sube como anillo |
| **trabajo** | | | | cinco cometas que se reparten | el anillo se tumba |
| **habilidades** | | | | | gira como una galaxia y se abre |

| | chat | simple |
|---|---|---|
| **mundos** | el anillo se cierra en los tres ??? | el anillo se desenrolla en la página |
| **sobre mí** | la hélice se escurre girando | la hélice se corta en líneas |
| **trabajo** | los cinco trozos caen de uno en uno | los cinco trozos se reparten como hojas |
| **habilidades** | los ??? se tragan los grupos | se escribe línea a línea |
| **contacto** | el anillo se cierra de golpe | el anillo se pliega |

- **Chat y simple (`open`, `figure`, `toWorld` en stage.js):** el mundo construye la figura del modo, grande y en el centro, y desde ahí sigue la entrada de siempre (el ??? cae en la línea del chat, la línea roja se lleva la página). Chat tiene su paso en el historial (`#chat`): atrás hace lo mismo al revés hasta el mundo de donde se vino, y su botón va a los modos. Al volver de simple.html la línea sube y la página se deshace en el mundo (si el navegador guarda la página; si no, se abre ese mundo). "Experiencia completa", en simple, cierra con la línea y su página se deshace en el anillo (`nk:full`, `NK.fromSimple`).
- **Pulsar otra cosa a mitad:** si es de donde se viene, el reloj da la vuelta (`D.turn`); si es otra, la foto de salida es la transición tal como está (`D.snap`) y sigue desde ahí (`FREE`).
- **Relojes de los objetos (`To`, `No`):** se paran durante el viaje, para que lo que construyen los granos siga vivo justo desde esa foto.
- **Fluidez:** durante el viaje solo se dibujan las estrellas y los granos (tarjeta gráfica). La preparación se reparte en varios fotogramas (`ready`), y `ahead` dibuja una vez, con la página quieta, lo que cada pantalla estrena.
- **Quién manda:** `B.trip` (flight.js) hace el viaje; `NK.stage.home`, `into` y `settle` (stage.js) cambian entre portada y experiencia. Sin WebGL2 se usan los vuelos de cámara de antes (`stepFly`, `renderHome`); con movimiento reducido o `?flat` no hay viaje.
- Una pantalla nueva necesita su `photo`, su centro en `middle` y una línea en `WAYS` por cada pantalla a la que lleva.

## Botón principal y habilidades a la vista
- `.btn--main` (system.css) es el botón rojo: uno por pantalla, para la acción principal. En la ficha de un proyecto lo pone `B.detailLink` (world.js).
- La constelación escribe las tecnologías bajo cada categoría en pantallas anchas (`wrapTech` y `tech` en flight.js). En el móvil solo van los nombres, y el núcleo tiene su propia altura para que ninguno lo cruce.
- Orden del modo simple: resumen, trabajo, sobre mí (con la experiencia, `jobs` de data.js), habilidades y contacto. Los proyectos publicados (`live`) salen enteros (`full` en simple.js); los que están en desarrollo, en corto (`brief`): una captura, el resumen, el stack y el código.
- El retrato del modo simple lo dibuja `face()` (simple.js) una sola vez, con `assets/face.webp`.

## Secretos (js/secrets.js)
- **Añadir uno:** `NK.secrets.add("id")`, sus textos `sec.n.id` (nombre) y `sec.h.id` (pista) en los tres idiomas, y `NK.secrets.find("id")` donde se descubre. El total crece solo. Con `{ when }` no cuenta para quien no puede llegar a él (movimiento reducido).
- **Comando escondido:** `NK.term.add(palabra o RegExp, fn)`; si `fn` devuelve `false`, el terminal sigue con el comando de siempre.
- **Dónde se guarda:** en el navegador (`localStorage`, `nk:sec`). Para empezar de cero, borrar `nk:sec` y `nk:sec:w`.
- **`NK.wreck(how, { text, done })`:** lee los canvas y las letras de la pantalla como granos; `fall` los tira al suelo y `mark` forma la corona. Luego vuelven a su sitio.

## En el móvil
- **Mundos:** el botón de cada mundo dice su nombre en vez de "entrar" (`.sysb__nm`, style.css), porque las letras que lo rodean son pequeñas. En pantallas anchas sigue "entrar".
- **Habilidades:** en vertical solo lleva nombre el grupo encendido; los demás están en los botones de debajo.
- **Teclado en el chat:** `keyboard` (chat.js) sigue a `visualViewport` y, mientras se escribe, el diálogo ocupa la parte que deja libre (`.is-kbd`, chat.css). Al enviar, el teclado se cierra para leer la respuesta.
- **Letras 3D:** en un móvil (`Q.tier` 1 o 2) las caras de las letras salen de una imagen hecha una vez (`faceArt`, flight.js). Con `strokeText` y `fillText` el navegador las volvía a trazar en cada fotograma: era lo que más pesaba en la portada, los mundos y el contacto. En ordenador se dibujan como antes.
- **Batería y ajedrez:** se trazan a trozos (`tracing` y `step` en band.js, `ahead` en duel.js) mientras se baja por "sobre mí", no al llegar. Los sonidos se calculan solo con la pantalla quieta.
- **Calidad:** en un móvil baja un nivel con tres segundos seguidos por debajo de 29 fps (24 en ordenador).

## Tocar y jugar (js/play.js, js/band.js, js/duel.js)
- **Cuándo se descarga:** `play.js` solo pone el sitio en la página. `band.js` y `duel.js` llegan al bajar por "sobre mí"; `chess.js`, al llegar al tablero; el motor (1,8 MB), al tocar una pieza.
- **Batería y piano:** cada pieza es un sólido (cilindros y cajas) que se traza una vez en caracteres (`trace`), y de ahí sale también qué pieza hay bajo el puntero (`ids`). El sonido se calcula muestra a muestra (`DRUM`, `string`), sin archivos. Suena aunque el sonido de la web esté apagado: tocar es pedirlo.
- **Teclas:** van por su posición en el teclado (`e.code`), y solo cuentan en esa parada y sin terminal ni diálogos abiertos (`NK.play.at`, `NK.play.free`).
- **Ajedrez:** Stockfish en un worker, con `UCI_LimitStrength` y `UCI_Elo` 1800 (`ELO` en `duel.js`). El tablero es 3D y se dibuja en caracteres, por cálculo y sin WebGL obligatorio: las piezas son cuerpos de revolución (`TURN`, más el caballo en `KNIGHT` y los remates en `f`), cada una se traza una vez por ángulo y se guarda (`sprite`); `see`/`proj`/`ray` son la cámara, que da la vuelta al cambiar de color y sigue un poco al ratón. El visitante elige 2D o 3D (`flat`; se recuerda en `nk-duel`): el 2D es el mismo tablero visto desde arriba, con las piezas planas de `icon`. En 3D se gira arrastrando (`roll`, `orb`) o con el botón "vista" (`VIEWS`). El texto no dice el Elo, solo que juega al nivel de NK. El ratón y el dedo apuntan a lo que se ve (`pick`); los 64 botones quedan para el teclado y los lectores de pantalla. Las piezas no son las de NK_Chess, que no permiten uso comercial.
- **Licencias:** `build.mjs` no minifica `assets/engine/`, y el tablero enlaza Stockfish y su licencia. Si el motor cambia de versión, cambia el nombre del archivo: se guarda un año en el navegador.
