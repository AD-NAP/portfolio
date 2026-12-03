// The paper map of Singapore: land, sea, the far shore, printed roads, green and water, town names. Hundredths of a unit,
// y down, drawn in map units x 100 (network.ts `project`), so a station at map (x, y) is at art (100x, -100y).
// The rail lines are not printed here: they are ribbons over the paper, so they can draw themselves (see the scene).
import type { Art } from "../popup";
import { H, L, O, P, R, V, mix, seeded, text } from "./art";
import { ISLAND, ISLETS, JOHOR, project } from "./network";

type G = CanvasRenderingContext2D;
const pt = (ll: [number, number]): [number, number] => { const [x, y] = project(ll); return [x * 100, -y * 100]; };
const path = (lls: [number, number][], close = true) => lls.map(pt).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + (close ? "Z" : "");

export const MAPC = { sea: "#9fb4c3", seaDeep: "#8aa3b5", land: "#efe4c9", landEdge: "#d9c9a4", far: "#b9b99b", green: "#b8c99a", water: "#9cc0d0", road: "#e0cda4", roadEdge: "#c8b085", ink: "#6b5a45" };

// Major roads, schematic, [lat, lon]
const ROADS: [number, number][][] = [
  [[1.335, 103.66], [1.34, 103.72], [1.335, 103.76], [1.325, 103.8], [1.322, 103.84], [1.33, 103.87], [1.335, 103.91], [1.34, 103.95], [1.355, 103.99]], // across the middle
  [[1.288, 103.845], [1.32, 103.846], [1.35, 103.855], [1.38, 103.86], [1.395, 103.855]], // to the north
  [[1.3, 103.66], [1.31, 103.72], [1.305, 103.77], [1.29, 103.8], [1.275, 103.83], [1.272, 103.85]], // south-west
  [[1.282, 103.862], [1.3, 103.9], [1.315, 103.94], [1.34, 103.98]], // east coast
  [[1.335, 103.775], [1.38, 103.77], [1.44, 103.772]], // north-west
  [[1.395, 103.745], [1.4, 103.8], [1.395, 103.86], [1.39, 103.92], [1.37, 103.96]], // across the north
  [[1.34, 103.72], [1.38, 103.745]],
];
export const ROAD_PTS = ROADS;
const GREEN: [number, number][][] = [
  [[1.35, 103.8], [1.372, 103.795], [1.392, 103.81], [1.385, 103.835], [1.362, 103.838], [1.346, 103.823]], // the central nature reserve
  [[1.4, 103.69], [1.43, 103.71], [1.425, 103.74], [1.4, 103.72]],
  [[1.36, 103.955], [1.372, 103.975], [1.36, 103.985], [1.352, 103.97]],
];
const WATER: [number, number][][] = [
  [[1.342, 103.815], [1.348, 103.828], [1.343, 103.835], [1.337, 103.825]],
  [[1.375, 103.81], [1.381, 103.818], [1.376, 103.826], [1.37, 103.817]],
  [[1.34, 103.722], [1.345, 103.73], [1.338, 103.735], [1.334, 103.727]],
  [[1.312, 103.74], [1.318, 103.75], [1.312, 103.755], [1.307, 103.746]],
];
const TOWNS: [string, number, number][] = [
  ["Woodlands", 1.444, 103.79], ["Yishun", 1.42, 103.845], ["Ang Mo Kio", 1.372, 103.86], ["Toa Payoh", 1.336, 103.858], ["Jurong", 1.345, 103.705],
  ["Tampines", 1.355, 103.935], ["Changi", 1.37, 104.0], ["Punggol", 1.412, 103.92], ["Bukit Panjang", 1.38, 103.776], ["City", 1.288, 103.866], ["Tuas", 1.315, 103.635],
];

const SHEET = [-940, -660, 940, 420] as const;
export const MAP_SHEET = SHEET;

export const map: Art = { box: SHEET, dense: 3.5, draw: (g) => {
  const [x0, y0, x1, y1] = SHEET, q = seeded(19);
  // the sea, with a soft print grain and a few wave dabs
  R(g, x0, y0, x1 - x0, y1 - y0, V(g, y0, y1, MAPC.seaDeep, MAPC.sea, MAPC.seaDeep));
  g.globalAlpha = 0.16;
  for (let i = 0; i < 260; i++) { const x = x0 + q() * (x1 - x0), y = y0 + q() * (y1 - y0); L(g, `M${x} ${y} q6 -3 12 0 t12 0`, "#ffffff", 1.4); }
  g.globalAlpha = 1;
  // the far shore
  P(g, path(JOHOR), MAPC.far);
  text(g, "JOHOR BAHRU", -140, -560, 26, mix(MAPC.ink, MAPC.far, 0.35), "center", 700);
  // the island and islets: an edge band, then the land
  for (const poly of [ISLAND, ...ISLETS]) { g.save(); g.lineJoin = "round"; L(g, path(poly), MAPC.landEdge, 10); g.restore(); P(g, path(poly), MAPC.land); }
  // print mottle on the land
  g.save(); g.clip(new Path2D(path(ISLAND)));
  for (let i = 0; i < 900; i++) { const x = -820 + q() * 1640, y = -420 + q() * 700; O(g, x, y, 4 + q() * 14, 3 + q() * 8, q() < 0.5 ? "#e8dcbd" : "#f5ecd6"); }
  for (const p of GREEN) P(g, path(p), MAPC.green);
  for (const p of WATER) P(g, path(p), MAPC.water);
  g.lineCap = "round"; g.lineJoin = "round";
  for (const r of ROADS) L(g, path(r, false), MAPC.roadEdge, 7);
  for (const r of ROADS) L(g, path(r, false), MAPC.road, 4.2);
  // a fine street grid in the city
  g.globalAlpha = 0.35;
  for (let i = 0; i < 70; i++) { const [cx, cy] = pt([1.29 + q() * 0.06, 103.82 + q() * 0.07]); L(g, `M${cx} ${cy} l${(q() - 0.5) * 40} ${(q() - 0.5) * 40}`, MAPC.roadEdge, 1.6); }
  g.globalAlpha = 1;
  g.restore();
  for (const [s, la, lo] of TOWNS) { const [x, y] = pt([la, lo]); text(g, s.toUpperCase(), x, y, s === "City" ? 22 : 15, mix(MAPC.ink, MAPC.land, 0.25), "center", 650); }
  // a compass and a scale bar in a corner, as on a printed map
  const cx = 820, cy = 330;
  O(g, cx, cy, 34, 34, "#f3ead3"); L(g, `M${cx} ${cy - 30} L${cx + 9} ${cy} L${cx} ${cy + 30} L${cx - 9} ${cy}Z`, MAPC.ink, 2); P(g, `M${cx} ${cy - 30} L${cx + 9} ${cy} L${cx - 9} ${cy}Z`, MAPC.ink);
  text(g, "N", cx, cy - 46, 18, MAPC.ink);
  const km5 = (5 / 3.1) * 100; // 1 unit is about 3.1 km
  R(g, -880, 340, km5, 8, MAPC.ink); R(g, -880 + km5 / 2, 340, km5 / 2, 8, "#f3ead3"); text(g, "5 km", -880 + km5 / 2, 368, 16, MAPC.ink);
  // a pale border, as a printed sheet
  g.lineWidth = 6; g.strokeStyle = "#f3ead3"; g.strokeRect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20);
} };

/** A station dot: white with a dark ring, printed on a small disc card. */
export const dot: Art = { box: [-9, -9, 9, 9], dense: 8, draw: (g) => { O(g, 0, 0, 8.5, 8.5, "#2a2f36"); O(g, 0, 0, 6, 6, "#ffffff"); } };
/** A home dot (line 97): a small house mark. */
export const home: Art = { box: [-8, -9, 8, 7], dense: 8, draw: (g) => P(g, "M-6 6 V-2 L0 -8 L6 -2 V6Z", "#5b4a3a") };
/** A dashed white walk ring, never red, so it is never read as the highlight. */
export const walkRing = (r: number): Art => ({ box: [-r - 4, -r - 4, r + 4, r + 4], dense: 4, draw: (g) => { g.setLineDash([7, 6]); g.beginPath(); g.arc(0, 0, r, 0, 7); g.strokeStyle = "#ffffff"; g.lineWidth = 3.5; g.stroke(); } });
/** The red highlight ring with a white core, so it never reads as the red line. */
export const ring = (w: number, h: number): Art => ({ box: [-w / 2 - 8, -h / 2 - 8, w / 2 + 8, h / 2 + 8], dense: 5, draw: (g) => {
  g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7);
  g.strokeStyle = "#ffffff"; g.lineWidth = 11; g.stroke(); g.strokeStyle = "#ff2836"; g.lineWidth = 5.5; g.stroke();
} });
/** The pale planning pencil line (line 10). */
export const pencilDash = (len: number): Art => ({ box: [0, -4, len, 4], dense: 4, draw: (g) => { R(g, 0, -2, len, 4, H(g, 0, len, "#7d6e5a", "#93846f", "#7d6e5a")); } });
