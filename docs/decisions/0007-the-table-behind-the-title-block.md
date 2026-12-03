# 0007: Singapore on Paper, the table behind the title block

- Status: accepted
- Date: 2026-12-03
- Release: v1.7.0
- Builds on: [0004](0004-card-into-portfolio.md) (the card) and the lesson of [0006](0006-retire-the-fun-side.md) (the fun side).

## Context

"Singapore on Paper" is the live 3D table from Shafik's MRT video: a paper map of Singapore with a timeline from 1925 to 2040, where each video adds places and future video ideas stand as previews. He wanted it on the portfolio, where it can also send viewers to his videos.

The fun side was retired because its way in did not feel smooth: a zoom, then a page change to `back/`, a 6 MB load and a crossfade. It also felt like too much for a hidden feature.

## Decision

- **Not hidden, and never leaving the page.** The title block footer gets a "Next sheet" row: "Singapore on Paper" and "Open the table". The page now reads card, drawing sheet, table.
- **Opening:** a panel in the table's ground colour grows out of the title block (0.9s, transforms and opacity), then the table fades in on that same colour. Growing into a flat colour means nothing has to line up pixel for pixel.
- **Loading on intent:** the title block coming near, on a desktop, prefetches the files. Pointing at or focusing the button builds the table and draws one frame unseen. Nothing loads before that, and phones and Data Saver never prefetch.
- **Scroll trigger:** at the very bottom, a fresh downward wheel or key opens it, but only after resting there for 400ms. A flick that runs into the bottom never does (a trackpad keeps sending wheel events, so a 250ms gap marks a fresh move). Not on phones. Shafik approved this scroll motion with the plan.
- **`#table`** is the open table: links can point at it, Back closes it, and arriving on it opens the table at once.
- **Its own look.** The table keeps the video's look (Segoe UI, cream strips, navy stickers). Its CSS is scoped under `#table-view`.
- **Source in the portfolio** (`table/src/`, copied from video-studio-code, where `productions/` is git-ignored). `npm run -s table` builds `assets/table/table.js` (638 KB, three.js 0.187.0 bundled) and `table.css`, which are committed: the site keeps no build step.

## Consequences

- The checker runs Chromium with software WebGL again, and tests loading, the grow, the drawn table, Esc, Back, `#table`, the scroll trigger, reduced motion, phones and axe on the open table.
- The table is exempt from the drawing sheet's Design rules; Content, Accessibility and Git rules still apply. Its facts about Singapore come from the video's research files; facts about Shafik and his channel come from `content/resume.md`.
- Next, on their own branch: the camera and hover behaviour Shafik flagged in the prototype, and the MRT video's link once it is published.
