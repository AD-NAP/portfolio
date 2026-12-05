# Architecture

- `site/hero-concepts.html`: the whole prototype page (HTML, CSS, scroll logic). `site/index.html` redirects to `?v=12`.
- `site/kurz-kit.js`: shared flat shader and helpers for the 3D pieces (three.js 0.187, in `site/vendor/`).
- `site/kurz-about.js`: the About planet with the lighthouse.
- `site/kurz-stars.js`: the Experience chart's 3D stars.
- `site/img/`: the eye and Zeus fills, and the About figure cut-out (`thinker.webp`).

No build step. Pages deploys `site/` as is.
