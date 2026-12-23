# FEATURE — revisar textos BORRADOR

- **Objetivo:** NK revisa el copy nuevo que escribió Claude, marcado `// BORRADOR (ronda N)` en `js/translations.js`. También el bloque del terminal (ronda 28), donde todo es borrador.
- **Alcance:** las claves de abajo y las del chat, en sus 3 idiomas (ES, CA, EN).
- **Fuera de alcance:** textos que no llevan la marca.
- **Criterios de aceptación:**
  - Cada clave queda aprobada tal cual o reescrita por NK.
  - Se quita la marca `BORRADOR` de las claves cerradas.
  - Las 3 lenguas siguen teniendo las mismas claves.
- **Dependencias:** ninguna. Se puede hacer en paralelo a las demás.
- **Estado:** aprobada, pendiente de NK.

Los textos del chat cambiaron el 2026-12-23: están marcados `BORRADOR (chat minimalista)` y `BORRADOR (chat con modelo)` en `translations.js`.

Lista (texto ES; CA y EN en la misma clave de `translations.js`):

| ronda | clave | ES |
|---|---|---|
| 25 | `hint.modes` | desplázate para ver los modos |
| ? | `hint.modesSwipe` | desliza hacia arriba para ver los modos |
| 34 | `chat.sound` | sonido |
| 28 | `term.open` | abrir la terminal |
| 28 | `term.title` | terminal |
| 28 | `term.hello` | escribe help para ver qué puedes hacer aquí. Esc cierra. |
| 28 | `term.help` | comandos: |
| 28 | `term.h.worlds` | ir a un mundo |
| 28 | `term.h.open` | abrir un proyecto: {list} |
| 28 | `term.h.cv` | descargar mi CV |
| 28 | `term.h.email` | copiar mi correo |
| 28 | `term.h.links` | github, linkedin, instagram |
| 28 | `term.h.lang` | cambiar el idioma: ca, es, en |
| 28 | `term.h.home` | volver al inicio |
| 28 | `term.h.simple` | la versión simple de esta web |
| 28 | `term.h.clear` | limpiar la pantalla |
| 28 | `term.h.exit` | cerrar (o Esc) |
| 28 | `term.flying` | yendo a {where}… |
| 28 | `term.opening` | abriendo {what}… |
| 28 | `term.copied` | copiado: {email} |
| 28 | `term.nocopy` | mi correo: {email} |
| 28 | `term.lang` | idioma: {lang} |
| 28 | `term.unknown` | comando no encontrado: {cmd}. Escribe help. |
| 28 | `term.noproj` | no hay ningún proyecto llamado {name}. Prueba: {list} |
| 28 | `term.prompt` | comando |
| 28 | `compass.label` | dónde estás en este mundo |
| 28 | `compass.part` | parte {n} de {total} |
| 28 | `compass.next` | siguiente: {world} |

Total: 56 claves (168 líneas contando los 3 idiomas). `?` significa que la marca no indica la ronda.
