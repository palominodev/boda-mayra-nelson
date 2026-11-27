# video/ — wedding video workspace

Post-wedding film of Nelson & Mayra (2026-11-21). Everything for editing lives here and stays inside this repository.

## Brand source of truth

- Tokens and rules: `design/system.md` (synced from `src/styles/global.css` and `INDEX_UI.md`).
- Video directions and pieces: `design/marca-video/` (Gentle Design canvas, `design/<slug>/`).
- Editor-facing docs: `video/_marca/` (paleta, tipografía, logotipo, piezas) and `video/_marca/editor.md`, which reconciles the editor choice.

Use the landing tokens (`--color-paper` … `--color-line`, `--font-display`, `--font-body`). The legacy `--color-warm-*` / champagne set belongs to `/en-vivo` and the admin pages and is not the wedding brand.

## Layout

- `proyectos/_plantilla/` is the empty project skeleton. New project: `cp -r video/proyectos/_plantilla video/proyectos/<nombre>`.
- `proyectos/<nombre>/01-footage/` camera cards · `02-audio/` music, lavalier, room tone · `03-proyecto/` the editor project (`.kdenlive` here, `.drp` for Resolve) and graphics sources · `04-exports/` renders.
- `video/.gitignore` keeps footage, audio, exports and Resolve caches out of git. Never commit media; commit project files, graphics sources and docs.

## Rules

- Target formats: 16:9 (1920×1080) and 9:16 (1080×1920) with platform safe areas (see `design/marca-video/`).
- Editor: Kdenlive on this machine (its GPU cannot run DaVinci Resolve); Resolve stays for another machine with the `video/_marca/` kit. See `video/_marca/editor.md`. Nothing gets installed by an agent without an explicit request.
- Prefer SVG and PNG with alpha for titles so they drop onto the timeline; keep editable sources (HTML/SVG) next to the exports.
- Do not write outside this repository for this work.
