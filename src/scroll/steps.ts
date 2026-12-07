// The page's steps: one wheel gesture (or one key press) moves the page from one rest stop to the next, as a timed
// glide over the same scroll track the scenes already draw from (no scrubbing, ADR 0006). The scenes don't change:
// they still read the scroll position, so a jump, the scrollbar, a reload or a touch scroll lands them right.
// Sections register their stops (top to bottom by `order`); a stop may own its move (Contact plays its road).
//   - The move starts on the wheel event itself and holds the page: that event and the rest of its gesture are
//     cancelled, so a flick can't carry the page past the stop.
//   - One gesture is one move: after a move, wheel input is ignored until it pauses (QUIET ms), so a trackpad's
//     momentum tail can't start the next one.
//   - A glide never moves against the page: if something still scrolls it the same way, it carries on from there.
//   - Reduced motion: a step jumps straight to the next stop.
import { busy } from "../quality/pageWatch";

export type Stop = {
  /** place on the page, top to bottom */
  order: number;
  /** where it rests, in page px (a range when the stage is pinned there for a while) */
  lo: () => number;
  hi?: () => number;
  /** how long the glide from the stop above takes; with `via`, one duration per leg */
  ms: number | number[];
  /** points the glide from the stop above eases through on the way (the night skyline) */
  via?: () => number[];
  /** something still plays here: a step down finishes it (`finish`) instead of moving on */
  playing?: () => boolean;
  finish?: () => void;
  /** this stop's own move in from the stop above, and out to it (resolve when the page has arrived) */
  arrive?: () => Promise<void>;
  leave?: () => Promise<void>;
};

const QUIET = 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const stops: Stop[] = [];
let moving = false, settled = true, lastWheel = 0;

/** true while a step moves the page (other scroll listeners stand aside) */
export const stepping = () => moving;

/** Adds a stop; returns its removal. The first one starts the listeners. */
export function addStop(s: Stop): () => void {
  stops.push(s);
  stops.sort((a, b) => a.order - b.order);
  if (stops.length === 1) listen();
  return () => {
    stops.splice(stops.indexOf(s), 1);
    if (!stops.length) unlisten();
  };
}

/** Which stop the page is at, or between which two (`at` is fractional between stops: 1.5 is between 1 and 2). */
function where(y: number): number {
  for (let i = 0; i < stops.length; i++) {
    const lo = stops[i].lo(), hi = stops[i].hi?.() ?? lo;
    if (y >= lo - 2 && y <= hi + 2) return i;
    if (y < lo) return i - 0.5;
  }
  return stops.length - 0.5;
}

/** Glides from here along the path `start` > `pts` (page px), each leg eased on its own clock. A leg the page is
 *  already partly past (it was scrolled some other way) takes only its share of the time. */
function glide(start: number, pts: number[], ms: number[]): Promise<void> {
  return new Promise((done) => {
    const y0 = scrollY, down = pts[pts.length - 1] > y0;
    const legs: { a: number; b: number; ms: number }[] = [];
    let a = y0;
    pts.forEach((b, i) => {
      if (down ? b <= a : b >= a) return; // behind the page already
      const full = Math.abs(b - (i ? pts[i - 1] : start)) || 1;
      legs.push({ a, b, ms: Math.max(250, ms[i] * Math.min(1, Math.abs(b - a) / full)) });
      a = b;
    });
    if (!legs.length) return done();
    let leg = 0, t0 = performance.now();
    const step = (now: number) => {
      const l = legs[leg], k = clamp((now - t0) / l.ms), y = l.a + (l.b - l.a) * ease(k);
      scrollTo(0, down ? Math.max(scrollY, y) : Math.min(scrollY, y));
      busy();
      if (k >= 1) { leg++; t0 = now; }
      if (leg < legs.length) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One step down (+1) or up (-1). */
async function go(dir: 1 | -1) {
  const at = where(scrollY);
  const here = Number.isInteger(at) ? stops[at] : null;
  if (dir > 0 && here?.playing?.()) { here.finish?.(); return; }
  const i = Number.isInteger(at) ? at + dir : dir > 0 ? Math.ceil(at) : Math.floor(at);
  if (i < 0 || i >= stops.length) return;
  const to = stops[i], from = stops[i - dir];
  moving = true; settled = false;
  try {
    if (still()) { scrollTo(0, dir > 0 ? to.lo() : to.hi?.() ?? to.lo()); return; }
    if (dir > 0 && to.arrive) return await to.arrive();
    if (dir < 0 && from?.leave) return await from.leave();
    // the glide is defined by the lower of the two stops (its duration, and the points it eases through)
    const lower = dir > 0 ? to : from!, ms = Array.isArray(lower.ms) ? lower.ms : [lower.ms];
    const via = lower.via?.() ?? [], end = dir > 0 ? to.lo() : to.hi?.() ?? to.lo();
    const start = dir > 0 ? from?.hi?.() ?? from?.lo() ?? 0 : from!.lo();
    await glide(start, dir > 0 ? [...via, end] : [...via.reverse(), end], dir > 0 ? ms : [...ms].reverse());
  } finally {
    moving = false;
  }
}

const onWheel = (e: WheelEvent) => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
  const now = performance.now(), gap = now - lastWheel;
  lastWheel = now;
  if (moving) { e.preventDefault(); return; }
  // still the gesture that made the last move (its momentum tail): hold the page, wait for a pause
  if (!settled && gap < QUIET) { e.preventDefault(); return; }
  settled = true;
  e.preventDefault();
  go(e.deltaY > 0 ? 1 : -1);
};

const DOWN = new Set(["ArrowDown", "PageDown", " "]), UP = new Set(["ArrowUp", "PageUp"]);
const onKey = (e: KeyboardEvent) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  // Space on a button or link presses it
  if (e.key === " " && t && t !== document.body && t.closest("button, a, [role=button]")) return;
  const dir = e.key === " " ? (e.shiftKey ? -1 : 1) : DOWN.has(e.key) ? 1 : UP.has(e.key) ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  if (moving || e.repeat) return;
  settled = true;
  go(dir as 1 | -1);
};

function listen() {
  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("keydown", onKey);
}
function unlisten() {
  removeEventListener("wheel", onWheel);
  removeEventListener("keydown", onKey);
}
