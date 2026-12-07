// The skyline: rows of HDB-style blocks cut from paper, as one SVG string. It is generated art
// (thousands of rects), worked out once from fixed seeds and inserted as markup, not as JSX.
import { rng } from "../lib/rng";
import { W, H } from "./geometry";

// One HDB-style block, drawn with its bottom-centre at (0,0). Windows are "cuts":
// dark when unlit, red-orange and glowing when the light behind leaks through.
// Which of 24 steps a window lights up at, from its position (no random calls).
export const WIN_STEPS = 24;
/** The same skyline as draw steps, for lab fix 6 (perf/skyCanvas.ts): every block's place and turn, its rects,
 *  and its lit windows. Filled in while SKY is built, so the rng calls and SKY itself stay exactly the same. */
export const BLOCKS = [];
let cur = null;
function winBucket(x, y, w, h) {
  const v = Math.sin(x * 12.9898 + y * 78.233 + w * 3.7 + h * 1.3) * 43758.5453;
  return Math.floor((v - Math.floor(v)) * WIN_STEPS);
}

function block(r, o) {
  const { w, h, fill, lit = .08, ww = 10, wh = 8, gx = 8, gy = 11, edge = "rgba(255,255,255,.06)", band = true, night = false } = o;
  const x0 = -w / 2, y0 = -h;
  let body = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${fill}" stroke="${edge}" stroke-width="1"/>`;
  body += `<rect x="${x0 + w * .3}" y="${y0 - 14}" width="${w * .22}" height="14" fill="${fill}"/>`; // water tank
  cur.ops.push({ x: x0, y: y0, w, h, f: fill, s: edge }, { x: x0 + w * .3, y: y0 - 14, w: w * .22, h: 14, f: fill });
  let dark = "", glow = "";
  const cols = Math.floor((w - 24 + gx) / (ww + gx));
  const rows = Math.floor((h - 40 + gy) / (wh + gy));
  const offX = x0 + (w - (cols * (ww + gx) - gx)) / 2;
  for (let j = 0; j < rows; j++) {
    const y = y0 + 18 + j * (wh + gy);
    if (band) {
      body += `<rect x="${x0}" y="${y + wh + 2}" width="${w}" height="1.2" fill="rgba(255,255,255,.035)"/>`;
      cur.ops.push({ x: x0, y: y + wh + 2, w, h: 1.2, f: "rgba(255,255,255,.035)" });
    }
    for (let i = 0; i < cols; i++) {
      const x = offX + i * (ww + gx);
      if (r() < lit) {
        const warm = r() < .7 ? "#ff4a2e" : "#ff9a4a";
        const flk = r() < .15 ? "flk" : "";
        if (night) { // a dark window underneath; the lit one turns on at its own point in the sunset
          dark += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="#04060a"/>`;
          cur.ops.push({ x, y, w: ww, h: wh, f: "#04060a" });
          cur.lit.push({ x, y, c: warm, flk: !!flk, step: winBucket(x, y, w, h) });
          glow += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="${warm}" class="${flk} wb${winBucket(x, y, w, h)}"/>`;
        } else glow += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="${warm}" ${flk ? 'class="flk"' : ""}/>`;
      } else {
        dark += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="#04060a"/>`;
        cur.ops.push({ x, y, w: ww, h: wh, f: "#04060a" });
      }
    }
  }
  return `${body}${dark}<g filter="url(#glow)">${glow}</g>`;
}

// A row of blocks across the width. Each one is rotated a hair, like paper placed by hand.
function skyline(seed, o) {
  const r = rng(seed);
  const { y = H, hMin, hMax, wMin = 90, wMax = 170, x0 = -60, x1 = W + 60, scale = 1, ...rest } = o;
  let s = "", x = x0;
  while (x < x1) {
    const w = (wMin + r() * (wMax - wMin)) * scale;
    const h = (hMin + r() * (hMax - hMin)) * scale;
    const rot = (r() - .5) * 1.6;
    cur = { row: seed, tx: x + w / 2, ty: y + 4, rot: +rot.toFixed(2), ops: [], lit: [] };
    BLOCKS.push(cur);
    s += `<g transform="translate(${x + w / 2},${y + 4}) rotate(${rot.toFixed(2)})">${block(r, { w, h, ...rest })}</g>`;
    x += w + (4 + r() * 26) * scale;
  }
  return s;
}

/** Both rows of blocks, with their fills swapped for theme variables. Night windows light up by step (see hero.css). */
export const SKY =
  skyline(51, { hMin: 200, hMax: 320, fill: "#1a2236", lit: .04, scale: .85, night: true }).replaceAll('fill="#1a2236"', 'style="fill:var(--bld1)"') +
  skyline(52, { hMin: 110, hMax: 220, fill: "#080b12", lit: .12, wMin: 130, wMax: 210, night: true }).replaceAll('fill="#080b12"', 'style="fill:var(--bld2)"');
