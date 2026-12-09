// The ring's band, laid flat on a canvas: shared by the desktop ring (ring.js) and the phone's (phone/ring.ts).
// `tint` adjusts each colour (the desktop bakes its colour punch in here).
import { RING } from "./geometry";

// The band, laid flat: two copies of [name, ticks, small text, dot] around the full circumference.
const MONO_LS = "1.2px";
export function ringTexture(TS, tint = (c) => c) {
  const { R, BAND } = RING, L = 2 * Math.PI * R, unit = L / 2;
  const c = document.createElement("canvas");
  c.width = Math.ceil(L * TS); c.height = BAND * TS;
  const g = c.getContext("2d");
  g.scale(TS, TS);
  const light = document.documentElement.dataset.theme === "light";
  const ink = tint(light ? "#10131c" : "#f1ece4"), nameFont = '900 84px Inter, "Segoe UI", system-ui, sans-serif', mono = '13px Consolas, "Consolas Sub", monospace';
  g.font = nameFont; g.letterSpacing = "-1px";
  const nameW = g.measureText("SHAFIK ADAM").width;
  g.font = mono; g.letterSpacing = MONO_LS;
  const monoLines = ["PORTFOLIO", "XXVII.XII.XCVIII", "1.3521° N", "103.8198° E"];
  const monoW = Math.max(...monoLines.map(t => g.measureText(t).width));
  // the ticks, the small text and the dot share what the name leaves; the date is long, so the ticks are fewer and the
  // small text tighter than before, and the dot sits a little farther from the text (dotGap)
  const ticksW = 75, dotW = 15, pad = 22, dotGap = 8;
  const gapW = (unit - 2 * pad - nameW - ticksW - monoW - dotW - dotGap) / 3;
  for (let k = 0; k < 2; k++) {
    let x = k * unit + pad;
    const mid = BAND / 2;
    g.fillStyle = ink; g.font = nameFont; g.letterSpacing = "-1px"; g.textBaseline = "middle";
    g.fillText("SHAFIK ADAM", x, mid + 4); x += nameW + gapW;
    for (let t = 0; t < ticksW; t += 7) g.fillRect(x + t, mid - 26, 2, 52);
    x += ticksW + gapW;
    g.font = mono; g.letterSpacing = MONO_LS; g.fillStyle = tint(light ? "#4a4f5c" : "#c9ced8");
    monoLines.forEach((t, j) => g.fillText(t, x, mid + (j - (monoLines.length - 1) / 2) * 19));
    x += monoW + gapW + dotGap;
    g.fillStyle = tint("#ff3b2a"); g.beginPath(); g.arc(x + dotW / 2, mid, dotW / 2, 0, 7); g.fill();
  }
  g.fillStyle = tint(light ? "rgba(16,19,28,.3)" : "rgba(241,236,228,.3)"); // hairlines along both edges of the band
  g.fillRect(0, 0, L, 1); g.fillRect(0, BAND - 1, L, 1);
  return c;
}
