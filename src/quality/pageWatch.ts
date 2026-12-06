// Lab fix 4: one frame watcher for the whole page, and loops that really rest.
// Without it, only the hero ring's frames are timed, so a page that struggles in About, the chart or the fold
// never turns the dial down. Every animated scene calls busy() on each frame (or scroll event) it does work in.
// While anything is busy, one animation frame loop times the frames, with the ring watcher's numbers (quality.ts)
// but judged by the middle frame of each 2 s, not the average: here it also sees the page's one-off hitches (a jump
// to About, images decoding, the fold's copies), and one 500 ms hitch would pull a fast page's average over the line.
// It stops itself shortly after the last busy(), so a still page runs no loop for it.
// The canvas loops (ring, planet, stars) also stop asking for frames while they have nothing to draw: they nap,
// look again every NAP_MS, and wake at once on a scroll or a wake().
import { fix } from "../perf/flags";
import { SLOW_MS, WARMUP_MS, WINDOW_MS } from "./quality";

/** How long after the last busy() the loop keeps timing frames. */
const LINGER_MS = 300;
/** How often a napping loop looks again (a few checks a second instead of 60 frames). */
const NAP_MS = 100;

let slower: (() => void) | null = null;
let raf = 0, lastBusy = 0;

// frame times of the current window; from: when it (or the warm-up) began; last: the previous frame
let times: number[] = [], from = 0, last = 0, warm = false;
const reset = () => { times = []; from = 0; last = 0; warm = false; };
const watch = {
  reset,
  frame(now: number) {
    if (!from || now - last > 1000) { from = last = now; times = []; warm = false; return; } // first frame, or after a pause
    times.push(now - last); last = now;
    if (!warm) { if (now - from >= WARMUP_MS) { warm = true; from = now; times = []; } return; }
    if (now - from < WINDOW_MS) return;
    const mid = [...times].sort((a, b) => a - b)[times.length >> 1];
    if (mid > SLOW_MS) { slower?.(); reset(); } // the change itself causes a hitch: warm up again
    else { from = now; times = []; }
  },
};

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
