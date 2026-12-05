// The page's quality dial. One design, drawn with less work on weaker devices. In the hero:
//   2 high:   as designed. Ring canvas up to 2x, twinkling stars, the sun's soft glow, strip shadows.
//   1 medium: ring canvas up to 1.5x, stars hold still.
//   0 low:    ring canvas at 1x, a cheaper sun glow, no shadows under the strips.
// It starts from what the device says about itself (memory, CPU cores), then a watcher measures real
// frames while the hero animates and turns the dial down if they are too slow. It never turns it back
// up, so the page can't flicker between levels. ?quality=high|medium|low pins a level (for tests).

export type Quality = 0 | 1 | 2;

/** Canvas pixels per on-screen CSS pixel, at most, per level (a phone screen is 3x; 2x already looks sharp). */
export const MAX_PIXEL_RATIO = [1, 1.5, 2] as const;

const PINNED: Record<string, Quality> = { low: 0, medium: 1, high: 2 };

/** The level a device starts at, and whether it is pinned by the URL. */
export function startingQuality(): { level: Quality; pinned: boolean } {
  const pin = new URLSearchParams(location.search).get("quality");
  if (pin && pin in PINNED) return { level: PINNED[pin], pinned: true };
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8, cores = navigator.hardwareConcurrency ?? 8; // unknown: assume capable, the watcher catches it
  if (memory <= 2 || cores <= 2) return { level: 0, pinned: false };
  if (memory <= 4 || cores <= 4) return { level: 1, pinned: false };
  return { level: 2, pinned: false };
}

/** Frames slower than this on average (about 45 per second) count as struggling. */
const SLOW_MS = 22;
/** Each verdict covers this much time (a slow device gives fewer frames, so counting frames would make it wait longer). */
const WINDOW_MS = 2000;
/** Time ignored after a start, a pause or a change: the first frames are slow anyway (images decoding, shaders compiling, canvases resizing). */
const WARMUP_MS = 500;

/** Watches frame times and calls `down` whenever the average over WINDOW_MS is too slow.
 *  Feed it every animation frame's timestamp while the hero is animating; call reset() when it stops,
 *  so a pause (scrolled away, a background tab) isn't counted as one long frame. */
export function frameWatcher(down: () => void) {
  let from = 0, last = 0, frames = 0, warm = false; // from: when this window (or the warm-up) began
  const reset = () => { from = 0; last = 0; frames = 0; warm = false; };
  return {
    frame(now: number) {
      if (!from || now - last > 1000) { from = now; last = now; frames = 0; warm = false; return; } // first frame, or after a pause (a second with no frame)
      last = now;
      if (!warm) { if (now - from >= WARMUP_MS) { warm = true; from = now; frames = 0; } return; }
      frames++;
      if (now - from < WINDOW_MS) return;
      if ((now - from) / frames > SLOW_MS) { down(); reset(); } // the change itself causes a hitch: warm up again
      else { from = now; frames = 0; }
    },
    reset,
  };
}
