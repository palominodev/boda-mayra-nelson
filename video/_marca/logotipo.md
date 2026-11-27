# Logotipo y monograma

El monograma es el de la portada de la invitación: las iniciales **N & M** en Cormorant Garamond itálica, color rosewood, entre dos líneas finas. Se toma de `src/components/Hero.astro` (`couple.initials`).

## Archivos (`logotipo/`, dentro de esta misma carpeta `_marca/`)

| Archivo | Contenido | Uso |
| --- | --- | --- |
| `monograma.svg` / `.png` | "N & M", 1200×320, fondo transparente | Marca de agua discreta, apertura, cierre. |
| `monograma-con-lineas.svg` / `.png` | "N & M" entre dos líneas de 500 px al 60 % de rosewood, 1920×320 | Cierre y separadores; igual que la invitación. |

Regenerar: `node video/_marca/piezas/build.mjs`.

## Construcción

- Iniciales: Cormorant Garamond Italic 400, 200 px, tracking 20 px (0,1 em), rosewood `#8A4B3E`.
- Líneas: 2 px de alto, 500 px de largo, rosewood al 60 % de opacidad, separadas 150 px del texto.
- Altura total 320 px; el bloque se usa a tamaño completo en 1080p o escalado al 50 % como marca de agua.

## Reglas de uso

- Despeje mínimo alrededor: la distancia de las marcas de registro (10 px a escala del bloque).
- Fondos: papel, papel-alt o metraje claro. Sobre tinta o metraje oscuro, usar la versión en rosewood suave `#E3B9AC` (cambiar el color en el SVG).
- No deformar, no cambiar la tipografía ni el orden de las iniciales.
- El monograma nunca reemplaza los nombres completos: aparece solo o junto a "Nelson & Mayra", nunca en su lugar.
