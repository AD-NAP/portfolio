// New paper cut-outs for the live table, in the kit's convention: hundredths of a unit, y down, standing on y = 0.
import type { Art } from "../../remotion/popup";
import { C, H, L, O, P, R, V, mix, on, seeded, text } from "../../remotion/shared/art";

type G = CanvasRenderingContext2D;
const round = (g: G, x: number, y: number, w: number, h: number, r: number, c: string | CanvasGradient) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); };

/** A round paper tree: trunk and three or four canopy blobs. */
export const tree = (seed: number): Art => ({ box: [-46, -118, 46, 0], rim: 3, paper: "#eef2e2", dense: 3, draw: (g) => {
  const q = seeded(seed), greens = [["#5f9a4a", "#3f7a36"], ["#6fa852", "#487f3a"], ["#4f8c46", "#336a30"], ["#7ab158", "#538a3e"]][seed % 4];
  R(g, -5, -46, 10, 46, "#7a5a3c");
  const blobs = 3 + (seed % 2);
  for (let i = 0; i < blobs; i++) {
    const x = (q() - 0.5) * 40, y = -62 - q() * 34, r = 24 + q() * 12;
    O(g, x, y, r, r * 0.92, V(g, y - r, y + r, greens[0], greens[1]));
  }
  on(g, () => { for (let i = 0; i < 6; i++) O(g, -20 + q() * 30, -100 + q() * 40, 6, 4, "rgba(255,255,255,0.18)"); });
} });

/** A puffy paper cloud. */
export const cloud = (seed: number): Art => ({ box: [-170, -92, 170, 4], rim: 0, dense: 1.6, draw: (g) => {
  const q = seeded(seed);
  const puffs: [number, number, number][] = [[-110, -26, 40], [-60, -48, 52], [0, -60, 62], [62, -44, 50], [112, -24, 38]];
  for (const [x, y, r] of puffs) O(g, x + (q() - 0.5) * 12, y, r, r * 0.86, "#fbfbf8");
  R(g, -140, -26, 280, 28, "#fbfbf8");
  on(g, () => { R(g, -170, -14, 340, 20, "#dfe5ea"); for (const [x, y, r] of puffs) O(g, x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.35, "#ffffff"); });
} });

/** A terminal: a long low building with a glass band and its name. */
export const terminal = (name: string, w: number, roof = "#d9dde2", glass = "#7fb2d6"): Art => ({ box: [-w / 2, -66, w / 2, 0], rim: 3, dense: 3, draw: (g) => {
  R(g, -w / 2 + 4, -40, w - 8, 40, "#eef0f2");
  R(g, -w / 2 + 4, -34, w - 8, 18, V(g, -34, -16, glass, mix(glass, "#1c2633", 0.35)));
  for (let x = -w / 2 + 12; x < w / 2 - 8; x += 14) R(g, x, -34, 2, 18, "#e8ecef");
  P(g, `M${-w / 2} -40 Q0 -${66} ${w / 2} -40Z`, roof);
  L(g, `M${-w / 2 + 6} -42 Q0 -64 ${w / 2 - 6} -42`, mix(roof, "#000000", 0.18), 2);
  round(g, -22, -12, 44, 12, 3, "#26323f");
  text(g, name, 0, -6, 11, "#ffffff", "center", 800);
} });

/** The control tower. */
export const controlTower: Art = { box: [-26, -210, 26, 0], rim: 3, dense: 3, draw: (g) => {
  P(g, "M-9 0 L-6 -160 L6 -160 L9 0Z", H(g, -9, 9, "#e6e8ea", "#c4c9ce"));
  P(g, "M-24 -160 L24 -160 L18 -190 L-18 -190Z", "#d7dbe0");
  R(g, -20, -186, 40, 18, V(g, -186, -168, "#6fa7cf", "#2f5f86"));
  R(g, -12, -206, 24, 16, "#c9ced3");
  L(g, "M0 -206 V-214", "#5b6670", 2);
} };

/** An art deco terminal with a central tower (Kallang). */
export const decoTerminal: Art = { box: [-120, -120, 120, 0], rim: 3, dense: 3, draw: (g) => {
  P(g, "M-116 0 V-34 Q-116 -46 -100 -46 H100 Q116 -46 116 -34 V0Z", "#f4f1ea");
  for (let x = -100; x <= 84; x += 16) if (Math.abs(x) > 20) R(g, x, -36, 10, 22, "#87a9bf");
  R(g, -18, -96, 36, 96, "#f8f6f0");
  for (let y = -88; y < -12; y += 14) R(g, -10, y, 20, 8, "#87a9bf");
  R(g, -24, -104, 48, 10, "#e5e0d4");
  R(g, -116, -48, 232, 4, "#d8d2c4");
  L(g, "M0 -104 V-118", "#6b5a45", 2);
} };

/** A glass dome with an indoor waterfall (Jewel). */
export const glassDome: Art = { box: [-120, -100, 120, 0], rim: 3, dense: 3, draw: (g) => {
  P(g, "M-116 0 Q-116 -92 0 -94 Q116 -92 116 0Z", V(g, -94, 0, "#cfe6f2", "#8fbcd4"));
  on(g, () => {
    for (let i = -5; i <= 5; i++) L(g, `M${i * 22} 0 Q${i * 14} -60 0 -94`, "rgba(255,255,255,0.55)", 1.6);
    for (let j = 1; j < 5; j++) { const y = -j * 19; L(g, `M-120 ${y} H120`, "rgba(255,255,255,0.4)", 1.4); }
    R(g, -9, -94, 18, 94, H(g, -9, 9, "#7cc4f5", "#e9f7ff", "#5aa9de"));
    O(g, 0, -2, 42, 8, "#5fae5a"); O(g, -64, -4, 30, 10, "#6fa852"); O(g, 64, -4, 30, 10, "#6fa852");
  });
} };

/** A runway, printed flat. */
export const runway = (len: number): Art => ({ box: [-len / 2, -16, len / 2, 16], dense: 2, draw: (g) => {
  R(g, -len / 2, -14, len, 28, "#6f767c");
  for (let x = -len / 2 + 20; x < len / 2 - 20; x += 36) R(g, x, -1.5, 18, 3, "#f4f4f0");
  R(g, -len / 2 + 6, -9, 4, 18, "#f4f4f0"); R(g, len / 2 - 10, -9, 4, 18, "#f4f4f0");
} });

/** A small jet, side on. */
export const jet: Art = { box: [-60, -30, 60, 10], rim: 3, dense: 4, draw: (g) => {
  P(g, "M-56 -4 Q-58 -14 -40 -14 L44 -14 Q58 -12 58 -6 Q56 2 44 2 L-40 2Z", "#f6f7f8");
  P(g, "M-48 -14 L-58 -30 L-44 -30 L-30 -14Z", C.navy);
  P(g, "M-8 -6 L16 8 L28 8 L12 -6Z", "#d3d8dd");
  for (let x = -30; x < 40; x += 8) R(g, x, -11, 4, 4, "#41566b");
  R(g, -40, -4, 84, 2, C.steel);
} };

/** A plain sign on a post. */
export const sign = (s: string, sub = "", c: string = C.night): Art => { const w = Math.max(120, s.length * 13 + 30); return { box: [-w / 2, -96, w / 2, 0], rim: 3, dense: 3, draw: (g) => {
  R(g, -3, -50, 6, 50, "#7a5a3c");
  round(g, -w / 2 + 2, -94, w - 4, sub ? 48 : 38, 8, c);
  text(g, s, 0, sub ? -78 : -75, 17, "#ffffff", "center", 800);
  if (sub) text(g, sub, 0, -58, 11, "#ffd796", "center", 700);
} }; };

/** A giraffe. */
export const giraffe: Art = { box: [-50, -170, 50, 0], rim: 3, dense: 3, draw: (g) => {
  const hide = "#e9b45a", spot = "#9a5d2a";
  for (const x of [-30, -18, 14, 26]) R(g, x, -60, 7, 60, hide);
  P(g, "M-38 -58 Q-40 -86 -10 -88 L30 -84 Q42 -80 38 -58Z", hide);
  P(g, "M18 -84 L30 -150 L42 -148 L36 -80Z", hide);
  P(g, "M26 -152 Q30 -168 48 -160 Q52 -150 42 -146 Z", hide);
  R(g, 30, -170, 3, 10, spot); R(g, 37, -170, 3, 10, spot);
  on(g, () => { const q = seeded(5); for (let i = 0; i < 26; i++) O(g, -36 + q() * 78, -150 + q() * 120, 5, 4, spot, q() * 3); });
  O(g, 44, -156, 2, 2, "#1c1a18");
} };

/** An elephant. */
export const elephant: Art = { box: [-70, -100, 70, 0], rim: 3, dense: 3, draw: (g) => {
  const grey = V(g, -100, 0, "#a9b0b6", "#7f878e");
  P(g, "M-60 -20 Q-66 -86 -10 -88 Q40 -90 48 -56 Q60 -60 62 -40 Q64 -8 54 -2 L48 -2 Q50 -26 44 -34 L40 -2 L28 -2 L26 -24 L-30 -24 L-32 -2 L-44 -2 L-46 -24 Q-58 -22 -60 -20Z", grey);
  P(g, "M30 -80 Q14 -60 20 -40 Q34 -46 40 -70Z", "#959ca2");
  O(g, 46, -62, 2.2, 2.2, "#1c1a18");
} };

/** A flamingo. */
export const flamingo: Art = { box: [-34, -130, 34, 0], rim: 3, dense: 3.5, draw: (g) => {
  L(g, "M-2 0 V-52 M6 0 L4 -30 L0 -52", "#d9708a", 3);
  O(g, 0, -64, 22, 14, "#f39ab0");
  L(g, "M18 -66 Q34 -88 16 -108 Q6 -118 14 -126", "#f39ab0", 6);
  O(g, 16, -126, 7, 6, "#f39ab0");
  P(g, "M20 -128 L30 -122 L22 -118Z", "#2b2b2b");
} };

/** A night sky arch: moon, stars and two pairs of eyes (Night Safari). */
export const nightArch: Art = { box: [-80, -110, 80, 0], rim: 3, dense: 3, draw: (g) => {
  P(g, "M-78 0 V-60 Q-78 -108 0 -108 Q78 -108 78 -60 V0Z", V(g, -108, 0, "#1b2a44", "#2f4a3a"));
  on(g, () => {
    O(g, 40, -80, 13, 13, "#f7f0c8"); O(g, 46, -84, 11, 11, "#1b2a44");
    const q = seeded(9); for (let i = 0; i < 14; i++) O(g, -70 + q() * 120, -100 + q() * 50, 1.6, 1.6, "#ffffff");
    for (const [x, y] of [[-30, -30], [6, -22]]) { O(g, x, y, 4, 3, "#ffe27a"); O(g, x + 12, y, 4, 3, "#ffe27a"); }
    O(g, -60, 0, 30, 18, "#24402c"); O(g, 50, 0, 34, 16, "#24402c");
  });
} };

/** A boat on a river bend (River Safari). */
export const riverBoat: Art = { box: [-80, -70, 80, 0], rim: 3, dense: 3, draw: (g) => {
  P(g, "M-76 0 Q-70 -26 -30 -24 Q20 -22 76 -30 V0Z", V(g, -30, 0, "#5fa9d6", "#2f78a8"));
  P(g, "M-30 -26 L30 -26 L22 -12 L-24 -12Z", "#e9e2d0");
  R(g, -18, -46, 36, 20, "#fbfaf6"); P(g, "M-22 -46 L22 -46 L16 -56 L-16 -56Z", "#c0563f");
  O(g, -58, -40, 16, 22, "#4f8c46"); O(g, 60, -44, 14, 24, "#6fa852");
} };

/** A bright parrot on a perch (Bird Paradise). */
export const parrot: Art = { box: [-46, -120, 46, 0], rim: 3, dense: 3.5, draw: (g) => {
  R(g, -3, -40, 6, 40, "#7a5a3c"); R(g, -30, -44, 60, 6, "#7a5a3c");
  P(g, "M-8 -44 Q-22 -70 -6 -98 Q8 -112 20 -98 Q26 -84 16 -66 Q6 -50 2 -44Z", "#e2473b");
  P(g, "M2 -44 Q-6 -20 -12 6 L-4 6 Q4 -18 10 -46Z", "#2f6fc0");
  P(g, "M-6 -86 Q-18 -70 -10 -54 Q2 -62 4 -78Z", "#f2c230");
  P(g, "M18 -98 Q30 -96 26 -86 Q22 -90 18 -90Z", "#2b2b2b");
  O(g, 10, -96, 2.4, 2.4, "#1c1a18");
} };

/** A dashed outline: something planned, not built. */
export const ghost = (w: number, h: number, s: string): Art => ({ box: [-w / 2, -h, w / 2, 0], rim: 0, dense: 3, draw: (g) => {
  g.setLineDash([10, 7]); g.lineWidth = 4; g.strokeStyle = "#4f6278";
  round(g, -w / 2 + 3, -h + 3, w - 6, h - 6, 10, "rgba(244,236,218,0.9)");
  g.beginPath(); g.roundRect(-w / 2 + 3, -h + 3, w - 6, h - 6, 10); g.stroke(); g.setLineDash([]);
  text(g, s, 0, -h / 2, 18, "#263547", "center", 800);
} });

/** Marina Bay Sands without its SkyPark: three towers on a podium (after shared/skyline-sg.ts `sands`). */
export const mbsTowers: Art = { box: [-190, -266, 215, 0], dense: 2.4, rim: 2, draw: (g) => {
  for (const x of [-120, 0, 120]) {
    P(g, `M${x - 44} 0 Q${x - 26} -120 ${x - 14} -262 L${x + 30} -262 Q${x + 28} -120 ${x + 40} 0Z`, H(g, x - 44, x + 40, "#8296a8", "#b8c5d0", "#73889b"));
    on(g, () => { for (let y = -252; y < -8; y += 9) L(g, `M${x - 46} ${y} h92`, "#5d7387", 2.2); L(g, `M${x - 4} -262 Q${x - 10} -120 ${x - 16} 0`, "#4b6075", 4); });
  }
  P(g, "M-190 0 L-190 -16 L215 -16 L215 0Z", "#62778a");
} };
/** The SkyPark that sits across the three towers like a ship. */
export const skyPark: Art = { box: [-190, -300, 215, -256], dense: 2.4, rim: 2, draw: (g) => {
  P(g, "M-172 -262 Q-186 -276 -160 -282 L176 -290 Q214 -288 206 -276 Q196 -262 168 -262Z", H(g, -172, 206, "#c9d2d9", "#8c9cab"));
  on(g, () => L(g, "M-170 -268 L204 -274", "#6c7f91", 3));
  const q = seeded(5); for (let x = -150; x < 180; x += 15) O(g, x, -289 - q() * 5, 7, 6, q() < 0.5 ? "#5f7f72" : "#4e6d64");
} };

/** A paper lightning bolt. */
export const bolt: Art = { box: [-30, -150, 30, 0], rim: 3, dense: 3, draw: (g) => P(g, "M8 -148 L-22 -70 L-2 -70 L-18 0 L24 -88 L4 -88 L20 -148Z", "#ffd84a") };
/** A cage-and-palm sign for the pre-war Punggol zoo. */
export const oldZoo: Art = { box: [-70, -110, 70, 0], rim: 3, dense: 3, draw: (g) => {
  R(g, -60, -60, 120, 60, "#d9c9a4");
  for (let x = -54; x <= 54; x += 12) R(g, x, -60, 3, 60, "#7a5a3c");
  R(g, -62, -64, 124, 6, "#7a5a3c");
  O(g, -6, -22, 16, 12, "#c9893b"); O(g, 8, -32, 9, 9, "#c9893b"); O(g, 12, -36, 3, 3, "#1c1a18");
  R(g, 44, -100, 5, 40, "#7a5a3c"); for (const a of [-0.9, -0.3, 0.3, 0.9]) { g.save(); g.translate(46, -100); g.rotate(a); O(g, 0, -14, 7, 16, "#4f8c46"); g.restore(); }
} };
