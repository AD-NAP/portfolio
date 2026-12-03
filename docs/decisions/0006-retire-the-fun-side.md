# 0006: Retire the fun side, the riddle and the Bonus

- Status: accepted
- Date: 2026-12-03
- Release: v1.6.0
- Supersedes: [0005](0005-the-fun-side.md). Also retires the riddle and the Bonus from [0004](0004-card-into-portfolio.md).

## Context

The fun side (`back/`, a Three.js room behind the riddle) shipped in v1.3.0 and grew through v1.4.0. Later experiments on `explore/fun-side` and `claude/v1.6-cyberpunk-room` tried other looks. Shafik decided to scrap the idea on 2026-12-03. Asked what the Bonus should hold without it, he chose to remove the riddle too.

## Decision

- **Removed from the site:** the riddle in Contact, the hidden Bonus and its bar link, the `ad-nap` flip, the room preview and the zoom, the prefetch, `back/`, `assets/vendor/three/` and `assets/fun-preview.webp`.
- **Kept as history:** git history and the two unmerged branches above hold all of it. Nothing on them was deleted.
- **Returning visitors:** `main.js` clears the old `bonus`, `centrefold` and `b1` keys from `localStorage`.

## Consequences

- Contact ends the page, followed by the title block. The page is only the card and the drawing sheet.
- No Three.js or WebGL anywhere. The checker no longer needs software WebGL and drops the riddle and fun-zone tests; its second pass still unfolds every project story.
- The facts written for the fun side stay in `content/resume.md` (they are still true), marked as no longer shown.
