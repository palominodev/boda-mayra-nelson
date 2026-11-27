# Tipografía aplicada al vídeo

Dos familias, como en la invitación: **Cormorant Garamond** para nombres, títulos y numerales; **Jost** para etiquetas, fechas y texto chico. Archivos: `assets/fonts/` (TTF con su licencia OFL), dentro de esta misma carpeta `_marca/`.

## Jerarquía en pantalla

Los tamaños son para timeline 1920×1080 (16:9) y 1080×1920 (9:16), tal como los genera `piezas/build.mjs`.

| Rol | Familia y peso | 16:9 | 9:16 | Detalles |
| --- | --- | --- | --- | --- |
| Nombres (apertura) | Cormorant Garamond Light (300), versalitas | 84 px | 60 px | tracking 0,08 em; tinta |
| Etiqueta (película, capítulo) | Jost Regular (400), versalitas | 26 px | 22 px | tracking 0,3 em; rosewood |
| Fecha | Jost Regular (400), versalitas | va dentro de la etiqueta: "PELÍCULA DEL CASAMIENTO · 21 · 11 · 2026", 26 px, rosewood | 22 px, aparte | tracking 0,3 em; tinta suave (solo en 9:16) |
| Numeral de capítulo | Cormorant Garamond Light (300) | 320 px | 280 px | rosewood; centrado |
| Título de capítulo | Cormorant Garamond Light (300), versalitas | 96 px | 72 px | tracking 0,12 em; tinta; centrado |
| Nombre en pantalla | Cormorant Garamond Italic (400) | 54 px | 48 px | tinta; sobre la tarjeta |
| Etiqueta "Testimonio" | Jost Medium (500), versalitas | 22 px | 20 px | tracking 0,3 em; rosewood |
| Agradecimiento (cierre) | Cormorant Garamond Italic (400) | 72 px | 52 px | tinta; centrado |
| Hashtag | Monoespaciada del sistema | 26 px | 24 px | tracking 0,1 em; rosewood |

## Reglas

- Una sola familia por bloque: nunca mezclar itálica y versalitas en la misma línea.
- En vertical, el texto vive en la zona segura: nada en el 12 % superior, en el 20 % inferior ni en el 12 % derecho.
- Mínimo legible en móvil: 22 px en 1080×1920 para etiquetas; los nombres nunca bajan de 48 px.

## Instalar las fuentes (para títulos dentro del editor)

Las piezas PNG ya salen con las fuentes correctas desde el generador. Para escribirlas en el editor:

```bash
mkdir -p ~/.local/share/fonts/boda-nelson-mayra
cp video/_marca/assets/fonts/*.ttf ~/.local/share/fonts/boda-nelson-mayra/
fc-cache -f ~/.local/share/fonts/boda-nelson-mayra
```

En esta máquina ya están instaladas. En Resolve, Text+ → fuente "Cormorant Garamond", estilo Italic o Light; en Kdenlive, "Añadir título" → misma fuente.
