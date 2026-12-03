# Shafik Adam portfolio

Single-page portfolio. It opens on a business card that grows into a technical drawing sheet as you scroll: the name moves to the top bar, the links arrive, and the portfolio was inside the card all along. Plain HTML, CSS and JavaScript with no build step.

Live site: https://ad-nap.github.io/portfolio/

This repo is also a project in its own right: it shows how the site evolved. Every version is a tagged release, so the [Releases page](https://github.com/AD-NAP/portfolio/releases) reads as the changelog.

## Run it locally

Open `index.html` in a browser. Nothing to install for the site itself.

## Check a change

```bash
npm install
npm run -s check
```

After editing the table in `table/src/`, rebuild it with `npm run -s table`.

`npm install` brings in Playwright, axe-core, and three.js with esbuild for the table. The first time, also run `npx playwright install chromium` for the browser (not needed in Claude Code cloud sessions, which ship Chromium).

The checker serves the site, screenshots both themes at phone and desktop width, and fails on overflow, JS errors, axe violations, low contrast, small touch targets or broken reduced motion.

## Versions

| Version | Date | Summary |
|---|---|---|
| [v1.7.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.7.0) | 2026-12-03 | Singapore on Paper: the live paper table from the MRT video opens out of the title block, on the same page; `#table` links straight to it |
| [v1.6.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.6.0) | 2026-12-03 | The fun side retires: the riddle, the Bonus and the 3D room are gone, Contact ends the page, and no Three.js ships |
| [v1.5.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.5.0) | 2026-11-24 | Projects as engineering stories: Problem, Result and Key decisions up front, the full story (Constraints, Architecture, Implementation, What went wrong) one click away; phone charts line up with their axis |
| [v1.4.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.4.0) | 2026-11-19 | Standing in the room: first person with mouse look-around, a ceiling light, walking right up to each thing, a hidden UI with a Menu button, an EXIT door; the room prefetches once the card is open |
| [v1.3.2](https://github.com/AD-NAP/portfolio/releases/tag/v1.3.2) | 2026-11-19 | The fun zone loads in the background once the riddle is solved, its textures are 7× lighter, and the zoom hands over to the live room without a gap |
| [v1.3.1](https://github.com/AD-NAP/portfolio/releases/tag/v1.3.1) | 2026-11-19 | The fun side gets its content: a learning log for October and November, goals and hobbies; the Bonus moves below Contact |
| [v1.3.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.3.0) | 2026-11-19 | The fun side: solving the riddle leads to a 3D room (Three.js, Poly Haven models) with a museum of past versions, a learning log, goals, hobbies and Squash the bugs; the Bonus zooms into it; a plain list for phones and reduced motion |
| [v1.2.2](https://github.com/AD-NAP/portfolio/releases/tag/v1.2.2) | 2026-11-19 | Every visit opens on the card; a lighter card in dark mode; a sun/moon switch on the card whose icon walks into the bar's theme button, and theme buttons that show the theme they switch to |
| [v1.2.1](https://github.com/AD-NAP/portfolio/releases/tag/v1.2.1) | 2026-11-19 | Any scroll or the button opens the card in the same 1.5s (it was far too fast from the button), scrolling up at the top plays it back; dark is the default theme |
| [v1.2.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.2.0) | 2026-11-18 | The business card opens into a drawing sheet. Crisp, snapped card-to-portfolio transition, warm-grey sheet with a hairline grid, Archivo, one red accent, title block footer; the riddle stays, the zine and the cats retire |
| [v1.1.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.1.0) | 2026-11-18 | Issue 2: opens on a meishi-style name card that turns over into the zine cover as you scroll; grey and red inks |
| [v1.0.0](https://github.com/AD-NAP/portfolio/releases/tag/v1.0.0) | 2026-11-18 | Redesign: The build log, Issue 1. A two-ink riso zine replaces the building: cover lines that link to the proof, Experience first, Lessons learned, day and night prints, section titles that print on scroll, a resettable riddle that opens a centrefold |
| [v0.5.0](https://github.com/AD-NAP/portfolio/releases/tag/v0.5.0) | 2026-11-17 | Design skills (Impeccable, Emil Kowalski) installed and run: phone fixes, shorter lines, flatter project charts, press feedback, calmer automatic motion |
| [v0.4.1](https://github.com/AD-NAP/portfolio/releases/tag/v0.4.1) | 2026-11-16 | edge-energy-optimizer card: phases 1 and 2 done, phases 3 to 5 parked. Resume PDF rebuilt from the updated master CV |
| [v0.4.0](https://github.com/AD-NAP/portfolio/releases/tag/v0.4.0) | 2026-10-31 | cumulus-coach project with a to-scale cutoff chart, AI and LLM skills, rebuilt resume PDF, sidebar and chart fixes |
| [v0.3.2](https://github.com/AD-NAP/portfolio/releases/tag/v0.3.2) | 2026-10-22 | Fix: Ground Labs internship dates (May 2022 to Aug 2022), on the page and in the resume PDF |
| [v0.3.1](https://github.com/AD-NAP/portfolio/releases/tag/v0.3.1) | 2026-10-22 | LinkedIn link and a resume PDF download, in the hero and Contact |
| [v0.3.0](https://github.com/AD-NAP/portfolio/releases/tag/v0.3.0) | 2026-10-20 | Phones: Experience on the second screen, quieter stars, one-line status. Headline results per role, favicon, link preview card, amber kept for light |
| [v0.2.0](https://github.com/AD-NAP/portfolio/releases/tag/v0.2.0) | 2026-10-09 | Isometric building that leans toward the mouse, floors read top to bottom, a hidden basement behind a riddle |
| [v0.1.1](https://github.com/AD-NAP/portfolio/releases/tag/v0.1.1) | 2026-10-09 | Recruiter fixes: proof line in the hero, edge-energy-optimizer project, clearer charts, tighter timeline facts |
| [v0.1.0](https://github.com/AD-NAP/portfolio/releases/tag/v0.1.0) | 2026-10-09 | First public version: building concept, day and night themes, WCAG 2.1 AA |

To see an old version, check out its tag:

```bash
git switch --detach v0.2.0
```

## Docs

- [PRODUCT.md](PRODUCT.md) and [DESIGN.md](DESIGN.md): product context and the design system, for the Impeccable design skill.
- [.claude/skills/THIRD_PARTY.md](.claude/skills/THIRD_PARTY.md): the outside skills used to design and review the site.

- [docs/architecture.md](docs/architecture.md): how the site is put together.
- [docs/decisions/](docs/decisions/): choices that are hard to reverse.
- [BACKLOG.md](BACKLOG.md): open items.
