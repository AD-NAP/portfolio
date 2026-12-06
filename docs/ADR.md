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

## 0003: Experience draws on a trigger, not a scrub

**Context.** The chart drew in over 2.6 screens of scroll: each constellation's stars, lines and names, then the red course, tied to the scroll position. Readers had to keep scrolling to see it, and scrolling back up undrew it.

**Decision.**
- Once About has lifted off, the next scroll step (a little past the lift, 1.02 screens) plays the whole drawing on its own clock, 3.5 s, with the same staggering and easings as before.
- It plays once per page load and stays drawn, whichever way the page scrolls. With reduced motion, or when the page arrives past that point in a jump (a reload or a link), the chart is complete at once.
- The pinned track loses the 2.6 screens of scrub and keeps a short hold (to 1.5 screens) before the fold into Projects. The fold only starts on a complete chart: scrolled into mid-play, it finishes the drawing first.
- Tests hold the drawing at a point with `window.__expT`; the parity shots "chart-mid" and "chart" use it (0.5 and 1), so their baselines did not change.

**Consequences.**
- Experience takes about 1.5 screens of scroll instead of 4, and the 3D stars follow the SVG as before (they read the same opacity and scale).
- A reader who keeps scrolling through the hold sees the drawing finish at once when the fold starts.
