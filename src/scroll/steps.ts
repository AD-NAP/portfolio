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
// Some stretches stay scrubbed, because the move is worth watching at the visitor's own pace (the sunset, About
// lifting off the chart): a zone. In a zone the wheel still scrubs, but each notch goes `gain` times as far, eased.
// Reaching a zone's end ends the gesture there: the next move waits for a new one. A zone may end short of where
// the page rests (`rest`) when nothing on screen changes between the two (the chart, pinned): the page jumps
// across that stretch both ways, so no notch is spent on a still screen.
import { busy } from "../quality/pageWatch";

export type Stop = {
  /** place on the page, top to bottom */
  order: number;
  /** where it rests, in page px (a range when the stage is pinned there for a while) */
  lo: () => number;
  hi?: () => number;
  /** how long the glide from the stop above takes; with `via`, one duration per leg */
  ms: number | number[];
  /** the glide's pace (default: eased in and out). The Experience fold eases each of its own parts, so its glide is
   *  even: eased as a whole, its middle (the second fold) would rush by three times as fast. */
  curve?: (t: number) => number;
  /** points the glide from the stop above eases through on the way (the night skyline) */
  via?: () => number[];
  /** something still plays here: a step down doesn't move on until it is over; it calls `hurry` instead */
  playing?: () => boolean;
  hurry?: () => void;
  /** before the page moves up from here: something to put away first (an open map folds) */
  beforeUp?: () => Promise<void>;
  /** this stop's own move in from the stop above, and out to it (resolve when the page has arrived) */
  arrive?: () => Promise<void>;
  leave?: () => Promise<void>;
};

const QUIET = 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** A scrubbed stretch, in page px. `rest`: where the page rests below it, looking the same as at `hi`. */
export type Zone = { lo: () => number; hi: () => number; gain: number; rest?: () => number; /** how much of the way left the page eases each frame (default 0.16; lower is softer) */ ease?: number };

const stops: Stop[] = [];
const zones: Zone[] = [];
let moving = false, settled = true, lastWheel = 0, lastHurry = 0;

// The scrollbar's thumb hides while the page steps or scrubs: the steps move it in jumps (across the chart's still
// stretch, for one), which reads as a glitch. A class on <html>, a moment after the last move (page.css); the bar
// keeps its width, so nothing reflows.
let barTimer = 0;
function quietBar(on: boolean) {
  clearTimeout(barTimer);
  if (on) document.documentElement.classList.add("stepping");
  else barTimer = window.setTimeout(() => document.documentElement.classList.remove("stepping"), 600);
}

/** true while a step moves the page (other scroll listeners stand aside) */
export const stepping = () => moving || !!scrubRaf;

/** Adds a scrubbed zone; returns its removal. */
export function addZone(z: Zone): () => void {
  zones.push(z);
  return () => { zones.splice(zones.indexOf(z), 1); };
}

// the scrub: the page eases toward `target`, a little of the way each frame
let target = 0, scrubRaf = 0, scrubZone: Zone | null = null;
function scrub(z: Zone, dy: number) {
  // up from where the zone's end rests: across the still stretch at once, then scrub
  if (!scrubRaf && z.rest && scrollY > z.hi() + 1) scrollTo(0, z.hi());
  if (scrubZone !== z || !scrubRaf) target = Math.min(scrollY, z.hi());
  scrubZone = z;
  const lo = z.lo(), hi = z.hi();
  target = Math.max(lo, Math.min(hi, target + dy * z.gain));
  if (scrubRaf) return;
  quietBar(true);
  const step = () => {
    const y = scrollY, d = target - y;
    if (Math.abs(d) < 1.5) {
      scrollTo(0, target); scrubRaf = 0; quietBar(false);
      // at an end: this gesture stops here (at the bottom, across to where the page rests)
      if (target >= hi - 1 || target <= lo + 1) {
        settled = false;
        if (z.rest && target >= hi - 1) scrollTo(0, z.rest());
      }
      return;
    }
    scrollTo(0, y + Math.sign(d) * Math.max(1, Math.abs(d) * (z.ease ?? 0.16))); // at least a pixel: scroll positions round
    busy();
    scrubRaf = requestAnimationFrame(step);
  };
  scrubRaf = requestAnimationFrame(step);
}
/** The zone the page would scrub through from `y` going `dir`, if any. */
const zoneAt = (y: number, dir: number) =>
  zones.find((z) => (dir > 0 ? y >= z.lo() - 2 && y < z.hi() - 1 : y > z.lo() + 1 && y <= (z.rest?.() ?? z.hi()) + 2));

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
function glide(start: number, pts: number[], ms: number[], curve = ease): Promise<void> {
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
      const l = legs[leg], k = clamp((now - t0) / l.ms), y = l.a + (l.b - l.a) * curve(k);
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

/** Something still plays at the stop the page rests on (About's intro, the chart drawing in): a step down can't
 *  skip it, only hurry it along. Counted at most every 150 ms: a trackpad swipe sends dozens of wheel events, and
 *  should count as about one. True when the step is held. */
function held(): boolean {
  const at = where(scrollY), here = Number.isInteger(at) ? stops[at] : null;
  if (!here?.playing?.()) return false;
  const now = performance.now();
  if (now - lastHurry >= 150) { lastHurry = now; here.hurry?.(); }
  return true;
}

/** One step down (+1) or up (-1). */
async function go(dir: 1 | -1) {
  const at = where(scrollY);
  const here = Number.isInteger(at) ? stops[at] : null;
  if (dir > 0 && held()) return;
  const i = Number.isInteger(at) ? at + dir : dir > 0 ? Math.ceil(at) : Math.floor(at);
  if (i < 0 || i >= stops.length) return;
  const to = stops[i], from = stops[i - dir];
  moving = true; settled = false; quietBar(true);
  try {
    if (dir < 0 && from?.beforeUp) await from.beforeUp();
    if (still()) { scrollTo(0, dir > 0 ? to.lo() : to.hi?.() ?? to.lo()); return; }
    if (dir > 0 && to.arrive) return await to.arrive();
    if (dir < 0 && from?.leave) return await from.leave();
    // the glide is defined by the lower of the two stops (its duration, and the points it eases through)
    const lower = dir > 0 ? to : from!, ms = Array.isArray(lower.ms) ? lower.ms : [lower.ms];
    const via = lower.via?.() ?? [], end = dir > 0 ? to.lo() : to.hi?.() ?? to.lo();
    const start = dir > 0 ? from?.hi?.() ?? from?.lo() ?? 0 : from!.lo();
    await glide(start, dir > 0 ? [...via, end] : [...via.reverse(), end], dir > 0 ? ms : [...ms].reverse(), lower.curve);
  } finally {
    moving = false; quietBar(false);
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
  const dir = e.deltaY > 0 ? 1 : -1;
  if (dir > 0 && !scrubRaf && held()) return;
  const z = zoneAt(scrubRaf ? target : scrollY, dir);
  if (z && !still()) scrub(z, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1));
  else if (!scrubRaf) go(dir);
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
  if (moving || scrubRaf || e.repeat) return;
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
