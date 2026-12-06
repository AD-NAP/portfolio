// Lab fix 3: the hero's colour punch, baked. The hero and its labels carry
//   filter: contrast(1.2) saturate(1.4) brightness(.96)   (.punch in hero.css)
// which a browser applies to the whole frame again whenever anything in it changes (the ring spins, a strip
// moves, the planet turns). Here the same sum is done once per colour instead: every colour drawn in the hero is
// swapped for its punched twin, and the live filter goes. The sum is the CSS one, in sRGB, clamped after each step.
// For solid colours it is exact. A see-through colour over another gives the same result too (the sum is a straight
// line per channel), except where a step clamps: very dark or very bright mixes can differ by a level or two.

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The punch on one colour, channels 0 to 1. */
export function punchRgb(r: number, g: number, b: number): [number, number, number] {
  // contrast(1.2)
  r = clamp((r - 0.5) * 1.2 + 0.5); g = clamp((g - 0.5) * 1.2 + 0.5); b = clamp((b - 0.5) * 1.2 + 0.5);
  // saturate(1.4), the filter spec's matrix
  const s = 1.4;
  const r2 = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b;
  const g2 = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b;
  const b2 = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b;
  // brightness(.96)
  return [clamp(clamp(r2) * 0.96), clamp(clamp(g2) * 0.96), clamp(clamp(b2) * 0.96)];
}

const hex2 = (v: number) => Math.round(v * 255).toString(16).padStart(2, "0");

/** One CSS colour (#rgb, #rrggbb, rgb() or rgba()), punched. Anything else comes back as it was. */
export function punch(color: string): string {
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    const [r, g, b] = punchRgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
    return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(color.trim());
  if (m) {
    const [r, g, b] = punchRgb(+m[1] / 255, +m[2] / 255, +m[3] / 255).map((v) => Math.round(v * 255));
    return m[4] == null ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${m[4]})`;
  }
  return color;
}

const COLOR = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi;

/** Every colour inside a longer string (a gradient, an SVG string, a style attribute), punched. */
export const punchAll = (text: string) => text.replace(COLOR, (c) => punch(c));

/** Punches the colours written into the elements under `root`: SVG paint attributes and inline styles.
 *  Elements inside `skip` are left alone. Colours from stylesheets are not touched here.
 *  Returns the undo, which puts every original back (so a StrictMode remount doesn't punch twice). */
export function punchTree(root: Element, skip = ""): () => void {
  const ATTRS = ["fill", "stroke", "stop-color", "flood-color", "lighting-color", "style"];
  const was: [Element, string, string][] = [];
  for (const el of root.querySelectorAll("*")) {
    if (skip && el.closest(skip)) continue;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || (a !== "style" && v.includes("var("))) continue;
      const p = punchAll(v);
      if (p !== v) { was.push([el, a, v]); el.setAttribute(a, p); }
    }
  }
  return () => was.forEach(([el, a, v]) => el.setAttribute(a, v));
}

/** Sets punched copies of `names` (CSS custom properties) inline on `el`, read fresh from the stylesheets
 *  (so it can run again after a theme change). Returns the undo. */
export function punchVars(el: HTMLElement, names: string[]): () => void {
  names.forEach((n) => el.style.removeProperty(n));
  const cs = getComputedStyle(el);
  const values = names.map((n) => cs.getPropertyValue(n));
  names.forEach((n, i) => { if (values[i]) el.style.setProperty(n, punchAll(values[i])); });
  return () => names.forEach((n) => el.style.removeProperty(n));
}
