// The series drawings: helpers, sky and generic city, the tower, the equipment, people. Hundredths of a unit, y down, foot at 0,0.
import type { Art, PartDef } from "../popup";

type G = CanvasRenderingContext2D;
export const C = {
  ink: "#141b25", night: "#1c2633", navy: "#263547", slate: "#35475d", steel: "#4d6279", mist: "#7d90a5", fog: "#aebccb", pale: "#d7e0e9",
  paper: "#f6f3ec", red: "#ff2836", heat: "#ffab2e", cool: "#3fa7f2", fresh: "#2cc3b0", violet: "#8f73ee", magenta: "#e2479c", lit: "#ffd796", concrete: "#8b949e", used: "#8d97a3",
};
export const P = (g: G, d: string, c: string | CanvasGradient) => { g.fillStyle = c; g.fill(new Path2D(d)); };
export const L = (g: G, d: string, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); };
export const R = (g: G, x: number, y: number, w: number, h: number, c: string | CanvasGradient) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const O = (g: G, x: number, y: number, a: number, b: number, c: string | CanvasGradient, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fillStyle = c; g.fill(); };
export const V = (g: G, y0: number, y1: number, ...c: string[]) => { const k = g.createLinearGradient(0, y0, 0, y1); c.forEach((q, i) => k.addColorStop(i / (c.length - 1), q)); return k; };
export const H = (g: G, x0: number, x1: number, ...c: string[]) => { const k = g.createLinearGradient(x0, 0, x1, 0); c.forEach((q, i) => k.addColorStop(i / (c.length - 1), q)); return k; };
export const on = (g: G, f: () => void) => { g.save(); g.globalCompositeOperation = "source-atop"; f(); g.restore(); };
export const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const mix = (a: string, b: string, t: number) => { const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`; };
export const text = (g: G, s: string, x: number, y: number, size: number, c: string, align: CanvasTextAlign = "center", w = 700) => { g.font = `${w} ${size}px "Segoe UI", Arial, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = c; g.fillText(s, x, y); };
export const metal = (g: G, x: number, y: number, w: number, h: number, a = "#dfe6ec", b = "#8e9cab") => { R(g, x, y, w, h, V(g, y, y + h, a, "#f3f6f8", b, mix(b, "#000000", 0.25))); };
export const bolts = (g: G, pts: [number, number][], c = "#5c6978") => pts.forEach(([x, y]) => { O(g, x, y, 1.6, 1.6, c); O(g, x - 0.5, y - 0.5, 0.7, 0.7, "#eef3f7"); });

// ---------------------------------------------------------------- the sky and the city

export const sky: Art = { box: [-1800, -1250, 1800, 0], dense: 0.8, draw: (g) => {
  R(g, -1800, -1250, 3600, 1250, V(g, -1250, 0, "#7f95ad", "#a9bac9", "#d3d9dc", "#ece6dc"));
  const q = seeded(4);
  for (let i = 0; i < 26; i++) { const x = -1800 + q() * 3600, y = -1180 + q() * 800, s = 0.6 + q() * 1.4; g.globalAlpha = 0.16; for (let k = 0; k < 9; k++) O(g, x + (q() - 0.5) * 300 * s, y + (q() - 0.5) * 40 * s, 90 * s, 20 * s, "#ffffff"); }
  g.globalAlpha = 1;
} };
/** An office block with its window grid. */
const block = (g: G, q: () => number, x: number, w: number, h: number, a: string, b: string, style: number) => {
  R(g, x, -h, w, h, H(g, x, x + w, mix(a, "#ffffff", 0.12), a, b));
  if (style === 1) P(g, `M${x} ${-h} L${x + w * 0.5} ${-h - 30} L${x + w} ${-h}Z`, a);
  if (style === 2) { R(g, x + w * 0.3, -h - 22, w * 0.4, 22, b); L(g, `M${x + w / 2} ${-h - 22} v-44`, b, 2); }
  if (style === 3) P(g, `M${x} ${-h} L${x + w} ${-h - 46} L${x + w} ${-h}Z`, b);
  const cx = Math.max(3, Math.round(w / 11)), cy = Math.round(h / 12);
  for (let i = 0; i < cx; i++) for (let j = 0; j < cy; j++) { const t = q(); R(g, x + 3 + (i * (w - 6)) / cx, -h + 6 + j * 12, (w - 6) / cx - 2.2, 7.5, t < 0.06 ? "#f0d9a8" : mix(a, t < 0.5 ? "#ffffff" : "#22303f", 0.1 + q() * 0.2)); }
};
export const cityFar: Art = { box: [-1500, -620, 1500, 0], dense: 1.4, draw: (g) => {
  const q = seeded(31);
  for (let x = -1480; x < 1440;) { const w = 50 + q() * 62, d = 1 - Math.min(1, Math.abs(x + 520) / 800), h = 120 + q() * 130 + d * 260; block(g, q, x, w, h, "#9fb0c0", "#8b9eb1", Math.floor(q() * 4)); x += w + 4 + q() * 20; }
} };
export const cityNear: Art = { box: [-1500, -560, -330, 0], dense: 1.8, draw: (g) => {
  const q = seeded(77);
  for (const [x, w, h, s] of [[-1400, 90, 230, 0], [-1290, 80, 330, 2], [-1190, 100, 280, 3], [-1070, 84, 420, 1], [-970, 96, 480, 0], [-860, 70, 380, 2], [-775, 104, 450, 3], [-655, 78, 340, 0], [-560, 92, 270, 1], [-450, 84, 200, 2]] as number[][]) block(g, q, x, w, h, "#7790a6", "#5e778f", s);
} };
/** The tall towers downtown: seen behind the roof too. */
export const cityTall: Art = { box: [-1000, -960, 800, 0], dense: 1.3, draw: (g) => {
  const q = seeded(12);
  for (const [x, w, h, s] of [[-960, 92, 700, 2], [-846, 84, 820, 0], [-744, 100, 930, 3], [-620, 80, 760, 1], [-522, 92, 860, 0], [-410, 80, 660, 2], [395, 76, 640, 1], [490, 88, 740, 3], [600, 74, 600, 0]] as number[][]) block(g, q, x, w, h, "#b0bfcd", "#9fb0c1", s);
} };
// ---------------------------------------------------------------- the tower

export const TW = 330; // half width
export const LV = { b: 0, g: 180, f1: 310, f: 440, f3: 660, f4: 790, roof: 920 };
const jag = (seed: number, y0: number, y1: number, amp: number, x = 0) => { const q = seeded(seed), p: [number, number][] = []; for (let y = y0; y <= y1; y += 9 + q() * 9) p.push([x + (q() - 0.5) * amp + Math.sin(y / 70) * amp * 0.9, y]); p.push([x, y1]); return p; };
const TEAR = jag(5, -LV.roof - 14, -LV.g, 34), CORE = jag(9, -LV.roof - 14, -LV.g, 20, 16);
export const facadePrint = (g: G) => {
  const top = -LV.roof, bot = -LV.g, q = seeded(61);
  R(g, -TW, top, TW * 2, bot - top, H(g, -TW, TW, "#323c48", "#262f39", "#1c232c"));
  const rows = 20, cols = 22, gh = (bot - top - 130) / rows, gw = (TW * 2 - 16) / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -TW + 8 + i * gw, y = top + 10 + j * gh, lit = q() < 0.05, d = (i / cols) * 0.5 + (j / rows) * 0.5 + (q() - 0.5) * 0.16;
    const sheen = Math.exp(-Math.pow((i - 5 - j * 0.42) / 2.6, 2)) * 0.6 + Math.exp(-Math.pow((i - 15 - j * 0.3) / 1.6, 2)) * 0.32;
    const base = mix("#566474", "#232c37", Math.max(0, Math.min(1, d)));
    R(g, x + 1.4, y + 1.4, gw - 2.8, gh * 0.68, lit ? "#e8c88f" : V(g, y, y + gh, base, base));
    if (!lit) { g.globalAlpha = sheen; R(g, x + 1.4, y + 1.4, gw - 2.8, gh * 0.68, V(g, y, y + gh, "#c6d0da", "#8d9cac")); g.globalAlpha = 1; }
    else { R(g, x + 4, y + gh * 0.42, gw * 0.4, gh * 0.24, "#5a4a3a"); }
    R(g, x + 1.4, y + gh * 0.74, gw - 2.8, gh * 0.2, "#2b3a4b");
  }
  for (let i = 0; i <= cols; i++) { const x = -TW + 8 + i * gw; L(g, `M${x} ${top} V${bot - 120}`, i % 4 ? "#1a2430" : "#5d7288", i % 4 ? 1.6 : 4); }
  for (let j = 0; j <= rows; j += 1) L(g, `M${-TW} ${top + 8 + j * gh} H${TW}`, j % 4 ? "#17202b" : "#49607a", j % 4 ? 1.6 : 3.4);
  // lobby
  R(g, -TW, bot - 122, TW * 2, 122, V(g, bot - 122, bot, "#1d2834", "#33465a"));
  for (let i = 0; i < 12; i++) { const x = -TW + 12 + i * 54; R(g, x, bot - 104, 48, 104, V(g, bot - 104, bot, "#b9995f", "#e6c88f", "#6f6146")); R(g, x, bot - 104, 48, 104, "rgba(30,44,60,0.45)"); L(g, `M${x + 24} ${bot - 104} v104`, "#1b2530", 2); }
  R(g, -TW, bot - 126, TW * 2, 12, "#6d8196"); R(g, -80, bot - 134, 160, 20, "#8496a8"); R(g, -80, bot - 118, 160, 4, "#1b2530");
  // brushed stone edges and a parapet
  R(g, -TW, top, 14, bot - top, H(g, -TW, -TW + 14, "#6f8397", "#3a4c60")); R(g, TW - 14, top, 14, bot - top, H(g, TW - 14, TW, "#334456", "#1a242f"));
  R(g, -TW, top - 14, TW * 2, 24, V(g, top - 14, top + 10, "#8fa0b1", "#3f5265"));
};
const trace = (g: G, pts: [number, number][], edge: number) => { g.beginPath(); g.moveTo(edge, pts[0][1]); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(edge, pts[pts.length - 1][1]); g.closePath(); };
const sheetArt = (side: -1 | 1, pts: [number, number][], core: [number, number][], y0: number, y1: number, paint: (g: G) => void): Art => ({ box: side < 0 ? [0, y0, TW + 60, y1] : [-TW - 60, y0, 0, y1], draw: (g) => {
  // pivot is the outer edge of the tower, so the sheet rolls back to it
  g.save(); g.translate(side < 0 ? TW : -TW, 0);
  trace(g, side < 0 ? core : pts.map(([x, y]): [number, number] => [x, y]), side * (TW + 1)); g.fillStyle = "#fbf9f4"; g.fill();
  g.save(); g.clip(); L(g, "M" + core.map(([x, y]) => `${x - 6} ${y}`).join(" L"), "#dcd8cf", 2); g.restore();
  g.save(); trace(g, side < 0 ? pts : core.map(([x, y]): [number, number] => [x + 8, y]), side * (TW + 1)); g.clip(); paint(g); g.restore();
  g.restore();
} });
export const faceL = sheetArt(-1, TEAR, CORE, -LV.roof - 14, -LV.g, facadePrint);
export const faceR = sheetArt(1, TEAR, CORE, -LV.roof - 14, -LV.g, facadePrint);
export const groundPrint = (g: G) => {
  R(g, -1600, -LV.g, 3200, LV.g, V(g, -LV.g, 0, "#5b6672", "#48535f", "#394450"));
  const q = seeded(90);
  for (let i = 0; i < 1500; i++) { const y = -LV.g + 26 + q() * (LV.g - 26); O(g, -1600 + q() * 3200, y, 2 + q() * 6, 1.4 + q() * 3, ["#667280", "#414c58", "#77828e", "#2f3944"][Math.floor(q() * 4)]); }
  R(g, -1600, -LV.g, 3200, 22, V(g, -LV.g, -LV.g + 22, "#c3c8cb", "#959da4")); for (let x = -1600; x < 1600; x += 46) L(g, `M${x} ${-LV.g} v22`, "#7f888f", 1.6);
  R(g, -1600, -LV.g + 22, 3200, 7, "#6b747c");
  for (const [y, c] of [[-92, "#303a45"], [-40, "#2a333d"]] as [number, string][]) { g.beginPath(); g.moveTo(-1600, y); for (let x = -1600; x <= 1600; x += 40) g.lineTo(x, y + Math.sin(x / 90) * 7 + (q() - 0.5) * 5); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); }
};
const BT = jag(15, -LV.g, 0, 30), BC = jag(19, -LV.g, 0, 18, 14);
export const tableTop: Art = { box: [-2400, 0, 2400, 900], dense: 0.5, draw: (g) => R(g, -2400, 0, 4800, 900, V(g, 0, 900, "#2a333d", "#39434e")) };
export const groundL: Art = { box: [-1600, -LV.g, -TW, 0], dense: 1.6, draw: groundPrint };
export const groundR: Art = { box: [TW, -LV.g, 1600, 0], dense: 1.6, draw: groundPrint };
export const baseL = sheetArt(-1, BT, BC, -LV.g, 0, groundPrint);
export const baseR = sheetArt(1, BT, BC, -LV.g, 0, groundPrint);

const person = (g: G, x: number, y: number, s: number, c: string) => { g.save(); g.translate(x, y); g.scale(s, s); P(g, "M-11 0 Q-14 -30 0 -32 Q14 -30 11 0Z", c); O(g, 0, -40, 8, 9, "#c79a78"); P(g, "M-8 -42 Q-8 -52 0 -52 Q9 -52 8 -42 Q0 -46 -8 -42Z", "#2a211e"); g.restore(); };
/** The back of an ordinary floor: wall, lights, desks in print. */
export const floorBack = (h: number, seed: number, c = "#8d9cab"): Art => ({ box: [-TW + 4, -h, TW - 4, 0], draw: (g) => {
  const q = seeded(seed);
  R(g, -TW, -h, TW * 2, h, V(g, -h, 0, mix(c, "#22303f", 0.55), c, mix(c, "#ffffff", 0.18)));
  R(g, -TW, -h, TW * 2, 24, "#36465a"); for (let x = -TW + 20; x < TW; x += 84) { R(g, x, -h + 24, 50, 5, "#fff3d6"); g.globalAlpha = 0.14; P(g, `M${x} ${-h + 29} h50 l26 ${h - 60} h-102z`, "#fff3d6"); g.globalAlpha = 1; }
  for (let x = -TW + 18; x < TW - 60; x += 92) { R(g, x, -h + 36, 78, h * 0.34, V(g, -h + 36, -h * 0.5, "#b9cad6", "#dde5e9")); L(g, `M${x + 39} ${-h + 36} v${h * 0.34}`, "#7b8b9b", 2); }
  for (let x = -TW + 26; x < TW - 70; x += 70 + q() * 26) { R(g, x, -34, 58, 5, "#c9b591"); R(g, x + 3, -29, 4, 29, "#4a5866"); R(g, x + 51, -29, 4, 29, "#4a5866"); R(g, x + 16, -56, 28, 18, "#1c2631"); R(g, x + 18, -54, 24, 14, q() < 0.5 ? "#7fb0d0" : "#a8c7d8"); if (q() < 0.55) person(g, x + 68, 0, 0.95, ["#41566c", "#5b6f85", "#7a4f4f"][Math.floor(q() * 3)]); }
} });
export const roomBack = (w: number, h: number): Art => ({ box: [0, -h, w, 0], draw: (g) => {
  R(g, 0, -h, w, h, V(g, -h, 0, "#c3ccd4", "#e6e7e4")); R(g, 0, -h, w, 62, V(g, -h, -h + 62, "#2b3846", "#445468"));
  for (let x = 8; x < w; x += 30) L(g, `M${x} ${-h} v62`, "#23303d", 2);
  for (const x of [14, 108, 262, 342]) { R(g, x, -h + 80, x > 330 ? 52 : 82, 84, V(g, -h + 80, -h + 164, "#8fa9bd", "#c9d8e0", "#e7e3d6")); for (let k = 0; k < (x > 330 ? 2 : 4); k++) R(g, x + 4 + k * 20, -h + 164 - 18 - ((k * 37) % 34), 15, 18 + ((k * 37) % 34), "#7e95a8"); const ww = x > 330 ? 52 : 82; L(g, `M${x + ww / 2} ${-h + 80} v84 M${x} ${-h + 122} h${ww}`, "#55677a", 3); L(g, `M${x} ${-h + 80} h${ww} v84 h${-ww}z`, "#3f5063", 4); }
  R(g, 0, -10, w, 10, "#5c6b7a");
} });
export const plantBack = (w: number, h: number): Art => ({ box: [0, -h, w, 0], draw: (g) => {
  R(g, 0, -h, w, h, V(g, -h, 0, "#4a5867", "#76838f")); const q = seeded(44);
  for (let y = -h + 12; y < 0; y += 22) for (let x = (y % 44 ? -20 : 0); x < w; x += 44) { R(g, x + 1, y + 1, 42, 20, mix("#5b6875", "#84909b", q() * 0.5)); }
  R(g, 0, -8, w, 8, "#39444f"); R(g, 0, -h, w, 10, "#333f4b");
} });
export const slabTop: Art = { box: [-TW, 0, TW, 165], draw: (g) => { R(g, -TW, 0, TW * 2, 165, V(g, 0, 165, "#69778a", "#8593a3")); for (let x = -TW; x < TW; x += 33) L(g, `M${x} 0 V165`, "#5d6b7b", 1.4); for (let y = 0; y < 165; y += 33) L(g, `M${-TW} ${y} H${TW}`, "#5d6b7b", 1.4); } };
export const slabEdge: Art = { box: [-TW, -7, TW, 7], draw: (g) => { R(g, -TW, -7, TW * 2, 14, V(g, -7, 7, "#b4bec8", "#6d7a88")); } };
export const sideWall = (h: number): Art => ({ box: [0, -h, 165, 0], draw: (g) => { R(g, 0, -h, 165, h, H(g, 0, 165, "#4a5a6b", "#66778a")); } });

// ---------------------------------------------------------------- equipment, with a white outline

const E = 5;
export const ahu: Art = { box: [-118, -104, 118, 0], rim: E, dense: 5, draw: (g) => {
  R(g, -114, -8, 228, 8, "#2b3642"); metal(g, -116, -102, 232, 94, "#c8d2da", "#8795a3");
  const cell = (x: number, w: number) => { R(g, x, -94, w, 78, V(g, -94, -16, "#2a3440", "#45525f")); L(g, `M${x} -94 h${w} v78 h${-w}z`, "#6d7b89", 2); };
  cell(-110, 50); cell(-56, 36); cell(-16, 44); cell(32, 78);
  bolts(g, [[-112, -98], [-58, -98], [-18, -98], [30, -98], [112, -98], [-112, -12], [112, -12]]);
} };
export const duct = (n: number): Art => ({ box: [-n, -24, 0, 24], rim: 4, dense: 3, draw: (g) => {
  metal(g, -n + 2, -21, n - 4, 42, "#c3ced7", "#8493a2");
  for (let x = -n + 10; x < -30; x += 54) { R(g, x, -24, 7, 48, H(g, x, x + 7, "#eef2f5", "#7b8a98")); bolts(g, [[x + 3.5, -18], [x + 3.5, 0], [x + 3.5, 18]]); L(g, `M${x + 8} -20 L${x + 52} 20 M${x + 8} 20 L${x + 52} -20`, "rgba(90,105,120,0.28)", 1.6); }
} });
export const vav: Art = { box: [-34, -28, 34, 28], rim: E, dense: 6, draw: (g) => { metal(g, -32, -25, 64, 50, "#d5dde4", "#92a0ae"); R(g, -24, -17, 34, 34, "#25303b"); R(g, 14, -18, 14, 22, "#2f3c4a"); R(g, 17, -14, 8, 6, "#79d28f"); bolts(g, [[-28, -21], [28, -21], [-28, 21], [28, 21]]); } };
export const diffuser: Art = { box: [-34, -2, 34, 12], rim: 4, dense: 6, draw: (g) => { P(g, "M-18 0 H18 L32 9 H-32Z", V(g, 0, 10, "#f6f8f9", "#aeb9c3")); L(g, "M-13 3 H13 M-20 6 H20", "#6f7e8c", 1.4); } };
export const thermostat = (t: string): Art => ({ box: [-17, -26, 17, 26], rim: 4, dense: 8, draw: (g) => { g.beginPath(); g.roundRect(-16, -25, 32, 50, 5); g.fillStyle = V(g, -25, 25, "#ffffff", "#d3dade"); g.fill(); g.beginPath(); g.roundRect(-12, -19, 24, 22, 3); g.fillStyle = "#1c2733"; g.fill(); text(g, t, 0, -7.5, 10, "#eaf4fb"); O(g, -6, 13, 4, 4, C.mist); O(g, 6, 13, 4, 4, C.mist); } });
export const chiller: Art = { box: [-158, -118, 158, 0], rim: E, dense: 5, draw: (g) => {
  for (const x of [-124, -20, 96]) { R(g, x, -22, 30, 22, "#2c3743"); R(g, x - 6, -5, 42, 5, "#1f2832"); }
  const barrel = (x: number, y: number, w: number, r: number, a: string, b: string) => { P(g, `M${x} ${y - r} H${x + w} Q${x + w + 14} ${y} ${x + w} ${y + r} H${x} Q${x - 14} ${y} ${x} ${y - r}Z`, V(g, y - r, y + r, a, "#f0f4f7", b, mix(b, "#0c1218", 0.45))); for (const q of [x + 2, x + w - 10]) { R(g, q, y - r - 3, 8, r * 2 + 6, V(g, y - r, y + r, "#dfe6eb", "#6d7c8a")); } };
  barrel(-138, -40, 270, 22, "#a9bccd", "#4c6580"); barrel(-120, -84, 218, 17, "#c4b3ae", "#7b5a56");
  P(g, "M-40 -102 q0 -14 18 -14 h48 q22 0 22 20 l0 14 h-88z", V(g, -116, -84, "#7d8f9f", "#3a4a5b")); O(g, -8, -98, 15, 15, H(g, -23, 7, "#cfd8df", "#7d8d9c")); O(g, -8, -98, 8, 8, "#25303b");
  metal(g, 104, -110, 46, 62, "#e6ebef", "#a4b0bb"); R(g, 110, -104, 34, 20, "#1c2733"); L(g, "M113 -90 l6 -5 l6 3 l8 -8 l8 4", "#66d29a", 1.8); O(g, 116, -74, 3, 3, C.red); O(g, 126, -74, 3, 3, "#66d29a"); O(g, 136, -74, 3, 3, C.heat);
  L(g, "M-146 -40 h-14 M-128 -84 h-30", "#4d6279", 13); text(g, "CHILLER", -10, -40, 15, "#22313f", "center", 800);
} };
export const pump: Art = { box: [-46, -52, 50, 0], rim: E, dense: 6, draw: (g) => { R(g, -42, -8, 86, 8, "#2b3642"); R(g, -6, -38, 46, 28, V(g, -38, -10, "#6c8fae", "#3f6585", "#25435c")); for (let x = -2; x < 38; x += 6) L(g, `M${x} -37 v26`, "#2b4c67", 1.8); O(g, -20, -24, 20, 20, H(g, -40, 0, "#7ba0bf", "#2f536f")); O(g, -20, -24, 9, 9, "#1d3242"); R(g, -28, -52, 16, 14, H(g, -28, -12, "#9eb8cc", "#44637c")); R(g, -32, -52, 24, 5, "#c5d4df"); } };
export const coolingTower: Art = { box: [-100, -150, 100, 0], rim: E, dense: 5, draw: (g) => {
  for (const x of [-88, 76]) R(g, x, -18, 12, 18, "#2c3743");
  P(g, "M-94 -14 V-108 H94 V-14Z", V(g, -108, -14, "#c9d3da", "#94a2af")); R(g, -84, -100, 168, 78, "#33414f");
  for (let j = 0; j < 9; j++) L(g, `M-82 ${-96 + j * 9} h164`, j % 2 ? "#7c8d9c" : "#a9b7c3", 4);
  R(g, -96, -22, 192, 12, V(g, -22, -10, "#5f9dc4", "#2f6a92")); P(g, "M-60 -108 L-68 -138 H68 L60 -108Z", V(g, -138, -108, "#dbe3e8", "#8c9ba9"));
  R(g, -70, -146, 140, 9, "#aab8c4"); L(g, "M-94 -108 h188", "#6d7c8a", 3); bolts(g, [[-88, -104], [88, -104], [-88, -18], [88, -18]]);
} };
export const pipe = (len: number, c: string, dark: string): Art => ({ box: [-9, -len, 9, 0], rim: 2.5, dense: 4, draw: (g) => { R(g, -7, -len, 14, len, H(g, -7, 7, c, "#ffffff", c, dark)); for (let y = -len + 20; y < -10; y += 70) R(g, -9, y, 18, 6, H(g, -9, 9, "#e6ecf0", "#7d8c9a")); } });
export const tag = (s: string, sub: string, c: string = C.mist): Art => { const w = Math.max(136, s.length * 19 + 38, sub.length * 10 + 26), x = -w / 2; return { box: [x - 2, -34, -x + 2, 34], rim: 5, dense: 5, draw: (g) => { g.beginPath(); g.roundRect(x, -32, w, 64, 12); g.fillStyle = C.night; g.fill(); R(g, x, -14, 8, 28, c); text(g, s, 3, -6, 33, "#ffffff", "center", 800); text(g, sub, 3, 20, 18.5, C.pale, "center", 600); } }; };
export const label = (s: string): Art => { const ls = s.split("\n"), w = Math.max(...ls.map((q) => q.length)) * 10 + 38, h = ls.length * 24 + 18; return { box: [-w / 2, -h / 2 - 1, w / 2, h / 2 + 1], rim: 4, dense: 6, draw: (g) => { R(g, -w / 2, -h / 2, w, h, C.night); R(g, -w / 2, -h / 2, 9, h, C.mist); ls.forEach((q, i) => text(g, q, 5, (i - (ls.length - 1) / 2) * 24, 19, "#ffffff", "center", 700)); } }; };
export const post: Art = { box: [-8, -700, 8, 0], dense: 2, rim: 2, draw: (g) => R(g, -7, -700, 14, 700, H(g, -7, 7, "#8d9aa8", "#cfd8df", "#6d7b89")) };
export const redRing = (w: number, h: number): Art => ({ box: [-w / 2 - 6, -h / 2 - 6, w / 2 + 6, h / 2 + 6], dense: 5, draw: (g) => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 14); g.strokeStyle = C.red; g.lineWidth = 6; g.stroke(); } });
export const arrow = (c: string): Art => ({ box: [-22, -12, 24, 12], dense: 5, rim: 2, draw: (g) => P(g, "M-20 -5 Q-8 -9 4 -5 L4 -11 L22 0 L4 11 L4 5 Q-8 1 -20 5Z", c) });
export const token: Art = { box: [-18, -18, 18, 18], rim: 4, dense: 7, draw: (g) => { O(g, 0, 0, 16, 16, C.heat); on(g, () => O(g, -4, -5, 13, 11, "#ffc765")); P(g, "M0 -12 Q9 -3 8 4 Q7 11 0 11 Q-7 11 -8 4 Q-8 0 -4 -3 Q-3 1 -1 1 Q2 -4 0 -12Z", "#fff6de"); } };
export const desk: Art = { box: [-60, -74, 60, 0], dense: 4, draw: (g) => { R(g, -56, -36, 112, 6, V(g, -36, -30, "#e0c9a0", "#a98f66")); R(g, -50, -30, 6, 30, "#4d5a68"); R(g, 44, -30, 6, 30, "#4d5a68"); R(g, -20, -70, 46, 28, "#19232d"); R(g, -17, -67, 40, 22, V(g, -67, -45, "#9fc6de", "#5d90b4")); R(g, 0, -42, 6, 7, "#2b3743"); R(g, -8, -38, 22, 3, "#2b3743"); R(g, -44, -44, 12, 9, "#b9c3cb"); } };

// ---------------------------------------------------------------- people, no outline

const skin = "#c99873";
const legs: Art = { box: [-20, -62, 22, 0], draw: (g) => { P(g, "M-15 -60 H15 L14 -6 Q20 -4 20 0 L4 0 L2 -44 L-2 0 L-16 0 Q-16 -6 -14 -8Z", "#26323f"); } };
const torso = (c: string, vest: boolean): Art => ({ box: [-24, -74, 24, 4], draw: (g) => { P(g, "M-21 0 Q-24 -56 -12 -68 H12 Q24 -56 21 0Z", c); on(g, () => { P(g, "M-7 -70 L0 -54 L7 -70Z", "#f2f2ef"); if (vest) { R(g, -22, -34, 44, 6, "#f4f6f4"); R(g, -13, -70, 5, 70, "#f4f6f4"); R(g, 8, -70, 5, 70, "#f4f6f4"); } else L(g, "M0 -54 V0", mix(c, "#000000", 0.3), 2); }); } });
const head = (helmet: boolean): Art => ({ box: [-24, -54, 26, 4], draw: (g) => { R(g, -5, -8, 10, 12, "#b3835f"); P(g, "M-17 -28 Q-18 -2 2 -2 Q19 -4 18 -28 Q18 -44 0 -44 Q-17 -44 -17 -28Z", skin); if (helmet) { P(g, "M-21 -30 Q-20 -52 1 -52 Q21 -52 22 -30 L25 -28 L-21 -28Z", "#f7f7f4"); L(g, "M0 -52 V-32", "#cfd4d7", 3); } else P(g, "M-19 -24 Q-22 -50 2 -50 Q20 -50 19 -30 Q8 -36 -2 -36 Q-12 -34 -14 -22Z", "#231d1c"); O(g, 2, -24, 2.6, 3.4, "#1d1a1a"); O(g, 13, -24, 2.4, 3.4, "#1d1a1a"); L(g, "M3 -11 Q9 -7 14 -12", "#7e4a39", 2.2); } });
const armA = (c: string): Art => ({ box: [-9, -9, 9, 58], draw: (g) => { O(g, 0, 0, 7.4, 7.4, c); P(g, "M-7 0 H7 L6 43 H-5.5Z", c); O(g, 0, 48, 6.5, 7.5, skin); on(g, () => L(g, "M-6 42 H7", mix(c, "#000000", 0.3), 3)); } });
export const man = (c: string, vest: boolean): Record<string, PartDef> => ({ armB: { art: armA(mix(c, "#000000", 0.36)), at: [12, -113], layer: -1 }, legs: { art: legs, at: [0, 0], layer: 0 }, torso: { art: torso(c, vest), at: [0, -56], layer: 0.6 }, head: { art: head(vest), at: [0, -122], layer: 1.2 }, arm: { art: armA(mix(c, "#000000", 0.2)), at: [-12, -113], layer: 1.8 } });
