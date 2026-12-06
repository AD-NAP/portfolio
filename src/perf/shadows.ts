// Lab fix 3: the paper strips' shadows, drawn once as pictures. In hero.css every strip and every About tail
// casts a CSS drop-shadow, a blur the browser redoes over the whole strip whenever it moves or anything in it
// changes. Here each shadow is drawn once into a small picture (at half size: a blur has no fine detail) and
// laid under its strip, so it moves with it for free.
// A back strip's shadow has the strip's outline; a front strip only holds the skyline, so its shadow has the
// skyline's outline; a tail holds a whole cut of the About sheet, so its shadow has the outline again.
import { CUTS, W, H, type Cut } from "../hero/geometry";

/** A shadow picture and where it goes, in the strip's own scene pixels. */
export type Baked = { url: string; x: number; y: number; w: number; h: number };
export type StripShadows = { back: Baked[]; front: Baked[]; tail: Baked[] };

const SCALE = 0.5, MARGIN = 48, FAR = 4000; // FAR: the shape is drawn off the canvas, so only its shadow lands on it

const box = (c: Cut) => {
  const xs = c.pts.map((p) => p[0]), ys = c.pts.map((p) => p[1]);
  const x = Math.min(...xs) - MARGIN, y = Math.min(...ys) - MARGIN;
  return { x, y, w: Math.max(...xs) + MARGIN - x, h: Math.max(...ys) + MARGIN - y };
};

/** The shadow of `shape` (drawn by fill, in scene pixels), dropped by dy and blurred like CSS drop-shadow(0 dy blur). */
function bake(c: Cut, fill: (g: CanvasRenderingContext2D) => void, dy: number, blur: number, color: string): Promise<Baked> {
  const b = box(c), w = Math.ceil(b.w * SCALE), h = Math.ceil(b.h * SCALE);
  // the shape first, clipped to the strip
  const shape = document.createElement("canvas");
  shape.width = w; shape.height = h;
  const s = shape.getContext("2d")!;
  s.setTransform(SCALE, 0, 0, SCALE, -b.x * SCALE, -b.y * SCALE);
  s.beginPath(); c.pts.forEach((p, j) => (j ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); s.clip();
  fill(s);
  // then only its shadow. A canvas blur of n is a CSS drop-shadow blur of n / 2, and neither follows the scale.
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const g = out.getContext("2d")!;
  Object.assign(g, { shadowColor: color, shadowBlur: blur * 2 * SCALE, shadowOffsetX: FAR, shadowOffsetY: dy * SCALE });
  g.drawImage(shape, -FAR, 0);
  return new Promise((done, fail) => out.toBlob((blob) => (blob ? done({ url: URL.createObjectURL(blob), ...b }) : fail(new Error("shadow")))));
}

/** The skyline (an SVG string) as a picture: only its outline matters here. */
function picture(svg: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img); img.onerror = fail;
    img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`);
  });
}

/** Every strip's shadows. `stripColor` is the theme's strip shadow (the tails' is fixed, as in hero.css). */
export async function bakeStripShadows(sky: string, stripColor: string, tailColor: string): Promise<StripShadows> {
  const skyline = await picture(sky);
  const solid = (g: CanvasRenderingContext2D) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); };
  const [back, front, tail] = await Promise.all([
    Promise.all(CUTS.map((c) => bake(c, solid, 7, 9, stripColor))),
    Promise.all(CUTS.map((c) => bake(c, (g) => g.drawImage(skyline, 0, 0, W, H), 7, 9, stripColor))),
    Promise.all(CUTS.map((c) => bake(c, solid, 6, 8, tailColor))),
  ]);
  return { back, front, tail };
}

/** Frees the pictures. */
export function freeStripShadows(s: StripShadows) {
  [...s.back, ...s.front, ...s.tail].forEach((b) => URL.revokeObjectURL(b.url));
}
