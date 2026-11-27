#!/usr/bin/env node
// Builds the "Marcas de registro" pieces for the wedding video.
//
//   node video/_marca/piezas/build.mjs
//
// Writes, next to this file:
//   16x9/*.svg  9x16/*.svg   editable sources (1920x1080 and 1080x1920)
//   16x9/*.png  9x16/*.png   renders for the timeline (transparent where the footage shows through)
// and the review artboard design/marca-video/04-piezas-finales.html with the real renders.
//
// Text in vertical pieces stays inside the platform safe area (top 12 %, bottom 20 %, right 12 %).
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../..");
const fontsDir = join(repo, "video/_marca/assets/fonts");
// Scratch space for the run-time fontconfig, its cache and the artboard previews.
const scratch = mkdtempSync(join(tmpdir(), "marca-video-"));
process.on("exit", () => rmSync(scratch, { recursive: true, force: true }));
// XML text escaping, shared by the generated fontconfig and the SVG text helper.
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Written at run time (never versioned): the brand-font directory must be this checkout's,
// so the pieces render with the real fonts from any clone path.
const fontsConf = join(scratch, "fonts.conf");
writeFileSync(fontsConf, `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <include ignore_missing="yes">/etc/fonts/fonts.conf</include>
  <dir>${xml(fontsDir)}</dir>
  <cachedir>${xml(join(scratch, "fontconfig-cache"))}</cachedir>
</fontconfig>
`);

const C = {
  paper: "#F4EFE7", paperAlt: "#EBE3D7", card: "#FBF8F3",
  ink: "#2B211C", inkSoft: "#6A5D54", accent: "#8A4B3E", line: "#D8CEC1",
};
const DISPLAY = "Cormorant Garamond";
const BODY = "Jost";
const MONO = "ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', monospace";
const COUPLE = "NELSON & MAYRA";
const FILM = "PELÍCULA DEL CASAMIENTO";
const DATE = "21 · 11 · 2026";
const HASHTAG = "#NelsonYMayra2026";
const CHAPTERS = [["I", "CEREMONIA"], ["II", "CÓCTEL"], ["III", "FIESTA"]];

// Plain text in, XML-escaped out: callers never pre-escape entities.
const text = (x, y, str, o = {}) => {
  const { family = DISPLAY, weight = 300, style = "normal", size = 48, tracking = 0, fill = C.ink, anchor = "start" } = o;
  const a = [`x="${x}"`, `y="${y}"`, `font-family="${family}"`, `font-size="${size}"`, `fill="${fill}"`, `text-anchor="${anchor}"`];
  if (weight !== 400) a.push(`font-weight="${weight}"`);
  if (style !== "normal") a.push(`font-style="${style}"`);
  if (tracking) a.push(`letter-spacing="${tracking}"`);
  return `<text ${a.join(" ")}>${xml(str)}</text>`;
};

// Corner registration marks around a rectangle (the invitation's .frame-marks).
const marks = (x, y, w, h, { offset = 10, arm = 48, stroke = 3, color = C.accent } = {}) => {
  const d = [];
  for (const [cx, cy, sx, sy] of [[x - offset, y - offset, 1, 1], [x + w + offset, y - offset, -1, 1], [x - offset, y + h + offset, 1, -1], [x + w + offset, y + h + offset, -1, -1]]) {
    d.push(`M${cx} ${cy}h${sx * arm}`, `M${cx} ${cy}v${sy * arm}`);
  }
  return `<path d="${d.join(" ")}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="square"/>`;
};

// Full-frame paper with a transparent window where the footage shows through.
const frameWithWindow = (W, H, wx, wy, ww, wh, fill) =>
  `<path fill="${fill}" fill-rule="evenodd" d="M0 0H${W}V${H}H0Z M${wx} ${wy}h${ww}v${wh}h${-ww}Z"/>`;

const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const svg = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">\n${body.join("\n")}\n</svg>\n`;

const label = (x, y, str, size) => text(x, y, str, { family: BODY, weight: 500, size, tracking: size * 0.3, fill: C.accent });
const small = (x, y, str, size, fill = C.inkSoft) => text(x, y, str, { family: BODY, weight: 400, size, tracking: size * 0.3, fill });
const name = (x, y, str, size) => text(x, y, str, { style: "italic", weight: 400, size });

const card = (x, y, w, h, labelSize, nameSize, withName) => [
  rect(x, y, w, h, C.card),
  marks(x, y, w, h, { arm: 36 }),
  label(x + 36, y + labelSize * 2.3, "TESTIMONIO", labelSize),
  ...(withName ? [name(x + 36, y + h - nameSize * 0.55, "Madrina", nameSize)] : []),
];

const chapter = (W, H, [numeral, title], geom) => [
  rect(0, 0, W, H, C.paperAlt),
  text(W / 2, geom.numY, numeral, { size: geom.numSize, fill: C.accent, anchor: "middle" }),
  rect(W / 2 - geom.rule / 2, geom.ruleY, geom.rule, 2, C.accent),
  text(W / 2, geom.titleY, title, { size: geom.titleSize, tracking: geom.titleSize * 0.12, anchor: "middle" }),
];

// Apertura: the footage mounted like an invitation photo, names and date underneath.
const G16 = { W: 1920, H: 1080, win: [115, 86, 1690, 767], namesY: 945, labelY: 1002, closeWin: [518, 76, 884, 712], thanksY: 900, tagY: 955,
  chapterGeom: { numY: 585, numSize: 320, rule: 240, ruleY: 625, titleY: 760, titleSize: 96 },
  cardGeom: [96, 900, 640, 150] };
const G9 = { W: 1080, H: 1920, win: [49, 154, 982, 1096], namesY: 1345, labelY: 1405, dateY: 1450, closeWin: [205, 173, 670, 1097], thanksY: 1380, tagY: 1435,
  chapterGeom: { numY: 840, numSize: 280, rule: 240, ruleY: 880, titleY: 1000, titleSize: 72 },
  cardGeom: [40, 1230, 620, 140] };

const pieces = {
  "16x9": (g) => ({
    apertura: [frameWithWindow(g.W, g.H, ...g.win, C.paper), marks(...g.win), text(g.win[0], g.namesY, COUPLE, { size: 84, tracking: 6.7 }), small(g.win[0], g.labelY, `${FILM} · ${DATE}`, 26, C.accent)],
    // The same mount without text: the footage of each chapter plays inside it.
    marco: [frameWithWindow(g.W, g.H, ...g.win, C.paper), marks(...g.win)],
    ...Object.fromEntries(CHAPTERS.map(([n, t], i) => [`capitulo-${n}-${t.toLowerCase()}`, chapter(g.W, g.H, [n, t], g.chapterGeom)])),
    "nombres-tarjeta": card(...g.cardGeom, 22, 54, false),
    "nombres-ejemplo": card(...g.cardGeom, 22, 54, true),
    cierre: [frameWithWindow(g.W, g.H, ...g.closeWin, C.paperAlt), marks(...g.closeWin), text(g.W / 2, g.thanksY, "Gracias por acompañarnos", { style: "italic", weight: 400, size: 72, anchor: "middle" }), text(g.W / 2, g.tagY, HASHTAG, { family: MONO, weight: 400, size: 26, tracking: 2.6, fill: C.accent, anchor: "middle" })],
  }),
  "9x16": (g) => ({
    apertura: [frameWithWindow(g.W, g.H, ...g.win, C.paper), marks(...g.win), text(g.win[0], g.namesY, COUPLE, { size: 60, tracking: 4.8 }), small(g.win[0], g.labelY, FILM, 22, C.accent), small(g.win[0], g.dateY, DATE, 22)],
    marco: [frameWithWindow(g.W, g.H, ...g.win, C.paper), marks(...g.win)],
    ...Object.fromEntries(CHAPTERS.map(([n, t]) => [`capitulo-${n}-${t.toLowerCase()}`, chapter(g.W, g.H, [n, t], g.chapterGeom)])),
    "nombres-tarjeta": card(...g.cardGeom, 20, 48, false),
    "nombres-ejemplo": card(...g.cardGeom, 20, 48, true),
    cierre: [frameWithWindow(g.W, g.H, ...g.closeWin, C.paperAlt), marks(...g.closeWin), text(g.W / 2, g.thanksY, "Gracias por acompañarnos", { style: "italic", weight: 400, size: 52, anchor: "middle" }), text(g.W / 2, g.tagY, HASHTAG, { family: MONO, weight: 400, size: 24, tracking: 2.4, fill: C.accent, anchor: "middle" })],
  }),
};

const env = { ...process.env, FONTCONFIG_FILE: fontsConf };

const render = (svgPath, pngPath, width) =>
  execFileSync("rsvg-convert", ["-w", String(width), "--format=png", "-o", pngPath, svgPath], { env, stdio: ["ignore", "pipe", "pipe"] });

// Fail loudly when any brand face does not resolve: fontconfig skips a missing file silently
// and rsvg-convert would happily render that run in a substitute font with exit code 0.
for (const face of ["Cormorant Garamond:weight=light", "Cormorant Garamond", "Cormorant Garamond:italic", "Jost", "Jost:weight=medium"]) {
  const resolved = execFileSync("fc-match", ["-f", "%{file}", face], { env }).toString().trim();
  if (!resolved.startsWith(fontsDir + "/")) {
    throw new Error(`Brand font "${face}" not found in ${fontsDir}: fc-match resolved ${resolved || "nothing"}. Restore the TTFs before building.`);
  }
}

const dataUri = (p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`;
const built = {};
for (const [fmt, geom] of [["16x9", G16], ["9x16", G9]]) {
  const dir = join(here, fmt);
  mkdirSync(dir, { recursive: true });
  built[fmt] = {};
  for (const [name_, body] of Object.entries(pieces[fmt](geom))) {
    const svgPath = join(dir, `${name_}.svg`);
    writeFileSync(svgPath, svg(geom.W, geom.H, body));
    const pngPath = join(dir, `${name_}.png`);
    render(svgPath, pngPath, geom.W);
    const preview = join(scratch, `${fmt}-${name_}.png`);
    render(svgPath, preview, fmt === "16x9" ? 768 : 270);
    built[fmt][name_] = { png: pngPath, preview };
    console.log(`${fmt}/${name_}.svg -> png`);
  }
}

// Monogram: the invitation's "N & M" ornament (Hero.astro), with and without hairlines.
const logoDir = join(repo, "video/_marca/logotipo");
mkdirSync(logoDir, { recursive: true });
const hairlines = (W, H, lineW) => [
  `<rect x="0" y="${H / 2 - 1}" width="${lineW}" height="2" fill="${C.accent}" fill-opacity="0.6"/>`,
  `<rect x="${W - lineW}" y="${H / 2 - 1}" width="${lineW}" height="2" fill="${C.accent}" fill-opacity="0.6"/>`,
  text(W / 2, H / 2 + 68, "N & M", { style: "italic", weight: 400, size: 200, tracking: 20, fill: C.accent, anchor: "middle" }),
];
for (const [name_, W, H, body] of [
  ["monograma", 1200, 320, [text(600, 228, "N & M", { style: "italic", weight: 400, size: 200, tracking: 20, fill: C.accent, anchor: "middle" })]],
  ["monograma-con-lineas", 1920, 320, hairlines(1920, 320, 500)],
]) {
  const svgPath = join(logoDir, `${name_}.svg`);
  writeFileSync(svgPath, svg(W, H, body));
  render(svgPath, join(logoDir, `${name_}.png`), W);
  console.log(`logotipo/${name_}.svg -> png`);
}

// Review artboard with the real renders over simulated footage.
const fx = "linear-gradient(180deg,#D8C8A8 0%,#9FA37E 50%,#4A5238 100%)";
const shot = (fmt, name_, w, h, title, time) =>
  `<figure><div class="shot" style="width:${w}px;height:${h}px"><img src="${dataUri(built[fmt][name_].preview)}" width="${w}" height="${h}" alt="${title}"></div><figcaption><b>${title}</b><span>${time}</span></figcaption></figure>`;
const chapterShots = (fmt, w, h) => CHAPTERS.slice(1).map(([n, t]) => shot(fmt, `capitulo-${n}-${t.toLowerCase()}`, w, h, `Capítulo ${n} · ${t[0]}${t.slice(1).toLowerCase()}`, "3 s")).join("");
const names = (fmt, w, h) => shot(fmt, "nombres-ejemplo", w, h, "Nombres (tarjeta + ejemplo)", "4 s");

// The artboard's CSS variables come from the same palette map as the SVG pieces.
const paletteVars = Object.entries(C).map(([k, v]) => `--${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}:${v}`).join(";");
const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>04 · Piezas finales — Marcas de registro</title>
<style>
:root{${paletteVars};--display:'Cormorant Garamond',Georgia,Cambria,'Times New Roman',serif;--body:'Jost','Futura','Avenir Next','Century Gothic','Trebuchet MS',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
*{box-sizing:border-box}
body{margin:0;background:#fff;color:var(--ink);font-family:var(--body);font-size:13px;line-height:1.5}
.board{width:1440px;padding:48px 56px 56px}
.kicker{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);margin:0 0 10px}
h1{font-family:var(--display);font-weight:300;text-transform:uppercase;letter-spacing:.08em;font-size:38px;line-height:1.1;margin:0 0 8px}
.note{color:var(--ink-soft);margin:0 0 28px;max-width:1100px}
h2{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--ink-soft);font-weight:400;margin:0 0 12px}
.row{display:flex;gap:40px;margin-bottom:28px;align-items:flex-start}
figure{margin:0}
.shot{position:relative;overflow:hidden;background:radial-gradient(60% 50% at 50% 15%,rgba(255,244,214,.7) 0,transparent 70%),${fx}}
.shot img{display:block;position:relative}
figcaption{display:flex;justify-content:space-between;gap:12px;margin-top:8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-soft)}
figcaption b{font-weight:500;color:var(--ink)}
.panel{flex:1;min-width:300px}
.panel h3{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);font-weight:400;margin:0 0 10px}
.panel ul{margin:0;padding-left:16px}
.panel li{margin-bottom:6px}
.panel ul + h3{margin-top:16px}
code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px}
</style>
</head>
<body>
<main class="board">
<header>
<p class="kicker">Piezas finales · dirección 03 · render real con Cormorant Garamond y Jost</p>
<h1>Marcas de registro — piezas</h1>
<p class="note">PNG con transparencia listos para poner en la línea de tiempo encima del metraje (la ventana deja ver la imagen) y SVG editable para cambiar cualquier dato. En vertical, todo el texto queda dentro de la zona segura de Reels, TikTok y Shorts. La apertura no lleva numeral: los numerales son de los capítulos.</p>
</header>
<h2>16:9 · 1920×1080</h2>
<div class="row">
${shot("16x9", "apertura", 302, 170, "Apertura", "4 s")}
${shot("16x9", "capitulo-I-ceremonia", 302, 170, "Capítulo I · Ceremonia", "3 s")}
${names("16x9", 302, 170)}
${shot("16x9", "cierre", 302, 170, "Cierre", "6 s")}
</div>
<h2>9:16 · 1080×1920 · zona segura respetada</h2>
<div class="row">
${shot("9x16", "apertura", 170, 302, "Apertura", "4 s")}
${shot("9x16", "capitulo-I-ceremonia", 170, 302, "Capítulo I", "3 s")}
${names("9x16", 170, 302)}
${shot("9x16", "cierre", 170, 302, "Cierre", "6 s")}
<div class="panel">
<h3>Archivos</h3>
<ul>
<li><code>video/_marca/piezas/16x9/</code> y <code>9x16/</code>: un <code>.svg</code> (fuente) y un <code>.png</code> (render) por pieza.</li>
<li>Capítulos I, II y III en ambos formatos; <code>nombres-tarjeta</code> sin nombre, <code>nombres-ejemplo</code> con uno de muestra y <code>marco</code>, el marco solo para el metraje de cada capítulo.</li>
<li>Regenerar todo: <code>node video/_marca/piezas/build.mjs</code>; proyecto inicial de Kdenlive: <code>node video/_marca/piezas/timeline-kdenlive.mjs video/proyectos/&lt;nombre&gt; 9x16</code>.</li>
</ul>
<h3>Cómo se usa en Resolve</h3>
<ul>
<li>PNG en la pista de vídeo 2, encima del metraje; la ventana transparente enmarca la imagen.</li>
<li>El nombre va en un Text+ encima de la tarjeta: Cormorant Garamond Italic, 54 px (16:9) o 48 px (9:16), color <code>#2B211C</code>.</li>
<li>Las marcas se dibujan en 1000 ms y colapsan para cambiar de capítulo; el marco entra subiendo 14 px.</li>
</ul>
</div>
</div>
<h2>Capítulos II y III</h2>
<div class="row" style="margin-bottom:0">
${chapterShots("16x9", 226, 127)}
${chapterShots("9x16", 95, 169)}
</div>
</main>
</body>
</html>
`;
writeFileSync(join(repo, "design/marca-video/04-piezas-finales.html"), html);
console.log("design/marca-video/04-piezas-finales.html");
