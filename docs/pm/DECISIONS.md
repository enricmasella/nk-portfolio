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
  - Nombre "???", que se niega a decir su nombre.
  - Personalidad: demonio teatral que guarda el portafolio. Habla de Enric en tercera persona ("el humano") y llama al visitante "mortal". Amenaza y se burla, pero siempre responde.
  - Cerebro: IA del navegador (Prompt API) + reglas. No hay IA en catalán: ni la Prompt API ni la Translator API lo soportan.
  - Sin estilo de combate (NK, 2026-12-23): fuera el aviso WARNING, la barra de vida, los golpes y el fuego. Quien habla es el cornicello con el ojo, en 3D y en el centro.
- **Entrada del chat:** el símbolo siempre sale de la esquina. Se puede saltar; la 2.ª vez en la sesión va más rápida.
- **Cornicello:** el del logo (corona con cruz y cuerno), con el ojo dentro del cuerno y la piel hecha de texto. Sustituye al ídolo de piedra de la ronda 38.
- **Sonido:** apagado por defecto y la elección se recuerda. NK quiere sonido en toda la web "después".
