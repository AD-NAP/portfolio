# Architecture

Vite + React + TypeScript, deployed to GitHub Pages from `dist/` (`.github/workflows/pages.yml`).
The vanilla prototype is being moved over one section at a time; each step must keep the parity shots identical.

## Source
- `src/main.tsx`: mounts `<App />` and loads the legacy CSS.
- `src/App.tsx`: the page shell. Runs the legacy script once and passes About's frame to Experience.
- `src/theme/`: `useTheme`, the theme state (`<html data-theme>`, `localStorage`, a `themechange` event for the 3D code).
- `src/components/ThemeToggle.tsx`: the light/dark switch.
- `src/experience/`: No. 02 / Experience, fully ported.
  - `data.ts`: roles, stars and edges.
  - `Experience.tsx`, `Chart.tsx`: the markup as components.
  - `handover.ts`: the scroll animation and the About hand-over, `initExperience(section, about) -> dispose`.
  - `kurz-stars.js`: the 3D stars, `startStars(section, canvas) -> dispose`.
  - `kurz-kit.js`: the shared flat shader and helpers (three.js from npm).
  - `experience.css`.
- `src/legacy/`: what is not ported yet (hero, About, the About planet, placeholder sections). No cleanup, so it runs once.
- `public/img/`: the eye and Zeus fills, and the About figure cut-out (`thinker.webp`).

## Rules
- Pieces with real cleanup sit inside `<StrictMode>` (dev mounts them twice to prove it). The legacy script does not.
- Scroll-driven values never go through React state: the islands set styles directly.

## Tools
- `tools/parity/`: Playwright shots of six scroll states, light and dark, at two sizes, compared with `baseline/`.
  `npm run parity -- <url> <dir>`, then `py tools/parity/compare.py tools/parity/baseline <dir>`.
  `click-theme.cjs` and `click-theme-chart.cjs` check the theme switch.
- `reference/`: the trimmed vanilla page the baseline was taken from.
