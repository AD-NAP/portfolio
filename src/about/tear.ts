// The torn hole in the About sheet, in a 520 x 400 box shared by the tear (printed on every sheet)
// and the person climbing out of it. Behind the paper: the night and the lit skyline, as in the hero.
// Worked out once, from seed 41, in the same order as the prototype, so the tear is the same tear.
import { rng } from "../lib/rng";

type Dot = { cx: string; cy: string; r: string; opacity: string };
type Rect = { x: string; y: string; width: string; height: string; fill: string };

const r = rng(41), cx = 260, cy = 190, RX = 205, RY = 148;
const pts: [number, number][] = [];
for (let i = 0; i < 100; i++) {
  const a = (i / 100) * Math.PI * 2;
  const k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7) + (r() - 0.5) * 0.06;
  pts.push([cx + Math.cos(a) * RX * k, cy + Math.sin(a) * RY * k]);
}
const P = (i: number) => pts[i].map((v) => v.toFixed(1)).join(",");

const stars: Dot[] = [];
for (let i = 0; i < 46; i++) {
  stars.push({ cx: (r() * 520).toFixed(1), cy: (40 + r() * 200).toFixed(1), r: (0.5 + r()).toFixed(2), opacity: (0.3 + r() * 0.6).toFixed(2) });
}
// each block, then its lit windows, in drawing order
const city: Rect[] = [];
for (let x = 0; x < 520;) {
  const w = 40 + r() * 50, h = 80 + r() * 130;
  city.push({ x: x.toFixed(1), y: (400 - h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), fill: r() < 0.5 ? "#141b2b" : "#0b0f18" });
  for (let wy = 400 - h + 14; wy < 390; wy += 15) {
    for (let wx = x + 7; wx < x + w - 10; wx += 13) {
      if (r() < 0.12) city.push({ x: wx.toFixed(1), y: wy.toFixed(1), width: "6", height: "5", fill: r() < 0.7 ? "#ff3b2a" : "#ff9a4a" });
    }
  }
  x += w + 4;
}

export const TEAR = {
  /** The hole's outline, as an SVG path. */
  hole: "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L") + " Z",
  stars,
  city,
  /** The two curled-up flaps of torn paper: [from point, to point, control 1, control 2]. */
  flaps: [[P(58), P(70), "40,90", "70,40"], [P(8), P(20), "500,300", "430,370"]] as const,
};
