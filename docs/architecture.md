# Architecture

High-level view only. Choices that are hard to reverse are recorded in [decisions/](decisions/).

## Goal

A portfolio a recruiter can read in under a minute, with enough personality to be remembered, and a visible history of how it improved.

## The site

One page, three files, no build step:

| File | Job |
|---|---|
| `index.html` | All content and structure: the bar, the opening (the card `#card` lying over About), then Experience, Projects, Lessons learned, Skills and Education, Contact, and the title block footer with its "Next sheet" row, then `#table-view`, where Singapore on Paper opens. The riddle, its Bonus and the fun side were retired in v1.6.0 ([decisions/0006-retire-the-fun-side.md](decisions/0006-retire-the-fun-side.md)). |
| `assets/styles.css` | Layout, both themes, the type ramp, the card and the CSS variables the transition drives. Colours and font sizes come from tokens in `:root` and `[data-theme]`. |
| `assets/main.js` | Behaviour: the card-to-sheet transition (two states: wheel, touch, keys and the button; returning visitors, replay, keyboard), theme toggle, section highlight. |
| `assets/vendor/` | GSAP 3.15.0 (`gsap.min.js`, `ScrollTrigger.min.js`), self-hosted. Licences and sources in `.claude/skills/THIRD_PARTY.md`. |

Also in `assets/`: `favicon.svg` (a tiny card on the desk) and `og.png`, the 1200x630 link preview: a screenshot of the closed card in the light theme. Re-render it with Playwright if the card changes.

The resume download, `assets/Shafik-Adam-Resume.pdf`, is built from the vault master CV with `npm run -s resume` (`tools/build-resume.js`: drops the phone number, prints one A4 page with Playwright). Rebuild it whenever `vault/career/resume-master.md` changes.

`content/resume.md` is the only source of facts. Nothing appears on the site unless it is in that file first.

## Projects as engineering stories

Since v1.5.0. Each project `<article>` (ids `cumulus-coach` and `edge-energy-optimizer`, which the Highlights link to) holds a `<dl class="story">`: Problem, Result (the to-scale chart and one line) and Key decisions are always shown. A native `<details class="story__more">` ("Read the full story") folds Constraints, Architecture, Implementation and What went wrong. Result comes before Decisions on purpose, so the number is seen first. No JS: it works without GSAP and under reduced motion, and it opens instantly. The summary's plus is two CSS bars (`::before`, `::after`); the upright hides when open.

## The card opens into the sheet

Since v1.2.0, as two states since v1.2.1 ([decisions/0004-card-into-portfolio.md](decisions/0004-card-into-portfolio.md)).

- **Lift.** `@keyframes lift` on `.card-lift`: the card settles 18px onto the desk on load (0.7s). It is visible from the first frame. It is the only automatic motion.
- **Two states.** State 1 is the card; state 2 is the portfolio. With motion (`.has-card-motion`), the card stage is `position: fixed` over the page and About sits under it at the top of the document. One paused GSAP tween drives `p` from 0 to 1 over 1.5s (`sine.inOut`); opening calls `play()`, closing calls `reverse()`, so turning around mid-way just reverses. `render(p)` writes CSS variables on three elements only: the stage, About and the bar. Nothing is set on `:root`, so style recalculation stays local. While the card is closed or moving, `html.is-card-locked` stops the page scrolling (`scrollbar-gutter: stable` keeps the width steady when the lock lifts).
- **Triggers.** `ScrollTrigger.observe()` (the Observer built into ScrollTrigger; `type: "wheel,touch"`, `wheelSpeed: -1`, `tolerance: 10`): any downward wheel or swipe up opens; at scroll position 0, an upward wheel or swipe down closes, but not within 400ms of arriving at the top by scrolling, so the tail of a flick stops at About. Space, PageDown, ArrowDown and End open; PageUp, ArrowUp and Home at the top close. Keys typed into fields are left alone.
- **Timeline.** 0 to 0.16: the card's lines, dimensions and the links under it fade out. 0.05 to 0.6: `.card__paper` (no text on it) scales from the card's box to the viewport (`--paper-sx/sy`, `--paper-x/y`), and its shadow fades out. 0.1 to 0.64: the name moves to the bar's name slot (`--name-x/y/s`, transform-origin top-left), then swaps with `.bar__name` in the same frame. 0.44 to 0.7: the bar's links arrive from the right, each with its own `--d` delay. 0.58 to 0.86: About fades in. 0.6 to 0.8: the paper fades out, so the sheet's grid shows through. At 0.9 the stage hides.
- **Landing.** `measure()` (run on every ScrollTrigger refresh, after fonts load, and when the lift ends) works out the paper's scale and the name's offset from layout positions. It then puts the name at its landing spot, compares the two text boxes, and corrects the offset. It allows for the stage being scrolled away and for the card's lift still running.
- **Arrow and replay.** There is no open button: a decorative red arrow (`.intro__arrow`, CSS `bob` animation, faded by `--after-alpha`) says "scroll". "See my card again" scrolls to the top if needed, then plays back and focuses the card's name (`#card-name`, `tabindex="-1"`).
- **Every visit opens on the card** (since v1.2.2; before that, `card = seen` skipped it, and `main.js` now clears that old key). A visitor arriving on a `#link` starts in state 2: `finish()` jumps there through the tween itself (`tween.progress(1)`), so the tween keeps 0 as its start value and can still play back.
- **The theme icon.** The card's switch (`.card-theme`) and the bar's (`.theme-toggle`) share one SVG with a sun and a moon; CSS shows the one for the theme they switch to. `measure()` finds the offset from the card's icon to the bar's (the bar's button at rest, the card's lift taken out), and `render()` walks it with `--icon-x/--icon-y` on the name's ease; at p .64 the two swap, like the names. The bar's button arrives early (`--d` .12) so its frame is there first.
- **Keyboard.** If focus lands anywhere outside the card (except the skip link) while the card is still closed, `finish()` opens it at once, so a focused link is never hidden. The card's name (the page's `h1`) stays in the page, transparent, when the stage hides.
- **Fallback.** Without GSAP or with reduced motion, `.has-card-motion` is never set: no lock, the card is a plain first section, About follows, and the bar is always shown.
- **Theme.** Dark is the default for first-time visitors: the head script uses `dark` unless `localStorage.theme` holds a choice from the toggle.

## The sheet

- **Grid.** `body::before`, fixed: twelve hairline columns across the content width.
- **Type ramp.** Eight tokens (`--fs-label` to `--fs-name`). Every font size is one of them.
- **Charts.** Bars are drawn to scale with CSS custom properties (`--from`, `--to`). The result is solid red, baselines are hatched, and other ranges are outlined in ink.

## Phones

Below 900px the bar grows to two rows (name and theme button, then the links in a row that scrolls sideways and fades at the edge only when it overflows). Content pairs become one column. Below 600px the About link leaves the bar (the name links there), the card's dimension marks go, and the theme button shows only its icon.

## Singapore on Paper (the table)

Since v1.7.0 ([decisions/0007-the-table-behind-the-title-block.md](decisions/0007-the-table-behind-the-title-block.md)). The live paper table from the MRT video, opened from the title block.

| File | Job |
|---|---|
| `table/src/` | The table's source, copied from video-studio-code (`table/SOURCE.md`): `artifact/live/main.ts` (scene, clock, UI), `facts.ts`, `art-live.ts`, `live.src.html` (its markup and CSS), and the video modules under `remotion/`. `entry.ts` exposes `window.SgTable.mount(root)`. |
| `tools/build-table.mjs` | `npm run -s table`: checks every event's date against the clock, scopes the CSS under `#table-view`, puts the markup into the bundle, and writes the two built files. |
| `assets/table/table.js`, `table.css` | Built and committed (638 KB with three.js 0.187.0). Never edited by hand. |

- **Mount.** `mount(root)` inserts the markup once and builds the scene. `start()` and `stop()` run and halt the `requestAnimationFrame` loop; `ready` resolves after the first frame. A `ResizeObserver` on the canvas sizes it; Space only works with focus inside the table.
- **Layer.** `#table-view` is fixed over the page, laid out at full size but `visibility: hidden` until `.is-open`, so the table can draw unseen.
- **Loading.** An `IntersectionObserver` on the title block adds `<link rel=prefetch>` for both files (desktop, no Data Saver, no reduced motion). `pointerenter` or `focus` on "Open the table" runs them when idle (`warmTable()`): mount, draw one frame, stop.
- **Open.** `openTable()` pushes `#table`, locks the page (`html.is-table-open`), makes everything else `inert`, grows `.table-grow` from the title block's box to the viewport (Web Animations, 0.9s), starts the table, and shows the layer when the grow ends. The layer is the same ground colour, with a static "Cutting the paper…" (`.table-wait`) until the table's own markup and loading screen arrive. Focus goes to "Back to the portfolio" once it exists. Under reduced motion, or arriving on `#table`, the layer shows at once. Only once the page is fully covered does `html.is-table-covered` drop the scrollbar gutter, so the page never visibly reflows. Every step of an open checks `openSeq`, so a close mid-grow (Esc or Back) cancels it: the same panel plays back with `anim.reverse()`.
- **Close.** Esc and "Back to the portfolio" go through history (`history.back()` if this visit pushed `#table`), so Back, the button and Esc share one path (`popstate` → `closeTable()`). The layer fades, the panel shrinks back into the title block if it is on screen, the table stops, focus returns to the button. Animations are raced against a timer, so a background tab never leaves the page locked.
- **Scroll trigger.** The page must have rested at the bottom for 400ms, and the wheel event must start a fresh move (250ms since the last one). Keys (PageDown, ArrowDown, End, Space) the same. Not on phones. The card's own wheel and key handling ignore everything while the table is open.

## Hosting

GitHub Pages serves `main` at https://ad-nap.github.io/portfolio/. `_config.yml` keeps project files (docs, backlog, reviews, tooling) out of the published site, so only `index.html` and `assets/` are public pages.

## Quality gate

```
edit site file ──► npm run -s check ──► pass ──► done
                        │
                        └── fail ──► fix ──► re-check
```

- `.claude/skills/design-review/` holds the checker (`scripts/check.js`) and the review steps. The checker also runs with every project story unfolded, tests the stories, and tests the card (first screen, bar hidden then shown, the button and one wheel step both paced at about 1.5s, the name landing within 1px, closing at the top, normal scrolling once open, returning visitors, replay, keyboard focus) and the dark default. It seeds each page's saved theme from its colour scheme so the light runs stay light.
- A Stop hook (`.claude/hooks/design-check-on-stop.js`) runs the checker when a Claude Code turn ends with changed site files.
- `.claude/agents/recruiter-critic.md` reviews the site as a hiring manager. Reports land in `reviews/`.

## Versions

One repo. Each version is an annotated tag on `main` plus a GitHub Release with notes. See [decisions/0001-one-repo-tagged-releases.md](decisions/0001-one-repo-tagged-releases.md).
