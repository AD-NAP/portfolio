// The hole broken through the About sheet, in a 520 x 400 box shared by the hole (printed on every sheet) and the
// person climbing out of it. Behind it: the night and the lit skyline, as in the hero. It reads as cracked concrete:
// a jagged, chipped edge, a broken wall thickness inside it, and hairline cracks running out across the sheet,
// branching as they go, thinning to nothing.
// Worked out once: the outline and the night from seed 41 (in the prototype's order), the breaks from seed 77.
import { rng } from "../lib/rng";

type Dot = { cx: string; cy: string; r: string; opacity: string };
type Rect = { x: string; y: string; width: string; height: string; fill: string };
/** One straight piece of a crack, and its width. */
type Seg = { x1: string; y1: string; x2: string; y2: string; w: string };

const r = rng(41), cx = 260, cy = 190, RX = 205, RY = 148;
const pts: [number, number][] = [];
for (let i = 0; i < 100; i++) {
  const a = (i / 100) * Math.PI * 2;
  const k = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7) + (r() - 0.5) * 0.06;
  pts.push([cx + Math.cos(a) * RX * k, cy + Math.sin(a) * RY * k]);
}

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

// the broken edge: every other point of the outline, pushed in or out a little, with a deeper chip now and then
const j = rng(77);
const edge: [number, number][] = [];
for (let i = 0; i < 100; i += 2) {
  const [x, y] = pts[i], k = 1 + (j() - 0.5) * 0.08 + (i % 6 === 0 ? (j() - 0.62) * 0.14 : 0);
  edge.push([cx + (x - cx) * k, cy + (y - cy) * k]);
}

// the cracks: from points round the edge, out across the sheet, wandering, branching, thinning
const cracks: Seg[] = [];
const run = (x: number, y: number, a: number, len: number, w: number) => {
  for (let t = 0; t < len;) {
    const step = 8 + j() * 12; // concrete cracks run fairly straight and turn sharply, so: longer pieces, small turns
    a += (j() - 0.5) * 0.5;
    const nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
    cracks.push({ x1: x.toFixed(1), y1: y.toFixed(1), x2: nx.toFixed(1), y2: ny.toFixed(1), w: (0.35 + w * (1 - t / len)).toFixed(2) });
    if (j() < 0.16 && len - t > 34) run(nx, ny, a + (j() < 0.5 ? -1 : 1) * (0.5 + j() * 0.6), (len - t) * (0.35 + j() * 0.3), w * 0.6);
    x = nx; y = ny; t += step;
  }
};
// [which edge point, how far it runs]: longer to the sides, where there is room on the sheet; none off the top,
// where the head rises (short ones there read as stray marks)
([[2, 120], [7, 80], [12, 70], [17, 130], [22, 90], [26, 150], [31, 110], [45, 140], [48, 60]] as const)
  .forEach(([i, len]) => { const [x, y] = edge[i]; run(x, y, Math.atan2((y - cy) * 1.38, x - cx), len, 2.1); });

export const TEAR = {
  /** The hole's broken outline, as an SVG path. */
  hole: "M" + edge.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" L") + " Z",
  stars,
  city,
  /** The hairline cracks, as straight pieces (each a little thinner than the last). */
  cracks,
};
