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

## 0005: Contact is a postcard the maps' road runs to

**Context.** Contact was the last placeholder (Lessons learned and Skills were dropped: empty, and covered by About's stack, the maps' stacks and the Experience chart). Four transitions were tried as demos (`vault/ideas/contact-concepts/`); the owner chose the road running on to a postcard (01), with a sunrise behind it and a lighthouse stamp.

**Decision.**
- The red road picks up where the visitor left it: at sheet 03's X, at the foot of an open sheet 01 or 02, or out of folded sheet 03's right edge when no map is open. Projects says which sheet is open once the row has settled (`data-map-open`), so the road is never measured mid-unfold.
- One scroll step plays it on its own clock, like the Experience chart (ADR 0003): the road starts drawing on the first frame, the page glides one screen, the road loops once and lands on the stamp, then the card, the postmark, the sunrise, the message (written in line by line with a soft-edged mask) and the links. One step up glides back and takes the road away; the next play measures it again.
- The road is laid out live in px, from the start point and a fixed landing mark on the card, with the loop placed from the landing in frame units, so it lands on the stamp at any window size. Its SVG is sized to its own box, and it grows by its dash array: no full-screen mask.
- Per frame only transforms, opacity and the dash array change (the sun and its glow move by transform; the dawn sky is a second gradient faded in). No live filters, after the Mac work (ADR 0004).
- Landing on Contact any other way, and reduced motion, show it complete with no road.

**Consequences.**
- Contact has no scroll technique of its own beyond the glide; the page ends on it.
- The links have no addresses yet, like About's.
- Checked by `tools/parity/contact-check.cjs` (real wheel steps, four starts, three window sizes), a parity shot, and a `contact` scene in `mac-perf.cjs`. Not yet tried on the Mac.

## 0006: One step per move, over the same scroll track
Date: 07-12-2026. Status: accepted.

**Context.** An outside review counted about 50 mouse-wheel notches from the hero to Contact. Only four moves were timed; the sunset (16 notches), About lifting into Experience (about 9), the fold (about 14) and a 60vh Projects hold (4 dead notches) were scrubbed. Separately, a fast trackpad flick into Contact ran past the start and the glide pulled the page back up.

**Decision.** A page-wide step controller (`src/scroll/steps.ts`). Sections register rest stops: the top, the night skyline, About, About lifted off, the drawn chart (1.45 screens into Experience, in the fold's hold), Projects at rest, and Contact. One wheel gesture or one key (arrows, Page Up/Down, Space) glides to the next stop on its own clock. Two stretches stay scrubbed, because they are worth watching at the visitor's pace (a fully timed version played the lift too fast to follow): the sunset (gain 2 with a soft ease, about eight notches: at 3.2 it felt jittery) and About lifting off the chart (gain 1.4 with a softer ease, about seven notches: at 2.5 it felt jumpy with a mouse). About holds the same way while its intro plays (2.6 s): extra steps play it faster (3 to 5: 1.75x; 6 or more: 2.5x), then the lift starts. The chart rests 0.45 screens past the lift's end (in the fold's hold); nothing on screen changes between, so the page jumps across that stretch both ways instead of spending a notch on a still screen. A step down while the chart still draws (3.5 s) can't skip it: extra steps play the rest faster, in tiers so a stray notch or two changes nothing: up to 2 extra steps, 3.5 s; 3 to 5, 2 s in all; 6 or more, 1.4 s. Once drawn, the next step folds. In these zones each notch goes `gain` times as far, eased; reaching a zone's end ends the gesture there. Update (07-12-2026): the sunset is now timed too: one step from the top plays it and runs straight on into About (3.3 s, no pause at the night skyline; scrubbed, it felt jittery), and the fold's glide runs at an even pace (1.7 s), since the fold eases each of its own parts: eased as a whole, its second fold rushed by in under 0.2 s. The scenes are unchanged: they still read the scroll position, so the tracks (`SUNSET_SCROLL`, `EXP_LEN`, `FOLD_AT`, `FOLD_LEN`) stay as they are, and a jump, the scrollbar, a reload or touch still lands them right.
- The move starts on the wheel event and cancels it and the rest of its gesture, so a flick can't carry the page on. After a move, wheel input is ignored until it pauses for 180 ms, so a momentum tail can't start the next move.
- A glide never moves against the page (`Math.max`/`Math.min` with the live position).
- Contact owns its move (`arrive`, `leave`).
- Projects' hold is cut to 10vh. With reduced motion a step jumps.

**Consequences.** About 18 notches from the top to Contact (one more if the chart is still drawing), down from about 50. Touch still scrolls natively (the phone layout is separate work). The hero's own snap glide stays only for the scrollbar and touch. Checked by `tools/parity/steps-check.cjs`.

## 0007: Web fonts only as fallbacks, sized to the local ones
Date: 07-12-2026. Status: accepted.

**Context.** The design uses system fonts tuned on Windows: Impact, Georgia, Consolas, Segoe UI. A Mac has Impact and Georgia but not Consolas (every small spaced label: Menlo is about 10% wider, so labels drift); phones lack Impact, Android lacks Georgia.

**Decision.** Self-host three stand-ins from @fontsource (Latin subset, woff2, `font-display: swap`) in `src/styles/fonts.css`, named after their role and listed right after the local name in every stack, so a machine with the local font never downloads them and Windows looks exactly as designed:
- `Consolas Sub`: JetBrains Mono 400 and 700 at `size-adjust: 91.6%`, Consolas' 0.55em advance.
- `Impact Sub`: Anton at 92%, Impact's cap height. Anton is narrower, so headlines come out about 15% shorter, never longer, and the tight line-heights don't collide.
- `Georgia Sub`: Gelasio 400 normal and italic, metric-compatible with Georgia.
Segoe UI falls back to the system UI font (San Francisco on a Mac), which reads well.

The names avoid generic family words: the first version's `"Serif Sub"` came out of the minifier unquoted, and an unquoted name containing `serif` is invalid CSS, so every serif rule fell back to the body's sans in the build (not in dev).

**Consequences.** About 100 KB of fonts, loaded only where needed (Windows fetches the mono one for glyphs Consolas lacks, such as arrows). The ring's canvas redraws once a font finishes loading. Checked by renaming the local fonts in a test browser, so the stand-ins show.

## 0008: Reduced motion holds every scene still
Date: 07-12-2026. Status: accepted.

**Context.** The chart, the fold, the maps and Contact already honoured `prefers-reduced-motion`; the hero (the ring's spin, the windows' flicker, the snap glide), About's intro, the planet sticker and the chart's 3D stars did not.

**Decision.** With reduced motion nothing moves on its own; the visitor's scroll still sets the scene, and every step jumps (`scroll/steps.ts` already did; the zones don't scrub, they jump too). The ring is held as on the low quality level (no spin, clicks don't spin it, redrawn only when the scroll moves it). The windows don't flicker. About's intro is finished at once. The planet holds one pose and draws once (again on a resize, a theme change or a hovered link). The chart's stars don't breathe. The hero's snap glide is a jump.

**Consequences.** Checked by `tools/parity/reduced-motion-check.cjs`: two shots 1.2 s apart match at the hero, About, the chart and Contact.

## 0009: Phones get their own page, scrolled freely
Date: 10-12-2026. Status: accepted.

**Context.** Every desktop scene is drawn at 1440 x 900 and scaled to the window. On a phone (390 px wide) that shrank About, the chart, the maps and the postcard to about a quarter, and the steps only listen to the wheel and keys, so touch scrolled freely through scenes built for timed moves (About's column sat off screen).

**Decision.** Below 640 px wide the app renders a separate phone tree (`src/phone`), chosen on the first render so the desktop scenes never mount there. Same content, read from the desktop's data. Native scrolling, no steps, pins or hand-overs; each block plays once on arrival. From mockups (10-12-2026): the chart stays a chart, its roles stacked newest first; the maps are stacked and unfold in place; the postcard stands upright. The hero keeps the skyline, the red sun and the name, and drops the 3D ring and the paper strips.

**Consequences.** The desktop is unchanged (steps, Contact and reduced-motion checks pass). Two layouts to keep in step when content changes, but the content itself lives in one place. A phone turned sideways gets the desktop page, as before. The desktop page is its own lazy chunk too, so a phone never downloads it (three.js included).

Update (10-12-2026): the ring came back. It is a 2D canvas, not three.js, so it costs a phone little: `phone/ring.ts` draws it with half the desktop's slices, only while the hero is on screen. The ring carries the name, so the sun is plain and the hero's tag reads PORTFOLIO. VISION and RESULTS print the desktop's paintings in their letters, with the desktop's SVG colour filters baked into image copies (`img/*-ink*.webp`), because Safari's support for an SVG filter on clipped text is patchy. The mockups the layout came from are in `docs/mockups/`. The desktop's VISION and RESULTS use the same baked images, so its SVG colour filters are gone (`tools/ink/bake.py` holds their numbers).
