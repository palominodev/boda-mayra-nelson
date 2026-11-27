# Video del casamiento — Nelson & Mayra

Acá vive la edición del vídeo del 21·11·2026 y el sistema de marca que usa.

## Qué hay

| Carpeta | Para qué |
| --- | --- |
| `_marca/` | La marca aplicada al vídeo: `paleta.md`, `tipografia.md`, `logotipo.md`, `piezas/` (las piezas listas), `lut/` (los dos looks de color), `logotipo/` (monograma), `assets/fonts/` y `editor.md` (la guía para editar). |
| `proyectos/` | Un proyecto por vídeo. `_plantilla/` es el esqueleto vacío: copialo con otro nombre para empezar. |
| `../design/` | Los tableros visuales: `system.html` (la marca completa) y `marca-video/` (las tres direcciones, las piezas, el look y el monograma, navegables en el lienzo de diseño). |

## Cómo arrancar un proyecto

```bash
cp -r video/proyectos/_plantilla video/proyectos/<nombre>
```

Dentro del proyecto: `01-footage/` (tarjetas de cámara), `02-audio/` (música, corbateros, ambiente), `03-proyecto/` (proyecto del editor y fuentes de gráficas), `04-exports/` (renders).

Lo que pesa y se puede regenerar (footage, audio, exports, caché del editor) no entra a git: lo filtra `video/.gitignore`.

## Qué editor

Esta máquina (GeForce GT 710, driver nouveau) no corre DaVinci Resolve; se usa **Kdenlive** (instalado). Hay un proyecto inicial ya armado en `proyectos/28s/` (vertical, 28 s) y la guía completa en `_marca/editor.md`.

## Formatos

- 16:9 — 1920×1080, para la pantalla del salón y YouTube.
- 9:16 — 1080×1920, para Reels, TikTok y Shorts, respetando las zonas seguras de la plataforma.

## Regenerar las piezas

```bash
node video/_marca/piezas/build.mjs          # piezas, monograma y tablero 04 (necesita rsvg-convert)
python3 video/_marca/lut/build_luts.py       # LUT .cube y tablero 05 (necesita numpy y Pillow)
```
