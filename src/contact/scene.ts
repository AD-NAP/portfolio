// Contact's drawn pieces, as SVG strings: the paper sea, the lighthouse stamp, the postmark and the far
// lighthouse. Drawn once; the island only moves and fades them.
import { rng } from "../lib/rng";

/** The paper sea: four wave strips in a 1440 x 200 box, each a cut edge with a baked shadow (a darker copy
 *  shifted up, not a filter). The colours come from the theme (--sea0 to --sea3, back to front). */
export function sea(): string {
  const r = rng(3), W = 1440, H = 200, n = 4, step = H / n;
  let s = "";
  for (let i = 0; i < n; i++) {
    const y = i * step + 6, amp = 5 + i * 3, len = 140 + i * 50 + r() * 40, ph = r() * 200;
    let d = `M-20 ${H + 20}L-20 ${y}`;
    for (let x = -20; x <= W + 40; x += 20) {
      d += `L${x} ${(y + Math.sin(((x + ph) / len) * Math.PI * 2) * amp + Math.sin((x + ph * 2) / (len * 0.37)) * amp * 0.3).toFixed(1)}`;
    }
    d += `L${W + 40} ${H + 20}Z`;
    // the back strip casts no shadow: it would sit on the sky as a dark line along the horizon
    s += `${i ? `<path d="${d}" fill="var(--seaShadow)" transform="translate(0 -5)"/>` : ""}<path d="${d}" fill="var(--sea${i})"/>`;
  }
  return s;
}

/** The stamp: perforated paper with an ink lighthouse, its red lamp and a faint beam, and the place name.
 *  92 x 112; the perforations are dots of the card's own paper over the stamp's edge. */
export const STAMP = `
  <rect width="92" height="112" fill="var(--sheet2)"/>
  ${[...Array(8)].map((_, i) => `<circle cx="${6 + i * 11.4}" cy="0" r="3.2" fill="var(--sheet)"/><circle cx="${6 + i * 11.4}" cy="112" r="3.2" fill="var(--sheet)"/>`).join("")}
  ${[...Array(10)].map((_, i) => `<circle cx="0" cy="${5 + i * 11.3}" r="3.2" fill="var(--sheet)"/><circle cx="92" cy="${5 + i * 11.3}" r="3.2" fill="var(--sheet)"/>`).join("")}
  <rect x="9" y="9" width="74" height="94" fill="none" stroke="var(--hair)"/>
  <g fill="none" stroke="var(--ink)" stroke-width="1.1" stroke-linejoin="round" opacity=".85">
    <path d="M14 82q6-3 12 0t12 0t12 0t12 0t12 0t4 0"/><path d="M22 80c4-6 12-8 20-8c8 0 14 3 18 8"/>
    <path d="M41 72l3-36h6l3 36Z"/><path d="M42 62h10M43 50h8"/><rect x="40" y="33" width="14" height="3"/>
    <path d="M42 33l5-6l5 6"/>
  </g>
  <path d="M54 30L82 22L82 40Z" fill="var(--red)" opacity=".22"/>
  <rect x="44" y="27.5" width="6" height="5.5" fill="var(--red)"/>
  <text x="46" y="96" text-anchor="middle" font-size="7" letter-spacing="1.6" fill="var(--mute)">SINGAPORE</text>`;

/** The postmark beside the stamp: two rings with the place and year, and three wavy cancel lines. 150 x 80. */
export const POSTMARK = `
  <g fill="none" stroke="var(--mute)" stroke-width="1.2" opacity=".8">
    <circle cx="40" cy="40" r="30"/><circle cx="40" cy="40" r="24"/>
    <path d="M74 26q10-6 20 0t20 0t20 0M74 40q10-6 20 0t20 0t20 0M74 54q10-6 20 0t20 0t20 0"/>
  </g>
  <text x="40" y="37" text-anchor="middle" font-size="6.5" letter-spacing="1" fill="var(--mute)">SINGAPORE</text>
  <text x="40" y="49" text-anchor="middle" font-size="6.5" letter-spacing="1" fill="var(--mute)">2026</text>`;

/** The small lighthouse on the far horizon (frame px, horizon at y 700), with its red lamp. */
export const FAR = `
  <path d="M96 703c10-10 34-14 52-12c16 2 30 6 40 12Z"/>
  <path d="M138 694l3-44h8l3 44Z"/><rect x="137" y="642" width="16" height="4"/><rect x="141" y="632" width="8" height="10"/>
  <rect x="142" y="634" width="6" height="7" fill="var(--red)"/><path d="M139 632l6-7l6 7Z"/>`;
