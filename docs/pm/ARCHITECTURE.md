# ARCHITECTURE — portfolio_NK

Sin framework. En el repo no hay nada que compilar; al publicar, `build.mjs` minifica (ver Deploy). Scripts clásicos con `defer`, en este orden (`index.html`):
`translations → data → core → tools → world → flight → ring → contact → logo → sound → stage → ask → chat → nav → term → compass → main`.

## Capas
| Archivo | Papel |
|---|---|
| `js/core.js` | Motor `NK`: viewport y clases (`tall`/`short`/`hs`), calidad (`NK.quality.tier`, `dpr`), input (`NK.mouse`, `NK.touch`), bucle (`NK.onFrame`), ASCII denso (`NK.glyphs(fs, snap, heavy)`, `NK.stamp`, `NK.charAtlas`, `NK.glyphQuads` en GPU), dock |
| `js/solids.js` | Dibujos de los tres modos como cuerpos sólidos en ASCII (selector, explicación y 404); `NK.art` le pasa los tipos `page`, `tunnel` y `chat` |
| `js/translations.js` | Todo el texto, en CA/ES/EN, con las mismas claves en las tres |
| `js/data.js` | Datos que no son texto: nombres, enlaces, números |
| `js/shots.js` + `shots.css` | Capturas de los proyectos y su visor (`<dialog>`), en las dos páginas. Imágenes en `assets/shots/<proyecto>-<n>.webp` (1600x1000) y `-s.webp` (720x450); cuántas tiene cada uno, `shots` en `data.js`; textos `shot.*` |
| `js/case.js` + `case.css` | Un proyecto contado como caso (problema, qué hice, cómo ha quedado y vídeo). En `simple.html` va dentro del proyecto; en el vuelo y el chat lo abre un botón en un `<dialog>`. Se activa con `case` en `data.js`; textos `case.<proyecto>.*`; vídeos en `assets/case/`, que no se descargan hasta pulsarlos |
| `js/play.js` + `play.css`, `js/band.js`, `js/band-sound.js`, `js/duel.js` | Las dos últimas paradas de "sobre mí": batería y piano, y la partida de ajedrez (ver "Tocar y jugar") |
| `js/vendor/chess.js`, `assets/engine/` | De otros: reglas del ajedrez (chess.js 1.4.0, BSD-2) y motor (Stockfish.js 19.0.2 lite de un hilo, GPL-3.0, tal como se publicó en npm) |
| `js/world.js`, `js/flight.js` | Modo experience: cielo, cámara e ítems colgados a su profundidad |
| `js/ring.js`, `js/contact.js`, `js/compass.js` | Mundos work y contact, y la orientación |
| `js/stage.js` | Del landing a un modo (simple / experience / chat) |
| `js/nav.js`, `js/term.js` | Atrás del navegador; terminal con `/` |
| `js/secrets.js` + `secrets.css` | Secretos: la lista, el contador, el aviso y los que se encuentran mirando la web |
| `js/eggs.js`, `js/wreck.js` | Comandos escondidos del terminal; la página hecha pedazos (`rm -rf /`, `corona`) |
| `js/logo.js` | La marca de la esquina (cornicello + corona) |
| `js/sound.js`, `assets/sound/` | Sonido de las tres páginas (ver "Sonido") y sus grabaciones, con licencias |
| `js/chat.js`, `chat.css`, `js/tools.js` | Chat y herramientas WebMCP (`document.modelContext`) |
| `js/ask.js`, `js/ask-model.js`, `assets/chat/`, `chat-model/` | El modelo del chat: lo que lo ejecuta en el navegador, sus pesos (con licencias) y cómo se entrena. `chat-model/` no se publica |
| `system.css` | Botones, tamaños de letra, títulos (`--title`), grises y qué señala lo elegido, iguales en las tres páginas (también `404.html`); se carga la última. Las reglas están escritas al principio del archivo |
| `js/simple.js` + `simple.html` | Modo simple: página plana con el mismo texto y los mismos datos |
| `404.html` + `js/notfound.js` | Página 404 con ???; todas sus rutas empiezan por `/` porque responde a cualquier profundidad |
| `js/main.js` | Arranque: construye cuando están la foto y las fuentes, y abre el stage |

## Reglas técnicas vigentes
- **Visual:** paleta negro / blanco / rojo `#ff1a1a`; fuentes Tektur (`--disp`) y Share Tech Mono (`--mono`).
- **Movimiento reducido:** `NK.reduced` en JS y `prefers-reduced-motion` en CSS.
- **Teclado y lector de pantalla:** quien se mueve con el teclado llega con el foco al título del sitio nuevo (`toHead` y `B.arrived`, flight.js), y solo existen los títulos del mundo en el que está (`heads`). «Saltar al contenido» va a lo que hay en pantalla (main.js), no a `#main`, que sacaba de los mundos.
- **Calidad:** tier ≥ 1 (los móviles empiezan ahí) significa menos partículas, menos rayos y re-bake más lento.

## Deploy
- **Dónde:** Vercel, proyecto `nk_portfolio`, dominio `nk-dev.site`. Push a `main` = producción.
- **Cómo:** `vercel.json` lanza `npm run build` (`build.mjs`), que copia el repo a `dist/` y minifica js y css con esbuild. Se publica `dist/`.
- **Un archivo por página:** después de minificar, el build junta los js y los css que nombra cada `.html`, en su orden, en `dist/b/<página>-<hash>.js|css`, y cambia las etiquetas. El nombre depende del contenido, así que se guardan un año (`vercel.json`). En el repo no cambia nada: un script o un estilo nuevo se añade a la página como siempre. Lo que se pide sobre la marcha (`band.js`, `band-sound.js`, `duel.js`, `chess.js`, `ask-model.js`) sigue suelto en `js/`.
- **Lo que llega después de la portada:** las etiquetas con `data-later` de `index.html` (chat, terminal, secretos, sonido, herramientas) van a otro archivo, `dist/b/index-later-<hash>.js`, y los textos en español y catalán a `dist/b/es-<hash>.js` y `dist/b/ca-<hash>.js`. `NK.later()` (main.js) los pide al terminar de montar la portada. Si se pulsa antes la terminal, el sonido, un idioma o el chat, la pulsación espera a que lleguen. Quien entra en español, en catalán o directo al chat pide lo suyo desde el principio. `js/translations.js` sigue siendo la única fuente de textos: los separa el build, que falla si no salen iguales. Con `npm run dev` no se separa nada. Un script que la portada no use se marca con `data-later`.
- **Qué no se publica:** la lista `PRIVATE` de `build.mjs` (`docs/`, `tests/`, configuración), los `.md` y los archivos que empiezan por punto. Todo lo demás sale solo.
- **Google y los enlaces compartidos:** cada idioma tiene su dirección: `/`, `/es` y `/ca`, y `simple.html`, `simple-es.html` y `simple-ca.html`. Las escribe `build.mjs` (`PAGES`) con la página inglesa y los textos de `translations.js`: título, descripción, tarjeta (`assets/og-es.png`, `assets/og-ca.png`), `canonical` y `hreflang`. También escribe `sitemap.xml`. No están en el repo, así que con `npm run dev` no existen. Al cambiar de idioma, la dirección cambia con él (`applyAddress`, translations.js). Una página nueva que deba salir en Google se añade a `PAGES`.
- **`googlef777803e7f8dcfea.html`:** demuestra a Google (Search Console) que la web es de NK. No se borra ni se cambia: sin él, se pierde la verificación.
- **Icono:** `assets/icon.svg` (navegador) y `icon-96.png` (Google, que no admite SVG). Si cambia el dibujo, cambian los dos, `icon-180.png` y `favicon.ico`.
- **Para verlo como en producción:** `npm install` una vez y `npm run preview`. `npm run dev` sirve el repo sin minificar.
- **Fuentes:** se guardan un año en el navegador; si una cambia, tiene que cambiar de nombre.
- **Visitas:** Vercel Web Analytics, sin cookies. Las pantallas viven en el `#hash`, que el panel no distingue; `js/visits.js` manda cada una como una página con nombre propio (`/modo-experiencia`, `/proyecto/nk-chess`, `/sobre-mi`...). Un proyecto tiene el mismo nombre en experiencia y en simple. Cada nombre cuenta una vez por carga, y los proyectos y los mundos solo a los dos segundos de estar en ellos. Un proyecto nuevo sale solo. Con `?nocontar` ese navegador deja de contar (y con `?contar` vuelve).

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
- **Sin verificar:** Lighthouse y peso en red real; Safari e iPhone reales.

## Reparto en pantallas rápidas
`NK.fastScreen` (core.js) se activa cuando la pantalla va a más de unos 95 Hz. Entonces, en el selector de mundos, el portal y el planeta se dibujan en un fotograma, y los nombres y las estrellas en el siguiente (`SPL` y `onLayer` en `flight.js`); el resto va en todos. A 60 Hz no cambia nada.

## El chat (js/chat.js, js/ask.js)
Una barra para escribir y las respuestas encima, en una columna. Sin personaje. Vacío, la barra está en el centro; con la primera pregunta baja al pie (`dock`).
- **La línea (`Line`):** el subrayado de la barra es una cuerda de caracteres. Se mueve donde escribes, un pulso rojo la recorre mientras llega la respuesta y solo se dibuja si algo se mueve.
- **Entrada (`fall`):** los trozos del ??? del selector caen y forman esa línea. Es una función pura del avance, así que al salir hace lo mismo al revés.
- **Quién contesta:** siempre la web, con sus textos y sus datos (`answer`, `VIEW`, `TELL`). Un modelo pequeño solo decide qué respuesta toca, así que no puede inventar nada. No hay servidor: lo que se escribe no sale del navegador.
- **Quién habla:** ???, en tercera persona. Los textos de la web están en primera, así que los que lo necesitan tienen otra versión para el chat: la clave con `chat.him.` delante (`him` en `js/chat.js`). Si cambia uno de esos textos, hay que cambiar los dos. Lo que se le pregunta a ??? ("¿te llamas ???", "¿de dónde eres?", "¿qué puedes hacer?") lo contesta ??? con sus textos (`chat.me.*`): `SELF` lo reconoce por las palabras, e `isMe` y `yours` por el tema del modelo y porque se le habla de tú. Lo que un reclutador pregunta de tú pensando en Enric (estudios, stack, trabajo, CV) sigue siendo de Enric, y si nombran a Enric, también.
- **El modelo (`js/ask.js`):** corre en un worker (`js/ask-model.js`), para que la página no se pare mientras piensa. `load` lo baja al abrir el chat, `about` da a cada tema una probabilidad y `choose` decide: un tema si está seguro, si duda, el más probable y otros dos ofrecidos debajo (o solo la lista, si ninguno llega a 0,25), o "no tengo respuesta".
- **La descarga:** 54 MB en cinco archivos (`assets/chat/model-6.*.bin`), que llegan a la vez. El navegador guarda cada uno en cuanto llega entero (Cache Storage, `nk-chat`), así que si se corta sigue donde estaba, y la siguiente visita no baja nada. Si el visitante se va antes de que acabe, se para.
- **El loader (`drawGate` en `js/chat.js`):** antes de abrir el chat, la cuerda se llena con lo que ha llegado de verdad. A los 2,5 segundos aparece "entrar ya" (`SKIP`). Si no llega, el chat se abre igual y lo dice.
- **Sin modelo:** mientras no ha llegado, si el visitante ahorra datos o si el navegador no puede, deciden las palabras de la pregunta (`reply`).
- **Cuánto cuesta:** el plan gratis de Vercel incluye 100 GB al mes: unas 1.800 visitas nuevas al chat. Si se pasa, Vercel puede parar la web hasta 30 días.
- **De dónde sale:** paraphrase-multilingual-mpnet-base-v2 (Apache 2.0) entero, con las piezas de palabras que usan el español, el catalán y el inglés, afinado con `chat-model/questions.txt` y `translated.txt` (las mismas preguntas en los otros dos idiomas, que hace `translate.py`) y guardado en 4 bits (con 8 bits pesa el doble y acierta lo mismo). `ask-model.js` hace las cuentas sin librerías; las largas, en un trozo de WebAssembly (`chat-model/times.c`).
- **Añadir una respuesta o un tema:** preguntas en `chat-model/questions.txt`, la respuesta en `answer` o `TELL` y su pregunta corta en `chat.q.<tema>` (3 idiomas). Después, `translate.py` (unos dos minutos), `train.py` (unos 45 minutos sin tarjeta gráfica) y `exam.mjs`. Si cambian los pesos, cambian el nombre de los archivos y `NAME` y `SIZE` en `ask-model.js`: el navegador guarda los de antes.
- **El examen (`chat-model/exam.txt`):** preguntas que el modelo no ha visto. Nunca se copian a `questions.txt`. Si se usan para corregirlo, pasan a ser de entrenamiento y hay que escribir otras. Tampoco vale una que se parezca mucho a las que ha estudiado: `near.py` las compara. El modelo actual sacó 30, 29 y 30 de 30 en tres exámenes que no había visto (2026-12-24); el último, con preguntas sobre Enric en tercera persona, porque es lo natural cuando contesta ???.

## Letras que giran (js/flight.js)
Una palabra en letras macizas que rueda alrededor de algo. `ringGeo` coloca las letras, `ringCells` dibuja con caracteres las paredes y las letras de detrás, y `ringFaces` dibuja las caras de delante. Se usa en cuatro sitios:
- **Selector de mundos** (`drawNames`): el nombre de cada mundo, alrededor de su miniatura. El nombre está siempre entero de frente y solo gira al arrastrar. `B.nameBox` da el hueco que ocupa y `B.sysPad` (world.js) se lo reserva en la órbita.
- **Sobre mí** (`drawTitles`): el titular, un poco curvado.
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
- Al girar, dos esferas de categoría nunca se tapan: se apartan en vertical (`V.part`, flight.js), sin cambiar de orden.
- En pantallas anchas, un carácter del cielo se apaga al pasar por encima de un texto (`clearWords` y `WORDS`, flight.js). Un texto nuevo que flote sobre el cielo se añade a `WORDS`.
- Orden del modo simple: resumen, trabajo, sobre mí (con la experiencia, `jobs` de data.js), habilidades y contacto. Los proyectos publicados (`live`) salen enteros (`full` en simple.js); los que están en desarrollo, en corto (`brief`): una captura, el resumen, el stack y el código.
- El retrato del modo simple lo dibuja `face()` (simple.js) una sola vez, con `assets/face.webp`.

## Secretos (js/secrets.js)
- **Añadir uno:** `NK.secrets.add("id")`, sus textos `sec.n.id` (nombre) y `sec.h.id` (pista) en los tres idiomas, y `NK.secrets.find("id")` donde se descubre. El total crece solo. Con `{ when }` no cuenta para quien no puede llegar a él (movimiento reducido).
- **La señal (`.sech`):** una línea bajo el botón `>_`, solo en el selector de mundos (NK no la quiere en la portada). Dice cuántos secretos hay y, desde el primero, cuántos llevas. En un móvil tumbado va en el extremo libre de la barra de abajo.
- **Comando escondido:** `NK.term.add(palabra o RegExp, fn)`; si `fn` devuelve `false`, el terminal sigue con el comando de siempre.
- **Dónde se guarda:** en el navegador (`localStorage`, `nk:sec`). Para empezar de cero, borrar `nk:sec` y `nk:sec:w`.
- **`NK.wreck(how, { text, done })`:** lee los canvas y las letras de la pantalla como granos; `fall` los tira al suelo y `mark` forma la corona. Luego vuelven a su sitio.

## En el móvil
- **Mundos:** el botón de cada mundo dice su nombre en vez de "entrar" (`.sysb__nm`, style.css), porque las letras que lo rodean son pequeñas. En pantallas anchas sigue "entrar".
- **Habilidades:** en vertical solo lleva nombre el grupo encendido; los demás están en los botones de debajo.
- **Habilidades, girar con el dedo:** la nube es un dial (`dialOn`, flight.js). El grupo de delante (`V.front`) es el encendido; al soltar, la nube se queda con uno de frente (`dragEnd`) y ya no gira sola hasta salir del mundo (`V.hand`). Con un grupo elegido, deslizar pasa al siguiente. Cada grupo elegido se coloca girado hacia donde sus nombres quedan más separados (`openYaw`). En blanco, el botón elegido; con borde rojo, el de delante.
- **Habilidades, nada se mueve de sitio:** el hueco de los chips es siempre el de la lista más larga (`roomPick`), porque de él depende dónde y de qué tamaño se dibuja la nube. El texto y los botones no se inclinan con el móvil ni con el dedo (`firm`), y en ese mundo no hay scroll (`.sk-touch`).
- **Trabajo:** el anillo ocupa el hueco que queda entre la barra de arriba y el texto (`placeTall` y `BAND`, ring.js), medido en cada idioma y tamaño, así que nada se escribe encima. La ficha de un proyecto llega hasta el botón de volver (`--pdh`).
- **Grafo de habilidades:** vive entre el título y las categorías (`measureC`, flight.js). El grupo elegido ocupa todo ese alto y sus nombres se ponen del lado que no cruza ninguna línea.
- **Caracteres sueltos del cielo:** los cercanos son más pequeños y tenues que en ordenador, porque pasaban por detrás del texto con el tamaño de una letra.
- **Teclado en el chat:** `keyboard` (chat.js) sigue a `visualViewport` y, mientras se escribe, el diálogo ocupa la parte que deja libre (`.is-kbd`, chat.css). Al enviar, el teclado se cierra para leer la respuesta.
- **Letras 3D:** en un móvil (`Q.tier` 1 o 2) las caras de las letras salen de una imagen hecha una vez (`faceArt`, flight.js). Con `strokeText` y `fillText` el navegador las volvía a trazar en cada fotograma: era lo que más pesaba en la portada, los mundos y el contacto. En ordenador se dibujan como antes.
- **Contacto:** el bloque se encoge a lo que el aro deja libre (`helloWP`, flight.js), así que las letras no pisan los botones. En pantallas bajas se centra por encima de los dos botones de abajo.
- **Batería y ajedrez:** se trazan a trozos (`tracing` y `step` en band.js, `ahead` en duel.js) mientras se baja por "sobre mí", no al llegar. Los sonidos se calculan en un worker (`band-sound.js`).
- **Primera carga:** el código y el retrato se piden con prioridad alta, la portada no baja las capturas de los proyectos (shots.css) y `NK.pause` (core.js) solo cede el paso tras 30 ms de trabajo. Se mide `NK.startAt` con móvil 4 veces más lento y "Slow 4G": tiene que quedar por debajo de 3 s. El 24 de diciembre, tras separar lo que llega después: de 2981-3207 ms a 2531 ms. Se mide con una sola pestaña abierta: con dos, la que queda detrás dibuja más despacio.
- **Calidad:** en un móvil baja un nivel con tres segundos seguidos por debajo de 29 fps (24 en ordenador).

- **Barra de abajo con el móvil tumbado:** por debajo de 820 px los cinco enlaces se centran en el hueco que dejan los dos botones y el de seguir dice solo "siguiente" (`.nextw__w`); por debajo de 600, el de volver es solo la flecha.

## Safari y Firefox
- **Cambiar las letras de algo que se pulsa:** con `NK.write` (core.js), nunca con `textContent`. Safari no da el clic si el nodo de texto que hay bajo el ratón se cambia por otro entre apretar y soltar: la barra de abajo, "inicio" y "github" lo perdían mientras su texto se revolvía.
- **Lo que casi no se ve no recibe clics** (`.is-far`, flight.js): Safari pone por delante una capa con `filter`, aunque esté detrás en 3D, y el tablero de ajedrez se quedaba los toques de la batería.
- **`user-select`** va siempre también con `-webkit-`.
- **Campos de texto:** 16 px o más en una pantalla táctil, o un iPhone amplía la página al escribir.
- **Cómo se ha probado (2026-12-24):** Firefox 162 y WebKitGTK 2.52 (el motor de Safari) en Linux, por WebDriver, con el audio grabado de la salida. No es un Safari de Apple ni un iPhone real.

## "Sobre mí"
- **Cuatro paradas** (`B.Z` en world.js, `PLANS.about` en flight.js): quién soy y aficiones, estudios y experiencia, los instrumentos, el ajedrez. Los dos botones de la primera (`[data-go]`, js/play.js) llevan a las dos últimas.
- **El ADN en un móvil:** el texto acaba antes de él (`.it--tgs`, 75vw), lo que pasa se apaga pronto (`foW`) y él sale por el lado antes de la batería y el tablero (`out` en `WP`), que ocupan todo el ancho. `B.stack` encoge una parada si no cabe entre el logo y los botones de abajo.

## Sonido (js/sound.js)
- **Dos archivos:** `hilo-2.mp3` (0,7 MB) tiene todos los sonidos cortos en fila, y `AT` dice dónde empieza cada uno; `hilo-fondo-1.mp3` (0,6 MB) es la música, 30 segundos en bucle (`LOOP`). Se bajan al encender el sonido, nunca antes. Si cambian, cambian de nombre (se guardan un año en el navegador), y con ellos `N`, su duración en muestras.
- **Qué suena y cuándo:** los enlaces y botones, solos (`hover`, `press`), también los que se añadan. Lo demás lo pide quien lo sabe: `NK.sfx.play("secret")`.
- **Señalar es mover el ratón:** `hover` solo suena si el ratón se ha movido de verdad (`moved`), no cuando un botón aparece debajo. Un mundo y su botón suenan una vez (flight.js).
- **Varias pestañas:** al volver a una, el interruptor queda como se dejó en la otra (`again`).
- **Los viajes:** `NK.sfx.trip(sentido, ms)`, en cuanto se sabe cuánto dura el viaje (dust.js, stage.js). Al entrar suena `in` y al volver, `out`. Cada uno se coloca para que acabe al llegar (`HOME`, la música en su sitio; `LAND`, el disco parado), dure lo que dure el viaje. Dar la vuelta a mitad corta uno y empieza el otro.
- **Otro audio en la página:** `NK.sfx.quiet(segundos)` calla la música; lo usan los instrumentos y los vídeos con sonido.
- **Entre páginas:** de la experiencia a simple y al revés sigue sonando si el navegador lo permite; si no, con el primer clic.
- **El interruptor (`.snd`, system.css):** cualquier botón con `data-act="sound"` lo es. En un móvil en vertical va debajo de los idiomas, porque la barra está llena, y comparte línea con la señal de los secretos.

## Tocar y jugar (js/play.js, js/band.js, js/duel.js)
- **Cuándo se descarga:** `play.js` solo pone el sitio en la página. `band.js` y `duel.js` llegan al bajar por "sobre mí"; `chess.js`, al llegar al tablero; el motor (1,8 MB), al tocar una pieza.
- **Batería y piano:** cada pieza es un sólido (cilindros y cajas) que se traza una vez en caracteres (`trace`), y de ahí sale también qué pieza hay bajo el puntero (`ids`). Suena aunque el sonido de la web esté apagado: tocar es pedirlo.
- **Sonido de los instrumentos:** `band-sound.js` lo calcula muestra a muestra (`DRUM`, `string`), sin grabaciones. El mismo archivo sirve de worker, que los prepara todos, y de reserva en la página, por si se toca uno antes de que esté. En `band.js`, cada pieza tiene una sola voz (`LIVE`) y al final hay un `WaveShaper` que evita que muchos golpes juntos saturen. No usar ahí un `DynamicsCompressor`: recién creado, se come el principio del primer golpe. Una nota dura al menos `RING` segundos, por corto que sea el toque.
- **Teclas:** van por su posición en el teclado (`e.code`), y solo cuentan en esa parada y sin terminal ni diálogos abiertos (`NK.play.at`, `NK.play.free`).
- **Ajedrez:** Stockfish en un worker, con `UCI_LimitStrength` y `UCI_Elo` 1800 (`ELO` en `duel.js`). El tablero es 3D y se dibuja en caracteres, por cálculo y sin WebGL obligatorio: las piezas son cuerpos de revolución (`TURN`, más el caballo en `KNIGHT` y los remates en `f`), cada una se traza una vez por ángulo y se guarda (`sprite`); `see`/`proj`/`ray` son la cámara, que da la vuelta al cambiar de color y sigue un poco al ratón. El visitante elige 2D o 3D (`flat`; se recuerda en `nk-duel`): el 2D es el mismo tablero visto desde arriba, con las piezas planas de `icon`. En 3D se gira arrastrando (`roll`, `orb`) o con el botón "vista" (`VIEWS`). El texto no dice el Elo, solo que juega al nivel de NK. El ratón y el dedo apuntan a lo que se ve (`pick`); los 64 botones quedan para el teclado y los lectores de pantalla. Las piezas no son las de NK_Chess, que no permiten uso comercial.
- **Licencias:** `build.mjs` no minifica `assets/engine/`, y el tablero enlaza Stockfish y su licencia. Si el motor cambia de versión, cambia el nombre del archivo: se guarda un año en el navegador.
