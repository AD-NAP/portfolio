# Portfolio redesign (prototype)

A preview of the redesigned portfolio, published with GitHub Pages so it can be viewed away from the desk.

Live: https://ad-nap.github.io/portfolio-redesign/

It is a desktop-first prototype: hero (cut-paper skyline, red sun, name on a 3D ring), About, and Experience (a star chart). Mobile layout and web fonts come later, with the move to Vite + React + GSAP.

## Where the source lives

The prototype is designed in the Obsidian vault at `vault/ideas/portfolio-hero/`. This repo only hosts a copy. To publish changes:

```sh
sh sync.sh
git add -A && git commit -m "feat: sync prototype" && git push
```

`site/` is served by GitHub Pages through `.github/workflows/pages.yml`.
