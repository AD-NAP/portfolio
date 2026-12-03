# Singapore on Paper: source

The live table from the MRT video ("The map that grew"), a paper map of Singapore with a 1925 to 2040 timeline.

- **Copied on 2026-12-03** from `video-studio-code/productions/mrt-history/`: `artifact/live/` (`main.ts`, `art-live.ts`, `facts.ts`, `shim-studio.ts`, `live.src.html`), `artifact/network.json`, `artifact/facts-rail.mjs`, and the video code it imports: `remotion/popup.ts`, `remotion/camera.ts`, `remotion/shared/{world,map,network,rail,art,skyline-sg}.ts`. The folder layout is kept, so the imports are unchanged.
- **This copy is the one to edit.** In video-studio-code the whole `productions/` folder is git-ignored, so the original only exists on Shafik's PC.
- **Changed for the portfolio:** `main.ts` exports `mount(root)` with `start()`, `stop()` and `ready` (it used to run at load and render forever); it resizes with a `ResizeObserver`; Space works only with focus in the table; the sticker's `.bar` is `.sbar`. Since 2026-12-03 no text pops up on its own: the event stickers and the cursor tooltip are gone, and hovering a prop or rail line shows one sticker above it (`showLabel()`, `placeLabel()`), which fades in and out. A hovered prop also gets an outline: its meshes are drawn alone into a mask (`drawMask()`), and the final shader (`OUT`, via `present()`) traces it in navy with a white halo. `live.src.html` has "Back to the portfolio", an `h2` title, and the list moved down under them. `entry.ts` is new.
- **Facts** for the table's events come from the research files in the video project (`videos/mrt-history/sources.md`, `artifact/research-airports.md`, `artifact/research-landmarks.md`), as noted at the top of `facts.ts`.

Build: `npm run -s table` (`tools/build-table.mjs`) checks every event's date against its place on the clock, then writes `assets/table/table.js` and `assets/table/table.css`. Both are committed.
