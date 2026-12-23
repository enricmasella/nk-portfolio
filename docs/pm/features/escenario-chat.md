# FEATURE — escenario ASCII del chat

> **Descartada el 2026-12-23:** NK quiere el chat minimalista, solo una barra.

- **Objetivo:** el entorno del modo chat de la imagen de referencia de NK: monolitos con runas que brillan, humo, rocas flotando, suelo con brillo y parallax con el ratón o el giroscopio. Todo en ASCII.

## Alcance
- Capas de fondo detrás del cornicello, en `js/horn.js` o en un módulo nuevo: monolitos, runas, humo, rocas y suelo.
- Parallax: ratón en escritorio, giroscopio en móvil (ya existe para los mundos).
- Entrada coordinada con la del cornicello (`js/horn.js`) y quieto con movimiento reducido.

## Fuera de alcance
Cambiar el cornicello o el chat.

## Criterios de aceptación
1. Se ve detrás del cornicello y del chat sin bajar el contraste del texto (4.5:1 en el peor frame).
2. En el PC de NK, el modo chat sigue por debajo de ~4 ms/frame. En móvil (tier ≥ 1) hay menos capas.
3. Con movimiento reducido, todo quieto y sin parallax.
4. Tests E2E nuevos: capas presentes, parallax, reducido, rendimiento.
5. Lo aprueba NK con capturas de escritorio y móvil.

## Dependencias
FEATURE tests al repo. Conviene hacerla después de la de sonido, por si el escenario suena.

## Estado
Aprobada (4.ª).
