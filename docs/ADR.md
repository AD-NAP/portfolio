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

## 0004: A perf lab for the MacBook, with each fix behind a flag

**Context.** On a PC with its own graphics card the page is smooth. On a MacBook (a 2x screen, a graphics chip shared with the processor) it drops frames. The dial started on high on every Mac (Safari gives no memory figure, and Macs have many cores), only the hero ring timed frames, and the hero drew eighteen live blurred shadows, a noise filter and a colour filter over the whole frame, with canvases at up to 2x.

**Decision.**
- Five fixes, each behind a URL flag on the same build (`?fix=1` to `5`, combinations, `?fix=all`), with a frame meter (`?hud`) and a lab page (`public/lab.html`) that explains them and links to each. With no flag the page is unchanged (parity at 0.00%).
  1. The starting level also reads the GPU's name and the screen's pixel count: a shared GPU on a big 2x screen starts on medium (low past 8 million pixels, or with software drawing).
  2. On 2x screens no canvas renders above 1.5x, and the planet follows the dial.
  3. The strips' and tails' blurred shadows are drawn once as pictures, the sun's glow once as a sprite, and the grain is a tile at every level. The colour punch stays a live filter: baked into the colours (`?bakepunch`) it shifts the night sky, because the filter clamps dark colours.
  4. One frame watcher for every scene, and canvas loops that stop asking for frames while they have nothing to draw.
  5. The chart's stars draw only when they change; below high, the 3D draws at most 30 times a second.
- Measured with SwiftShader (software drawing) standing in for a weak GPU, at 1440 x 900 and 2x, and on the real GPU for reference (`tools/parity/mac-perf.cjs`).

**Consequences.**
- The owner can compare the fixes on the Mac itself before any of them ships. The flags and the lab are for that comparison; the chosen fixes then move into the dial without flags, and the rest go.
- None of the fixes changes the design. Fix 3 changes a few pixels (within the parity limit); fixes 1, 2 and 5 change canvas sharpness or frame rate, on lower levels or on 2x screens.
- Update (07-12-2026): the first Mac test still dropped to near 0 fps while the windows lit up, and below 30 while the strips slid to About. The skyline was nine live SVG copies, one per strip, with a blur filter on every lit window. Fix 6 draws each strip's slice of the skyline into a canvas, blurs each window's glow once, and redraws only when a step of lights changes (`src/perf/skyCanvas.ts`); it turns on fix 3 too. GPU layers for the moving strips were measured on top and gained nothing, so they were left out. After the Mac test, all six fixes are on by default; `?fix=none` shows the page as it was, and `?fix=` can still pick some of them. Folding them into the dial without flags, and removing the old paths, is still to do.
