// The rail kit: the ground under the map in section, the viaduct, trains, buses, the debate scale, flats, forest and small cards.
// Hundredths of a unit, y down, foot at 0,0 unless a note says otherwise. Drawn for any video in this kit.
import type { Art } from "../popup";
import { C, H, L, O, P, R, V, metal, mix, on, seeded, text } from "./art";

type G = CanvasRenderingContext2D;
const rr = (g: G, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); };

// ---------------------------------------------------------------- the section: the plinth's front face, under the map
// Drawn from y 0 (the map's surface) down to y 340. Width matches the map sheet (map.ts MAP_SHEET): x -940 to 940.
export const SEC = {
  w: 940, d: 340,
  layers: [[0, 26, "#7a5a3c"], [26, 140, "#7e8b90"], [140, 250, "#b08d5c"], [250, 340, "#8d8b88"]] as [number, number, string][],
  box: { x0: -170, x1: 170, y0: 40, y1: 190, concourse: 108, platform: 160 },
  tunL: { x0: -560, x1: -170, y0: 140, y1: 190 }, tunR: { x0: 170, x1: 440, y0: 140, y1: 190 },
  deep: { x0: 470, x1: 930, y0: 272, y1: 318 },
  portal: -560,
};
const tube = (g: G, x0: number, x1: number, y0: number, y1: number) => {
  rr(g, x0, y0, x1 - x0, y1 - y0, 18, "#5a5d61");
  rr(g, x0 + 4, y0 + 5, x1 - x0 - 8, y1 - y0 - 10, 14, V(g, y0, y1, "#2c3036", "#3e434a", "#23272c"));
  for (let x = x0 + 18; x < x1 - 6; x += 26) L(g, `M${x} ${y0 + 5} V${y1 - 5}`, "#4c5158", 1.6);
  R(g, x0 + 6, y1 - 12, x1 - x0 - 12, 3, "#9aa3ad");
};
export const section: Art = { box: [-SEC.w, 0, SEC.w, SEC.d], dense: 3, draw: (g) => {
  const q = seeded(23);
  for (const [a, b, c] of SEC.layers) R(g, -SEC.w, a, SEC.w * 2, b - a, V(g, a, b, mix(c, "#ffffff", 0.08), c, mix(c, "#000000", 0.12)));
  // grain: clay speckle, sand strokes, granite flecks
  for (let i = 0; i < 1600; i++) {
    const x = -SEC.w + q() * SEC.w * 2, y = q() * SEC.d;
    const c = y < 26 ? "#5e432c" : y < 140 ? "#6c787d" : y < 250 ? "#c49f6a" : q() < 0.5 ? "#6f6d6b" : "#b4b1ac";
    O(g, x, y, 1 + q() * 3, 0.8 + q() * 1.6, c);
  }
  for (const y of [26, 140, 250]) L(g, `M${-SEC.w} ${y} ` + Array.from({ length: 48 }, (_, i) => `L${-SEC.w + i * 40} ${y + Math.sin(i * 1.7) * 3}`).join(" "), "#00000033", 2);
  tube(g, SEC.tunL.x0, SEC.tunL.x1 + 10, SEC.tunL.y0, SEC.tunL.y1);
  tube(g, SEC.tunR.x0 - 10, SEC.tunR.x1, SEC.tunR.y0, SEC.tunR.y1);
  tube(g, SEC.deep.x0, SEC.deep.x1, SEC.deep.y0, SEC.deep.y1);
  // the station box: concrete shell, concourse, platform, stairs, the glass at the platform edge
  const b = SEC.box;
  R(g, b.x0 - 14, b.y0 - 14, b.x1 - b.x0 + 28, b.y1 - b.y0 + 28, "#a9a59c");
  R(g, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, V(g, b.y0, b.y1, "#e7e1d3", "#d6cfbf"));
  R(g, b.x0, b.concourse, b.x1 - b.x0, 8, "#a9a59c");
  R(g, b.x0, b.platform, b.x1 - b.x0, 6, "#8c877e");
  R(g, b.x0, b.platform + 6, b.x1 - b.x0, b.y1 - b.platform - 6, "#4a4c50");
  R(g, b.x0 + 4, b.y1 - 12, b.x1 - b.x0 - 8, 3, "#9aa3ad");
  P(g, `M${b.x0 + 30} ${b.platform} L${b.x0 + 80} ${b.concourse + 8} L${b.x0 + 92} ${b.concourse + 8} L${b.x0 + 42} ${b.platform}Z`, "#b9b2a4");
  for (let i = 0; i < 7; i++) L(g, `M${b.x0 + 34 + i * 7} ${b.platform - i * 7} h12`, "#8c877e", 1.5);
  // lights on the ceilings
  for (let x = b.x0 + 20; x < b.x1; x += 40) { R(g, x, b.y0 + 2, 18, 3, "#fff6dc"); R(g, x, b.concourse + 9, 18, 3, "#fff6dc"); }
  // the shelter door in the right end wall (shown when its cover is torn off)
  R(g, b.x1 - 30, b.concourse + 14, 26, 44, "#55636f"); R(g, b.x1 - 27, b.concourse + 17, 20, 38, H(g, b.x1 - 27, b.x1 - 7, "#7b8b98", "#9fb0bd", "#6c7c89"));
  O(g, b.x1 - 12, b.concourse + 36, 3, 3, "#2e3a44");
  // grass and kerb along the very top
  R(g, -SEC.w, 0, SEC.w * 2, 5, "#7f9a56");
} };
/** The plinth's skin before the tear: plain stacked paper edge, in two halves that roll back to the outer edges. side -1 is the left half (pivot at its left edge). */
const jag = (seed: number) => { const q = seeded(seed), p: [number, number][] = []; for (let y = 0; y <= SEC.d; y += 8 + q() * 8) p.push([(q() - 0.5) * 30 + Math.sin(y / 40) * 18, y]); p.push([0, SEC.d]); return p; };
const SEAM = jag(41);
const skinPrint = (g: G) => {
  R(g, -SEC.w, 0, SEC.w * 2, SEC.d, V(g, 0, SEC.d, "#e9dfc8", "#d9ccb0"));
  const q = seeded(7);
  for (let y = 6; y < SEC.d; y += 7 + q() * 5) L(g, `M${-SEC.w} ${y} H${SEC.w}`, "#c9b996", 1);
};
export const skin = (side: -1 | 1): Art => ({ box: side < 0 ? [0, 0, SEC.w + 40, SEC.d] : [-SEC.w - 40, 0, 0, SEC.d], dense: 2.2, draw: (g) => {
  g.save(); g.translate(side < 0 ? SEC.w : -SEC.w, 0);
  g.beginPath(); g.moveTo(side * (SEC.w + 1), 0); SEAM.forEach(([x, y]) => g.lineTo(x + (side < 0 ? 0 : 6), y)); g.lineTo(side * (SEC.w + 1), SEC.d); g.closePath();
  g.fillStyle = "#fbf9f4"; g.fill(); g.save(); g.clip();
  g.translate(side < 0 ? -6 : 0, 0); skinPrint(g); g.restore(); g.restore();
} });

// ---------------------------------------------------------------- the viaduct (stands on the surface, above the left of the section)
export const viaduct: Art = { box: [-300, -190, 300, 0], dense: 4, draw: (g) => {
  for (const x of [-230, 0, 230]) { R(g, x - 16, -125, 32, 125, H(g, x - 16, x + 16, "#b7b2a8", "#d9d4ca", "#9f9a90")); P(g, `M${x - 34} -125 L${x + 34} -125 L${x + 20} -140 L${x - 20} -140Z`, "#c9c4ba"); }
  R(g, -300, -158, 600, 18, V(g, -158, -140, "#dcd7cd", "#a9a49a"));
  R(g, -300, -164, 600, 6, "#8c877e"); R(g, -290, -168, 580, 3, "#9aa3ad");
  // the platform and its canopy on the right half
  R(g, 40, -164, 250, 6, "#b5ad9e");
  for (const x of [60, 270]) R(g, x - 3, -190, 6, 26, "#6f7a85");
  R(g, 40, -194, 250, 8, V(g, -194, -186, "#8a99a7", "#5f6e7c"));
} };
/** Half-height platform doors, a row of glass panels (line 59). */
export const psdHalf: Art = { box: [-122, -30, 122, 0], dense: 6, rim: 3, draw: (g) => {
  for (let i = 0; i < 6; i++) { const x = -120 + i * 40; R(g, x, -28, 38, 28, "#5c6a76"); R(g, x + 3, -25, 32, 22, V(g, -25, -3, "#d9eef7cc", "#a9cfe0cc")); }
} };

// ---------------------------------------------------------------- trains
export type Nose = "flat" | "round";
/** A two-car train from the side, cab to the right. `empty` leaves the cab with no driver's desk (line 52). */
export const trainSide = (stripe: string, nose: Nose = "flat", body = "#eef0f1"): Art => ({ box: [-210, -64, 214, 0], rim: 4, dense: 6, draw: (g) => {
  const top = -60, bot = -10;
  for (const [x0, x1] of [[-206, -2], [2, 196]]) {
    const right = x1 === 196;
    g.beginPath();
    if (right && nose === "round") { g.moveTo(x0, top); g.lineTo(x1 - 20, top); g.quadraticCurveTo(x1 + 16, top + 4, x1 + 16, bot - 6); g.lineTo(x1 + 16, bot); g.lineTo(x0, bot); }
    else { g.moveTo(x0, top); g.lineTo(x1, top); g.lineTo(x1 + (right ? 10 : 0), top + 12); g.lineTo(x1 + (right ? 10 : 0), bot); g.lineTo(x0, bot); }
    g.closePath(); g.fillStyle = V(g, top, bot, mix(body, "#ffffff", 0.4), body, mix(body, "#6b7682", 0.35)); g.fill();
    on(g, () => {
      R(g, x0, top + 10, x1 - x0 + 30, 16, "#25313d");
      for (let x = x0 + 22; x < x1 - 20; x += 50) { R(g, x, top + 8, 18, 40, "#c9d0d6"); R(g, x + 2, top + 10, 14, 16, "#3a4754"); L(g, `M${x + 9} ${top + 8} v40`, "#8f9aa4", 1.2); }
      R(g, x0, bot - 12, x1 - x0 + 30, 7, stripe);
    });
  }
  R(g, -2, -50, 4, 34, "#7d8792");
  for (const x of [-180, -30, 30, 168]) { O(g, x - 12, -6, 7, 7, "#2a2f36"); O(g, x + 12, -6, 7, 7, "#2a2f36"); R(g, x - 22, -12, 44, 6, "#3a4048"); }
} });
/** The cab of a train, close: windscreen, and either a driver's desk or none. Foot at 0. */
export const cab = (stripe: string, driver: boolean): Art => ({ box: [-110, -150, 110, 0], rim: 4, dense: 6, draw: (g) => {
  rr(g, -104, -146, 208, 140, 26, V(g, -146, -6, "#ffffff", "#e3e7ea", "#b8c0c7"));
  rr(g, -84, -126, 168, 64, 14, "#2d3946");
  on(g, () => {
    R(g, -84, -126, 168, 64, V(g, -126, -62, "#e9eef2", "#cfd7de"));
    for (let i = 0; i < 6; i++) R(g, -78 + i * 28, -118, 20, 4, "#fff4d6");
    if (driver) { R(g, -50, -84, 100, 22, "#45525f"); O(g, 0, -96, 13, 13, "#3b2b23"); R(g, -14, -84, 28, 22, "#30506e"); }
    else { R(g, -60, -84, 120, 20, "#45525f"); for (let i = 0; i < 5; i++) O(g, -44 + i * 22, -78, 4, 3, ["#3fcf7a", "#ffd24a", "#3fcf7a", "#ff6b5b", "#3fcf7a"][i]); P(g, "M-18 -64 L-14 -100 Q0 -106 14 -100 L18 -64Z", "#6f7f8e"); R(g, -20, -66, 40, 6, "#5a6876"); }
  });
  R(g, -104, -46, 208, 12, stripe);
  O(g, -70, -28, 10, 7, "#fff3c7"); O(g, 70, -28, 10, 7, "#fff3c7");
} });
/** A train seen from above, to lie on the map along its line. */
export const trainTop = (stripe: string): Art => ({ box: [-34, -9, 34, 9], rim: 2.5, dense: 10, draw: (g) => {
  rr(g, -32, -7, 64, 14, 6, "#f4f5f6"); R(g, -28, -7, 56, 2.5, stripe); R(g, -28, 4.5, 56, 2.5, stripe); L(g, "M0 -6 V6", "#a8b0b8", 1.2);
} });
/** A small light rail train from the side. */
export const lrtSide: Art = { box: [-90, -52, 90, 0], rim: 4, dense: 6, draw: (g) => {
  rr(g, -86, -48, 172, 40, 12, V(g, -48, -8, "#ffffff", "#e6eaed", "#b6bfc7"));
  on(g, () => { R(g, -86, -40, 172, 14, "#2d3946"); R(g, -86, -16, 172, 5, "#748477"); });
  for (const x of [-56, 56]) O(g, x, -5, 6, 6, "#2a2f36");
} };

// ---------------------------------------------------------------- roads
export const bus: Art = { box: [-62, -46, 62, 0], rim: 3, dense: 6, draw: (g) => {
  rr(g, -60, -44, 120, 36, 8, V(g, -44, -8, "#f2ecd9", "#ddd3b8"));
  on(g, () => { R(g, -60, -38, 120, 12, "#2d3946"); R(g, -60, -20, 120, 7, "#3f8a4a"); });
  O(g, -36, -6, 8, 8, "#22272d"); O(g, 38, -6, 8, 8, "#22272d");
} };
export const car = (c: string): Art => ({ box: [-34, -26, 34, 0], rim: 3, dense: 6, draw: (g) => {
  P(g, "M-32 -8 L-30 -16 L-16 -18 L-8 -25 L14 -25 L22 -17 L31 -15 L32 -8Z", c);
  P(g, "M-6 -23 L12 -23 L18 -17 L-12 -17Z", "#2d3946");
  O(g, -19, -6, 6, 6, "#22272d"); O(g, 20, -6, 6, 6, "#22272d");
} });
/** A bus lane: a yellow strip with "BUS LANE" printed on it, to lie on the map. */
export const busLane = (len: number): Art => ({ box: [-len / 2, -9, len / 2, 9], dense: 5, draw: (g) => { R(g, -len / 2, -8, len, 16, "#e8c544"); for (let x = -len / 2 + 30; x < len / 2 - 30; x += 90) text(g, "BUS", x, 0, 10, "#5b4a1a", "center", 800); } });

// ---------------------------------------------------------------- the debate (chapter 2)
export const scalePost: Art = { box: [-46, -230, 46, 0], dense: 4, rim: 3, draw: (g) => {
  P(g, "M-44 0 L44 0 L30 -16 L-30 -16Z", "#6d5a43"); R(g, -7, -222, 14, 208, H(g, -7, 7, "#8a7356", "#b89a71", "#7a6448")); O(g, 0, -224, 12, 12, "#c9a96f");
} };
export const scaleBeam: Art = { box: [-190, -9, 190, 9], dense: 4, rim: 3, draw: (g) => { rr(g, -186, -6, 372, 12, 6, H(g, -186, 186, "#9a7f5d", "#c9a96f", "#9a7f5d")); O(g, 0, 0, 10, 10, "#7a6448"); } };
/** A pan hanging from its hook at 0,0, drawn downward. */
export const scalePan: Art = { box: [-80, 0, 80, 120], dense: 4, rim: 3, draw: (g) => {
  L(g, "M0 2 L-64 96 M0 2 L64 96", "#6d5a43", 3); P(g, "M-76 96 L76 96 L60 114 L-60 114Z", "#b89a71"); O(g, 0, 4, 5, 5, "#6d5a43");
} };
export const tv: Art = { box: [-84, -128, 84, 0], dense: 5, rim: 3, draw: (g) => {
  R(g, -30, -14, 8, 14, "#5b4a3a"); R(g, 22, -14, 8, 14, "#5b4a3a");
  rr(g, -82, -126, 164, 112, 14, V(g, -126, -14, "#8a6a49", "#6e5238"));
  rr(g, -66, -114, 104, 88, 16, "#2c3a3a"); O(g, 58, -96, 7, 7, "#d8c49a"); O(g, 58, -74, 7, 7, "#d8c49a");
} };
export const speech = (s: string, c = "#ffffff"): Art => ({ box: [-56, -24, 56, 24], dense: 6, rim: 3, draw: (g) => { rr(g, -52, -20, 104, 34, 10, c); P(g, "M-20 13 L-30 22 L-8 13Z", c); text(g, s, 0, -3, 15, C.ink, "center", 800); } });
/** An ink stamp card: dark blue, never red. */
export const stamp = (s: string, sub: string): Art => ({ box: [-150, -46, 150, 46], dense: 5, rim: 4, draw: (g) => {
  rr(g, -146, -42, 292, 84, 10, "#f6f1e4"); g.strokeStyle = "#263f7a"; g.lineWidth = 6; g.strokeRect(-136, -32, 272, 64);
  text(g, s, 0, -8, 30, "#263f7a", "center", 900); text(g, sub, 0, 20, 18, "#263f7a", "center", 700);
} });
/** A planning sheet that stands on a fold: a grid and a year. */
export const planSheet = (year: string): Art => ({ box: [-110, -150, 110, 0], dense: 5, rim: 3, draw: (g) => {
  R(g, -106, -146, 212, 142, "#f3ecdb"); for (let i = -100; i <= 100; i += 20) L(g, `M${i} -140 V-10 M-100 ${-140 + (i + 100) * 0.65} H100`, "#cdbf9f", 1);
  L(g, "M-80 -40 Q-20 -120 40 -70 T90 -110", "#7d6e5a", 3); text(g, year, 0, -28, 30, "#4f4232", "center", 900);
} });
export const report = (n: number): Art => ({ box: [-52, -70, 52, 0], dense: 6, rim: 3, draw: (g) => {
  R(g, -48, -66, 96, 62, "#f3ecdb"); R(g, -48, -66, 96, 14, "#7d8f9f"); for (let i = 0; i < 4; i++) R(g, -38, -42 + i * 9, 76 - i * 10, 3, "#b6a98d"); text(g, `${n}`, 34, -18, 16, "#4f4232", "center", 900);
} });

// ---------------------------------------------------------------- places on the surface
/** A block of flats, `storeys` tall: 11.8 hundredths a storey, so 25 storeys is about 295 (the deep tunnel's depth, line 95). */
export const STOREY = 11.8;
export const flats = (storeys: number, seed = 3): Art => { const h = storeys * STOREY; return { box: [-44, -h - 8, 44, 0], dense: 4, draw: (g) => {
  const q = seeded(seed);
  R(g, -40, -h, 80, h, H(g, -40, 40, "#efe9dc", "#e2dacb", "#c9bfae"));
  for (let s = 0; s < storeys; s++) { const y = -h + 3 + s * STOREY; R(g, -40, y + STOREY - 2.4, 80, 1.6, "#b7ad9b"); for (let i = 0; i < 6; i++) R(g, -35 + i * 12.5, y + 2, 8, 6, q() < 0.12 ? "#f0d9a8" : "#6f8191"); }
  R(g, -44, -h - 8, 88, 8, "#9e5a3f");
} }; };
export const forest: Art = { box: [-240, -110, 240, 0], dense: 3, draw: (g) => {
  const q = seeded(8);
  for (let i = 0; i < 46; i++) { const x = -230 + q() * 460, h = 50 + q() * 55, w = 22 + q() * 22, c = mix("#4f6b3a", "#7c9a52", q()); R(g, x - 2, -h * 0.35, 4, h * 0.35, "#5b4733"); O(g, x, -h * 0.6, w, h * 0.42, c); }
} };
export const water: Art = { box: [-140, -24, 140, 0], dense: 4, draw: (g) => { R(g, -138, -22, 276, 22, V(g, -22, 0, "#7fb6d9", "#3d7fae")); for (let x = -130; x < 130; x += 24) L(g, `M${x} -18 q6 -4 12 0`, "#d9eef7", 2); } };
export const plane: Art = { box: [-46, -20, 46, 20], dense: 6, rim: 3, draw: (g) => P(g, "M-44 2 L40 -6 Q46 -4 40 0 L-6 8 L-26 18 L-20 6 L-40 8Z", "#f2f4f6") };
/** A worn part under a wheel cover (line 77): an axle box, no cause shown. */
export const axleBox: Art = { box: [-26, -22, 26, 22], dense: 8, rim: 3, draw: (g) => { metal(g, -22, -18, 44, 36, "#c9ced3", "#6c7680"); O(g, 0, 0, 10, 10, "#59636d"); } };

// ---------------------------------------------------------------- cards in hand
export const farecard: Art = { box: [-48, -30, 48, 30], dense: 7, rim: 3, draw: (g) => { rr(g, -46, -28, 92, 56, 6, V(g, -28, 28, "#e7eef2", "#c3d0d8")); R(g, -46, 8, 92, 9, "#3a3f45"); text(g, "FARECARD", 0, -10, 12, "#3a4f63", "center", 800); } };
export const tapcard: Art = { box: [-48, -30, 48, 30], dense: 7, rim: 3, draw: (g) => { rr(g, -46, -28, 92, 56, 6, V(g, -28, 28, "#ffffff", "#dbe6ee")); for (const r of [8, 14, 20]) { g.beginPath(); g.arc(-14, 0, r, -0.8, 0.8); g.strokeStyle = "#3a6ea5"; g.lineWidth = 3; g.stroke(); } text(g, "TAP", 20, 0, 14, "#3a6ea5", "center", 900); } };
export const reader = (lit: boolean): Art => ({ box: [-36, -90, 36, 0], dense: 6, rim: 3, draw: (g) => { R(g, -10, -50, 20, 50, "#6f7a85"); rr(g, -34, -88, 68, 42, 8, "#3a4048"); rr(g, -26, -80, 52, 26, 6, lit ? "#3fcf7a" : "#566070"); } });

/** A crack in a worn line (line 65): a dark zig-zag with a pale edge, to lie on the map. */
export const crack = (seed: number): Art => ({ box: [-30, -12, 30, 12], dense: 8, draw: (g) => { const q = seeded(seed + 5); let d = "M-26 0"; for (let x = -18; x <= 26; x += 8) d += ` L${x} ${(q() - 0.5) * 16}`; L(g, d, "#f6efe0", 7); L(g, d, "#2a2f36", 3.5); } });
