# Portfolio redesign (prototype)

A preview of the redesigned portfolio, published with GitHub Pages so it can be viewed away from the desk.

Live: https://ad-nap.github.io/portfolio-redesign/

It is a desktop-first prototype: hero (cut-paper skyline, red sun, name on a 3D ring), About, and Experience (a star chart). Mobile layout and web fonts come later.

The page is being ported from the vanilla prototype (designed in the vault at `vault/ideas/portfolio-hero/`) to Vite + React + GSAP, one section at a time. See `docs/ARCHITECTURE.md`.

## Run

```sh
npm ci
npm run dev     # http://localhost:5340/portfolio-redesign/
npm run build   # typecheck, then build to dist/
```

Pushing to `main` builds and deploys `dist/` through `.github/workflows/pages.yml`.
