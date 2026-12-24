# FEATURE — sonido en toda la web

- **Objetivo:** que suene toda la web, no solo el chat. NK: "ahora quiero añadirle sonido a toda la web".
- **Estilo:** «hilo musical», elegido por NK el 2026-12-24 entre tres bibliotecas ("de sonidos hilo musical, está muy bien"). Las letras, con el de «nivel 0» ("de escribir me gusta el del nivel 0 todo lo demás hilo musical"). Son grabaciones CC0, así que hay archivos de audio externos, aprobados con esa elección.

## Qué suena
| Cuándo | Qué |
|---|---|
| siempre, de fondo | música de órgano detrás de una pared y un disco de vinilo, en bucle |
| señalar un botón, un enlace o un mundo (solo ratón) | una nota de celesta |
| pulsar | una aguja sobre un disco y una nota |
| ir a otra pantalla | un disco que coge velocidad, y suena bien justo al llegar |
| volver | el disco se frena hasta pararse y la música sigue más lejos |
| cada letra, al escribir y cuando contesta el chat | un paso corto sobre moqueta («nivel 0») |
| encontrar un secreto | vibráfono |
| `rm -rf /` | solo la puerta |

Al principio la puerta sonaba al entrar. NK pidió intercambiarlos el mismo día y, después, quitar el golpe del de volver.

## Criterios de aceptación
1. Apagado por defecto. Nada suena ni se descarga sin que el visitante lo encienda.
2. Se recuerda entre visitas; en la siguiente, empieza a sonar con el primer clic.
3. Al ocultar la pestaña, se para.
4. Un solo interruptor (`.snd`), en la barra de arriba de todas las pantallas, el modo simple y la 404. Teclado, `aria-pressed` y foco visible. También `sonido` en el terminal.
5. Con la batería y el piano la música de fondo se calla, y vuelve a los seis segundos de la última nota.
6. Sin caída de fps medible.

## Estado
Hecha y publicada el 2026-12-24. Sin probar en Safari, Firefox ni móviles reales.
