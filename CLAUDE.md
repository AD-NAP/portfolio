# Shafik Adam portfolio

Single-page portfolio for Shafik Adam, a software engineer in Singapore. Plain HTML/CSS/JS with no build step: `index.html`, `assets/styles.css`, `assets/main.js`. Intended host: GitHub Pages, served from `main`.

The concept (since v1.2.0, 2026-11-18): **the business card opens into a drawing sheet**. The page opens on a business card lying on a drafting desk. Scrolling grows the card's stock into a technical drawing sheet, moves the name up to the bar at the top-left, and brings the bar's links in: the portfolio was inside the card all along. From Shafik's vault note `ideas/business-card-idea.md`; see `docs/decisions/0004-card-into-portfolio.md`. After the card it reads top to bottom: About (with Highlights linking to the proof), Experience, Projects, Lessons learned, Skills and Education, and Contact. Below the title block footer lies **Singapore on Paper** (since v1.7.0): the live paper table from Shafik's videos, which opens out of the footer, so the page reads card, drawing sheet, table. Experience comes before Projects, and section names stay plain so recruiters can scan them (Shafik, 2026-11-18). The footer is a drawing title block (drawn by, built with, revision, date): update its revision and date with each release. Retired worlds: the isometric building (v0.2.0 to v0.5.0), The build log zine (v1.0.0 to v1.1.0), and, in v1.6.0, the riddle and its Bonus (since v0.2.0) with the fun side's 3D room (v1.3.0 to v1.5.0; Shafik scrapped them 2026-12-03); see decisions 0002, 0003 and 0006.

## Working with Shafik
- Shafik is learning Claude Code while we build. At each step, say briefly what you're doing, which Claude Code building block it uses, and what comes next.
- Read `BACKLOG.md` before starting work. Keep it current: tick finished items, add new ones, and keep "Waiting on Shafik" accurate.
- When Shafik gives feedback that is a lasting rule, add it to this file and tell him. One-off tasks go in `BACKLOG.md`.
- Every change to the repo, however small, goes through plan mode first. Shafik describes the change briefly; Claude researches and writes the plan; Shafik approves it. After approval, Claude works autonomously to the end (build, check, commit, merge, deploy) without further check-ins, and reports afterwards. (Shafik, 2026-10-20)
- **Ask first** before changing repo settings (Pages, visibility), opening a PR, or deleting anything that isn't a merged branch.

## Content: never break these
- `content/resume.md` is the only source of facts. Never invent anything about Shafik. If a section needs content he hasn't given, add a visible `PLACEHOLDER: …` and ask him.
- Display name: "Shafik Adam". Email: shafik.adam98@gmail.com. No phone number. No photo.
- Never guess URLs. GitHub is `https://github.com/ad-nap`. LinkedIn is `https://www.linkedin.com/in/shafikadam/`.
- The resume PDF (`assets/Shafik-Adam-Resume.pdf`) is Shafik's vault master CV (`career/resume-master.md`) with the phone number removed. Never publish a version with the phone number.
- Projects come from Shafik's private repo `AD-NAP/vault` (he approved it as a source). PomoZoo is removed. Copy any project fact you use into `content/resume.md` under a "From AD-NAP/vault" heading, with the source file, before it appears on the site.
- Linking a project repo that is still private is approved by Shafik (he will make it public later). Confirm which repo with him before linking it.

## Design
- Use the `frontend-design` skill for design work, and say how it shaped your choices.
- Third-party design skills live in `.claude/skills/` (sources in `.claude/skills/THIRD_PARTY.md`). Use **Impeccable** (`/impeccable critique`, `audit`, `polish`, …) for design reviews and refinements, and **Emil Kowalski's skills** (`improve-animations`, `review-animations`, `animate`, `choreograph`, `mobile-native`, …) for motion and phone feel. GreenSock's **GSAP skills** (`gsap-scrolltrigger`, `gsap-timeline`, `gsap-core`, …) cover GSAP code. `PRODUCT.md` and `DESIGN.md` feed Impeccable; CLAUDE.md wins wherever they or any skill disagree. Keep Impeccable telemetry off. (Shafik, 2026-11-17)
- The world is a technical drawing sheet: a light warm-grey sheet, almost-black ink, a faint twelve-column hairline grid, section titles standing on full-width rules, and the title block footer. No grain, gradients, glow or decoration a draughtsman would not draw. (Shafik, 2026-11-18)
- Two themes, both required. Dark is the default for first-time visitors, whatever their system setting; the toggle remembers a visitor's choice. (Shafik, 2026-11-18)
  - The theme button shows the theme it switches to: a sun and "Light mode" in dark, a moon and "Dark mode" in light. A twin icon-only button sits at the card's top-right; as the card opens, its icon walks into the bar's button like the name. (Shafik, 2026-11-19)
  - **Light:** warm-grey sheet, almost-black ink, red accent.
  - **Dark:** graphite sheet, chalk-white ink, a brighter red. The card's stock (`--card`) is a lighter graphite so it stands off the dark desk. (Shafik, 2026-11-19)
- One accent, the Azbil-like red, for the one mark that matters in a region: the card's rule, the key result, focus. Red is text only where it reaches 4.5:1, otherwise a fill with `--on-accent` text on it. (Shafik, 2026-11-18)
- Colours and font sizes come from the tokens in `:root` and `[data-theme]` in `styles.css` (`--fs-label` to `--fs-name` for type). Don't hard-code either in components.
- Stats must be readable at a glance, honest, and drawn to scale. Results are solid red, baselines hatched. A 330-cell grid was rejected as hard to read.
- The business card (91 × 55): "Azbil ASPO, Singapore" as text with a short red rule (never the Azbil logo), the name (the page's `h1`), the title, the email with GitHub and LinkedIn icon links and a download icon with "Resume" beside it (on phones, on their own line under the email), and the sun/moon theme switch at its top-right. Drafting dimension marks sit outside it on wider screens. (Shafik, 2026-11-18)
- About carries the proof on the first portfolio screen: Highlights link to the articles, and the production result leads.
- Contact links (Email, GitHub, LinkedIn, Resume PDF) stay in About as well as in Contact.
- Projects are engineering stories (since v1.5.0): Problem, Result and Key decisions shown; Constraints, Architecture, Implementation and What went wrong folded under "Read the full story". Every part's facts come from `content/resume.md`. (Shafik, 2026-11-24)
- Production results get the visual weight. Test data (e.g. the 330 mocked records) stays small.
- First screen, at every width: the card (name, title, Azbil, email, GitHub, LinkedIn, Resume), as large as fits (up to 900px wide and 75% of the screen height), and a small red hairline arrow at the bottom of the screen that says "scroll". No button and no intro line: the card's title says what. (Shafik, 2026-12-04) The first screen still answers who, what and how to reach him (recruiter critic, 2026-11-18; links moved onto the card, Shafik, 2026-12-04).
- The sheet is up to 1440px wide (`--sheet-max`), so wide screens are not mostly empty margin; text keeps its 68ch measure. (Shafik, 2026-12-04)
- Font: Archivo (variable width and weight) for everything; wide and heavy for the name and section titles. The card's name and the bar's name share lettering so they can swap. Code uses the system monospace, and only for code. (2026-11-18)
- GSAP (core and ScrollTrigger) is self-hosted, pinned to one version; the page loads no third-party scripts. three.js (0.187.0) is bundled only into `assets/table/table.js`. Use the `gsap-*` skills for GSAP work, but prefer plain CSS where it is enough. Animate CSS variables on the elements that need them (never on `:root`) rather than inline transforms, so the CSS states (hover, focus, reduced motion) keep working, and the page must look finished if GSAP fails to load. (2026-11-18)

## Motion
- The theme icon's walk from the card to the bar is part of the same transition (translate only, same timing as the name).
- Allowed automatic motion: the card's lift on page load (it settles 18px onto the desk, under 1s, visible from the first frame), and the scroll arrow's gentle bob (8px, 1.8s, until the card opens; still under reduced motion, where it is hidden anyway). (Shafik, 2026-12-04)
- Scroll motion: the card-to-sheet transition only, as two states. Any amount of scroll, swipe or a scrolling key on the card, or tabbing past its links, plays the whole transition in 1.5s, the same length every way (not scrubbed: it doesn't follow how far you scroll). At the very top of the page, moving up plays it back in the same 1.5s; everywhere else the page scrolls normally. The page doesn't scroll while the card is closed or moving. Only transforms and opacity move, and text is never scaled up: the paper behind it scales, the name moves and lands exactly on the bar's name. Every visit opens on the card; the page doesn't remember that you've seen it (Shafik, 2026-11-19). A `#section` link lands on that section, and "See my card again" plays it back. Any other scroll motion needs Shafik's approval first. (Shafik, 2026-11-18)
- At the bottom: after resting at the very bottom for 400ms, a fresh downward wheel or key opens the table (a flick that runs into the bottom never does; not on phones). (Shafik, 2026-12-03)
- Everything else answers the user: the theme toggle, button presses, and "Open the table" growing a panel out of the title block (0.9s, transforms and opacity) before the table fades in.
- Keyboard: there is no open button. Arrow, Page and Space keys open the card, and tabbing past its links opens it at once. "See my card again" plays it back and focuses the card's name.
- `prefers-reduced-motion` shows final states with no animation: no lock, no transition; the card and About are plain sections and the bar is always shown.

## Singapore on Paper (the table)
Shafik's live paper map of Singapore, 1925 to 2040, from his videos (`docs/decisions/0007-the-table-behind-the-title-block.md`).
- It never leaves the page: the title block's "Next sheet" row opens it in `#table-view`, and `#table` in the URL is the open table (links, Back). The fun side failed on a page change; don't add one.
- Nothing from `assets/table/` loads before intent: the title block near (desktop prefetch), or pointing at or focusing the button (builds it unseen). Phones and Data Saver never prefetch. It stops rendering when closed.
- It keeps the video's own look, scoped under `#table-view`; the Design section above does not apply inside it. Content, Accessibility and Git rules do.
- Edit `table/src/` (see `table/SOURCE.md`), then run `npm run -s table`, which checks the facts and rebuilds `assets/table/`. Never edit the built files.
- Its facts about Singapore come from the video's research files; facts about Shafik and his channel from `content/resume.md`. A topic's "Watch the video" shows only once Shafik gives its link.

## Accessibility (WCAG 2.1 AA; the axe scan must stay at 0 violations)
- Contrast: text ≥ 4.5:1 and focus indicators ≥ 3:1, in both themes. Use the `--focus` token for focus styles.
- Navigation is real links: the bar's links and the Highlights, each with a visible focus state.
- Touch targets ≥ 44px on phones. Mark decorative graphics `aria-hidden="true"`.

## Before saying a change is done
Use the `design-review` skill (`.claude/skills/design-review/`). Its checker, `npm run -s check`, serves the site, screenshots both themes at 390px and 1280px, and fails on overflow, JS errors, axe violations, token contrast, small touch targets or broken reduced motion. It repeats the checks with every project story unfolded, tests the stories, and tests the card (first screen, bar hidden then shown, the button and one wheel step both taking about 1.5s, the name landing within 1px, closing at the top, normal scrolling once open, returning visitors, replay, keyboard focus) and that dark is the default. It also tests the table with software WebGL (loading on intent, the grow, the drawn table, Esc, Back, `#table`, the scroll trigger, reduced motion, phones, axe). Then look at the contact sheets, fix, and re-check. Playwright and Chromium are preinstalled; don't run `playwright install`.
A Stop hook (`.claude/settings.json` → `.claude/hooks/design-check-on-stop.js`) runs the same checker automatically when a turn ends with changed site files, and blocks finishing until it passes (3 attempts, then it warns instead). Don't work around it: fix what it reports.
Impeccable's design hook (same settings file) is a second gate: it scans each edited UI file for design anti-patterns and runs a deeper pass at turn end. Act on its findings, or record a reasoned ignore with `.claude/skills/impeccable/scripts/impeccable ignores add-value … --reason …`. To scan the rendered page in a cloud session, start `/opt/pw-browsers/chromium --headless --no-sandbox --remote-debugging-port=9333 <url>` and run `impeccable detect --cdp 9333`.

## Git
- Shafik trusts Claude's judgement here (2026-10-09): commit, push, merge to `main` and tag without asking. Report what was done afterwards.
- Commit each finished, checked piece of work, with a message saying what changed and why, and push it.
- Small changes (docs, backlog, fixes) go straight to `main`. Bigger changes go on a short-lived branch (or the session's assigned `claude/…` branch), merged into `main` once the check passes, then deleted.
- Versions are annotated tags on `main` with a GitHub Release each (notes and screenshots). Major bump (`v1.0.0`) for a new visual world, but only when Shafik says so: he kept v1.2.0's new look on v1 as an iteration (2026-11-18). Minor bump (`v0.2.0`) for a visible milestone, patch bump (`v0.1.1`) for fixes to a release. Update the versions table in `README.md` with each release. No version branches or per-version repos.
- Never force-push, rewrite pushed history, or move a published tag.
- Cloud sessions can't push tags. Claude prepares the release notes and screenshots in `docs/releases/`; Shafik publishes the release on github.com, which creates the tag (a lightweight tag, accepted). (Shafik, 2026-11-18)
