# Paleta aplicada al vídeo

Fuente de verdad: `../../design/system.md` (sincronizado de `src/styles/global.css`). La marca del casamiento es el set de la landing; el set "champagne" es de `/en-vivo` y admin y no se usa en el vídeo.

| Color | HEX | En el vídeo |
| --- | --- | --- |
| Papel | `#F4EFE7` | Marco de la apertura; fondo de los capítulos (junto con papel-alt). |
| Papel alt | `#EBE3D7` | Carteles de capítulo y marco del cierre; alterna con papel para separar capítulos. |
| Tarjeta | `#FBF8F3` | Tarjeta de nombres en pantalla. |
| Tinta | `#2B211C` | Todo el texto principal (nombres, títulos, agradecimiento). |
| Tinta suave | `#6A5D54` | Fechas y textos secundarios. |
| Rosewood | `#8A4B3E` | Marcas de registro, numerales, líneas, etiquetas en versalita, monograma. |
| Rosewood fuerte | `#6E3A2F` | Versión del rosewood para fondos claros cuando hace falta más contraste. |
| Rosewood suave | `#E3B9AC` | Solo sobre tinta: etiquetas y acentos en piezas oscuras. |
| Línea | `#D8CEC1` | Filetes finos de 1–2 px y bordes de tarjeta. |

## Reglas de uso

- **Contraste:** tinta sobre papel 13,7:1; tinta suave sobre papel 5,5:1; rosewood sobre papel 5,8:1. Sobre tinta, usar papel o rosewood suave, nunca rosewood.
- **Un acento por pieza:** el rosewood se reserva para las marcas de registro, los numerales y una etiqueta; el resto es tinta sobre papel.
- **Metraje:** la marca no tiñe el metraje; el look de color va por aparte con los LUT (`lut/`): `papel-rosewood-suave` para todo el vídeo y `papel-rosewood-marcado` para la fiesta.
- **Capítulos alternan el tono del papel** (papel / papel-alt) para marcar el cambio sin agregar elementos.

## En el editor

- Colores exactos en cualquier editor: escribir el HEX en el selector de color (Text+, títulos, fondos). En Resolve, Custom Color → RGB o HEX.
- LUT: en Resolve, Preferencias → Color LUTs → carpeta `video/_marca/lut/`; en Kdenlive, efecto "LUT (3D)".
