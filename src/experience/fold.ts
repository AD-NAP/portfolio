// The hand-over from Experience to Projects: once the chart is complete, it folds in thirds like a map
// (the right third over the middle, then the middle over the left), so the back of the middle panel, which
// is the cover of the map last opened (sheet 01 until one is: data-last-map on Projects), ends up on top. The folded
// strip then shrinks evenly and travels onto that sheet's real cover, and the real sheet takes over in one frame;
// the other two drop in. Scrolled back up, it plays backwards from the same sheet: an open one first folds where
// it is (parked, sheets.ts), so the strip grows from there and unfolds into the chart.
// It plays at the end of Experience's pinned track, on one fixed layer in screen pixels (like the About
// hand-over), with copies of the finished chart, made while the finished chart holds still just before. Projects
// is pulled up one screen under the track, so the whole row is on screen, at rest, when the strip lands in slot 1;
// then sheets 02 and 03 drop in (they wait with data-wait until it lands).
// An imperative island: initFold(section, projects, stars) starts it and returns dispose(), which removes the
// layer and every listener, and undoes every style it set.
import { FOLD_AT, FOLD_LEN } from "./data";
import type { ChartPlay } from "./handover";
import { busy } from "../quality/pageWatch";

/** Where the pinned track ends, in screens: the strip lands there. From HOLD, once the drawing is complete, the
 *  copies are made, in slices while the browser is idle, so the fold's first frame doesn't have to. */
const END = FOLD_AT + FOLD_LEN, HOLD = FOLD_AT - 0.1;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A face darkens as it turns away and its back lightens a little (the same shading as the Projects sheets). */
const tone = (v: number, k = 0.42) => (v > 0 ? `rgba(0,0,0,${(v * k).toFixed(3)})` : `rgba(255,255,255,${(-v * 0.14).toFixed(3)})`);

/** What the fold needs from the stars island (kurz-stars.js). */
export type Stars = { pause: (on: boolean) => void; snapshot: (copy: (src: HTMLCanvasElement) => void) => void };

declare global {
  interface Window { __fold?: number } // test helper: the fold's progress, 0 to 1
}

export function initFold(sec: HTMLElement, projects: HTMLElement, stars: Stars | null, chart: Pick<ChartPlay, "complete" | "finish">): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}; // no fold: the chart ends, Projects follows

  const stage = sec.querySelector<HTMLElement>(".expStage")!, frame = sec.querySelector<HTMLElement>(".expFrame")!;
  // The sheet the strip lands on (T): its cover, and the sheet itself while the strip stands in for it, kept all but
  // invisible (not hidden, so it stays painted and the landing frame doesn't have to paint it). Its .gs, because the
  // row island sets the sheet's own opacity. Set by aim(), whenever the fold isn't playing.
  let T = -1, target!: HTMLElement, sheet!: HTMLElement;
  const sheets = [...projects.querySelectorAll<HTMLElement>(".gi")];
  const expLen0 = sec.style.getPropertyValue("--expLen");
  sec.style.setProperty("--expLen", `${END * 100}vh`);
  // Projects starts one screen up, under the end of the track: it fills the screen as the strip lands
  projects.style.marginTop = "-100vh";
  // the sheets that drop in once the strip has landed, in turn (an attribute, not a class: React owns the class names)
  let waiting: HTMLElement[] = [];

  // the layer: paper over the chart's margins (fading in), the table under the chart, the strip's shadow, and the three panels,
  // each hinged on the right edge of the one before (the same nesting as a Projects sheet)
  const layer = document.createElement("div");
  layer.className = "expSec foldLayer";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  layer.innerHTML = '<b class="fMargin"></b><b class="fTable"></b><b class="fShadow"></b><div class="fSheet"><div class="fLift"><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div></div></div></div></div></div>';
  document.body.appendChild(layer);
  const margin = layer.querySelector<HTMLElement>(".fMargin")!, table = layer.querySelector<HTMLElement>(".fTable")!, shadow = layer.querySelector<HTMLElement>(".fShadow")!;
  const strip = layer.querySelector<HTMLElement>(".fSheet")!, lift = layer.querySelector<HTMLElement>(".fLift")!;
  const pns = [...layer.querySelectorAll<HTMLElement>(".fPn")];
  const fronts = pns.map((pn) => pn.querySelector<HTMLElement>(":scope > .fFace:not(.fBack)")!);
  const backs = pns.map((pn) => pn.querySelector<HTMLElement>(":scope > .fBack")!);

  // The back of the middle panel: sheet T's cover, copied from the real one (same component, same data, so
  // it can't drift), inside the classes its CSS is scoped under, drawn at the panel's scale. Copied when T is
  // chosen, with the sheet folded, so the copy shows it folded.
  const cover = document.createElement("div");
  cover.className = "projSec fCover";
  cover.innerHTML = '<div class="gs E"></div>';
  backs[1].prepend(cover);
  const aim = (k: number) => {
    if (k === T && target) return;
    if (target) { target.style.opacity = ""; sheet.style.opacity = ""; }
    waiting.forEach((w) => { w.removeAttribute("data-wait"); w.style.removeProperty("--dropI"); });
    T = k;
    target = sheets[T].querySelector<HTMLElement>("[data-cover]")!;
    sheet = sheets[T].querySelector<HTMLElement>(".gs") ?? target;
    const face = target.cloneNode(true) as HTMLElement;
    face.removeAttribute("data-cover");
    cover.firstElementChild!.replaceChildren(face);
    waiting = sheets.filter((_, i) => i !== T);
    waiting.forEach((w, i) => w.style.setProperty("--dropI", String(i)));
  };
  const lastMap = () => Math.max(0, Math.min(sheets.length - 1, +(projects.dataset.lastMap ?? 0) || 0));
  aim(lastMap());

  // Screen geometry, kept until the window resizes: the chart's frame (pinned, so it doesn't move). The cover's
  // own place is read on every frame (pose), so the strip lands wherever the cover really is.
  type Geo = { k: number; fx: number; fy: number; pw: number; ph: number; vh: number };
  let geo: Geo | null = null;
  const measure = (): Geo => {
    const vh = innerHeight, f = frame.getBoundingClientRect(), k = f.width / 1440;
    // the frame's place in the stage, which is pinned at the top of the screen while the fold plays
    const g = { k, fx: f.left, fy: f.top - stage.getBoundingClientRect().top, pw: f.width / 3, ph: f.height, vh };
    // panels in screen pixels; the copies inside are scaled from the 1440 x 900 design
    pns.forEach((pn, i) => { pn.style.width = `${g.pw}px`; pn.style.height = `${g.ph}px`; if (i) pn.style.left = `${g.pw}px`; });
    lift.style.perspective = `${2700 * k}px`;
    lift.style.perspectiveOrigin = `${648 * k}px ${360 * k}px`;
    cover.style.transform = `scale(${g.pw / 320})`;
    Object.assign(table.style, { left: `${f.left}px`, top: `${g.fy}px`, width: `${f.width}px`, height: `${f.height}px` });
    unbuild();
    return (geo = g);
  };

  // The cover on screen: its top-left corner, width and turn. The turn is the sum of its ancestors' turns (a sheet
  // in the row is turned a little); the corner and width then follow from its bounding box.
  const pose = () => {
    let a = 0;
    for (let e: Element | null = target; e && e !== document.body; e = e.parentElement) {
      const t = getComputedStyle(e).transform;
      if (t && t !== "none") { const m = new DOMMatrix(t); a += Math.atan2(m.b, m.a); }
    }
    const r = target.getBoundingClientRect(), c = Math.cos(a), s = Math.sin(a), q = target.offsetHeight / target.offsetWidth;
    const w = r.width / (Math.abs(c) + q * Math.abs(s)), h = w * q;
    const xs = [0, w * c, -h * s, w * c - h * s], ys = [0, w * s, h * c, w * s + h * c];
    return { x: r.left - Math.min(...xs), y: r.top - Math.min(...ys), w, deg: (a * 180) / Math.PI };
  };

  // The three copies of the finished chart, one per panel, each showing its own third. The stars are a WebGL
  // canvas, so each copy gets a 2D canvas with its third of a snapshot. The copies are made in the hold, one per
  // idle slice, with the layer laid out but hidden; when the fold starts, only the snapshot and the sparkles'
  // phase (set to the live ones' and held) are redone, so they match the chart at that moment.
  let snaps: HTMLCanvasElement[] = [], made = 0, idle = 0;
  const snapshot = () => stars?.snapshot((src) => snaps.forEach((c, i) => {
    const w = Math.round(src.width / 3);
    c.width = w; c.height = src.height;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, w, src.height);
    g.drawImage(src, i * w, 0, w, src.height, 0, 0, w, src.height);
  }));
  const copyPanel = (i: number, g: Geo) => {
    const face = fronts[i];
    face.querySelector(".expFrame")?.remove();
    const copy = frame.cloneNode(true) as HTMLElement;
    copy.style.left = "0"; copy.style.top = "0"; copy.style.opacity = "";
    copy.style.transformOrigin = "0 0";
    copy.style.transform = `scale(${g.k}) translateX(${-480 * i}px)`;
    const c = document.createElement("canvas");
    c.className = "starCanvas abs";
    c.style.left = `${480 * i}px`; c.style.width = "480px";
    copy.querySelector("canvas.starCanvas")?.replaceWith(c);
    face.prepend(copy);
    snaps[i] = c;
    void face.offsetWidth; // lay it out now, in this slice
  };
  // the copies' sparkle animations, each with the live one it follows (found once: looking them up restyles the page)
  let pairs: [Animation, Animation][] = [];
  const findSparkles = () => {
    const live = [...frame.querySelectorAll(".glint")].map((el) => el.getAnimations()[0]);
    pairs = [];
    fronts.forEach((face) => face.querySelectorAll(".glint").forEach((el, j) => {
      const a = el.getAnimations()[0], b = live[j];
      if (a && b) pairs.push([a, b]);
    }));
  };
  const syncSparkles = () => pairs.forEach(([a, b]) => { a.currentTime = b.currentTime; a.pause(); });
  // Safari has no requestIdleCallback: a short timer stands in
  const ric = typeof requestIdleCallback === "function";
  const idleCall = (fn: () => void) => (ric ? requestIdleCallback(fn, { timeout: 50 }) : setTimeout(fn, 16));
  const idleStop = (id: number) => (ric ? cancelIdleCallback(id) : clearTimeout(id));
  const unbuild = () => { made = 0; if (idle) idleStop(idle); idle = 0; };
  // make the next copy now (after the third, the stars and the sparkles); true once all are made
  const step = (g: Geo) => {
    if (made < 3) { layer.classList.toggle("kurzStars", sec.classList.contains("kurzStars")); copyPanel(made++, g); }
    else if (made === 3) { snapshot(); findSparkles(); syncSparkles(); made++; }
    return made === 4;
  };
  const buildIdle = (g: Geo) => {
    if (made === 4 || idle) return;
    idle = idleCall(() => { idle = 0; if (!step(g)) buildIdle(g); });
  };

  let landed = false, shown = false, raf = 0, lastP = 0;
  const draw = () => {
    raf = 0;
    const g = geo ?? measure(), vh = g.vh, y = -sec.getBoundingClientRect().top;
    // within a pixel of the end counts as landed (scroll positions are whole pixels, the end may not be)
    const p = END * vh - y < 1 ? 1 : clamp((y - FOLD_AT * vh) / (FOLD_LEN * vh));
    window.__fold = p;
    const on = p > 0 && p < 1, hold = y >= HOLD * vh && p < 1;
    // back into the fold: the open sheet folds where it is (parked, as large as open) and the strip takes it from
    // there; landed again, a parked sheet folds back into its slot; back on the chart, it goes home at once
    if (p < 1 && landed) projects.dispatchEvent(new Event("foldback"));
    if (p >= 1 && !landed) projects.dispatchEvent(new Event("foldland"));
    if (p <= 0 && lastP > 0) projects.dispatchEvent(new Event("foldhome"));
    lastP = p;
    // the sheet to fold from or land on: the last one opened, chosen while the fold isn't playing (or on its first
    // frame back, once the open sheet has folded); a new cover copy means the layer's copies are laid out again
    if (!on || (p < 1 && landed)) { const k = lastMap(); if (k !== T) aim(k); }
    landed = p >= 1;
    waiting.forEach((w) => w.toggleAttribute("data-wait", !landed));
    // above the hold the chart may still change: the copies are dropped and made again next time
    if (y < HOLD * vh) unbuild();
    // in the hold the layer is there but all but invisible while the copies are made, so they are laid out and
    // painted ahead (opacity, not visibility: showing it then restyles nothing inside)
    layer.style.display = hold ? "block" : "none";
    layer.style.opacity = on ? "" : "0.004";
    if (hold && chart.complete()) buildIdle(g); // the copies show the finished chart
    // the fold starts (or the window was resized during it): the drawing finishes now if it hasn't, and whatever
    // is left is made now
    if (on && !chart.complete()) { chart.finish(); unbuild(); }
    if (on && made < 4) while (!step(g));
    else if (on && !shown) { snapshot(); syncSparkles(); } // made ahead: only the stars and the sparkles' phase now
    shown = on;
    stars?.pause(p > 0);
    // the live chart: the table hides its middle, and paper fades in over its margins (the field runs past the frame
    // on wide screens); then the stage goes, and the section's own paper is the table, with Projects coming up under it.
    // The live chart itself is left alone (fading it would make it a layer of its own, a slow frame on phones).
    margin.style.opacity = String(seg(p, 0.02, 0.12));
    stage.style.opacity = p >= 0.15 ? "0" : ""; // opacity, not visibility: that would restyle the whole chart
    sec.style.background = p > 0 ? "var(--paper)" : "";
    table.style.display = margin.style.display = p < 0.15 ? "block" : "none";
    // the last moment of the travel (the strip is within a fraction of a pixel): the real sheet shows behind the strip,
    // its shadow and the folded panels that peek past the cover's edge, with only its cover still hidden
    const late = on && p >= 0.98;
    sheet.style.opacity = on && !late ? "0.004" : "";
    target.style.opacity = late ? "0" : ""; // opacity, not visibility: that would restyle the whole map inside
    if (!hold) return; // in the hold too, so the layer is already in place when the fold starts
    busy(); // lab fix 4: the page-wide watcher times the fold

    // fold: right third over the middle, then the middle over the left; then travel, ending flat on the cover
    const f2 = inOut(seg(p, 0, 0.28)), f1 = inOut(seg(p, 0.24, 0.52)), tr = inOut(seg(p, 0.52, 1));
    const rel = [0, -179 * f1 - tr, -178 * f2 - 2 * tr];
    let A = 0;
    pns.forEach((pn, i) => {
      if (i) pn.style.transform = `rotateY(${rel[i]}deg)`;
      A += rel[i];
      const s = Math.sin((A * Math.PI) / 180);
      fronts[i].querySelector<HTMLElement>(".fSh")!.style.background = tone(s);
      backs[i].querySelector<HTMLElement>(".fSh")!.style.background = tone(-s, 0.3);
    });
    // under the cover once folded: hidden while it travels, so nothing shares its plane as it lies flat
    fronts[0].style.visibility = pns[2].style.visibility = tr > 0 ? "hidden" : "";

    // the strip: from the chart's left third to the cover, scaled evenly and turned to the cover's turn,
    // with a small lift on the way
    const c = tr > 0 ? pose() : { x: g.fx, y: g.fy, w: g.pw, deg: 0 }, up = Math.sin(tr * Math.PI);
    const s = lerp(1, c.w / g.pw, tr) * (1 + up * 0.03), deg = lerp(0, c.deg, tr);
    const x = lerp(g.fx, c.x, tr), yy = lerp(g.fy, c.y, tr) - up * 40 * g.k;
    strip.style.transform = `translate(${x}px, ${yy}px) rotate(${deg}deg) scale(${s})`;
    // its shadow grows in to match the real sheet's (330.6 x 600 sheet units, 0 22px 40px -22px)
    const u = (g.pw * s) / 320;
    Object.assign(shadow.style, {
      opacity: late ? "0" : String(seg(tr, 0, 0.3)), transform: `translate(${x}px, ${yy}px) rotate(${deg}deg)`, width: `${330.6 * u}px`, height: `${600 * u}px`,
      borderRadius: `${4 * u}px`, boxShadow: `0 ${22 * u}px ${40 * u}px ${-22 * u}px var(--shadow)`,
    });
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(draw); };
  // the layout settles first (Projects fits itself to the window in its own resize handler), then measure again
  const onResize = () => { geo = null; later(); };
  const onTheme = () => { if (shown) snapshot(); };

  addEventListener("scroll", draw, { passive: true });
  addEventListener("resize", onResize);
  addEventListener("themechange", onTheme);
  later();

  return () => {
    cancelAnimationFrame(raf);
    unbuild();
    removeEventListener("scroll", draw);
    removeEventListener("resize", onResize);
    removeEventListener("themechange", onTheme);
    layer.remove();
    stars?.pause(false);
    if (expLen0) sec.style.setProperty("--expLen", expLen0); else sec.style.removeProperty("--expLen");
    sec.style.background = stage.style.opacity = sheet.style.opacity = target.style.opacity = "";
    projects.style.marginTop = "";
    waiting.forEach((w) => w.removeAttribute("data-wait"));
    delete window.__fold;
  };
}
