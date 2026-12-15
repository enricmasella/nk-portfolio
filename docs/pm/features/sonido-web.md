# FEATURE — sonido en toda la web

- **Objetivo:** extender `js/sound.js` (Web Audio, sin archivos) del modo chat a toda la web. NK: "quiero poner sonidos en toda la web, mejor hacerlo después".
- **Base actual:** `NK.sfx = { on, log, set, play, fire }`; apagado por defecto; se guarda en `localStorage` (`nk:snd`); el interruptor solo está en la barra del chat.

## Alcance (a concretar con NK antes de empezar)
- Un interruptor global, visible en todas las vistas.
- Sonidos para: landing, selector de modos, vuelo y mundos (experience), nav inferior, terminal y modo simple. *Qué suena en cada sitio lo decide NK; el PM preparará una lista para aprobar.*
- Sonido de fondo (ambiente): ¿sí o no? → pregunta para NK.

## Fuera de alcance
Archivos de audio externos, salvo aprobación.

## Criterios de aceptación
1. Apagado por defecto. Nada suena sin un gesto del usuario.
2. El estado se recuerda entre visitas.
3. Al ocultar la pestaña, el audio se suspende.
4. `prefers-reduced-motion` no afecta al sonido, pero hay un control claro para apagarlo.
5. El interruptor es accesible: `aria-pressed`, teclado, foco visible.
6. Tests E2E: el log de `NK.sfx` por vista, y que con el sonido apagado no suena nada.
7. Sin caída de fps medible (menos de 0.5 ms/frame en el PC de NK).

## Dependencias
FEATURE tests al repo.

## Preguntas abiertas para NK
Qué suena en cada vista, si hay ambiente, y dónde va el interruptor global.

## Estado
Aprobada (3.ª), con el alcance por cerrar.
