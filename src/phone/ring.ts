// The phone hero's sun and its ring: the desktop ring's maths (hero/ring.js) on one small canvas, with none of the
// strips, quality dial or recorder hooks. It only draws while the hero is on screen; with reduced motion it draws
// once and holds still. Tap the sun or the ring to spin it faster, as on the desktop.
// An imperative island: startPhoneRing(canvas) returns dispose().
import { RING } from "../hero/geometry";
import { ringTexture } from "../hero/ringTexture.js";

/** Half the canvas's side, in scene px (the desktop's units: the sun's radius is 200). The ring reaches about 400. */
export const HALF = 420;
// half the desktop's slices: at phone size the ring looks the same, for half the drawing
const SUN = 200, TS = 2, SLICES = RING.slices / 2;

export function startPhoneRing(canvas: HTMLCanvasElement): () => void {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = new AbortController(), { signal } = stop;
  const { R, BAND, persp, turn } = RING;
  const L = 2 * Math.PI * R, ax = RING.tiltX * Math.PI / 180, az = RING.tiltZ * Math.PI / 180;
  const sa = Math.sin(ax), ca = Math.cos(ax), sz = Math.sin(az), cz = Math.cos(az);
  const ctx = canvas.getContext("2d")!;
  let tex = ringTexture(TS), k = 1;

  function size() {
    k = (canvas.clientWidth / (2 * HALF)) * Math.min(2, devicePixelRatio); // at most 2x, as on the desktop
    canvas.width = canvas.height = Math.round(2 * HALF * k);
  }
  function project(th: number, y: number) {
    const x = R * Math.sin(th), z = R * Math.cos(th);
    const y1 = y * ca - z * sa, z1 = y * sa + z * ca;
    const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
    const s = persp / (persp - z1);
    return [HALF + x2 * s, HALF + y2 * s];
  }
  function drawSlices(front: boolean) {
    const sw = L / SLICES;
    for (let i = 0; i < SLICES; i++) {
      const s0 = i * sw, th0 = s0 / R - phase, th1 = (s0 + sw) / R - phase;
      const facing = Math.cos((th0 + th1) / 2);
      if ((facing >= 0) !== front) continue;
      const p00 = project(th0, -BAND / 2), p10 = project(th1, -BAND / 2), p01 = project(th0, BAND / 2);
      const a = (p10[0] - p00[0]) / sw, b = (p10[1] - p00[1]) / sw;
      const c = (p01[0] - p00[0]) / BAND, d = (p01[1] - p00[1]) / BAND;
      ctx.globalAlpha = .28 + .72 * (facing + 1) / 2;
      ctx.setTransform(a * k, b * k, c * k, d * k, (p00[0] - a * s0) * k, (p00[1] - b * s0) * k);
      ctx.drawImage(tex, s0 * TS, 0, (sw + .6) * TS, BAND * TS, s0, 0, sw + .6, BAND);
    }
    ctx.globalAlpha = 1;
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawSlices(false);
    // the sun with a soft glow: a gradient, cheaper than a blurred shadow on a phone
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const g = ctx.createRadialGradient(HALF, HALF, SUN - 2, HALF, HALF, SUN + 34);
    g.addColorStop(0, "rgba(255,86,48,.32)"); g.addColorStop(1, "rgba(255,86,48,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(HALF, HALF, SUN + 34, 0, 7); ctx.fill();
    ctx.fillStyle = "#ff3b2a"; ctx.beginPath(); ctx.arc(HALF, HALF, SUN, 0, 7); ctx.fill();
    drawSlices(true);
  }

  // spin: as on the desktop, a tap adds speed (up to 40x) that eases back to normal
  const SPIN_KICK = 5, SPIN_MAX = 40, SPIN_SETTLE = 1.6;
  let phase = 0, speed = 1, last: number | null = null, raf = 0, seen = false;
  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    const dt = last == null ? 0 : Math.min(.1, (t - last) / 1000);
    last = t;
    speed = 1 + (speed - 1) * Math.exp(-dt / SPIN_SETTLE);
    phase += dt * speed * 2 * Math.PI / turn;
    draw();
  }
  const play = () => { if (!raf && seen && !still) { last = null; raf = requestAnimationFrame(loop); } };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; };
  const redraw = () => { if (!raf) draw(); };

  // a tap inside the ring's outer edge (in scene px from the centre) spins it
  canvas.addEventListener("pointerdown", (e) => {
    if (still) return;
    const r = canvas.getBoundingClientRect(), s = (2 * HALF) / r.width;
    if (Math.hypot((e.clientX - r.left) * s - HALF, (e.clientY - r.top) * s - HALF) < R + BAND) speed = Math.min(SPIN_MAX, speed + SPIN_KICK);
  }, { signal });
  addEventListener("themechange", () => { tex = ringTexture(TS); redraw(); }, { signal });
  document.fonts.addEventListener("loadingdone", () => { tex = ringTexture(TS); redraw(); }, { signal });
  addEventListener("resize", () => { size(); redraw(); }, { signal });
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()), { signal });
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) play(); else pause(); });
  io.observe(canvas);

  size(); draw();
  return () => { stop.abort(); io.disconnect(); pause(); };
}
