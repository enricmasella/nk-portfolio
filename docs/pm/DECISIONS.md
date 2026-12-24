# DECISIONS — portfolio_NK

Decisiones aprobadas por NK. Cambiarlas requiere su aprobación. Detalle por ronda en el Project (`docs/ronda-N-*.md`).

## Proceso
- **Commits y push** desde la terminal de NK (Desktop Commander), sin trailers de Claude. Solo `git add` de archivos concretos. Nunca stagear los borrados de `assets/*.webp` que no son nuestros.
- **No publicar nunca** `docs/avatar-references-PRIVATE/`.
- **Textos:** no reescribir los de NK. El copy nuevo va marcado `// BORRADOR (ronda N)`.
- **TDD:** primero un test que falle, después el código. Un doc por ronda.

## Producto y diseño
- **Estilo:** ASCII dark art; negro / blanco / rojo `#ff1a1a`; Tektur + Share Tech Mono; sin paneles ni tarjetas.
- **Nav inferior:** estilo "C · selector con corchetes" (ronda 30c).
- **Modo chat:**
  - Muy minimalista (NK, 2026-12-23): una barra con la que hablas y te responde. Sin personaje, sin cornicello y sin combate. Se descartaron el cornicello en 3D y cuatro pantallas en ASCII.
  - Quien contesta es ???, no Enric (NK, 2026-12-24): no tiene otro nombre, "simplemente es". Si le preguntan quién es, dice "Soy ???, encantado". De Enric habla en tercera persona. El resto de la web sigue en primera. Lo que se le pregunta a ??? de tú lo contesta por sí mismo, sin los datos de Enric.
  - Cerebro: un modelo que corre en el navegador del visitante, entiende la pregunta y elige entre las respuestas de la web (NK, 2026-12-23: "prueba con la 2"). No escribe, así que no inventa. Sin servidor, sin proveedor y sin tarjeta: NK descartó las tres cosas. Pesa 54 MB (NK lo eligió frente a 102) y se carga antes de abrir el chat, con un loader (NK, 2026-12-23). Tiene que acertar 30 de 30 preguntas que no haya visto.
- **Sonido:** apagado por defecto y la elección se recuerda. En toda la web, estilo «hilo musical», y al escribir el de «nivel 0» (NK, 2026-12-24). Con grabaciones CC0. Un solo interruptor, arriba. Detalle en `features/sonido-web.md`.
