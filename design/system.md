# Design system — Boda Nelson Montenegro & Mayra Palomino

Synced from `src/styles/global.css` and `INDEX_UI.md` on 2026-11-27. Only values found in those sources appear here.

The **wedding brand** is the landing set (what guests see on the invitation). The legacy warm/champagne set belongs to `/en-vivo` and the admin pages and is listed only so it is not mistaken for the brand.

## Colors — landing (the wedding brand)

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--color-paper` | `#F4EFE7` | Main ground (warm ivory) | `src/styles/global.css` |
| `--color-paper-alt` | `#EBE3D7` | Alternate section ground, footer, reserved notes | `src/styles/global.css` |
| `--color-card` | `#FBF8F3` | Raised surfaces (letter, venue, hotel, gift, dress-code cards) | `src/styles/global.css` |
| `--color-ink` | `#2B211C` | Primary text, dark banner and floating CTA ground (13.7:1 on paper) | `src/styles/global.css` |
| `--color-ink-soft` | `#6A5D54` | Secondary text and labels (5.0:1 on paper-alt, 5.5:1 on paper) | `src/styles/global.css` |
| `--color-accent` | `#8A4B3E` | Rosewood: numerals, rules, links, primary CTAs (5.8:1 on paper) | `src/styles/global.css` |
| `--color-accent-strong` | `#6E3A2F` | Hover and pressed state of accent surfaces | `src/styles/global.css` |
| `--color-accent-soft` | `#E3B9AC` | Accent on ink grounds only (banner link, floating CTA) | `src/styles/global.css` |
| `--color-line` | `#D8CEC1` | 1px hairlines: dividers, card and input borders | `src/styles/global.css` |

## Colors — legacy (`/en-vivo`, admin; not the landing brand)

| Token | Value | Source |
| --- | --- | --- |
| `--color-warm-bg` | `#FDFBF7` | `src/styles/global.css` |
| `--color-warm-surface` | `#F9F6F0` | `src/styles/global.css` |
| `--color-warm-card` | `#FFFFFF` | `src/styles/global.css` |
| `--color-espresso` | `#1C1917` | `src/styles/global.css` |
| `--color-muted-text` | `#6B6560` | `src/styles/global.css` |
| `--color-champagne` | `#C5A880` | `src/styles/global.css` |
| `--color-champagne-dark` | `#9A7B4F` | `src/styles/global.css` |
| `--color-border-warm` | `#E8E3DC` | `src/styles/global.css` |

## Typography

| Token | Value | Source |
| --- | --- | --- |
| `--font-display` | `'Cormorant Garamond', Georgia, Cambria, 'Times New Roman', Times, serif` | `src/styles/global.css` |
| `--font-body` | `'Jost', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` | `src/styles/global.css` |
| `--font-serif` (legacy) | `'Cormorant Garamond', Georgia, Cambria, 'Times New Roman', Times, serif` | `src/styles/global.css` |
| `--font-sans` (legacy) | `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` | `src/styles/global.css` |

Both faces load from Google Fonts in `src/layouts/Layout.astro`. Inside `.landing`, `--font-sans` is remapped to `--font-body` (Jost).

Scale and roles (`INDEX_UI.md`):

| Role | Family | Specs |
| --- | --- | --- |
| Hero wordmark | Cormorant Garamond | 3.5rem–6xl, uppercase, light, tracking 0.08em; surnames in Jost small caps |
| Section headings | Cormorant Garamond | 1.75rem–3xl, uppercase, light, tracking 0.12em (`SectionHeading`) |
| Card titles, names, pull quotes | Cormorant Garamond | xl–2xl, regular, italic for names and quotes |
| Section label | Jost | 11px, uppercase, tracking 0.3em, accent, prefixed by a roman numeral |
| Body and form inputs | Jost | 14px, leading relaxed, ink or ink-soft |
| Buttons | Jost | 12px, medium, uppercase, tracking 0.2em, flat rectangles, min height 44px |
| Codes (CBU, alias, hashtag) | system monospace | 12px |

## Spacing, radius, shadows

| Rule | Value | Source |
| --- | --- | --- |
| Vertical rhythm | sections `py-20 px-6` (80px block, 24px inline); grounds alternate paper and paper-alt | `INDEX_UI.md` |
| Dividers and borders | 1px `--color-line` hairlines replace shadows and glass | `INDEX_UI.md` |
| Corners | square; buttons are flat rectangles | `INDEX_UI.md` |
| `--frame-mark-size` | `14px` | `src/styles/global.css` |
| `--frame-mark-offset` | `10px` | `src/styles/global.css` |
| `--frame-mark-color` | `var(--color-accent)` | `src/styles/global.css` |
| `.arch-frame` radius (legacy helper) | `160px 160px 0 0` | `src/styles/global.css` |
| `.glass-card` shadow (legacy helper) | `0 4px 20px -2px rgba(28, 25, 23, 0.05)` | `src/styles/global.css` |
| `.paper-texture` (legacy helper) | radial dots `rgba(28, 25, 23, 0.04)` every 24px | `src/styles/global.css` |

## Motion

| Token / rule | Value | Source |
| --- | --- | --- |
| `--ease-editorial` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | `src/styles/global.css` |
| Hero entrance | `landing-rise` 900ms: opacity 0→1, rise 16px, staggered by `--delay` | `src/styles/global.css` |
| Frame marks draw-in | `landing-marks` 1000ms, scale 1.12→1, after 900ms | `src/styles/global.css` |
| Scroll reveal | fade + 14px rise, 800ms, once per element; 90ms stagger, capped at 4 steps | `src/styles/global.css`, `INDEX_UI.md` |
| Timeline rail | `scaleY` 0→1 from the top, 1400ms | `src/styles/global.css` |
| Reduced motion | every animation and transition disabled; content stays visible | `src/styles/global.css` |

Only `opacity` and `transform` animate (no layout shift). Hidden initial states exist only under `.landing.motion-ready`.

## Component rules

| Component | Rule | Source |
| --- | --- | --- |
| `.landing` ground | paper background, ink text, Jost body; rosewood selection (`color-mix` 25% accent); focus ring 2px accent, offset 3px | `src/styles/global.css` |
| `.frame-marks` | corner registration marks drawn with gradients around a photo; host is `position: relative` and must not clip overflow | `src/styles/global.css` |
| `SectionHeading` | roman-numeral label + tracked-caps display title + hairline + optional intro | `INDEX_UI.md` |
| Buttons | Jost 12px medium uppercase tracking 0.2em, flat rectangle, min height 44px | `INDEX_UI.md` |
| `.safe-bottom` | `padding-bottom: max(1rem, env(safe-area-inset-bottom))` | `src/styles/global.css` |
