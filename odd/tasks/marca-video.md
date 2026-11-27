# Feature: brand design system for the wedding video (marca-video)

Branch `feat/marca-video` · Delivery: `ask-on-risk` · Checks: structural (files present, artboards open in the Gentle Design canvas, no media tracked by git)

## Specs

- S1 — Workspace. "configura mi carpeta de proyectos de edición de vídeo" → `video/` inside this repo: `_marca/`, `proyectos/_plantilla/{01-footage,02-audio,03-proyecto,04-exports}`; footage, audio and exports never enter git.
- S2 — Brand system. "crear mi sistema de diseño de marca" → the invitation's identity (tokens in `src/styles/global.css`, rules in `INDEX_UI.md`) carried to video: `design/system.md`, `design/system.html`, directions and pieces under `design/marca-video/`, editor-facing docs in `video/_marca/`.
- S3 — Interaction. "hazlo interactivo para que yo haga clic en las opciones en su lugar" → every human decision is a clickable choice (question options or the design canvas), never a free-text question.
- S4 — Scope. "todo debe guardarse para este proyecto" → nothing is written outside `boda-nelson-mayra` (no `~/skills`, no `~/Vídeos`, no sibling folder).
- S5 — Round 1 decisions (click, 2026-11-27): brand = the wedding's; structure = `design/` + `video/`; formats = 16:9 and 9:16; editor = DaVinci Resolve (installing it is a separate decision).

## Tasks

| ID | Specs | Route | Status | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S4, S5 | inline | done | `6ab6ab4` |
| T2 | S2, S5 | inline | done | `43bf31f` |
| T3 | S2, S3, S5 | inline | in_progress (artboards done, awaiting the user's pick) | `3ec329f` |
| T4 | S2, S3, S5 | inline | pending (needs the T3 pick) | — |
| T5 | S2, S5 | inline | pending (needs T4) | — |
| T6 | S2, S4 | inline | pending (needs T5) | — |

- T1 Workspace `video/`: `AGENTS.md`, `README.md`, `.gitignore`, `_marca/README.md`, `proyectos/_plantilla/`.
- T2 Design system sync: `design/system.md` + `design/system.html` from `src/styles/global.css` and `INDEX_UI.md`.
- T3 Three brand directions as artboards (16:9 + 9:16) in `design/marca-video/`, then the user's pick.
- T4 Final pieces of the chosen direction (apertura, capítulos, nombres, cierre) in both formats, exported as transparent PNG + SVG.
- T5 DaVinci Resolve deliverables: look LUT `.cube` from the palette, style guide, project template notes, export presets (1920×1080 and 1080×1920).
- T6 `video/_marca/` docs (paleta, tipografía, logotipo, piezas) and final README.

## Log

- L1 (2026-11-27) "Ahora configura mi carpeta de proyectos de edición de vídeo y ponme a trabajar para crear mi sistema de diseño de marca, y hazlo interactivo para que yo haga clic en las opciones en su lugar"
- L2 (2026-11-27) The first question round (it offered `~/Proyectos/edicion-video/` and `~/skills`) was cancelled. User: "todo debe gaurdarse para este proyecto" → everything inside this repo (S4).
- L3 (2026-11-27) Round 1 answered by click → S5.
- L5 (2026-11-27) T3: three artboards in `design/marca-video/` (01 editorial impreso, 02 cine rosewood, 03 marcas de registro), each with 16:9 and 9:16 frames. Visual check in a headless browser found and fixed: vertical titles crossing the platform safe area (01, 02) and the chapter line wrapping in 03. Canvas: http://127.0.0.1:39557/8JsYzSVZKSvpIxzEcrWe0eoCe91vdjwL/d/marca-video/ — awaiting the user's click.
- L4 (2026-11-27) Facts: wedding date 2026-11-21 (`Hero.astro` ICS `DTSTART:20261121T200000Z`), so the video is the recap film of the day. Reception venue "Estancia Bella Vista". No video editor installed (only `ffmpeg`). Cormorant Garamond and Jost are Google Fonts, not system fonts: artboards use fallback stacks and say so.
