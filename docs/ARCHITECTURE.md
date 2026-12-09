# Architecture

Vite + React + TypeScript + GSAP, deployed to GitHub Pages from `dist/` (`.github/workflows/pages.yml`).
Ported from the vanilla prototype one section at a time; every step kept the parity shots identical (ADR 0002).

## Source
- `src/main.tsx`: loads the page CSS, then mounts `<App />` inside `<StrictMode>`.
- `src/App.tsx`: picks the page, each loaded lazily so neither downloads the other: on a phone-width window (640 px or less, `phone/usePhone.ts`, read on the first render) the phone page; otherwise `src/DesktopApp.tsx`, the desktop page in order: the shared SVG filters, Hero, Experience, Projects, Contact, the theme switch. It passes the hero's frame and the Projects section to Experience and the Projects section to Contact, and the quality level to the hero and Experience.
- `src/hero/`: the landing scene and the scroll down to About.
  - `Hero.tsx`: the strips, tails, whole sheet, cards and pinned labels. Owns `landed` and `figureShown`, and starts the three islands below.
  - `geometry.ts`: the scene's numbers and the strip cuts (seed 9).
  - `skyline.js`: the skyline as one generated SVG string (seeds 51 and 52), inserted with `dangerouslySetInnerHTML`.
  - `fit.ts`: cover scaling, `fitHero(frame, hero, pins) -> dispose`.
  - `ring.js`: the sun and the 3D ring on a canvas, `startRing(canvas, { cuts, state, onSlow }) -> dispose`. The band itself (name, ticks, small text, dot) is drawn flat by `ringTexture.js`, shared with the phone's ring. It rests once the strips have slid away. On low, its spin stops once the sunset scroll starts, and it only redraws when the scroll moves it.
  - `scroll.ts`: the sunset, the split and the landing, driven by GSAP ScrollTrigger, plus the snap glide. `initHeroScroll(hero12, pins, state, hooks) -> dispose`.
  - `hero.css`.
- `src/about/`: No. 01 / About, rendered by the hero into its strip tails and on top.
  - `About.tsx`: the cards (the person in the tear, moved left with the words), the ink filters, and `useIntro(landed)`, which plays the intro and returns the two refs it needs.
  - `AboutSheet.tsx`: the printed sheet. `full` adds the words (grouped in `.centre`, which the intro moves left) and the column: the note, written out line by line, the stack, the links and the button for Claude's take. Each tear gets its own ids from `useId`.
  - `tear.ts`: the torn hole and the night behind it (seed 41).
  - `intro.ts`: the landing animations, `playIntro(cards, sheet) -> Animation[]`.
  - `about.css`.
- `src/experience/`: No. 02 / Experience.
  - `data.ts`: roles, stars and edges.
  - `Experience.tsx`, `Chart.tsx`: the markup as components.
  - `handover.ts`: the About hand-over (scrolled) and the drawing (played), `initExperience(section, about) -> { dispose, complete, finish }`. A scroll step past the lift (1.02 screens) plays the stars, lines, names and red course on their own clock (3.5 s, ADR 0003). It plays once per page load and stays drawn (scrolled back up into the lift, it fades with the key, 3D stars included, and comes back with it); with reduced motion, or when the page jumps there (a reload or a link), it is complete at once. `window.__expT` holds it at a point for tests.
  - `kurz-stars.js`: the 3D stars, `startStars(section, canvas) -> { dispose, pause, snapshot }`. `snapshot` draws and hands over the WebGL canvas in the same task, so it can be copied.
  - `fold.ts`: the fold into Projects at the end of the pinned track (1.5 to 3.1 screens), `initFold(section, projects, stars, chart) -> dispose`. Scrolled into while the drawing still plays, it finishes the drawing first. The chart folds in thirds on one fixed layer of copies (the stars as 2D snapshots); the back of the middle third is a copy of the real cover of the sheet opened last (`data-last-map` on Projects, set by `sheets.ts`; sheet 01 until one is), and the strip lands on that sheet while the other two drop in. Going back up with a map open, it folds first (the Projects stop's `beforeUp` in `trail.ts`), then the fold plays back from it. The strip shrinks evenly and turns onto that cover's measured place (read every frame), and the real sheet takes over in one frame. Projects is pulled up one screen under the track, so the whole row is on screen at the end; a link to `#projects` lands there. Sheets 02 and 03 wait (`data-wait`) and drop in once it lands. The copies are made in the hold before the fold (1.4 to 1.5 screens, once the drawing is complete), in idle slices, so the fold's first frame only redoes the stars and the sparkles. Things it hides or shows mid-scroll change opacity, never `visibility` or `pointer-events`, which are inherited and would restyle a whole map or chart in one frame. Scrolling back into the fold folds an open sheet (a `foldback` event). None with reduced motion.
  - `kurz-kit.js`: the shared flat shader and helpers (three.js from npm).
  - `experience.css`.
- `src/projects/`: No. 03 / Projects (concept 03b): a pinned screen (a short hold, like Experience's stage). Its paper and a faint graticule run to the screen's edges; the content sits in Experience's centred 1440 x 900 frame, so its corner marks, label and heading line up with the sections above. Three project maps, each a sheet folded in three, side by side. A click unfolds a sheet as large as the frame allows (50 units of margin), over the heading; the heading, the line, the plate and the haiku fade out, and the other two sheets tuck in behind its right edge, turned 45 degrees, their titles peeping out to click (the open sheet leaves them 230 units, which a screen wider than the frame counts toward). Panel III's bottom right carries the repo link and a "Next map" button (the last goes back to map 01). Sheet 01's cover is where the Experience fold lands (`data-cover`).
  - `data.ts`: the projects (cover text, problem, diagram, result, link) and the join labels.
  - `Projects.tsx`: the heading, plate, note and the sheets as components. Holds which sheet is open, as the row island reports it; Esc, a click outside and the covers go to the island.
  - `map.ts`: the hand-drawn map as SVG strings (seed 4711, the prototype's generator), drawn once as one land with the three sheets one above the other, so each sheet continues into the next at its edges (an easter egg; the "continued on sheet 0N" labels are the only hint). Each panel shows its own window onto it.
  - `sheets.ts`: the row, `initRow(section, onOpen) -> { toggle, reset, dispose }`. It sets the frame's scale (the same as Experience's) and lays out the slots, the open sheet (as large as fits beside the peeking sheets) and where those two peep out. The unfolding is time-based (1.25 s open, 0.9 s fold, instant with reduced motion). Clicks are queued, so the open sheet folds back before the next opens.
  - `projects.css`: scoped under `.projSec`, with Experience's paper and ink.
- `src/styles/fonts.css`: web fonts as fallbacks only (ADR 0007): `Consolas Sub`, `Impact Sub`, `Georgia Sub`, listed after Consolas, Impact and Georgia in every stack.
- `src/scroll/steps.ts`: the page's steps (ADR 0006). Sections register rest stops with `addStop({ order, lo, hi?, ms, via?, playing?, hurry?, arrive?, leave? }) -> remove`; one wheel gesture or key glides to the next one; `addZone({ lo, hi, gain, rest? })` keeps a stretch scrubbed, faster than the wheel (the sunset, About's lift). `stepping()` tells other scroll listeners to stand aside.
- `src/contact/`: Contact (No. 04). `Contact.tsx` (the postcard on a paper sea at dawn), `scene.ts` (the sea, the lighthouse stamp, the postmark, the far lighthouse, as SVG strings), `contact.css`, and `trail.ts`, the island: at the end of Projects one scroll step draws the red road from where the maps were left (sheet 03's X, an open sheet's foot, or folded sheet 03's right edge, read from `data-map-open` on the Projects section), glides one screen down while the road loops and lands on the stamp, then reveals the card, the sunrise, the handwritten message and the links. One step up glides back and takes the road away.
- `src/phone/`: the phone page (ADR 0009), a separate tree with the same content (it reads the desktop data: About's note and stack, Experience's roles, the projects, the postcard's message and stamp). Scrolled freely; each block plays once as it arrives (`useArrive` sets `data-on`, never a class, so React re-renders keep it).
  - `PhoneSite.tsx`: the hero (the real skyline, the sun and its spinning ring set as you scroll), About (VISION and RESULTS with their paintings in the letters, the person, then the column reads in; Claude's take opens in flow), Experience, Projects (the three maps stacked; a cover unfolds its sheet in place, one at a time), Contact (the postcard stood upright).
  - `Chart.tsx`: the constellations stacked newest first, each scaled to fit the width with its labels; labels that would leave the screen turn inward, a few are placed by hand (`PLACE`), and each has a paper halo.
  - `ring.ts`: the hero's sun and ring on one small canvas, `startPhoneRing(canvas) -> dispose`: the desktop ring's maths with half the slices and none of the strips or quality dial. It draws only while on screen, holds still with reduced motion, and a tap spins it faster.
  - `phone.css`: every rule under `.pz`, every class prefixed `pz`, so it never meets the desktop CSS.
- `src/components/`: `ThemeToggle` (with its CSS).
- `src/quality/`: the quality dial (high, medium, low) for the whole page. `quality.ts` picks the starting level from the device's memory and cores and has the frame watcher; `useQuality()` in App holds the level and steps it down (never up) when the hero's frames are slow. `?quality=high|medium|low` pins it. `MAX_PIXEL_RATIO` caps every canvas per level (1x, 1.5x, 2x). On low the paper grain is a pre-drawn tile (`hero/grain.ts`) instead of a live SVG filter.
  - `pageWatch.ts` (lab fix 4): one frame watcher for every scene (`busy()`), and naps for the canvas loops (`napper`, `wake`).
- `src/perf/`: the Mac perf lab (`public/lab.html`, ADR 0004). Five fixes, each behind `?fix=` (`flags.ts`; `?fix=1,2,5`, `?fix=all`); with no flag the page is unchanged. `?hud` shows the frame meter (`hud.ts`). Fix 3's baked shadows (`shadows.ts`) and its optional baked colour punch (`punch.ts`, `?bakepunch`), and the lab's CSS (`lab.css`, every rule behind a class a flag sets).
- `src/theme/useTheme.ts`: the theme state (`<html data-theme>`, `localStorage`, a `themechange` event for the canvas and 3D code).
- `src/styles/`: `page.css` (reset, type, the frame) and `defs.ts` (shared SVG filters).
- `src/lib/rng.ts`: the seeded random numbers.
- `public/img/`: the eye and Zeus fills printed inside VISION and RESULTS on both pages (`*-ink.webp`, `*-ink-dark.webp`: colours baked by `tools/ink/`), and the About figure cut-out (`panda.webp`: me in a panda mascot head), Claude's roast sticker (`claude-roast.webp`) and the Projects plate (`thinker-laptop.webp`).

## Rules
- Canvas, WebGL and scroll code live in imperative islands: `init(elements, options) -> dispose`, started and stopped by an effect. `dispose` undoes everything the island did outside its own elements.
- Work that doesn't change between frames is done once and kept (the hand-over's bend points), and canvases rest while nothing on them changes or shows.
- Scroll-driven values never go through React state: the islands set styles directly. Only moments that change what is rendered (`landed`, `figureShown`) are state.
- Everything runs inside `<StrictMode>`, so a missing cleanup shows up in development.
- Lighter work on weaker devices goes through the quality dial, not a separate version of the page. Every level keeps the same design. (The phone page is a separate layout for a narrow screen, not a lighter version: ADR 0009.)
- No GSAP pinning: the hero frame is pinned by `position: sticky`, and Experience overlaps it by one screen. Projects is pulled up under Experience's track by the fold.
- No scroll anchoring (`overflow-anchor: none` in `page.css`): the islands set the page's length after load, and anchoring would move a reloaded page.

## Tools
- `tools/ink/`: the two paintings as they came, and `bake.py`, which bakes their colour filters into the fills in `public/img/` (light and dark): `py tools/ink/bake.py tools/ink public/img`.
- `tools/parity/`: Playwright shots of six scroll states, light and dark, at two sizes, compared with `baseline/` (taken from the vanilla prototype, commit 943b19a).
  `npm run parity -- <url> <dir>`, then `py tools/parity/compare.py tools/parity/baseline <dir>`.
  - `click-theme.cjs` and `click-theme-chart.cjs` check the theme switch.
  - `about-check.cjs`: unique ids, the intro undo and replay, the beam hover.
  - `hero-check.cjs`: the ring click, the snap glide, and a reload parked on About.
  - `quality-check.cjs`: the ring rests on About, and the dial steps down when the CPU is slowed.
  - `handover-perf.cjs`: frame times through the About-to-Experience hand-over on a phone-sized page with the CPU slowed.
  - `fold-perf.cjs`: the same, through the fold from Experience into Projects.
  - All of them pin `?quality=high`, so a slow test browser doesn't turn the dial down.
  - The perf lab's tools (ADR 0004): `mac-perf.cjs` times five scenes on a 1440 x 900 page at 2x per `?fix=` variant (SwiftShader as a weak GPU, or the real GPU) and takes shots; `rest-check.cjs` counts what each loop draws per second where nothing moves; `watch-check.cjs` checks the dial steps down past the hero; `gpu-check.cjs` checks fix 1's starting level for named GPUs and screens.
