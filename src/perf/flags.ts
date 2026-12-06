// The perf lab's switches (public/lab.html). Each Mac fix sits behind a URL flag, so they can be compared
// on the same build:
//   ?fix=1        one fix          ?fix=1,2,5   several          ?fix=all   all five
//   ?hud          the frame meter (hud.ts), bottom left
// With no ?fix= the page runs exactly as before.
//   1 smarter starting level: the GPU's name and the screen's pixel count pick it (quality.ts)
//   2 canvases render at most 1.5x on 2x screens, and the planet follows the dial
//   3 no live blur filters: the strip shadows, the sun's glow and the grain are drawn once as pictures
//   4 one frame watcher for the whole page, and loops that rest when off screen (watch.ts)
//   5 the 3D draws on demand, and at 30 fps below high

const params = new URLSearchParams(location.search);
const raw = params.get("fix") ?? "";

/** The fixes switched on by ?fix=. */
export const FIXES: ReadonlySet<number> = new Set(
  raw === "all" ? [1, 2, 3, 4, 5] : raw.split(",").map(Number).filter((n) => n >= 1 && n <= 5),
);

/** Is fix n on? */
export const fix = (n: number) => FIXES.has(n);

/** Is the frame meter on? */
export const HUD = params.has("hud");

/** Fix 3's optional extra (?fix=3&bakepunch): the hero's colour punch baked into its colours too, instead of the
 *  live colour filter. Not exact: the filter clamps dark colours, so the night sky and dark windows shift (lab.html). */
export const BAKE_PUNCH = fix(3) && params.has("bakepunch");
