# Architecture

Vite + React + TypeScript, deployed to GitHub Pages from `dist/` (`.github/workflows/pages.yml`).
The vanilla prototype is being moved over one section at a time; each step must keep the parity shots identical.

## Source
- `src/main.tsx`: mounts `<App />` and loads the legacy CSS.
- `src/App.tsx`: the page shell. Runs the legacy hero once, keeps what it hands over (About's frame, About's slots) and the two moments it reports (`landed`, `figureShown`) in state, and passes them down.
- `src/theme/`: `useTheme`, the theme state (`<html data-theme>`, `localStorage`, a `themechange` event for the 3D code).
- `src/components/ThemeToggle.tsx`: the light/dark switch.
- `src/about/`: No. 01 / About, fully ported.
  - `About.tsx`: fills the hero's empty slots with portals (nine bare sheets on the strip tails, the full sheet, the cards) and plays the intro while `landed`.
  - `AboutSheet.tsx`: the printed sheet. `full` adds the words, note, stack, plates and barcode. Each tear gets its own ids from `useId`.
  - `tear.ts`: the torn hole and the night behind it (seed 41).
  - `intro.ts`: the landing animations, `playIntro(cards, sheet) -> Animation[]`.
  - `kurz-planet.js`: the planet sticker, `startPlanet(canvas, links) -> dispose`.
  - `about.css`.
- `src/experience/`: No. 02 / Experience, fully ported.
  - `data.ts`: roles, stars and edges.
  - `Experience.tsx`, `Chart.tsx`: the markup as components.
  - `handover.ts`: the scroll animation and the About hand-over, `initExperience(section, about) -> dispose`.
  - `kurz-stars.js`: the 3D stars, `startStars(section, canvas) -> dispose`.
  - `kurz-kit.js`: the shared flat shader and helpers (three.js from npm).
  - `experience.css`.
- `src/legacy/`: what is not ported yet: the hero (skyline, sun, ring, strips) and its scroll, and the placeholder sections. No cleanup, so it runs once. `prototype.d.ts` types its seam with React.
- `src/lib/rng.ts`: the seeded random numbers shared by the hero and the tear.
- `public/img/`: the eye and Zeus fills, and the About figure cut-out (`thinker.webp`).

## Rules
- Pieces with real cleanup sit inside `<StrictMode>` (dev mounts them twice to prove it). The legacy script does not.
- Scroll-driven values never go through React state: the islands set styles directly.

## Tools
- `tools/parity/`: Playwright shots of six scroll states, light and dark, at two sizes, compared with `baseline/`.
  `npm run parity -- <url> <dir>`, then `py tools/parity/compare.py tools/parity/baseline <dir>`.
  `click-theme.cjs` and `click-theme-chart.cjs` check the theme switch.
  `about-check.cjs` checks what shots can't see in About: unique ids, the intro undo and replay, the beam hover.
- `reference/`: the trimmed vanilla page the baseline was taken from.
