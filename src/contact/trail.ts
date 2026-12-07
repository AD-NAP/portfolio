// Contact's island: the road from the maps, the glide down, and the postcard's reveal.
// At the end of Projects, one scroll step down plays the whole move on its own clock (no scrubbing, like the
// Experience chart, ADR 0003):
//   1. the red road picks up where it was left: at sheet 03's X, where an open sheet's road leaves it, or with
//      every map folded, out of the right edge of folded sheet 03, low on the panel;
//   2. the page glides down one screen while the road runs on, loops once and lands on the stamp;
//   3. the card arrives, the stamp and the postmark are pressed, the sun comes up on the right, the message
//      writes itself in and the links fill the address lines.
// One step up glides back to Projects and takes the road away (the next play measures it again: another map may
// be open by then). Landing on Contact any other way (a jump, the scrollbar, a reload) shows it complete, with no
// road; so does reduced motion.
// Only transforms, opacity and one growing dash array change per frame: no live filters, no full-screen masks.
// initContact(section, projects) starts it and returns dispose().
import { busy } from "../quality/pageWatch";
import { addStop } from "../scroll/steps";

const W = 1440, H = 900;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t: number) => 1 - Math.pow(1 - t, 3);
const back = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

/** The forward play, in ms: when each part runs. */
const AT = {
  edge: [0, 520], glide: [380, 1700], road: [520, 1750], card: [1150, 1650], head: [1200, 1650], stamp: [1700, 1950],
  mark: [1950, 2200], dawn: [1300, 3300], write: [2050, 3500], links: [3200, 3800],
} as const;
const END = 3800, BACK_MS = 1100;

declare global {
  interface Window {
    __contactT?: number; // test hook: holds the forward play at this point (0 to 1) once it has started
  }
}

type Pt = [number, number];
type Start = { at: Pt; kind: "x" | "map" | "edge"; sheet: number };

export function initContact(sec: HTMLElement, projects: HTMLElement): () => void {
  const q = <T extends Element = HTMLElement>(s: string) => sec.querySelector<T>(s)!;
  const trail = q<SVGSVGElement>(".cTrail"), road = trail.querySelector("path")!, note = q(".cNote");
  const card = q(".cCard"), head = q(".cHead"), corner = q(".cCorner"), stamp = q<SVGSVGElement>(".cStamp"), mark = q<SVGSVGElement>(".cPostmark");
  const edge = q(".cEdge"), land = q(".cLand"), sun = q(".cSun"), glow = q(".cGlow"), dawn = q(".cSky.dawn"), streaks = q<SVGSVGElement>(".cStreaks");
  const lines = [...sec.querySelectorAll<HTMLElement>(".cLine")], links = [...sec.querySelectorAll<HTMLElement>(".cLink")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // the frame's scale, the same as Projects' (sheets.ts) and Experience's
  let k = 1;
  const fit = () => { k = Math.min(innerWidth / W, innerHeight / H); sec.style.setProperty("--ck", String(k)); };

  // where Contact starts on the page, and where Projects' stage stops being pinned (one screen above)
  const top = () => sec.getBoundingClientRect().top + scrollY;
  const projEnd = () => top() - innerHeight;

  // ---- the road ----
  let L = 0, edgeLen = 0, shown = false, from: Start | null = null;

  /** Where the road picks up, on screen. */
  const start = (): Start => {
    const open = projects.dataset.mapOpen === "moving" ? -1 : +(projects.dataset.mapOpen ?? -1);
    const sheet = projects.querySelector(`#projSheet${open}`);
    if (open === 2 && sheet) {
      // sheet 03 open: from its X
      const x = [...sheet.querySelectorAll<SVGPathElement>("path.red")].find((p) => /l18 18/.test(p.getAttribute("d") ?? "") && p.getBoundingClientRect().width > 0);
      if (x) { const b = x.getBoundingClientRect(); return { at: [b.left + b.width / 2, b.top + b.height / 2], kind: "x", sheet: 2 }; }
    }
    if ((open === 0 || open === 1) && sheet) {
      // sheet 01 or 02 open: where its road leaves the sheet, the lowest point of the road that the sheet shows
      let best: Pt | null = null;
      for (const p of sheet.querySelectorAll<SVGPathElement>("path.red")) {
        if (/l18 18/.test(p.getAttribute("d") ?? "") || !p.getBoundingClientRect().width) continue;
        const face = p.closest(".gf")!.getBoundingClientRect(), m = p.getScreenCTM()!, len = p.getTotalLength();
        for (let s = 0; s <= len; s += 4) {
          const a = p.getPointAtLength(s), v = new DOMPoint(a.x, a.y).matrixTransform(m);
          if (v.x < face.left || v.x > face.right || v.y < face.top || v.y > face.bottom) continue;
          if (!best || v.y > best[1]) best = [v.x, v.y];
        }
      }
      if (best) return { at: best, kind: "map", sheet: open };
    }
    // every map folded: out of the right edge of sheet 03's cover, low on the panel
    const c = projects.querySelector("#projSheet2 .gtg")!.getBoundingClientRect();
    return { at: [c.right + 8 * k, c.top + c.height * 0.88], kind: "edge", sheet: 2 };
  };

  /** Lay the road from its start to the stamp, through one loop. In the section's own px; the SVG is sized to the
   *  road's box. The loop is placed from the landing point, in frame units, so it lands right at any window size. */
  const route = () => {
    from = start();
    const r = sec.getBoundingClientRect(), l = land.getBoundingClientRect();
    const S: Pt = [from.at[0] - r.left, from.at[1] - r.top], T: Pt = [l.left - r.left, l.top - r.top];
    const P = (dx: number, dy: number): Pt => [T[0] + dx * k, T[1] + dy * k];
    const C = P(-14, -174); // where the road crosses itself in the loop
    // leaving: down off a sheet's foot, down and right from the X, or out to the right from the folded cover;
    // then into the loop heading the way the loop goes on, so the join is smooth
    const c1: Pt = from.kind === "edge" ? [S[0] + 70 * k, S[1] + 4 * k] : from.kind === "x" ? [S[0] + 30 * k, S[1] + 110 * k] : [S[0], S[1] + 90 * k];
    const c2: Pt = [C[0] - 40 * k, C[1] - 120 * k];
    const segs: Pt[][] = [[c1, c2, C], [P(4, -114), P(78, -102), P(80, -164)], [P(82, -226), P(0, -240), C], [P(-24, -122), P(-4, -54), T]];
    const pts = [S, ...segs.flat()], pad = 12;
    const bx = Math.min(...pts.map((p) => p[0])) - pad, by = Math.min(...pts.map((p) => p[1])) - pad;
    const bw = Math.max(...pts.map((p) => p[0])) - bx + pad, bh = Math.max(...pts.map((p) => p[1])) - by + pad;
    const f = (p: Pt) => `${(p[0] - bx).toFixed(1)} ${(p[1] - by).toFixed(1)}`;
    Object.assign(trail.style, { left: `${bx}px`, top: `${by}px`, width: `${bw}px`, height: `${bh}px` });
    trail.setAttribute("viewBox", `0 0 ${bw.toFixed(1)} ${bh.toFixed(1)}`);
    road.setAttribute("d", `M${f(S)}` + segs.map((s) => `C${s.map(f).join(" ")}`).join(""));
    road.style.strokeWidth = String(Math.max(1.2, 1.8 * k));
    L = road.getTotalLength();
    // how much of it is still on the map: drawn first, before the page moves
    edgeLen = 0.02 * L;
    for (let s = 0; s <= L; s += L / 240) { if (road.getPointAtLength(s).y + by > -12 * k) { edgeLen = Math.max(edgeLen, s); break; } }
    // the margin note where it leaves (open sheets 01 and 02 already carry their own notes there)
    if (from.kind === "map") note.style.display = "none";
    else {
      note.style.display = "";
      note.textContent = from.kind === "x" ? "continued on sheet 04 ↓" : "continued on sheet 04 →";
      const nx = from.kind === "x" ? S[0] + 72 * k : S[0] - 6 * k - note.offsetWidth * k, ny = from.kind === "x" ? S[1] + 119 * k : S[1] - 8 * k;
      note.style.transform = `translate(${nx}px, ${ny}px) scale(${k})`;
    }
    edge.textContent = `↑ from sheet 0${from.sheet + 1}`;
  };

  /** The road drawn up to `len` px: a dash array of the road's own dashes up to there, then one long gap. */
  const drawRoad = (len: number) => {
    // none of it: hidden outright (a zero-length dash with a round cap still paints a dot where the road starts)
    if (len <= 0) { road.style.strokeDasharray = `0 ${L + 10}`; road.style.visibility = "hidden"; shown = false; return; }
    road.style.visibility = "";
    const u = 10 * k, n = Math.floor(len / u), rem = len - n * u;
    road.style.strokeDasharray = `${`${(6 * k).toFixed(2)} ${(4 * k).toFixed(2)} `.repeat(n)}${Math.min(6 * k, rem).toFixed(2)} ${L + 10}`;
    shown = true;
  };

  // ---- the postcard's reveal, at ms into the forward play ----
  let widths: number[] = [];
  const reveal = (ms: number) => {
    const c = out(seg(ms, AT.card[0], AT.card[1]));
    card.style.opacity = String(c);
    card.style.transform = `translateY(${(1 - c) * 50}px) rotate(-1.2deg)`;
    head.style.opacity = corner.style.opacity = String(seg(ms, AT.head[0], AT.head[1]));
    const s = back(seg(ms, AT.stamp[0], AT.stamp[1]));
    stamp.style.opacity = String(seg(ms, AT.stamp[0], AT.stamp[0] + 60));
    stamp.style.transform = `scale(${0.6 + 0.4 * s})`;
    mark.style.opacity = String(seg(ms, AT.mark[0], AT.mark[1]));
    // dawn: the sun comes up on the right and the sky warms with it
    const d = out(seg(ms, AT.dawn[0], AT.dawn[1]));
    dawn.style.opacity = glow.style.opacity = String(d);
    sun.style.transform = glow.style.transform = `translateY(${((1 - d) * 280).toFixed(1)}px)`;
    streaks.style.opacity = String(seg(ms, AT.dawn[0] + 1000, AT.dawn[1]) * 0.7);
    // the message writes itself in, line by line, left to right, with a soft leading edge like wet ink
    if (!widths.length) widths = lines.map((l) => l.offsetWidth);
    const total = widths.reduce((a, b) => a + b, 0) || 1;
    let at = AT.write[0];
    lines.forEach((l, i) => {
      const span = (AT.write[1] - AT.write[0]) * (widths[i] / total), p = seg(ms, at, at + span);
      at += span;
      const x = p * (widths[i] + 18);
      l.style.maskImage = l.style.webkitMaskImage = p >= 1 ? "" : `linear-gradient(90deg, #000 ${(x - 18).toFixed(1)}px, transparent ${x.toFixed(1)}px)`;
    });
    links.forEach((a, i) => {
      const v = out(seg(ms, AT.links[0] + i * 120, AT.links[0] + i * 120 + 300));
      a.style.opacity = String(v); a.style.transform = `translateX(${((1 - v) * 14).toFixed(1)}px)`;
    });
  };

  // ---- states and the glide ----
  let state: "away" | "busy" | "there" = "away", gen = 0, raf = 0, gliding = false, lastY = scrollY;
  const hideRoad = () => { drawRoad(0); trail.style.opacity = "1"; note.style.opacity = "0"; };
  const reset = () => { hideRoad(); reveal(0); };
  /** Shown complete, with no road (landed some other way, or reduced motion). */
  const complete = () => { hideRoad(); reveal(END); };

  /** Resolves when the glide is over (the card goes on writing itself in). */
  let glided = () => {};
  const play = async () => {
    state = "busy"; gliding = true;
    const arrived = new Promise<void>((r) => { glided = r; });
    const g = ++gen;
    // wait for the maps to settle (a sheet still unfolding has no final road yet)
    const w0 = performance.now();
    while (projects.dataset.mapOpen === "moving" && performance.now() - w0 < 5000) await frame(); // a switch takes about 2.2 s
    if (g !== gen) { glided(); return arrived; }
    route();
    const to = top(), t0 = performance.now();
    let y0 = -1; // taken when the glide starts, so a scroll still settling before then is carried on, not undone
    const step = (now: number) => {
      if (g !== gen) { glided(); return; }
      const ms = window.__contactT !== undefined ? window.__contactT * END : now - t0;
      if (ms >= AT.glide[0] && y0 < 0) y0 = scrollY;
      // the road: off the map first, then on down the page with the glide
      drawRoad(ms < AT.edge[1] ? seg(ms, AT.edge[0], AT.edge[1]) * edgeLen : edgeLen + inOut(seg(ms, AT.road[0], AT.road[1])) * (L - edgeLen));
      note.style.opacity = String(seg(ms, 80, 420));
      // never back against the page: a trackpad flick's momentum can't always be held (only the first wheel event
      // of a gesture can be cancelled), so if it runs ahead of the glide, the glide just carries on from there
      if (ms >= AT.glide[0] && gliding) scrollTo(0, Math.max(scrollY, y0 + (to - y0) * inOut(seg(ms, AT.glide[0], AT.glide[1]))));
      if (ms >= AT.glide[1] && gliding) { gliding = false; lastY = scrollY; glided(); }
      reveal(ms);
      busy(); // the page-wide frame watcher times this move too
      if (ms < END) raf = requestAnimationFrame(step);
      else { raf = 0; state = "there"; }
    };
    raf = requestAnimationFrame(step);
    return arrived;
  };

  const playBack = () => new Promise<void>((back) => {
    state = "busy"; gliding = true;
    const g = ++gen, y0 = scrollY, to = projEnd(), t0 = performance.now();
    const step = (now: number) => {
      if (g !== gen) return;
      const e = now - t0;
      scrollTo(0, Math.min(scrollY, y0 + (to - y0) * inOut(seg(e, 0, BACK_MS))));
      trail.style.opacity = note.style.opacity = String(1 - seg(e, 0, 500)); // the road goes as the page goes back
      busy();
      if (e < BACK_MS) raf = requestAnimationFrame(step);
      else { raf = 0; gliding = false; lastY = scrollY; reset(); state = "away"; back(); }
    };
    raf = requestAnimationFrame(step);
  });

  const onScroll = () => {
    if (gliding) return;
    const y = scrollY, down = y > lastY, pe = projEnd(), ct = top();
    lastY = y;
    if (state === "busy") return;
    if (still) {
      if (state === "away" && y > pe + innerHeight / 2) { complete(); state = "there"; }
      else if (state === "there" && y < pe + innerHeight / 2) { reset(); state = "away"; }
      return;
    }
    if (state === "away") {
      if (y >= ct - 2) { complete(); state = "there"; } // landed some other way: shown complete, no road
      else if (down && y > pe + 20) play();
    } else if (state === "there") {
      if (y <= pe) { reset(); state = "away"; } // left some other way
      else if (!down && y < ct - 20) playBack();
    }
  };
  const onResize = () => {
    fit();
    widths = [];
    if (state === "there" && shown) { route(); drawRoad(L); }
  };

  fit();
  reset();
  if (scrollY >= top() - 2) { complete(); state = "there"; }
  /** Going back up to Experience with a map open: it folds back into its slot first (through its own button, so
   *  the row and React agree), then the Experience fold plays backwards from it. */
  const foldMap = async () => {
    const k = projects.dataset.mapOpen;
    if (k === undefined || k === "-1") return;
    if (k !== "moving") projects.querySelector<HTMLButtonElement>(`#projSheet${k} .gtg`)?.click();
    const t0 = performance.now();
    while (projects.dataset.mapOpen !== "-1" && performance.now() - t0 < 4000) await frame();
  };
  // the steps: Projects, at rest (its stage pinned over the hold), reached by the fold; and Contact, by this move
  const stops = [
    addStop({ order: 5, lo: () => projects.getBoundingClientRect().top + scrollY, hi: projEnd, ms: 1600, beforeUp: foldMap }),
    addStop({ order: 6, lo: top, ms: 0, arrive: play, leave: playBack }),
  ];
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  return () => {
    gen++; cancelAnimationFrame(raf);
    stops.forEach((s) => s());
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onResize);
    sec.style.removeProperty("--ck");
  };
}
