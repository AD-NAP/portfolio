// Lab fix 4: one frame watcher for the whole page, and loops that really rest.
// Without it, only the hero ring's frames are timed, so a page that struggles in About, the chart or the fold
// never turns the dial down. Every animated scene calls busy() on each frame (or scroll event) it does work in.
// While anything is busy, one animation frame loop times the frames with the same rules as the ring's watcher
// (quality.ts). It stops itself shortly after the last busy(), so a still page runs no loop for it.
// The canvas loops (ring, planet, stars) also stop asking for frames while they have nothing to draw: they nap,
// look again every NAP_MS, and wake at once on a scroll or a wake().
import { fix } from "../perf/flags";
import { frameWatcher } from "./quality";

/** How long after the last busy() the loop keeps timing frames. */
const LINGER_MS = 300;
/** How often a napping loop looks again (a few checks a second instead of 60 frames). */
const NAP_MS = 100;

let slower: (() => void) | null = null;
let raf = 0, lastBusy = 0;
const watch = frameWatcher(() => slower?.());

function tick(now: number) {
  if (now - lastBusy > LINGER_MS) { raf = 0; watch.reset(); return; } // nothing moving: rest, and don't count the gap
  watch.frame(now);
  raf = requestAnimationFrame(tick);
}

// test helper: is the watcher timing frames, and how long since the last busy()
if (fix(4)) (window as Window & { __watch?: () => object }).__watch = () => ({ looping: raf !== 0, busyAgo: Math.round(performance.now() - lastBusy) });

/** A scene did work this frame. Does nothing unless fix 4 is on. */
export function busy() {
  if (!fix(4)) return;
  lastBusy = performance.now();
  if (!raf) raf = requestAnimationFrame(tick);
}

/** Who turns the dial down (App). Returns the undo, for an effect's cleanup. */
export function onPageSlow(fn: () => void): () => void {
  slower = fn;
  return () => {
    if (slower === fn) slower = null;
    cancelAnimationFrame(raf); raf = 0; watch.reset();
  };
}

// ---------- napping loops

const nappers = new Set<() => void>();

/** Wakes every napping loop now (something they draw may have changed). */
export function wake() { [...nappers].forEach((w) => w()); }
if (fix(4)) addEventListener("scroll", wake, { passive: true }); // for the page's whole life, like the loops it wakes

/** A nap for one loop: rest() stops it until a scroll, a wake() or NAP_MS from now, when `resume` runs (it should ask
 *  for the loop's next frame). stop() cancels for good. Null unless fix 4 is on, so callers can write nap?.rest(). */
export function napper(resume: () => void): { rest: () => void; stop: () => void } | null {
  if (!fix(4)) return null;
  let timer = 0;
  const up = () => { nappers.delete(up); clearTimeout(timer); resume(); };
  return {
    rest() { nappers.add(up); clearTimeout(timer); timer = window.setTimeout(up, NAP_MS); },
    stop() { nappers.delete(up); clearTimeout(timer); },
  };
}
