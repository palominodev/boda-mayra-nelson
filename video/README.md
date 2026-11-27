# Video del casamiento — Nelson & Mayra

Acá vive la edición del vídeo del 21·11·2026 y el sistema de marca que usa.

## Qué hay

| Carpeta | Para qué |
| --- | --- |
| `_marca/` | La marca aplicada al vídeo: paleta, tipografías, monograma y piezas (apertura, capítulos, nombres, cierre). |
| `proyectos/` | Un proyecto por vídeo. `_plantilla/` es el esqueleto vacío: copialo con otro nombre para empezar. |
| `../design/` | Los tableros visuales: `system.html` (la marca completa) y `marca-video/` (las direcciones y piezas, navegables en el lienzo). |

## Cómo arrancar un proyecto

```bash
cp -r video/proyectos/_plantilla video/proyectos/<nombre>
```

Dentro del proyecto: `01-footage/` (tarjetas de cámara), `02-audio/` (música, corbateros, ambiente), `03-proyecto/` (proyecto de DaVinci Resolve y gráficas), `04-exports/` (renders).

Lo que pesa y se puede regenerar (footage, audio, exports, caché de Resolve) no entra a git: lo filtra `video/.gitignore`.

## Formatos

- 16:9 — 1920×1080, para la pantalla del salón y YouTube.
- 9:16 — 1080×1920, para Reels, TikTok y Shorts, respetando las zonas seguras de la plataforma.
