// The hand-over from Experience to Projects: once the chart is complete, it folds in thirds like a map
// (the right third over the middle, then the middle over the left), so the back of the middle panel, which
// is sheet 01's cover, ends up on top. The folded strip then shrinks evenly and travels onto sheet 01's real
// cover, and the real sheet takes over in one frame.
// It plays at the end of Experience's pinned track, on one fixed layer in screen pixels (like the About
// hand-over), with copies of the finished chart. Projects is pulled up under the track so the real cover is
// in place, centred on the screen, when the strip lands.
// An imperative island: initFold(section, projects, stars) starts it and returns dispose(), which removes the
// layer and every listener, and undoes every style it set.
import { FOLD_AT, FOLD_LEN } from "./data";

/** Where the pinned track ends, in screens: the strip lands there. */
const END = FOLD_AT + FOLD_LEN;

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

export function initFold(sec: HTMLElement, projects: HTMLElement, stars: Stars | null): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}; // no fold: the chart ends, Projects follows

  const stage = sec.querySelector<HTMLElement>(".expStage")!, frame = sec.querySelector<HTMLElement>(".expFrame")!;
  const target = projects.querySelector<HTMLElement>("[data-cover]")!; // sheet 01's cover
  const sheet = target.closest<HTMLElement>(".gi") ?? target;
  const expLen0 = sec.style.getPropertyValue("--expLen");
  sec.style.setProperty("--expLen", `${END * 100}vh`);

  // the layer: the table under the chart while its margins fade, the strip's shadow, and the three panels,
  // each hinged on the right edge of the one before (the same nesting as a Projects sheet)
  const layer = document.createElement("div");
  layer.className = "expSec foldLayer";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  layer.innerHTML = '<b class="fTable"></b><b class="fShadow"></b><div class="fSheet"><div class="fLift"><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div><div class="fPn">'
    + '<div class="fFace"><b class="fSh"></b></div><div class="fFace fBack"><b class="fSh"></b></div></div></div></div></div></div>';
  document.body.appendChild(layer);
  const table = layer.querySelector<HTMLElement>(".fTable")!, shadow = layer.querySelector<HTMLElement>(".fShadow")!;
  const strip = layer.querySelector<HTMLElement>(".fSheet")!, lift = layer.querySelector<HTMLElement>(".fLift")!;
  const pns = [...layer.querySelectorAll<HTMLElement>(".fPn")];
  const fronts = pns.map((pn) => pn.querySelector<HTMLElement>(":scope > .fFace:not(.fBack)")!);
  const backs = pns.map((pn) => pn.querySelector<HTMLElement>(":scope > .fBack")!);

  // The back of the middle panel: sheet 01's cover, copied from the real one (same component, same data, so
  // it can't drift), inside the classes its CSS is scoped under, drawn at the panel's scale.
  const cover = document.createElement("div");
  cover.className = "projSec fCover";
  cover.innerHTML = '<div class="gs E"></div>';
  const coverFace = target.cloneNode(true) as HTMLElement;
  coverFace.removeAttribute("data-cover");
  cover.firstElementChild!.appendChild(coverFace);
  backs[1].prepend(cover);

  // Screen geometry, kept until the window resizes: the chart's frame (pinned, so it doesn't move). Projects is
  // pulled up so sheet 01's cover is centred on the screen at the end of the track. The cover's own rect is read
  // on every frame, so the strip lands wherever the cover really is.
  type Geo = { k: number; fx: number; fy: number; pw: number; ph: number; vh: number };
  let geo: Geo | null = null;
  const measure = (): Geo => {
    const vh = innerHeight, f = frame.getBoundingClientRect(), c = target.getBoundingClientRect(), pr = projects.getBoundingClientRect();
    const k = f.width / 1440, off = c.top - pr.top, M = off + (vh + c.height) / 2;
    projects.style.marginTop = `${-M}px`;
    projects.style.scrollMarginTop = `${vh - M}px`; // a link to #projects lands on the end of the fold, sheet 01 in place
    // the frame's place in the stage, which is pinned at the top of the screen while the fold plays
    const g = { k, fx: f.left, fy: f.top - stage.getBoundingClientRect().top, pw: f.width / 3, ph: f.height, vh };
    // panels in screen pixels; the copies inside are scaled from the 1440 x 900 design
    pns.forEach((pn, i) => { pn.style.width = `${g.pw}px`; pn.style.height = `${g.ph}px`; if (i) pn.style.left = `${g.pw}px`; });
    lift.style.perspective = `${2700 * k}px`;
    lift.style.perspectiveOrigin = `${648 * k}px ${360 * k}px`;
    cover.style.transform = `scale(${g.pw / 320})`;
    Object.assign(table.style, { left: `${f.left}px`, top: `${g.fy}px`, width: `${f.width}px`, height: `${f.height}px` });
    built = false;
    return (geo = g);
  };

  // The three copies of the finished chart, one per panel, each showing its own third. The stars are a WebGL
  // canvas, so each copy gets a 2D canvas with its third of a fresh snapshot. The sparkles are set to the live
  // ones' phase and held there. Made each time the fold starts, so they always match the chart.
  let built = false, snaps: HTMLCanvasElement[] = [];
  const snapshot = () => stars?.snapshot((src) => snaps.forEach((c, i) => {
    const w = Math.round(src.width / 3);
    c.width = w; c.height = src.height;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, w, src.height);
    g.drawImage(src, i * w, 0, w, src.height, 0, 0, w, src.height);
  }));
  const build = (g: Geo) => {
    layer.classList.toggle("kurzStars", sec.classList.contains("kurzStars"));
    const live = [...frame.querySelectorAll(".glint")];
    snaps = fronts.map((face, i) => {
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
      copy.querySelectorAll(".glint").forEach((el, j) => {
        const a = el.getAnimations()[0], b = live[j]?.getAnimations()[0];
        if (a && b) { a.currentTime = b.currentTime; a.pause(); }
      });
      return c;
    });
    snapshot();
    built = true;
  };

  let landed = false, raf = 0;
  const draw = () => {
    raf = 0;
    const g = geo ?? measure(), vh = g.vh, y = -sec.getBoundingClientRect().top;
    const c = target.getBoundingClientRect(); // where the real cover is now: the strip lands on it
    const p = clamp((y - FOLD_AT * vh) / (FOLD_LEN * vh));
    window.__fold = p;
    const on = p > 0 && p < 1;
    if (p < 1 && landed) projects.dispatchEvent(new Event("foldback")); // back into the fold: an open sheet folds
    landed = p >= 1;
    if (on && !built) { layer.style.display = "block"; build(g); }
    if (!on) built = false;
    layer.style.display = on ? "block" : "none";
    stars?.pause(p > 0);
    // the live chart: its margins (the field runs past the frame on wide screens) fade while the table hides its
    // middle; then the stage goes, and the section's own paper is the table, with Projects coming up under it
    frame.style.opacity = on ? String(1 - seg(p, 0.02, 0.12)) : "";
    stage.style.visibility = p >= 0.15 ? "hidden" : "";
    sec.style.background = p > 0 ? "var(--paper)" : "";
    table.style.display = p < 0.15 ? "block" : "none";
    // the last moment of the travel (the strip is within a fraction of a pixel): the real sheet shows behind the strip,
    // its shadow and the folded panels that peek past the cover's edge, with only its cover still hidden
    const late = on && p >= 0.98;
    sheet.style.visibility = on && !late ? "hidden" : "";
    target.style.visibility = late ? "hidden" : "";
    if (!on) return;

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

    // the strip: from the chart's left third to the cover, scaled evenly, with a small lift on the way
    const up = Math.sin(tr * Math.PI);
    const s = lerp(1, c.width / g.pw, tr) * (1 + up * 0.03);
    const x = lerp(g.fx, c.left, tr), yy = lerp(g.fy, c.top, tr) - up * 40 * g.k;
    strip.style.transform = `translate(${x}px, ${yy}px) scale(${s})`;
    // its shadow grows in to match the real sheet's (330.6 x 600 sheet units, 0 22px 40px -22px)
    const u = (g.pw * s) / 320;
    Object.assign(shadow.style, {
      opacity: late ? "0" : String(seg(tr, 0, 0.3)), transform: `translate(${x}px, ${yy}px)`, width: `${330.6 * u}px`, height: `${600 * u}px`,
      borderRadius: `${4 * u}px`, boxShadow: `0 ${22 * u}px ${40 * u}px ${-22 * u}px var(--shadow)`,
    });
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(draw); };
  // the layout settles first (Projects fits itself to the window in its own resize handler), then measure again
  const onResize = () => { geo = null; later(); };
  const onTheme = () => { if (built) snapshot(); };

  addEventListener("scroll", draw, { passive: true });
  addEventListener("resize", onResize);
  addEventListener("themechange", onTheme);
  later();

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("scroll", draw);
    removeEventListener("resize", onResize);
    removeEventListener("themechange", onTheme);
    layer.remove();
    stars?.pause(false);
    if (expLen0) sec.style.setProperty("--expLen", expLen0); else sec.style.removeProperty("--expLen");
    sec.style.background = stage.style.visibility = frame.style.opacity = sheet.style.visibility = target.style.visibility = "";
    projects.style.marginTop = projects.style.scrollMarginTop = "";
    delete window.__fold;
  };
}
