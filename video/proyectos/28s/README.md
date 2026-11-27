# 28s — recorte vertical de 28 segundos

Proyecto inicial ya armado con la marca, para Kdenlive (instalado en esta máquina).

## Qué tiene

- `03-proyecto/28s.kdenlive`: timeline de 1080×1920 a 30 fps, 28 s.
  - **Pista V2 · Piezas de marca**: apertura (4 s) · capítulo I · marco · capítulo II · marco · capítulo III · marco · cierre (6 s), con sus duraciones.
  - **Pista V1 · Metraje**: cinco marcadores grises para reemplazar por tus clips (apertura, ceremonia, cóctel, fiesta y la foto de los novios que se ve por la ventana del cierre). La pista ya lleva aplicado el LUT `papel-rosewood-suave`.
- `01-footage/`, `02-audio/`, `04-exports/`: tus archivos; no entran a git.

## Cómo se usa

1. Abrir Kdenlive → Archivo → Abrir → este `03-proyecto/28s.kdenlive`.
2. En V1, borrar cada marcador gris y soltar el clip real en su lugar (misma duración para no mover las piezas). El clip tiene que **cubrir toda la ventana del marco**: escalalo y posicionalo (efecto «Transformar / Posición y tamaño») hasta que no queden bordes ni bandas; el marco de papel tapa lo que sobra.
3. Exportar como MP4 H.264 1080×1920 (ver `../../_marca/editor.md`).

## Si el proyecto viene de un clon fresco

Los LUT (`.cube`) se generan aparte y no van en git: antes de abrir, correr `python3 video/_marca/lut/build_luts.py` (necesita numpy y Pillow); si faltara una pieza, `node video/_marca/piezas/build.mjs`. Las rutas del proyecto son relativas a este archivo, así que funcionan mientras la carpeta `video/` se mueva entera.

## Regenerar o cambiar la tasa

```bash
node video/_marca/piezas/timeline-kdenlive.mjs video/proyectos/28s 9x16 30            # o 30000/1001 para 29.97 exacto
```

Reemplaza el `.kdenlive` (perdiendo los cambios hechos en Kdenlive).
