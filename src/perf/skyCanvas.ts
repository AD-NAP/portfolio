// Lab fix 6: the skyline drawn into canvases instead of nine live SVG copies. In the SVG every block's lit
// windows sit under a blur filter (#glow), and each strip holds a whole copy of the skyline, so every time a
// step of windows switches on, the browser redoes nine blurs over the skyline while the sun is setting.
// Here the skyline is drawn once into two pictures, one per row of blocks, (at the screen's pixel scale), each lit window's glow is a
// small picture blurred once, and each strip has a canvas of its own slice: when the step of lights changes,
// a strip copies its slice of the picture and stamps the lit windows' glows on top. That is 24 small redraws
// over the whole sunset instead of nine blurs a frame.
// The flickering windows go on a second canvas per strip that carries the .flk animation, so they flicker
// the same way (and freeze and pause the same way) as before.
// initSkyCanvas(hero12, frame) draws now, again on resize and theme change, and returns { set(n), dispose }.
import { BLOCKS as RAW, WIN_STEPS } from "../hero/skyline.js";
import { CUTS, W, H } from "../hero/geometry";
import { fix } from "./flags";

/** The scene box a strip's canvas covers: its cut's outline. */
export const SKY_BOX = CUTS.map((c) => {
  const xs = c.pts.map((p) => p[0]);
  const x = Math.floor(Math.min(...xs)), r = Math.ceil(Math.max(...xs));
  return { x, y: 0, w: r - x, h: H };
});

type Op = { x: number; y: number; w: number; h: number; f: string; s?: string };
type Win = { x: number; y: number; c: string; flk: boolean; step: number };
type SkyBlock = { row: number; tx: number; ty: number; rot: number; ops: Op[]; lit: Win[] };
const BLOCKS = RAW as SkyBlock[];

const SIGMA = 5, PAD = 3 * SIGMA; // the #glow filter's blur, and how far its glow reaches past the window
const WIN = { w: 10, h: 8 };

/** One lit window's glow and the window itself, as the #glow filter draws it: the blur twice, then the window. */
function sprite(color: string, k: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil((WIN.w + 2 * PAD) * k); c.height = Math.ceil((WIN.h + 2 * PAD) * k);
  const g = c.getContext("2d")!;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = color;
  // a canvas shadow blur of n is a gaussian of n / 2; the shape itself is drawn far off the canvas, so only its
  // blurred shadow lands (the same trick as shadows.ts, as Safari's canvas has no ctx.filter to rely on)
  const FAR = 4000;
  Object.assign(g, { shadowColor: color, shadowBlur: 2 * SIGMA * k, shadowOffsetX: FAR * k, shadowOffsetY: 0 });
  for (let i = 0; i < 2; i++) g.fillRect(PAD - FAR, PAD, WIN.w, WIN.h);
  Object.assign(g, { shadowColor: "transparent", shadowBlur: 0, shadowOffsetX: 0 });
  g.fillRect(PAD, PAD, WIN.w, WIN.h);
  return c;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** The skyline's two rows of blocks (back, then front), drawn in that order, each with its own lit windows on top. */
const ROWS = [...new Set(BLOCKS.map((b) => b.row))];

/** One row of the skyline without its lit windows, at k pixels per scene px, in the theme's building colours. */
function base(k: number, fills: Record<string, string>, row: number) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
  const g = c.getContext("2d")!;
  for (const b of BLOCKS) {
    if (b.row !== row) continue;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.translate(b.tx, b.ty); g.rotate(rad(b.rot));
    for (const o of b.ops) {
      g.fillStyle = fills[o.f] ?? o.f;
      g.fillRect(o.x, o.y, o.w, o.h);
      if (o.s) { g.strokeStyle = o.s; g.lineWidth = 1; g.strokeRect(o.x, o.y, o.w, o.h); }
    }
  }
  return c;
}

type Lit = Win & { b: SkyBlock };
const LIT: Lit[] = BLOCKS.flatMap((b) => b.lit.map((w) => ({ ...w, b })));

export function initSkyCanvas(hero12: HTMLElement, frame: HTMLElement) {
  const mains = [...hero12.querySelectorAll<HTMLCanvasElement>("canvas.skyMain")];
  const flks = [...hero12.querySelectorAll<HTMLCanvasElement>("canvas.skyFlk")];
  let k = 1, pics: HTMLCanvasElement[] = [], sprites: Record<string, HTMLCanvasElement> = {};
  let shown = -1, want = 0;

  // the pixels per scene px: the hero's fit scale (fit.ts) times the screen's, capped like the other canvases
  const scale = () => {
    const s = Math.max(frame.clientWidth / W, frame.clientHeight / H);
    return Math.min(3, s * Math.min(devicePixelRatio || 1, fix(2) ? 1.5 : 2));
  };

  const build = () => {
    k = scale();
    const css = getComputedStyle(hero12);
    const fills = { "#1a2236": css.getPropertyValue("--bld1").trim(), "#080b12": css.getPropertyValue("--bld2").trim() };
    pics = ROWS.map((row) => base(k, fills, row));
    sprites = Object.fromEntries([...new Set(LIT.map((l) => l.c))].map((c) => [c, sprite(c, k)]));
    SKY_BOX.forEach((bx, i) => {
      for (const cv of [mains[i], flks[i]]) { cv.width = Math.ceil(bx.w * k); cv.height = Math.ceil(bx.h * k); }
    });
    shown = -1; draw();
  };

  // the lit windows of steps below n, stamped into one strip's canvases
  const stamp = (i: number, n: number) => {
    const bx = SKY_BOX[i], m = mains[i].getContext("2d")!, f = flks[i].getContext("2d")!;
    const slice = (g: CanvasRenderingContext2D, pic: HTMLCanvasElement) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(pic, bx.x * k, bx.y * k, bx.w * k, bx.h * k, 0, 0, bx.w * k, bx.h * k);
    };
    for (const [g, cv] of [[m, mains[i]], [f, flks[i]]] as const) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
    // row by row, as the SVG draws them: the front row's blocks cover the back row's windows and their glow
    ROWS.forEach((row, r) => {
      slice(m, pics[r]);
      if (r > 0) { // the flickering windows have a canvas of their own, so the front row is cut out of it too
        f.globalCompositeOperation = "destination-out"; slice(f, pics[r]); f.globalCompositeOperation = "source-over";
      }
      for (const l of LIT) {
        if (l.step >= n || l.b.row !== row) continue;
        // a window outside this strip's box (with its glow) can be skipped: the block's turn is under a degree
        const wx = l.b.tx + l.x;
        if (wx + WIN.w + PAD + 4 < bx.x || wx - PAD - 4 > bx.x + bx.w) continue;
        const g = l.flk ? f : m;
        g.setTransform(k, 0, 0, k, -bx.x * k, -bx.y * k);
        g.translate(l.b.tx, l.b.ty); g.rotate(rad(l.b.rot));
        g.drawImage(sprites[l.c], l.x - PAD, l.y - PAD, WIN.w + 2 * PAD, WIN.h + 2 * PAD);
      }
    });
  };

  const draw = () => {
    if (!pics.length || want === shown) return;
    shown = want;
    const t0 = performance.now();
    for (let i = 0; i < SKY_BOX.length; i++) stamp(i, want);
    ((window as unknown as { __skyMs?: number[] }).__skyMs ??= []).push(performance.now() - t0); // test hook: ms per redraw
  };

  let t = 0;
  const onResize = () => { clearTimeout(t); t = window.setTimeout(() => { if (scale() !== k) build(); }, 150); };
  addEventListener("resize", onResize);
  addEventListener("themechange", build);
  build();

  return {
    /** Shows the windows of the first n steps (0 to WIN_STEPS). Redraws only when n changes. */
    set(n: number) { want = Math.max(0, Math.min(WIN_STEPS, n)); draw(); },
    dispose() { clearTimeout(t); removeEventListener("resize", onResize); removeEventListener("themechange", build); },
  };
}
