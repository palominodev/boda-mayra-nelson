# Piezas — Marcas de registro

Generadas por `build.mjs` con las fuentes reales de la marca (Cormorant Garamond Light/Italic, Jost Regular/Medium) desde `../assets/fonts/`, sin instalarlas en el sistema. Cada pieza tiene un `.svg` (fuente editable) y un `.png` (render para la línea de tiempo).

## 16:9 · 1920×1080

| Archivo | Qué es | Duración | Fondo |
| --- | --- | --- | --- |
| `apertura` | Marco de papel con ventana transparente y marcas de registro; "NELSON & MAYRA" y "PELÍCULA DEL CASAMIENTO · 21 · 11 · 2026" | 4 s | transparente (la ventana deja ver el metraje) |
| `capitulo-I-ceremonia`, `capitulo-II-cóctel`, `capitulo-III-fiesta` | Cartel opaco en papel-alt: numeral, línea rosewood y título | 3 s cada uno | opaco |
| `nombres-tarjeta` | Tarjeta de papel con marcas y etiqueta "TESTIMONIO", sin nombre | 4 s | transparente |
| `marco` | El marco montado solo (papel + marcas, sin texto): el metraje de cada capítulo se ve dentro | — | transparente (la ventana deja ver el metraje) |
| `nombres-ejemplo` | La misma tarjeta con "Madrina" de muestra | — | transparente |
| `cierre` | Marco papel-alt con ventana para la foto de los novios, "Gracias por acompañarnos" y #NelsonYMayra2026 | 6 s | transparente (la ventana deja ver la foto) |

## 9:16 · 1080×1920

Las mismas piezas con el margen de papel reducido a la mitad. Todo el texto queda dentro de la zona segura de Reels, TikTok y Shorts: sin texto en el 12 % superior (0–230 px), en el 20 % inferior (1536–1920) ni en el 12 % derecho (950–1080 px).

## Uso en DaVinci Resolve

1. **Piezas:** el PNG va en la pista de vídeo 2, encima del metraje. En V1 reposicionar o reencuadrar la imagen para que caiga dentro de la ventana.
2. **Nombres:** un Text+ encima de la tarjeta: Cormorant Garamond Italic, 54 px (16:9) o 48 px (9:16), color `#2B211C`; borde izquierdo a 36 px del borde de la tarjeta y borde inferior del texto a 30 px (16:9) o 26 px (9:16) del borde inferior de la tarjeta.
3. **Movimiento:** las marcas se dibujan en 1000 ms y el marco entra subiendo 14 px con el ease editorial de la invitación (`cubic-bezier(0.2, 0.7, 0.2, 1)`); en Resolve, un Transform con Y de 14 a 0 y opacidad 0 a 1 en 1000 ms con "Ease In/Out" suave es suficiente. Para cambiar de capítulo, el cartel sale por opacidad en 12 frames mientras entra el metraje.

## Regenerar

```bash
node video/_marca/piezas/build.mjs
```

Necesita `rsvg-convert`. El generador escribe su propia configuración de fontconfig en tiempo de ejecución apuntando a `../assets/fonts/` de este checkout, así que las fuentes no hacen falta instalarlas para generar las piezas, y falla con un error si falta alguna de las caras en lugar de renderizar con otras. Para los títulos dentro del editor sí hacen falta instaladas: en esta máquina ya lo están (a nivel usuario); en otra, copiá las TTF de `../assets/fonts/` a `~/.local/share/fonts/` y corré `fc-cache -f`.

## Proyecto inicial de Kdenlive

`timeline-kdenlive.mjs` arma un proyecto de 28 s con las piezas ya puestas: en V2 la secuencia apertura · capítulo I · marco · capítulo II · marco · capítulo III · marco · cierre, y en V1 marcadores grises para reemplazar por el metraje, con el LUT suave aplicado a la pista.

```bash
cp -r video/proyectos/_plantilla video/proyectos/<nombre>
node video/_marca/piezas/timeline-kdenlive.mjs video/proyectos/<nombre> 9x16 30   # o 16x9, y los fps de tu metraje
```

Se abre con Kdenlive desde `video/proyectos/<nombre>/03-proyecto/<nombre>.kdenlive`. Las rutas a las piezas y al LUT son relativas al archivo del proyecto, así que el proyecto funciona mientras la carpeta `video/` se mueva entera.
