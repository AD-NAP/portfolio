// The hero's fixed numbers and the shape of its paper strips. Everything is in the 1440x900 scene.
import { rng } from "../lib/rng";

export const W = 1440, H = 900;
/** The cuts lean 260px sideways over the 900px height: moving 1px down along a cut is this far left. */
export const CUT_SLOPE = 260 / 900;
/** How far the sun sinks: its centre ends at y 1080, below the skyline. */
export const SUNSET_DROP = 680;
/** The 3D ring round the sun: centre, radius, band height, tilt, perspective, seconds per turn, slices drawn. */
export const RING = { cx: 720, cy: 400, R: 290, BAND: 112, tiltX: 14, tiltZ: -26, persp: 1900, turn: 40, slices: 180 };
/** Scroll px the sunset takes. Then one screen for the strips to split and About to land. */
export const SUNSET_SCROLL = 1600;
/** Scroll px About holds after landing, before Experience. */
export const ABOUT_SCROLL = 500;

/** One paper strip: its hand-placed offset and tilt, its outline, which way it slides, and its order left to right. */
export type Cut = { dy: number; rot: number; pts: [number, number][]; dir: number; order: number };

const n = 8, slant = 260, gap = 12, bw = (W + slant) / n;

// Strip -1 runs past the left edge so the top-left corner is paper too. It comes last, so the other
// strips keep the offsets they already had (seed 9, in this order).
const r = rng(9);
export const CUTS: Cut[] = [...[...Array(n).keys()], -1].map((i) => {
  const x = i * bw - slant / 2;
  const dy = (r() - 0.5) * 30, rot = (r() - 0.5) * 0.8;
  const pts: [number, number][] = [[x + slant, 0], [x + slant + bw - gap, 0], [x + bw - gap, H], [x, H]];
  // every strip slides up along its slant (alternating directions was tried); order: strip -1 is 0, the rightmost is 8
  return { dy, rot, pts, dir: -1, order: i + 1 };
});

/** The black lines printed on the whole sheet, one down the middle of each gap between strips. */
export const CUT_LINES = [...Array(n + 1).keys()].map((j) => {
  const x = (j - 1) * bw - slant / 2 + bw - gap / 2;
  return { x1: x + slant, y1: 0, x2: x, y2: H };
});

/** A strip's outline as a CSS clip-path. */
export const clipOf = (c: Cut) => `polygon(${c.pts.map((p) => `${p[0]}px ${p[1]}px`).join(",")})`;
