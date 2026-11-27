#!/usr/bin/env python3
"""Builds the two brand look LUTs (.cube, 33^3) from the invitation palette and
renders before/after previews on the project's own photos.

    python3 video/_marca/lut/build_luts.py

Writes, next to this file:
    papel-rosewood-suave.cube     warm balance, soft contrast, rosewood shadows, paper highlights
    papel-rosewood-marcado.cube   the same look, twice as strong, for the party
and the review artboard design/marca-video/05-look-y-monograma.html (it embeds the
monogram renders from video/_marca/logotipo/, so run piezas/build.mjs first).

Needs numpy and Pillow (the previews interpolate the LUT over the project photos).
The previews read public/images/hero.jpg and public/images/venue-reception.jpg from the repository.
"""
import base64
import io
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
N = 33
ROSEWOOD = np.array([0x8A, 0x4B, 0x3E]) / 255.0
PAPER = np.array([0xF4, 0xEF, 0xE7]) / 255.0

# wb_r/wb_b: warm white balance. contrast + rolloff: S-curve with creamy highlights.
# lift: raised blacks. shadow/high: split toning towards rosewood / paper by luma.
# sat: overall saturation. cool: how much blue hues are calmed down.
LOOKS = {
    "papel-rosewood-suave": dict(wb_r=1.03, wb_b=0.97, contrast=1.06, rolloff=0.6, lift=0.015, shadow=0.35, high=0.25, sat=0.96, cool=0.15),
    "papel-rosewood-marcado": dict(wb_r=1.07, wb_b=0.90, contrast=1.14, rolloff=1.0, lift=0.0, shadow=0.60, high=0.45, sat=1.08, cool=0.30),
}


def curve(x, p):
    x = 0.5 + (x - 0.5) * p["contrast"]
    # Hyperbolic highlight compression above the knee: always increasing, so whites never flip hue.
    knee = 0.85
    if x > knee:
        x = knee + (x - knee) / (1 + p["rolloff"] * 6 * (x - knee))
    return min(1.0, max(0.0, x))


def apply(rgb, p):
    r, g, b = rgb
    r, b = r * p["wb_r"], b * p["wb_b"]
    r, g, b = curve(r, p), curve(g, p), curve(b, p)
    lift = p["lift"]
    r, g, b = lift + r * (1 - lift), lift + g * (1 - lift), lift + b * (1 - lift)
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    w_shadow, w_high = (1 - luma) ** 2, luma ** 2
    shadow_tint = ROSEWOOD / ROSEWOOD.max()
    high_tint = PAPER / PAPER.max()
    toned = [c * (1 + (s - 1) * p["shadow"] * w_shadow + (h - 1) * p["high"] * w_high)
             for c, s, h in zip((r, g, b), shadow_tint, high_tint)]
    r, g, b = toned
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    cool = min(1.0, max(0.0, (b - r) * 2)) * p["cool"]
    sat = p["sat"] * (1 - cool)
    r, g, b = luma + (r - luma) * sat, luma + (g - luma) * sat, luma + (b - luma) * sat
    return [min(1.0, max(0.0, c)) for c in (r, g, b)]


def build_lut(p):
    lut = np.zeros((N, N, N, 3))
    lines = []
    for bi in range(N):
        for gi in range(N):
            for ri in range(N):
                out = apply((ri / (N - 1), gi / (N - 1), bi / (N - 1)), p)
                lut[bi, gi, ri] = out
                lines.append(" ".join(f"{v:.6f}" for v in out))  # red changes fastest
    return lut, lines


def check_look(name, lut):
    """Pin the look's invariants: outputs in 0..1, a monotonic gray axis, and a warm white
    that never flips hue (the defect hit once during development)."""
    if lut.min() < 0 or lut.max() > 1:
        raise ValueError(f"{name}: output outside 0..1")
    gray = lut[range(N), range(N), range(N)]
    luma = gray @ [0.2126, 0.7152, 0.0722]
    if np.any(np.diff(luma) < -1e-9):
        raise ValueError(f"{name}: the gray axis is not monotonic")
    r, g, b = gray[-1]
    if not (r >= g >= b):
        raise ValueError(f"{name}: white flips hue (r, g, b = {r:.3f}, {g:.3f}, {b:.3f})")


def write_cube(name, lines):
    header = [
        f"# Created by build_luts.py — Boda Nelson & Mayra ({name})",
        f'TITLE "{name}"',
        f"LUT_3D_SIZE {N}",
        "DOMAIN_MIN 0.0 0.0 0.0",
        "DOMAIN_MAX 1.0 1.0 1.0",
        "",
    ]
    with open(os.path.join(HERE, name + ".cube"), "w", encoding="utf-8") as f:
        f.write("\n".join(header + lines) + "\n")


def apply_lut(img, lut):
    """Trilinear interpolation of a 33^3 LUT over an HxWx3 float image in 0..1."""
    x = img * (N - 1)
    i0 = np.clip(np.floor(x).astype(int), 0, N - 2)
    f = x - i0  # weight relative to the clipped node, so an input of exactly 1.0 lands on node N-1
    i1 = i0 + 1
    r0, g0, b0 = i0[..., 0], i0[..., 1], i0[..., 2]
    r1, g1, b1 = i1[..., 0], i1[..., 1], i1[..., 2]
    fr, fg, fb = f[..., 0:1], f[..., 1:2], f[..., 2:3]
    corner = lambda r, g, b: lut[b, g, r]
    out = (corner(r0, g0, b0) * (1 - fr) * (1 - fg) * (1 - fb) + corner(r1, g0, b0) * fr * (1 - fg) * (1 - fb)
           + corner(r0, g1, b0) * (1 - fr) * fg * (1 - fb) + corner(r1, g1, b0) * fr * fg * (1 - fb)
           + corner(r0, g0, b1) * (1 - fr) * (1 - fg) * fb + corner(r1, g0, b1) * fr * (1 - fg) * fb
           + corner(r0, g1, b1) * (1 - fr) * fg * fb + corner(r1, g1, b1) * fr * fg * fb)
    return np.clip(out, 0.0, 1.0)


def jpeg_b64(arr):
    im = Image.fromarray((arr * 255 + 0.5).astype(np.uint8))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=82, optimize=True)
    return base64.b64encode(buf.getvalue()).decode()


def file_b64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()


luts = {}
for name, params in LOOKS.items():
    lut, lines = build_lut(params)
    check_look(name, lut)
    write_cube(name, lines)
    luts[name] = lut
    print(f"{name}.cube: {len(lines)} entries")

photos = [
    ("public/images/hero.jpg", 300, "Retrato de los novios"),
    ("public/images/venue-reception.jpg", 400, "Salón de recepción"),
]
rows = []
for path, width, label in photos:
    photo = os.path.join(REPO, path)
    if not os.path.exists(photo):
        raise SystemExit(f"Missing {path}: the artboard previews use the repository photos")
    im = Image.open(photo).convert("RGB")
    height = round(width * im.height / im.width)
    arr = np.asarray(im.resize((width, height), Image.LANCZOS)).astype(np.float64) / 255.0
    tiles = [("Antes", jpeg_b64(arr))]
    for name in LOOKS:
        tiles.append((f"LUT {name.split('-')[-1]}", jpeg_b64(apply_lut(arr, luts[name]))))
    rows.append((label, width, height, tiles))


def tile(title, b64, width, height):
    return f'<figure><img src="data:image/jpeg;base64,{b64}" width="{width}" height="{height}" alt="{title}"><figcaption><b>{title}</b></figcaption></figure>'


logo_dir = os.path.join(REPO, "video/_marca/logotipo")
(w0, h0), (w1, h1) = (rows[0][1], rows[0][2]), (rows[1][1], rows[1][2])
html = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>05 · Look de color y monograma</title>
<style>
:root{{--paper:#F4EFE7;--paper-alt:#EBE3D7;--ink:#2B211C;--ink-soft:#6A5D54;--accent:#8A4B3E;--line:#D8CEC1;--display:'Cormorant Garamond',Georgia,Cambria,'Times New Roman',serif;--body:'Jost','Futura','Avenir Next','Century Gothic','Trebuchet MS',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}}
*{{box-sizing:border-box}}
body{{margin:0;background:#fff;color:var(--ink);font-family:var(--body);font-size:13px;line-height:1.5}}
.board{{width:1440px;padding:48px 56px 56px}}
.kicker{{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);margin:0 0 10px}}
h1{{font-family:var(--display);font-weight:300;text-transform:uppercase;letter-spacing:.08em;font-size:38px;line-height:1.1;margin:0 0 8px}}
.note{{color:var(--ink-soft);margin:0 0 28px;max-width:1100px}}
h2{{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--ink-soft);font-weight:400;margin:0 0 12px}}
.row{{display:flex;gap:32px;margin-bottom:28px;align-items:flex-start}}
figure{{margin:0}}
img{{display:block}}
figcaption{{margin-top:8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-soft)}}
figcaption b{{font-weight:500;color:var(--ink)}}
.panel{{flex:1;min-width:320px}}
.panel h3{{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);font-weight:400;margin:0 0 10px}}
.panel ul{{margin:0;padding-left:16px}}
.panel li{{margin-bottom:8px}}
.panel ul + h3{{margin-top:16px}}
code{{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px}}
.logo{{background:var(--paper);border:1px solid var(--line);padding:20px;margin-bottom:14px}}
.logo img{{width:100%;height:auto}}
</style>
</head>
<body>
<main class="board">
<header>
<p class="kicker">Look de color + monograma · generados desde la paleta de la invitación</p>
<h1>LUT papel/rosewood y monograma</h1>
<p class="note">Dos LUT de look (formato .cube 33³, sirven en cualquier editor) aplicados sobre las fotos reales del proyecto. El monograma es el "N &amp; M" de la portada de la invitación, en Cormorant itálica y rosewood, con y sin líneas.</p>
</header>
<h2>Antes · suave · marcado</h2>
<div class="row">
{''.join(tile(t, b, w0, h0) for t, b in rows[0][3])}
<div class="panel">
<h3>Qué hace cada LUT</h3>
<ul>
<li><code>papel-rosewood-suave.cube</code>: balance cálido leve, contraste suave, sombras hacia rosewood y luces hacia papel; calma un poco los azules. Para todo el vídeo.</li>
<li><code>papel-rosewood-marcado.cube</code>: el mismo look al doble, con negros más firmes y luces comprimidas. Para la fiesta y los momentos nocturnos.</li>
</ul>
<h3>Dónde se cargan</h3>
<ul>
<li>Resolve: preferencias → Color LUTs → carpeta <code>video/_marca/lut/</code>; o Panel Color → LUT.</li>
<li>Kdenlive: efecto <code>LUT (3D)</code> sobre el clip o la pista.</li>
</ul>
</div>
</div>
<div class="row">
{''.join(tile(t, b, w1, h1) for t, b in rows[1][3])}
<div class="panel">
<h3>Monograma</h3>
<div class="logo"><img src="data:image/png;base64,{file_b64(os.path.join(logo_dir, 'monograma-con-lineas.png'))}" alt="Monograma N &amp; M entre líneas"></div>
<div class="logo"><img src="data:image/png;base64,{file_b64(os.path.join(logo_dir, 'monograma.png'))}" alt="Monograma N &amp; M"></div>
<ul><li><code>video/_marca/logotipo/</code>: <code>.svg</code> y <code>.png</code> transparente de cada versión, para el cierre, la marca de agua o la apertura.</li></ul>
</div>
</div>
</main>
</body>
</html>
"""
with open(os.path.join(REPO, "design/marca-video/05-look-y-monograma.html"), "w", encoding="utf-8") as f:
    f.write(html)
print("design/marca-video/05-look-y-monograma.html")
