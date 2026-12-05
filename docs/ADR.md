# Decisions

## 0001: Host the prototype as a copy of the vault folder

The prototype is still designed in `vault/ideas/portfolio-hero/`. This repo holds a synced copy so it can be viewed on GitHub Pages. It is separate from `AD-NAP/portfolio` (the live site) until the redesign replaces it.

Superseded by 0002: the page is now built in this repo. The vault folder stays as a sketchpad for new ideas.

## 0002: Port the prototype to Vite + React + GSAP, one section at a time, checked by parity shots

**Context.** The prototype was one 1,400-line HTML file: sections built from template strings, scripts sharing state through `window`, and canvas and WebGL loops that never stopped. It was getting hard to change without breaking something else, and it had to become a real site (Projects and the other sections, mobile later).

**Decision.**
- Vite + React + TypeScript, with GSAP ScrollTrigger as the scroll source.
- Ported in steps: the whole page as one legacy block first, then the theme switch, Experience, About and the hero. Each step had to keep 24 Playwright screenshots (six scroll states, light and dark, two window sizes) at 0.00% difference from the vanilla page.
- Canvas, WebGL and scroll code stay imperative, as islands with `init -> dispose`, started and stopped by effects. React owns the markup.
- The hero frame stays pinned by CSS `position: sticky`, not GSAP's pin: Experience overlaps it by one screen.
- The whole app runs in `StrictMode`.

**Consequences.**
- Every section can be changed or removed on its own, and StrictMode catches a missing cleanup in development.
- The bundle is about 940 kB (270 kB gzipped), mostly three.js, then GSAP. Splitting it is for later.
- The vanilla copies (`site/`, `reference/`, `sync.sh`) are gone. They are in git history before this decision's last commit, and the parity baseline stays in `tools/parity/baseline/`.
