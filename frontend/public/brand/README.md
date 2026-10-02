Gomnitech Solutions logo exports (from `docs/brand/GSL Visual Identity Guidelines.pdf`).

Each comes as both `.svg` (vector, preferred) and `.png` (large raster export, ~16000px on the long edge —
use via `next/image` so it's served resized/optimized rather than at full size).

| File | Use |
| --- | --- |
| `mark-primary` | Square mark (interlocking G/S curves), primary blue `#253fda`. Used as the favicon (`frontend/src/app/icon.svg`). |
| `mark-secondary` | Square mark, secondary teal `#1fb6a6`. |
| `mark-white` | Square mark, white — for dark backgrounds. |
| `mark-black` | Square mark, black — monochrome use. |
| `logo-horizontal-primary` | Mark + "Gomnitech Solutions Ltd." wordmark, blue mark / black text. Default navbar and footer logo. |
| `logo-horizontal-white` | Horizontal logo, all white — for dark backgrounds. |
| `logo-horizontal-black` | Horizontal logo, all black — monochrome use. |

The horizontal SVGs render their wordmark as live `<text>` in `font-family: Groteska-Heavy, Groteska`, not
outlined paths. The Groteska font files themselves are still missing (see `frontend/public/fonts/`), so a
browser without that font installed falls back to its default font *inside the SVG* — this does not affect
the PNGs, which are pre-rasterized. Prefer the `.png` horizontal logos until the real font is self-hosted,
or re-export the SVGs with text converted to outlines.
