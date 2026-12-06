// The page's quality dial. One design, drawn with less work on weaker devices. In the hero:
//   2 high:   as designed. Ring canvas up to 2x, twinkling stars, the sun's soft glow, strip shadows.
//   1 medium: ring canvas up to 1.5x, stars hold still.
//   0 low:    ring canvas at 1x, a cheaper sun glow, no shadows under the strips.
// It starts from what the device says about itself (memory, CPU cores), then a watcher measures real
// frames while the hero animates and turns the dial down if they are too slow. It never turns it back
// up, so the page can't flicker between levels. ?quality=high|medium|low pins a level (for tests).

import { fix } from "../perf/flags";

export type Quality = 0 | 1 | 2;

/** Canvas pixels per on-screen CSS pixel, at most, per level (a phone screen is 3x; 2x already looks sharp). */
export const MAX_PIXEL_RATIO = [1, 1.5, 2] as const;

/** Lab fix 2: on a 2x (or denser) screen no canvas renders above this, at any level. The page's own CSS and
 *  text stay sharp; only the canvases are drawn a little softer, then scaled up. */
const DENSE_CAP = 1.5;

/** The most canvas pixels per CSS pixel at this level (the dial's cap, and fix 2's cap on dense screens). */
export function maxPixelRatio(level: Quality): number {
  const k = MAX_PIXEL_RATIO[level];
  return fix(2) && devicePixelRatio >= 2 ? Math.min(k, DENSE_CAP) : k;
}

const PINNED: Record<string, Quality> = { low: 0, medium: 1, high: 2 };

/** The level a device starts at, and whether it is pinned by the URL. */
export function startingQuality(): { level: Quality; pinned: boolean } {
  const pin = new URLSearchParams(location.search).get("quality");
  if (pin && pin in PINNED) return { level: PINNED[pin], pinned: true };
  const nav = navigator as Navigator & { deviceMemory?: number };
  const memory = nav.deviceMemory ?? 8, cores = navigator.hardwareConcurrency ?? 8; // unknown: assume capable, the watcher catches it
  let level: Quality = 2;
  if (memory <= 2 || cores <= 2) level = 0;
  else if (memory <= 4 || cores <= 4) level = 1;
  if (fix(1)) { // lab fix 1: the GPU and the screen can only lower the guess, never raise it
    const gpu = gpuInfo();
    const byGpu = levelForGpu(gpu.kind, gpu.pixels);
    if (byGpu < level) level = byGpu;
  }
  return { level, pinned: false };
}

// ---------- lab fix 1: the GPU and the screen's pixel load

export type GpuKind = "software" | "integrated" | "discrete" | "unknown";

/** Sorts a WebGL renderer name. Integrated GPUs share memory and power with the CPU (Apple M chips, Intel,
 *  AMD's APUs, phones); discrete ones have their own (NVIDIA, Radeon RX and Pro, Intel Arc). */
export function gpuKind(name: string): GpuKind {
  const s = name.toLowerCase();
  if (!s) return "unknown";
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(s)) return "software";
  if (/nvidia|geforce|quadro|rtx|gtx|radeon rx|radeon pro|radeon r9|firepro|arc\(tm\) a|arc a\d/.test(s)) return "discrete";
  if (/apple|intel|iris|uhd|hd graphics|radeon\(tm\) graphics|radeon graphics|vega \d|radeon \d{3}m|mali|adreno|powervr/.test(s)) return "integrated";
  return "unknown";
}

/** The level an integrated GPU can carry for this many device pixels per frame (CSS width x height x ratio^2).
 *  A 14-inch MacBook window is about 1440 x 900 at 2x: 5.2 million pixels, four times a 1x screen. */
export function levelForGpu(kind: GpuKind, pixels: number): Quality {
  if (kind === "software") return 0;
  if (kind !== "integrated") return 2;
  if (pixels >= 8e6) return 0;
  if (pixels >= 3e6) return 1;
  return 2;
}

/** The renderer's name (from a throwaway WebGL context, released at once) and the screen's pixel load.
 *  `window.__gpuName` stands in for the name in tests, so the Apple branch can be checked on a PC. */
export function gpuInfo(): { name: string; kind: GpuKind; pixels: number } {
  const pixels = Math.round(innerWidth * innerHeight * devicePixelRatio ** 2);
  let name = (window as Window & { __gpuName?: string }).__gpuName ?? "";
  if (!name) {
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      if (gl) {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch { /* no WebGL: unknown */ }
  }
  return { name, kind: gpuKind(name), pixels };
}

/** Frames slower than this on average (about 45 per second) count as struggling. */
export const SLOW_MS = 22;
/** Each verdict covers this much time (a slow device gives fewer frames, so counting frames would make it wait longer). */
export const WINDOW_MS = 2000;
/** Time ignored after a start, a pause or a change: the first frames are slow anyway (images decoding, shaders compiling, canvases resizing). */
export const WARMUP_MS = 500;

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
