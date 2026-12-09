// Scroll for Experience: About's frame lifts off (it is sticky; the page carries it up). The next scroll step
// past it plays the drawing on its own clock: the stars come out a few at a time, then every line joins them at
// once, and the red course runs last. It plays once per page load and then stays, whichever way the page scrolls.
// An imperative island: initExperience(section, aboutFrame, quality) starts it and returns { dispose, complete,
// finish }. dispose removes every listener and node it added and undoes every style it set outside the section;
// complete and finish are for the fold, which needs the finished chart.
// `quality` returns the dial's current level (src/quality); on low the bending lines use fewer points.
import { DRAW_AT, FOLD_AT, FOLD_LEN, PLAY_MS, POLE } from "./data";
import type { Quality } from "../quality/quality";
import { busy, wake } from "../quality/pageWatch";
import { fix } from "../perf/flags";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const back = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const acos = (v: number) => Math.acos(Math.max(-1, Math.min(1, v)));
const asin = (v: number) => Math.asin(Math.max(-1, Math.min(1, v)));
const pt = (m: DOMMatrix, x: number, y: number) => new DOMPoint(x, y).matrixTransform(m);

/** The drawing, in three beats (shares of PLAY_MS): the stars come out a few at a time (STARS, BATCH at once,
 *  role by role), then every white line draws at the same time with the names (LINES), then the red course (COURSE). */
const STARS = [0, 0.5], BATCH = 3, LINES = [0.52, 0.76], COURSE = [0.8, 0.97];
/** Points per bending line, by quality level (low, medium, high). */
const POINTS = [32, 48, 48];

declare global {
  interface Window {
    __expP?: { lift: number; draw: number }; // test helper: where the lift and the drawing are
    __expT?: number; // test hook: holds the drawing at this point (0 to 1) once it has started
  }
}

/** The drawing's start (performance.now()), once per page load: kept outside the island, so a remount (StrictMode)
 *  neither replays nor undraws it. -Infinity: shown complete at once. */
let drawStart: number | null = null;

export type ChartPlay = { dispose: () => void; complete: () => boolean; finish: () => void; hurry: () => void };

export function initExperience(sec: HTMLElement, aboutFrame: HTMLElement, quality: () => Quality = () => 2): ChartPlay {
  const stage = sec.querySelector<HTMLElement>(".expStage")!, chart = sec.querySelector<SVGSVGElement>(".chart")!;
  const field = chart.querySelector<SVGGElement>(".field")!, path = chart.querySelector<SVGPathElement>(".path")!;
  const head = sec.querySelector<HTMLElement>(".expHead")!, key = sec.querySelector<HTMLElement>(".expKey")!;
  const starCanvas = sec.querySelector<HTMLCanvasElement>(".starCanvas");
  const cons = [...chart.querySelectorAll<SVGGElement>(".con")].map((c) => ({
    el: c,
    st: [...c.querySelectorAll<SVGGElement>(".st")],
    ln: [...c.querySelectorAll<SVGLineElement>(".lines")],
    nm: [...c.querySelectorAll<SVGTextElement>(".name, .meta")],
  }));
  cons.forEach((c) => c.st.forEach((el) => { el.style.transformBox = "fill-box"; el.style.transformOrigin = "center"; }));
  // every star in order, role by role, and how many batches they come out in
  const stars = cons.flatMap((c) => c.st), batches = Math.ceil(stars.length / BATCH);
  const fitExp = () => stage.style.setProperty("--ek", String(Math.min(innerWidth / 1440, innerHeight / 900)));

  // The hand-over: About stays put while a sheet of blank paper fades over its print, and its ten
  // cut lines bend, point by point, into ten of the chart's arcs. Then the chart's own arcs take over
  // in the same place and About goes, so the swap can't be seen. Drawn in screen pixels on one
  // fixed layer, because About is cover-scaled and the chart is fit-scaled.
  const cutLines = [...aboutFrame.querySelectorAll<SVGLineElement>(".wholeSheet .cutLines line")];
  const ARC_R = cutLines.map((_, j) => 440 + (cutLines.length - 1 - j) * 140); // rightmost cut to the smallest arc
  const veil = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  veil.setAttribute("class", "expVeil");
  veil.innerHTML = '<rect class="paper" width="100%" height="100%"/>' + cutLines.map(() => '<path class="bend"/>').join("");
  document.body.appendChild(veil);
  const vPaper = veil.querySelector<SVGRectElement>(".paper")!, bends = [...veil.querySelectorAll<SVGPathElement>(".bend")];

  // the visible stretch of an arc, in chart units: from where it enters the window (top or left edge)
  // round to where it leaves (right edge or bottom). Window edges come from the chart's own scale.
  const arcEnds = (r: number, [xl, yt, xr, yb]: number[]) => {
    const [cx, cy] = POLE;
    const tTop = Math.PI - asin((yt - cy) / r), tLeft = acos((xl - cx) / r);
    const tRight = acos((xr - cx) / r), tBottom = (yb - cy) / r < 1 ? Math.PI - asin((yb - cy) / r) : 0;
    return [Math.min(tTop, tLeft), Math.max(tRight, tBottom)];
  };
  // Where each line's points start (on the cut, in screen px) and end (on its arc). Neither About nor the
  // chart moves on screen during the hand-over (About is held in place), so this is worked out once and
  // kept until the window resizes or the point count changes, instead of on every scroll event.
  let geo: { n: number; from: number[][]; to: number[][] } | null = null;
  const geometry = (n: number) => {
    if (geo && geo.n === n) return geo;
    const mCut = cutLines[0].getScreenCTM()!, mChart = chart.getScreenCTM()!;
    const inv = mChart.inverse(), tl = pt(inv, 0, 0), br = pt(inv, innerWidth, innerHeight), box = [tl.x, tl.y, br.x, br.y];
    const from: number[][] = [], to: number[][] = [];
    cutLines.forEach((L, j) => {
      const x1 = +L.getAttribute("x1")!, y1 = +L.getAttribute("y1")!, x2 = +L.getAttribute("x2")!, y2 = +L.getAttribute("y2")!;
      const [t0, t1] = arcEnds(ARC_R[j], box);
      const f: number[] = [], t: number[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const p = pt(mCut, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u);
        const th = t0 + (t1 - t0) * u, q = pt(mChart, POLE[0] + Math.cos(th) * ARC_R[j], POLE[1] + Math.sin(th) * ARC_R[j]);
        f.push(p.x, p.y); t.push(q.x, q.y);
      }
      from.push(f); to.push(t);
    });
    return (geo = { n, from, to });
  };
  // line j, e of the way from its cut to its arc
  const shape = (j: number, e: number, g: NonNullable<typeof geo>) => {
    const f = g.from[j], t = g.to[j];
    let d = "";
    for (let i = 0; i < f.length; i += 2) d += (i ? " L" : "M") + (f[i] + (t[i] - f[i]) * e).toFixed(1) + " " + (f[i + 1] + (t[i + 1] - f[i + 1]) * e).toFixed(1);
    return d;
  };

  // The drawing's progress, 0 to 1. It starts the first time the page is a little past the lift (DRAW_AT). With
  // reduced motion, or when the page arrives there in a jump (a reload or a link, early or deep), it is complete
  // at once. While it plays, a frame loop keeps drawing.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, born = performance.now();
  let raf = 0;
  const progress = (y: number, vh: number) => {
    if (drawStart === null && y >= DRAW_AT * vh) {
      const jump = still || y >= FOLD_AT * vh || performance.now() - born < 1000;
      drawStart = jump ? -Infinity : performance.now();
    }
    if (drawStart === null) return 0;
    return window.__expT ?? clamp((performance.now() - drawStart) / PLAY_MS);
  };
  // hurry(): extra steps while it draws play the rest faster, in tiers, so one or two stray notches change nothing:
  // up to 2 extra steps, the whole drawing still takes PLAY_MS; 3 to 5, 2 s; 6 or more, 1.4 s. The speed is set so
  // the rest ends on time (the start is moved back a little every frame).
  let speed = 1, lastTick = 0, steps = 0, realStart = 0;
  const hurryTo = (total: number) => {
    if (drawStart === null || !Number.isFinite(drawStart)) return;
    const now = performance.now(), p = clamp((now - drawStart) / PLAY_MS);
    speed = Math.max(1, ((1 - p) * PLAY_MS) / Math.max(250, realStart + total - now));
  };
  const tick = () => {
    raf = 0;
    const now = performance.now();
    if (speed > 1 && lastTick && drawStart !== null && Number.isFinite(drawStart)) drawStart -= (now - lastTick) * (speed - 1);
    lastTick = now;
    draw();
  };

  const draw = () => {
    const y = -sec.getBoundingClientRect().top, vh = innerHeight;
    const a = clamp(y / vh), d = progress(y, vh);
    if (drawStart !== null && d < 1 && window.__expT === undefined && !raf) raf = requestAnimationFrame(tick);
    window.__expP = { lift: a, draw: d };
    // About is sticky and the page would carry it up: hold it in place until the paper has covered it
    const live = a > 0 && a < 1;
    aboutFrame.style.transform = a > 0 ? `translateY(${Math.min(y, vh)}px)` : "";
    // hide About with opacity: a child that sets visibility: visible (Claude's sticker, popped out) would show through visibility: hidden
    aboutFrame.style.opacity = a >= 0.34 ? "0" : "";
    veil.style.display = live ? "block" : "none";
    if (live) {
      // the paper is the chart's own colour, so once About is gone it can lift without a trace
      vPaper.style.opacity = String(a < 0.34 ? seg(a, 0, 0.3) : 1 - seg(a, 0.34, 0.4));
      const g = geometry(POINTS[quality()]);
      bends.forEach((b, j) => b.setAttribute("d", shape(j, inOut(seg(a, 0.04 + j * 0.018, 0.5 + j * 0.018)), g)));
      veil.style.setProperty("--bendOp", String(1 - seg(a, 0.66, 0.8)));
    }
    head.style.opacity = String(seg(a, 0.7, 0.95));
    field.style.opacity = String(seg(a, 0.64, 0.8));
    // what is drawn stays drawn, but it shows only as much as the key does: scrolled back up into the lift, it
    // fades out with it (the constellations, the course, and the 3D stars on their canvas, glows and shadows too)
    const show = seg(a, 0.78, 1), showOp = show < 1 ? String(show) : "";
    key.style.opacity = String(show);
    if (starCanvas) starCanvas.style.opacity = showOp;
    key.style.transform = `translateY(${(1 - out(seg(a, 0.72, 1))) * 24}px)`;
    const lines = inOut(seg(d, LINES[0], LINES[1]));
    cons.forEach((c) => {
      c.el.style.opacity = showOp;
      c.ln.forEach((ln) => { ln.style.strokeDasharray = `${lines} 1`; });
      c.nm.forEach((el) => (el.style.opacity = String(seg(d, LINES[0] + 0.1, LINES[1]))));
    });
    // batch b of the stars pops in over its slot; the stars in a batch only a beat apart
    const slot = (STARS[1] - STARS[0]) / batches;
    stars.forEach((el, i) => {
      const b = Math.floor(i / BATCH), at = STARS[0] + b * slot + (i % BATCH) * slot * 0.15;
      const v = back(seg(d, at, at + slot * 0.9));
      el.style.opacity = String(Math.min(1, v)); el.style.transform = `scale(${v})`;
    });
    const cr = seg(d, COURSE[0], COURSE[1]);
    path.style.strokeDasharray = cr < 1 ? `${cr} 1` : ".004 .008";
    path.style.opacity = cr > 0 ? String(show) : "0";
    if (fix(4)) {
      // lab fix 4: the page-wide watcher times the hand-over and the drawing, and the sparkles rest while the chart
      // can't be seen (not drawn yet, or folded away: the stage goes at 0.15 of the fold)
      if (live || (drawStart !== null && d < 1)) busy();
      if (drawStart !== null && d < 1) wake(); // the stars follow the drawing: no napping while it plays
      chart.classList.toggle("rest", !(a > 0.6 && d > 0 && y < (FOLD_AT + 0.15 * FOLD_LEN) * vh));
    }
  };
  const onResize = () => { geo = null; fitExp(); draw(); };

  addEventListener("scroll", draw, { passive: true });
  addEventListener("resize", onResize);
  fitExp();
  draw();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", draw);
      removeEventListener("resize", onResize);
      veil.remove();
      chart.classList.remove("rest");
      aboutFrame.style.transform = "";
      aboutFrame.style.opacity = "";
      if (starCanvas) starCanvas.style.opacity = "";
    },
    complete: () => drawStart !== null && (window.__expT ?? clamp((performance.now() - drawStart) / PLAY_MS)) >= 1,
    // the rest of the drawing at once (the fold is starting)
    finish() { if (window.__expT === undefined) drawStart = -Infinity; draw(); },
    hurry() {
      if (drawStart === null || !Number.isFinite(drawStart)) return;
      if (!steps++) realStart = drawStart;
      if (steps >= 6) hurryTo(1400);
      else if (steps >= 3) hurryTo(2000);
    },
  };
}
