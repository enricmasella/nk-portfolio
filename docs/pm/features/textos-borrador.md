# FEATURE — revisar textos BORRADOR

- **Objetivo:** NK revisa el copy nuevo que escribió Claude, marcado `// BORRADOR (ronda N)` en `js/translations.js`. También el bloque del terminal (ronda 28), donde todo es borrador.
- **Alcance:** las 56 claves de abajo, en sus 3 idiomas (ES, CA, EN).
- **Fuera de alcance:** textos que no llevan la marca.
- **Criterios de aceptación:**
  - Cada clave queda aprobada tal cual o reescrita por NK.
  - Se quita la marca `BORRADOR` de las claves cerradas.
  - Las 3 lenguas siguen teniendo las mismas claves.
- **Dependencias:** ninguna. Se puede hacer en paralelo a las demás.
- **Estado:** aprobada, pendiente de NK.

Lista (texto ES; CA y EN en la misma clave de `translations.js`):

| ronda | clave | ES |
|---|---|---|
| 25 | `hint.modes` | desplázate para ver los modos |
| ? | `hint.modesSwipe` | desliza hacia arriba para ver los modos |
| 31 | `stage.chat.desc` | Algo guarda esta web. Pregúntale por mis proyectos, mi stack o mi disponibilidad. Contesta, pero muerde. |
| 31 | `chat.h` | ??? |
| 31 | `chat.ph` | pregúntale algo, si te atreves |
| 31 | `chat.me` | ??? |
| 31 | `chat.hi` | Así que has despertado a ???. Pregunta por el humano: sus proyectos, su stack, su CV o cómo encontrarlo. Rá… |
| 31 | `chat.r.projects` | {n} creaciones del humano, {live} ya suelta por el mundo. Mira y tiembla: |
| 31 | `chat.r.skills` | Su arsenal. Lo que ya domina: |
| 31 | `chat.r.exploring` | Lo que aún aprende a domar |
| 31 | `chat.r.contact` | ¿Quieres invocarlo? Estos son sus sellos. El correo es lo más rápido: |
| 31 | `chat.r.cv` | Su pergamino. Léelo entero o no vuelvas: |
| 31 | `chat.r.avail` | El humano busca prácticas: {what}. Si lo quieres, ven a por él antes que los demás. |
| 31 | `chat.r.langs` | Las lenguas que habla el humano: |
| 31 | `chat.r.none` | Eso a ??? no le importa. Pregunta por el humano: sus proyectos, su stack, su CV o cómo contactarlo. |
| 31 | `chat.history` | historial |
| 31 | `boss.hi2` | Otra vez tú. Pregunta, y no me hagas perder la eternidad. |
| 31 | `boss.project` | {name}. Obra del humano. Mira, pero no toques. |
| 31 | `boss.about` | El humano se llama Enric. Yo guardo su obra; tú solo estás de visita. |
| 31 | `boss.rude1` | ¿Te atreves? Cuida esa lengua, mortal, o arderá. Ahora pregunta algo que valga la pena. |
| 31 | `boss.rude2` | BASTA. Pregunta como es debido o arde con los demás. |
| 31 | `boss.laugh` | JA. JA. JA. ¿Te diviertes? Yo también, viéndote aquí atrapado. |
| 31 | `boss.name` | ¿Mi nombre? Nunca lo sabrás. Para ti soy ???. |
| 31 | `boss.thanks` | No me des las gracias. Dáselas al humano. |
| 31 | `boss.hello` | Ahórrate los saludos. Pregunta. |
| 31 | `boss.ai` | la IA de tu navegador habló a través de ??? |
| 34 | `boss.skip` | [esc] saltar |
| 34 | `boss.skipT` | toca para saltar |
| 34 | `chat.sound` | sonido |
| 37 | `boss.warn` | algo se acerca |
| 37 | `boss.title` | guardián del portafolio |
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
