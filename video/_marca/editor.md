# Guía del editor — Nelson & Mayra

Todo lo que hace falta para editar con la marca, en cualquier máquina: primero los hechos de esta computadora, después la guía de DaVinci Resolve y la de Kdenlive.

## Esta máquina: qué puede y qué no

Decisión (2026-11-27): **Kdenlive en esta máquina**; DaVinci Resolve queda para otra máquina con el kit de `video/_marca/`.

- GPU: NVIDIA GeForce GT 710 (GK208B, 1–2 GB) con el driver libre `nouveau`; no está instalado el driver de NVIDIA.
- **DaVinci Resolve no va a funcionar acá.** Pide el driver propietario (CUDA/OpenCL) y una GPU de 2 GB como mínimo; la GT 710 quedó fuera de los drivers actuales de NVIDIA (solo la rama legacy 470). Además, la versión gratuita de Resolve en Linux no lee H.264, H.265 ni AAC, que es lo que graban teléfonos y cámaras: en Linux eso requiere Studio o transcodificar el material.
- **Kdenlive sí.** Es gratis, está en los repos oficiales de Arch, decodifica por CPU, abre H.264/AAC, acepta LUT `.cube` (efecto "LUT (3D)"), PNG con transparencia y títulos con las fuentes instaladas.

Instalar Kdenlive:

```bash
sudo pacman -S kdenlive
```

Para trabajar cómodo con 1080p en esta GPU, generá proxies de los clips (Project → Proxy).

## Kit para llevar a otra máquina

Copiar la carpeta `video/_marca/` completa: `piezas/` (PNG y SVG), `lut/` (los dos `.cube`), `logotipo/`, `assets/fonts/` (TTF con sus licencias) y esta guía. Instalar las fuentes en esa máquina antes de abrir el editor.

Los `.cube` y los tableros 04 y 05 del lienzo son datos generados y no van en git: están en disco y se regeneran con `python3 video/_marca/lut/build_luts.py` (necesita numpy y Pillow) y `node video/_marca/piezas/build.mjs` (necesita `rsvg-convert`).

## DaVinci Resolve (en una máquina con GPU AMD/NVIDIA de 2 GB o más y su driver)

### Proyecto
- Timeline: 1920×1080 a la tasa de tus archivos (comprobala con `ffprobe archivo.mp4`); color: DaVinci YRGB, Rec.709 Gamma 2.4.
- Versión gratuita en Linux: transcodificar el material H.264/H.265/AAC antes de importarlo:

```bash
ffmpeg -i entrada.mp4 -c:v dnxhd -profile:v dnxhr_hq -pix_fmt yuv422p -c:a pcm_s16le salida.mov
```

### Color
1. Preferencias → Color LUTs → agregar la carpeta `video/_marca/lut/`.
2. En el nodo de corrección: LUT → `papel-rosewood-suave` para todo el vídeo, `papel-rosewood-marcado` para la fiesta. Si queda fuerte, bajar la mezcla del nodo (Key Output → Gain).

### Títulos y piezas
- Los PNG van en la pista de vídeo 2, encima del metraje (ver `piezas/piezas.md`).
- Nombres: efecto Text+ → Cormorant Garamond Italic, 54 px (16:9) o 48 px (9:16), color `#2B211C`.
- Movimiento de las marcas: un Transform con Y de 14 a 0 y opacidad de 0 a 1 en 1000 ms; para que las marcas "se dibujen", un Crop animado por lado o una máscara de trazo en Fusion.
- Monograma: `logotipo/monograma.png` o `monograma-con-lineas.png` como marca de agua o en el cierre.

### Exportación
| Destino | Formato | Tamaño | Tasa | Audio |
| --- | --- | --- | --- | --- |
| Salón y YouTube | MP4 H.264 | 1920×1080 | 16 Mbps | AAC 320 kbps |
| Reels, TikTok, Shorts | MP4 H.264 | 1080×1920 | 16 Mbps | AAC 320 kbps |
| Master para archivar | DNxHR HQ o ProRes 422 (.mov) | según timeline | — | PCM |

En vertical, mantener el texto fuera de la zona de UI: 12 % arriba, 20 % abajo, 12 % a la derecha.

## Kdenlive (esta máquina)

- Proyecto inicial ya armado: `video/proyectos/28s/03-proyecto/28s.kdenlive` (vertical, 30 fps, 28 s). Abrirlo con Kdenlive → Archivo → Abrir. En V1 reemplazar cada marcador gris por el metraje (arrastrar el clip encima del marcador con Ctrl para sobrescribir, o borrar el marcador y soltar el clip en su lugar); en V2 están las piezas con sus duraciones.
- Las fuentes de la marca ya están instaladas a nivel usuario en esta máquina, en `~/.local/share/fonts/boda-nelson-mayra/` (en otra máquina, copiar las TTF de `assets/fonts/` ahí y correr `fc-cache -f`).
- LUT: ya viene aplicado a la pista V1 del proyecto inicial; para otro clip o pista, efecto "Apply LUT" (Kdenlive 26) o "LUT (3D)" y elegir `video/_marca/lut/papel-rosewood-suave.cube`.
- Piezas: arrastrar los PNG a una pista de vídeo encima del metraje.
- Títulos: "Añadir título" con Cormorant Garamond Italic, o usar el SVG del monograma como clip de imagen.
- Exportar con los mismos presets de la tabla anterior.
