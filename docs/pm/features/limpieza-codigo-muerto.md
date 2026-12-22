# FEATURE — limpieza de código muerto

- **Objetivo:** quitar el código que la web ya no carga.
- **Candidatos:**
  - `js/scene.js` (138 KB) y `js/ai.js`: no aparecen en los `<script>` de `index.html`. [V]
  - Que nadie los referencie (simple.html, otros js, imports dinámicos) está sin comprobar. [N]

## Alcance
1. Grep de `scene.js`, `ai.js` y de sus símbolos globales (lo que registran en `NK.*`) en `index.html`, `simple.html`, `js/` y `*.css`.
2. Si no hay ninguna referencia, borrarlos en un commit propio.
3. Mismo barrido para funciones, claves de traducción y CSS que solo usaban esos archivos. Se listan primero y se borran solo con el OK del PM.

## Fuera de alcance
Refactorizar el código vivo.

## Criterios de aceptación
1. Informe con las evidencias del grep de cada archivo antes de borrar.
2. Tras borrar, la suite E2E completa sale igual que antes (mismos ok; solo los inestables conocidos pueden fallar).
3. Consola sin errores en landing, experience, chat y simple (escritorio y móvil).

## Dependencias
FEATURE tests al repo (para validar).

## Estado
Hecha el 2026-12-22, sin esperar a la feature 1. Nadie cargaba ni nombraba `js/scene.js` ni `js/ai.js` (html, js y css), y se borraron. No se buscaron claves de texto ni CSS huérfanos.
