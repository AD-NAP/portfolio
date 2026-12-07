// The sun and its 3D ring, drawn on one canvas. The sky and skyline are flat, so each paper strip
// gets its own DOM copy; the sun and ring are drawn ONCE per frame onto an offscreen canvas (3D maths
// done by hand), then stamped into the visible canvas once per strip, each clipped to that strip with
// its own offset. So the ring still breaks across the cuts, but only one ring's worth of drawing is done.
// Click the ring to spin it faster. It stops drawing once the strips have slid away (nothing of it shows).
// On low, the spin stops as soon as you scroll: the ring then redraws only when the scroll moves it.
// How much work each frame does follows the quality dial (quality.ts).
// An imperative island: startRing(canvas, options) returns dispose().
import { rng } from "../lib/rng";
import { frameWatcher, maxPixelRatio } from "../quality/quality";
import { busy, napper } from "../quality/pageWatch";
import { BAKE_PUNCH, fix } from "../perf/flags";
import { punch } from "../perf/punch";
import { W, H, RING, CUT_SLOPE, SUNSET_DROP } from "./geometry";

// Lab fix 3 with ?bakepunch: the hero's colour punch is baked into each colour here instead of filtering the whole frame (perf/punch.ts)
const tint = BAKE_PUNCH ? punch : (c) => c;
/** "r,g,b" of a colour after the punch, for colours drawn with a changing alpha. */
const rgbOf = (c) => tint(c).match(/\d+/g).slice(0, 3).join(",");

// The band, laid flat: two copies of [name, ticks, small text, dot] around the full circumference.
const MONO_LS = "1.2px";
function ringTexture(TS) {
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

/** Starts the ring on `canvas`. `cuts` are the strips it is stamped into; `state` is read every frame:
 *  `p` is the sunset's progress (0 to 1), `splits` how far each strip has slid (by order), and
 *  `quality` the dial's level. `onSlow` is called when frames are too slow at the current level. */
export function startRing(canvas, { cuts, state, onSlow }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = new AbortController(), { signal } = stop; // one switch for every listener
  const { cx, cy, R, BAND, persp, slices } = RING;
  const L = 2 * Math.PI * R, ax = RING.tiltX * Math.PI / 180, az = RING.tiltZ * Math.PI / 180;
  const sa = Math.sin(ax), ca = Math.cos(ax), sz = Math.sin(az), cz = Math.cos(az);
  const TS = 2;
  let tex = ringTexture(TS);
  addEventListener("themechange", () => { tex = ringTexture(TS); }, { signal });
  // where Consolas is missing, the band's small text waits on the stand-in web font (styles/fonts.css): draw it again once
  // that has loaded (a canvas doesn't redraw by itself)
  document.fonts.addEventListener("loadingdone", () => { tex = ringTexture(TS); drawnFor = ""; if (!raf) raf = requestAnimationFrame(loop); }, { signal });
  const off = document.createElement("canvas");
  const ctx = canvas.getContext("2d"), o = off.getContext("2d");
  let k = 0, sizedFor = -1;
  function size() {
    const hero = canvas.closest(".hero");
    const m = new DOMMatrix(getComputedStyle(hero).transform);
    sizedFor = state.quality;
    k = Math.min(maxPixelRatio(sizedFor), (m.a || 1) * devicePixelRatio); // at most 2x: at 3x a phone made this canvas 25 MB
    for (const c of [canvas, off]) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  }
  // Same transform the CSS version used: rotateZ(tiltZ) rotateX(tiltX), then perspective.
  function project(th, y) {
    let x = R * Math.sin(th), z = R * Math.cos(th);
    const y1 = y * ca - z * sa, z1 = y * sa + z * ca;
    const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
    const s = persp / (persp - z1);
    return [cx + x2 * s, cy + sink + y2 * s, z1];
  }
  function drawSlices(t, front) {
    const sw = L / slices;
    for (let i = 0; i < slices; i++) {
      const s0 = i * sw, th0 = s0 / R - phase, th1 = (s0 + sw) / R - phase;
      const facing = Math.cos((th0 + th1) / 2);
      if ((facing >= 0) !== front) continue;
      const p00 = project(th0, -BAND / 2), p10 = project(th1, -BAND / 2), p01 = project(th0, BAND / 2);
      const a = (p10[0] - p00[0]) / sw, b = (p10[1] - p00[1]) / sw;
      const c = (p01[0] - p00[0]) / BAND, d = (p01[1] - p00[1]) / BAND;
      o.globalAlpha = .28 + .72 * (facing + 1) / 2;
      o.setTransform(a * k, b * k, c * k, d * k, (p00[0] - a * s0) * k, (p00[1] - b * s0) * k);
      o.drawImage(tex, s0 * TS, 0, (sw + .6) * TS, BAND * TS, s0, 0, sw + .6, BAND);
    }
    o.globalAlpha = 1;
  }
  let sink = 0; // how far the sun and ring have dropped, in scene pixels
  // Spin: the angle adds up frame by frame at a speed that clicks can raise (up to SPIN_MAX times the
  // normal speed) and that eases back to normal when the clicks stop.
  const SPIN_KICK = 5, SPIN_MAX = 40, SPIN_SETTLE = 1.6; // seconds for the extra speed to fall to about a third
  let phase = 0, speed = 1, lastT = null;
  function advance(t) {
    if (window.__ringFrozen != null) { phase = (t / RING.turn) * 2 * Math.PI; lastT = t; return; } // the recorder wants exact times
    const dt = lastT == null ? 0 : Math.min(.1, t - lastT);
    lastT = t;
    speed = 1 + (speed - 1) * Math.exp(-dt / SPIN_SETTLE);
    phase += dt * speed * 2 * Math.PI / RING.turn;
  }
  // Hit test in scene pixels: inside the sun, or inside any slice of the projected band.
  function hitRing(x, y) {
    if (Math.hypot(x - cx, y - (cy + sink)) < 200) return true;
    const inQuad = q => { let inside = false; for (let i = 0, j = 3; i < 4; j = i++) {
      const [xi, yi] = q[i], [xj, yj] = q[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
    for (let i = 0; i < 90; i++) {
      const a0 = i / 90 * 2 * Math.PI, a1 = (i + 1) / 90 * 2 * Math.PI;
      if (inQuad([project(a0, -BAND / 2), project(a1, -BAND / 2), project(a1, BAND / 2), project(a0, BAND / 2)])) return true;
    }
    return false;
  }
  const hero = canvas.closest(".hero"), frame = hero.parentElement;
  const toScene = e => {
    const r = frame.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(hero).transform).inverse();
    return m.transformPoint({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const ringLive = () => !state.splits.some(v => v > 1); // only while the hero is whole
  addEventListener("pointerdown", e => {
    if (!ringLive() || e.target.closest(".themeToggle, a, button")) return;
    const pt = toScene(e);
    if (hitRing(pt.x, pt.y) && !still) speed = Math.min(SPIN_MAX, speed + SPIN_KICK);
  }, { signal });
  addEventListener("pointermove", e => {
    if (e.target.closest(".themeToggle")) return;
    const pt = toScene(e);
    document.body.style.cursor = ringLive() && hitRing(pt.x, pt.y) ? "pointer" : "";
  }, { passive: true, signal });
  const sr = rng(77);
  const stars = [...Array(170)].map(() => ({
    x: sr() * W, y: sr() * H * .7, r: .5 + sr() * sr() * 1.5, a: .35 + sr() * .65,
    tw: sr() < .3 ? sr() * 6.28 : null, // about a third of them twinkle
  }));
  const WARM = rgbOf("rgb(255,70,40)"), GLOW = rgbOf("rgb(255,86,48)");
  // lab fix 3: the sun and its soft glow drawn once at the canvas's scale; each frame only places the picture
  const SUN_BOX = 290; // scene px from the sun's centre to the picture's edge: the glow fades out well inside it
  let sun = null, sunK = -1;
  function bakeSun() {
    sunK = k;
    sun = document.createElement("canvas");
    sun.width = sun.height = Math.ceil(2 * SUN_BOX * k);
    const s = sun.getContext("2d");
    s.setTransform(k, 0, 0, k, 0, 0);
    s.shadowColor = tint("rgba(255,86,48,.55)"); s.shadowBlur = 40 * k;
    s.fillStyle = tint("#ff3b2a"); s.beginPath(); s.arc(SUN_BOX, SUN_BOX, 200, 0, 7); s.fill();
  }
  function draw(t) {
    const p = state.p;
    sink = SUNSET_DROP * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2); // ease in and out
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, off.width, off.height);
    o.setTransform(k, 0, 0, k, 0, 0);
    const night = Math.min(1, Math.max(0, (p - .3) / .55)); // stars come out after the sun dips
    if (night > 0 && document.documentElement.dataset.theme !== "light") {
      o.fillStyle = tint("#f1ece4");
      for (const st of stars) {
        const tw = st.tw == null || state.quality < 2 ? 1 : .55 + .45 * Math.sin(t * 1.6 + st.tw); // twinkling only on high
        o.globalAlpha = night * st.a * tw;
        o.beginPath(); o.arc(st.x, st.y, st.r, 0, 7); o.fill();
      }
      o.globalAlpha = 1;
    }
    const warmth = 1 - p; // the sky's warm glow fades as the sun goes down
    if (warmth > 0) {
      const g = o.createRadialGradient(cx, cy + sink, 0, cx, cy + sink, 700);
      g.addColorStop(0, `rgba(${WARM},${.22 * warmth})`); g.addColorStop(1, `rgba(${WARM},0)`);
      o.fillStyle = g; o.fillRect(0, 0, W, H);
    }
    advance(t);
    drawSlices(t, false);
    o.setTransform(k, 0, 0, k, 0, 0);
    if (state.quality > 0 && fix(3)) { // lab fix 3: the same glow, blurred once into a picture that only moves
      if (sunK !== k) bakeSun();
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.drawImage(sun, (cx - SUN_BOX) * k, (cy + sink - SUN_BOX) * k);
      o.setTransform(k, 0, 0, k, 0, 0);
    } else if (state.quality > 0) { // the soft glow: a blurred shadow, redrawn every frame (the costliest thing here)
      o.save(); o.shadowColor = tint("rgba(255,86,48,.55)"); o.shadowBlur = 40 * k;
      o.fillStyle = tint("#ff3b2a"); o.beginPath(); o.arc(cx, cy + sink, 200, 0, 7); o.fill(); o.restore();
    } else { // low: the same glow as a plain gradient ring round the sun, much cheaper to draw
      const g = o.createRadialGradient(cx, cy + sink, 198, cx, cy + sink, 232);
      g.addColorStop(0, `rgba(${GLOW},.32)`); g.addColorStop(1, `rgba(${GLOW},0)`);
      o.fillStyle = g; o.beginPath(); o.arc(cx, cy + sink, 232, 0, 7); o.fill();
      o.fillStyle = tint("#ff3b2a"); o.beginPath(); o.arc(cx, cy + sink, 200, 0, 7); o.fill();
    }
    drawSlices(t, true);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    const splits = state.splits;
    for (const { dy, rot, pts, dir, order } of cuts) {
      const split = splits[order] || 0;
      ctx.save();
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.translate(-split * dir * CUT_SLOPE, dy + split * dir); ctx.translate(720, 450); ctx.rotate(rot * Math.PI / 180); ctx.translate(-720, -450);
      ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
      ctx.drawImage(off, 0, 0, W, H);
      ctx.restore();
    }
  }
  size(); addEventListener("resize", size, { signal });
  window.__ringDraw = draw; // the recorder calls this with exact times
  window.__ringSpeed = () => speed; // for checking the spin from tests
  // the ring's own clock: it only runs while the ring spins, so a paused ring picks up where it stopped
  let clock = 0, lastNow = performance.now();
  let raf = 0, drewAway = false, drawnFor = "", capKey = "", capAt = 0;
  const watch = frameWatcher(() => onSlow?.());
  // lab fix 4: while resting, stop asking for frames; a scroll (or a look every 100 ms) starts the loop again
  const nap = napper(() => { if (!raf) raf = requestAnimationFrame(loop); });
  const rest = () => { watch.reset(); if (nap) { cancelAnimationFrame(raf); raf = 0; nap.rest(); } };
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (window.__ringFrozen != null) return;
    // once every strip has slid a whole screen away, none of the ring shows: draw that once, then rest
    const away = state.splits.length > 0 && state.splits.every((v) => v >= H - .5);
    if (away && drewAway) { rest(); return; }
    drewAway = away;
    // held: low and the scroll has started, or reduced motion (no spin at all): redrawn only when the scroll moves it
    const t = performance.now(), held = still || (state.quality === 0 && state.p > 0);
    if (!held) clock += Math.min(.1, (t - lastNow) / 1000);
    lastNow = t;
    if (held) { // frozen: redraw only when the scroll has moved the sun or the strips
      const key = state.p + "|" + state.splits.join();
      if (key === drawnFor && state.quality === sizedFor) { rest(); return; }
      drawnFor = key;
    } else drawnFor = "";
    // lab fix 4: the page-wide watcher (pageWatch.ts) times this frame instead of the ring's own
    if (fix(4)) busy(); else if (now) watch.frame(now);
    const resized = state.quality !== sizedFor;
    if (resized) size();
    // lab fix 5: below high, the spin alone redraws at most 30 times a second. A scroll that moved the scene
    // (or a resize, which clears the canvas) draws at once.
    if (fix(5) && state.quality < 2 && !held && !resized) {
      const key = state.p + "|" + state.splits.join();
      if (key === capKey && t - capAt < 30) return;
      capKey = key; capAt = t;
    }
    draw(clock);
  }
  loop();

  return () => {
    stop.abort();
    cancelAnimationFrame(raf);
    nap?.stop();
    document.body.style.cursor = "";
  };
}
