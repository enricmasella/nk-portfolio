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
  - Diálogo como subtítulos de videojuego, sin viñeta (rediseño pedido por NK el 2026-12-22): ídolo a un lado, palabras al otro y opciones estilo RPG al pie.
- **Entrada del boss:**
  - El símbolo siempre sale volando de la esquina.
  - Escena de boss (ronda 37): WARNING, bandas, destello único, título, barra de vida.
  - Se puede saltar; la 2.ª vez en la sesión va ×1.5.
- **Cornicello:**
  - Ídolo de piedra en ASCII denso, sacado de la imagen de referencia de NK (ronda 38).
  - Animaciones de entrada, continuas y esporádicas.
  - Sin grietas rojas por encima del cuerpo (ronda 35).
- **Sonido:** apagado por defecto y la elección se recuerda. NK quiere sonido en toda la web "después".
