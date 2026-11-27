#!/usr/bin/env node
// Writes a starter Kdenlive project (MLT XML) with the brand pieces already on the timeline.
//
//   node video/_marca/piezas/timeline-kdenlive.mjs video/proyectos/<nombre> [9x16|16x9] [fps]
//
// fps is an integer ("30", "25") or an exact fraction ("30000/1001" for 29.97, "24000/1001" for 23.976).
//
// 28 s recap: apertura 4 s · capítulo I 3 s · metraje 3 s · capítulo II 3 s · metraje 3 s ·
// capítulo III 3 s · metraje 3 s · cierre 6 s.
// Track V1 holds the footage placeholders to replace (and carries the soft look LUT);
// track V2 holds the pieces. Run piezas/build.mjs and lut/build_luts.py first.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../../..");
const [projectArg, format = "9x16", fpsArg = "30"] = process.argv.slice(2);
if (!projectArg) {
  console.error("usage: node video/_marca/piezas/timeline-kdenlive.mjs video/proyectos/<nombre> [9x16|16x9] [fps]");
  process.exit(2);
}

// MLT profiles take an integer numerator and denominator; a decimal like 29.97 would be truncated.
const parseRate = (s) => {
  const m = /^(\d+)(?:\/(\d+))?$/.exec(s.trim());
  if (!m) throw new Error(`invalid fps "${s}": use an integer such as 30 or a fraction such as 30000/1001`);
  const num = Number(m[1]);
  const den = Number(m[2] || 1);
  if (num <= 0 || den <= 0) throw new Error(`invalid fps "${s}": numerator and denominator must be positive`);
  return { num, den };
};
const rate = parseRate(fpsArg);
const frames = (seconds) => Math.round((seconds * rate.num) / rate.den);

const projectDir = resolve(repo, projectArg);
const name = basename(projectDir);
const SIZE = { "9x16": [1080, 1920, "9", "16"], "16x9": [1920, 1080, "16", "9"] }[format];
if (!SIZE) {
  console.error(`unknown format ${format}; use 9x16 or 16x9`);
  process.exit(2);
}
const [width, height, dan, dad] = SIZE;
const piezasDir = join(repo, "video/_marca/piezas", format);
const lut = join(repo, "video/_marca/lut/papel-rosewood-suave.cube");
const outDir = join(projectDir, "03-proyecto");
const outFile = join(outDir, `${name}.kdenlive`);
// Paths relative to the project file: MLT resolves them against the XML's own directory.
const rel = (p) => relative(outDir, p);

const piece = (file) => {
  const png = join(piezasDir, `${file}.png`);
  if (!existsSync(png)) throw new Error(`missing ${png}: run node video/_marca/piezas/build.mjs`);
  return rel(png);
};
if (!existsSync(lut)) throw new Error(`missing ${lut}: run python3 video/_marca/lut/build_luts.py`);

// [piece, seconds, label shown in Kdenlive]
const PLAN = [
  ["apertura", 4, "Apertura"],
  ["capitulo-I-ceremonia", 3, "Capítulo I · Ceremonia"],
  ["marco", 3, "Metraje ceremonia (reemplazar el gris de V1)"],
  ["capitulo-II-cóctel", 3, "Capítulo II · Cóctel"],
  ["marco", 3, "Metraje cóctel (reemplazar el gris de V1)"],
  ["capitulo-III-fiesta", 3, "Capítulo III · Fiesta"],
  ["marco", 3, "Metraje fiesta (reemplazar el gris de V1)"],
  ["cierre", 6, "Cierre"],
];
// V1 runs continuously under V2. Each footage segment spans the plan entries listed beside it,
// so its boundaries are derived from the plan and always line up with the pieces on top.
const FOOTAGE = [
  [[0], "Metraje: apertura"],
  [[1, 2], "Metraje: ceremonia (bajo el capítulo I y su marco)"],
  [[3, 4], "Metraje: cóctel (bajo el capítulo II y su marco)"],
  [[5, 6], "Metraje: fiesta (bajo el capítulo III y su marco)"],
  [[7], "Foto de los novios (visible por la ventana del cierre)"],
];
const covered = FOOTAGE.flatMap(([idx]) => idx);
if (covered.length !== PLAN.length || new Set(covered).size !== PLAN.length) {
  throw new Error("the footage plan must cover every piece exactly once");
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const props = (o) => Object.entries(o).map(([k, v]) => `    <property name="${k}">${esc(String(v))}</property>`).join("\n");
let n = 0;
// Kdenlive links every timeline clip to the Project Bin through "kdenlive:id" and writes all of
// its clips (colour, image, video) as <chain> elements; a plain <producer> without that link is
// treated as unreferenced by the loader and removed.
const clip = (service, resource, length, label, extra = {}) => {
  const index = n++;
  const id = `chain${index}`;
  const body = props({ length, eof: "pause", resource, aspect_ratio: 1, mlt_service: service, mlt_image_format: "rgba", "kdenlive:id": index, "kdenlive:clipname": label, ...extra });
  return { id, length, xml: `  <chain id="${id}" out="${length - 1}">\n${body}\n  </chain>` };
};
const entries = (clips) => clips.map((c) => `    <entry producer="${c.id}" in="0" out="${c.length - 1}"/>`).join("\n");

const bin = [];
const v1 = FOOTAGE.map(([idx, label]) => {
  const c = clip("color", "#6A5D54", idx.reduce((sum, i) => sum + frames(PLAN[i][1]), 0), label);
  bin.push(c);
  return c;
});
const v2 = PLAN.map(([file, sec, label]) => {
  const c = clip("qimage", piece(file), frames(sec), `${label} · ${file}`, { ttl: 1 });
  bin.push(c);
  return c;
});
const total = v2.reduce((sum, c) => sum + c.length, 0);

const xml = `<?xml version="1.0" standalone="no"?>
<mlt LC_NUMERIC="C" version="7.42.0" title="Kdenlive project generated by timeline-kdenlive.mjs" producer="main_bin">
  <profile description="Boda Nelson &amp; Mayra ${format} ${rate.num}/${rate.den} fps" width="${width}" height="${height}" progressive="1" sample_aspect_num="1" sample_aspect_den="1" display_aspect_num="${dan}" display_aspect_den="${dad}" frame_rate_num="${rate.num}" frame_rate_den="${rate.den}" colorspace="709"/>
  <playlist id="main_bin">
    <property name="xml_retain">1</property>
${entries(bin)}
  </playlist>
  <producer id="black" in="0" out="${total - 1}">
${props({ length: total, eof: "pause", resource: 0, aspect_ratio: 1, mlt_service: "color", mlt_image_format: "rgba", "set.test_audio": 0 })}
  </producer>
  <playlist id="black_track">
    <entry producer="black" in="0" out="${total - 1}"/>
  </playlist>
${v1.map((c) => c.xml).join("\n")}
  <playlist id="playlist0">
${props({ "kdenlive:track_name": "V1 · Metraje (reemplazar los grises)" })}
${entries(v1)}
    <filter id="filter_lut" out="${total - 1}">
${props({ mlt_service: "avfilter.lut3d", "av.file": rel(lut), "av.interp": "tetrahedral", "kdenlive:clipname": "Look papel/rosewood suave" })}
    </filter>
  </playlist>
${v2.map((c) => c.xml).join("\n")}
  <playlist id="playlist1">
${props({ "kdenlive:track_name": "V2 · Piezas de marca" })}
${entries(v2)}
  </playlist>
  <tractor id="tractor0" title="Boda Nelson &amp; Mayra · ${name}" in="0" out="${total - 1}">
    <track producer="black_track"/>
    <track producer="playlist0"/>
    <track producer="playlist1"/>
    <transition id="transition0">
${props({ a_track: 0, b_track: 1, mlt_service: "mix", always_active: 1, sum: 1 })}
    </transition>
    <transition id="transition1">
${props({ a_track: 0, b_track: 1, version: "0.1", mlt_service: "frei0r.cairoblend", threads: 0, disable: 1 })}
    </transition>
    <transition id="transition2">
${props({ a_track: 0, b_track: 2, mlt_service: "mix", always_active: 1, sum: 1 })}
    </transition>
    <transition id="transition3">
${props({ a_track: 1, b_track: 2, version: "0.1", mlt_service: "frei0r.cairoblend", threads: 0 })}
    </transition>
  </tractor>
</mlt>
`;
mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, xml);
console.log(`${relative(repo, outFile)}: ${v2.length} pieces on V2, ${v1.length} placeholders on V1, ${total} frames (${(total * rate.den / rate.num).toFixed(2)} s at ${rate.num}/${rate.den} fps)`);
