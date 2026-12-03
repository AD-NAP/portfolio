// The Singapore landmarks of the HVAC video, kept for the series. Each stands on its own card.
import type { Art } from "../popup";
import { C, H, L, O, P, R, V, mix, on, seeded } from "./art";
/** Three leaning towers under a long deck, as the hotel on the bay. */
export const sands: Art = { box: [-190, -330, 215, 0], dense: 2.2, draw: (g) => {
  for (const x of [-120, 0, 120]) {
    P(g, `M${x - 44} 0 Q${x - 26} -120 ${x - 14} -262 L${x + 30} -262 Q${x + 28} -120 ${x + 40} 0Z`, H(g, x - 44, x + 40, "#8296a8", "#b8c5d0", "#73889b"));
    on(g, () => { for (let y = -252; y < -8; y += 9) L(g, `M${x - 46} ${y} h92`, "#5d7387", 2.2); L(g, `M${x - 4} -262 Q${x - 10} -120 ${x - 16} 0`, "#4b6075", 4); });
  }
  P(g, "M-172 -262 Q-186 -276 -160 -282 L176 -290 Q214 -288 206 -276 Q196 -262 168 -262Z", H(g, -172, 206, "#c9d2d9", "#8c9cab"));
  on(g, () => L(g, "M-170 -268 L204 -274", "#6c7f91", 3));
  const q = seeded(5); for (let x = -150; x < 180; x += 15) O(g, x, -289 - q() * 5, 7, 6, q() < 0.5 ? "#5f7f72" : "#4e6d64");
  P(g, "M-190 0 L-190 -16 L215 -16 L215 0Z", "#62778a");
} };
/** The observation wheel. */
export const wheel: Art = { box: [-150, -330, 150, 0], dense: 2.2, draw: (g) => {
  L(g, "M0 -172 L-62 0 M0 -172 L62 0", "#8fa0b1", 8);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; L(g, `M0 -172 L${Math.cos(a) * 138} ${-172 + Math.sin(a) * 138}`, "#b4c1cd", 1.6); }
  g.beginPath(); g.arc(0, -172, 138, 0, 7); g.strokeStyle = "#8ea0b2"; g.lineWidth = 6; g.stroke();
  g.beginPath(); g.arc(0, -172, 129, 0, 7); g.strokeStyle = "#c3cdd6"; g.lineWidth = 2.5; g.stroke();
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; O(g, Math.cos(a) * 144, -172 + Math.sin(a) * 144, 5, 4, "#6e8296", a); }
  O(g, 0, -172, 11, 11, "#73879a"); P(g, "M-120 0 V-24 H120 V0Z", "#768a9c"); on(g, () => { for (let x = -114; x < 116; x += 12) R(g, x, -18, 8, 9, "#a9b9c6"); });
} };
/** The two spiky domes of the theatres on the bay. */
export const domes: Art = { box: [-190, -120, 190, 0], dense: 2.4, draw: (g) => {
  for (const [x, w, h] of [[-92, 92, 88], [84, 100, 104]]) {
    const d = `M${x - w} 0 Q${x - w * 0.92} ${-h} ${x} ${-h} Q${x + w * 0.92} ${-h} ${x + w} 0Z`;
    P(g, d, V(g, -h, 0, "#c2ccd3", "#8696a4", "#66788a"));
    on(g, () => { g.save(); g.clip(new Path2D(d)); for (let j = 0; j < 8; j++) for (let i = -12; i <= 12; i++) { const px = x + i * 9 + (j % 2) * 4.5, py = -6 - j * 13; P(g, `M${px - 5} ${py} l5 -11 l5 11z`, j % 2 ? "#e0e5e8" : "#a7b4bf"); } g.restore(); });
  }
} };
export const supertree = (h: number, seed: number): Art => ({ box: [-70, -h - 22, 70, 0], dense: 2.4, draw: (g) => {
  const q = seeded(seed);
  P(g, `M-11 0 Q-5 ${-h * 0.5} -8 ${-h * 0.72} L8 ${-h * 0.72} Q5 ${-h * 0.5} 11 0Z`, H(g, -11, 11, "#6d5a6e", "#8d7489", "#55465a"));
  on(g, () => { for (let i = 0; i < 60; i++) O(g, (q() - 0.5) * 22, -q() * h * 0.72, 3, 2.4, ["#5f8a6a", "#7a9f70", "#a0627a"][Math.floor(q() * 3)]); });
  for (let i = 0; i <= 22; i++) { const a = -1 + (i / 22) * 2; L(g, `M${a * 7} ${-h * 0.68} Q${a * 14} ${-h * 0.86} ${a * 64} ${-h - 8 + Math.abs(a) * 6}`, i % 2 ? "#8d7489" : "#6f5c74", 2); }
  L(g, `M-64 ${-h - 2} Q0 ${-h - 12} 64 ${-h - 2}`, "#8d7489", 3);
} });
export const bay: Art = { box: [-1500, 0, 1500, 640], dense: 1.2, draw: (g) => {
  R(g, -1500, 0, 3000, 640, V(g, 0, 640, "#a6b8c4", "#7793a6", "#4f7087"));
  const q = seeded(8);
  for (let i = 0; i < 900; i++) { const y = q() * 640, x = -1500 + q() * 3000, w = 10 + (y / 640) * 46; L(g, `M${x} ${y} q${w / 4} -4 ${w / 2} 0 q${w / 4} 4 ${w / 2} 0`, q() < 0.5 ? "#c9d7df" : "#46677f", 1.6); }
} };
/** The half lion, half fish, in white stone, spouting into the bay. */
export const merlion: Art = { box: [-215, -330, 110, 0], dense: 4, draw: (g) => {
  const stone = H(g, -80, 90, "#fbfaf6", "#e4e3de", "#aab0b5");
  // spout
  P(g, "M-64 -238 Q-150 -250 -186 -150 Q-200 -90 -204 0 L-176 0 Q-174 -84 -160 -140 Q-130 -222 -62 -226Z", H(g, -205, -60, "#ffffff", "#c8dfea", "#eef6f9"));
  on(g, () => { for (let i = 0; i < 9; i++) L(g, `M-64 ${-236 + i} Q${-146 + i * 3} ${-248 + i * 3} ${-182 + i * 3} -150 Q${-198 + i * 3} -90 ${-202 + i * 3.2} 0`, i % 2 ? "#9fc3d6" : "#ffffff", 1.5); });
  // wave plinth
  P(g, "M-92 0 Q-96 -36 -60 -34 Q-40 -58 -8 -40 Q22 -62 50 -40 Q92 -46 100 0Z", V(g, -56, 0, "#e9ecec", "#a7b1b8"));
  on(g, () => { for (let i = 0; i < 5; i++) L(g, `M${-84 + i * 36} 0 q8 -24 26 -22 q12 4 8 16`, "#8f9ba4", 2.6); });
  // the fish body and tail
  const body = "M-46 -26 Q-66 -110 -34 -180 L48 -190 Q78 -140 62 -84 Q54 -50 88 -46 Q104 -64 98 -92 Q126 -60 104 -24 Q70 -8 40 -16 Q4 -22 -46 -26Z";
  P(g, body, stone);
  on(g, () => { g.save(); g.clip(new Path2D(body)); for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { const x = -70 + i * 13 + (j % 2) * 6.5, y = -172 + j * 12; g.beginPath(); g.arc(x, y, 7.5, 0.1, 3.04); g.strokeStyle = "#949ca2"; g.lineWidth = 1.8; g.stroke(); } g.restore(); });
  P(g, "M-46 -26 Q-66 -110 -34 -180 L-10 -180 Q-40 -110 -18 -26Z", "rgba(255,255,255,0.45)");
  // mane: three rows of thick locks, swept back
  const lock = (x: number, y: number, a: number, n: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); P(g, `M0 -9 Q${n * 0.55} -16 ${n} -2 Q${n * 0.82} 2 ${n * 0.72} 10 Q${n * 0.4} 12 0 9Z`, c); L(g, `M4 -3 Q${n * 0.5} -8 ${n * 0.84} 1 M4 4 Q${n * 0.4} 4 ${n * 0.62} 7`, "#9aa2a8", 1.8); g.restore(); };
  P(g, "M-30 -170 Q-44 -210 -20 -250 Q-30 -300 10 -314 Q60 -326 80 -280 Q100 -240 78 -186 Q50 -158 -30 -170Z", "#c3c8ca");
  for (let k = 0; k < 11; k++) { const a = -1.75 + k * 0.33; lock(22 + Math.cos(a) * 46, -244 + Math.sin(a) * 56, a * 0.8 + 0.25, 46, k % 2 ? "#d9dbda" : "#cbcfd0"); }
  for (let k = 0; k < 9; k++) { const a = -1.7 + k * 0.36; lock(14 + Math.cos(a) * 26, -246 + Math.sin(a) * 38, a * 0.8 + 0.3, 42, k % 2 ? "#eceae5" : "#e0e0dd"); }
  for (let k = 0; k < 6; k++) lock(-26 + k * 13, -196 + (k % 2) * 4, 1.45 - k * 0.1, 40, k % 2 ? "#f1efea" : "#dfe0de");
  // ear
  P(g, "M8 -302 Q14 -330 34 -320 Q40 -304 26 -290Z", "#eeece7"); P(g, "M16 -302 Q20 -318 30 -313 Q32 -304 24 -296Z", "#a7aeb3");
  // the face: brow, muzzle, open jaws, looking left
  P(g, "M22 -302 Q-8 -316 -30 -296 Q-40 -286 -44 -274 Q-60 -270 -72 -262 Q-84 -256 -82 -244 Q-80 -236 -68 -234 L-40 -232 L-46 -224 Q-58 -222 -62 -214 Q-58 -200 -38 -198 Q-8 -196 14 -216 Q34 -250 22 -302Z", H(g, -84, 26, "#ffffff", "#f0eee9", "#c6cacd"));
  P(g, "M-74 -235 Q-48 -236 -20 -240 Q-26 -222 -56 -217 Q-60 -226 -74 -235Z", "#4d565e"); P(g, "M-70 -235 l5 9 l4 -9z M-54 -219 l3 -8 l4 7z", "#ffffff");
  P(g, "M-85 -253 Q-82 -264 -68 -264 Q-62 -258 -68 -250 Q-78 -244 -85 -253Z", "#737d86");
  P(g, "M-46 -278 Q-34 -294 -12 -284 L-16 -274 Q-32 -280 -42 -270Z", "#b9bfc3"); P(g, "M-38 -274 Q-28 -280 -18 -271 Q-28 -265 -38 -274Z", "#ffffff"); O(g, -29, -272, 4.2, 4.4, "#2c353d");
  L(g, "M-62 -262 Q-46 -258 -36 -246 M-14 -268 Q-2 -252 -8 -232", "#a9b0b5", 2.6); for (const [x, y] of [[-66, -246], [-58, -250], [-56, -243]]) O(g, x, y, 1.6, 1.6, "#7d868d");
} };

