// The Experience chart's stars as tiny 3D bodies in the kurz look, on one transparent canvas laid over
// the whole 1440x900 chart: every star of the constellations, the red "Now" sun, and the two matching
// symbols in the key. Each body has its crescent, a rim on the dark limb, the highlight dot, and a small
// contact shadow on the paper so it sits on the page. The flat SVG dots under them are hidden.
// Each body copies the size and fade of the SVG element it replaces, so the scroll timing stays in
// handover.ts.
// An imperative island: startStars(section, canvas, quality) starts it and returns { dispose, pause, snapshot }. `quality`
// returns the dial's level; on low the canvas renders at 1x instead of up to 2x (a quarter of the pixels).
import { THREE, renderer as makeRenderer, fitPixels, body, tone, glow, loop, theme } from "./kurz-kit.js";
import { maxPixelRatio } from "../quality/quality";
import { busy, wake } from "../quality/pageWatch";
import { fix } from "../perf/flags";

const W = 1440, H = 900;
const PAL = {
  light: { base: "#2c3552", shade: "#06125a", rim: "#8d9fe2", shadow: "#10131c", shadowK: .16 },
  dark: { base: "#ece6dc", shade: "#120040", rim: "#7f8dff", shadow: "#000000", shadowK: .5 },
};
const RED = "#ff3b2a";

export function startStars(sec, canvas, quality = () => 2) {
  const stop = new AbortController(); // one switch for every listener and the draw loop
  const maxK = () => maxPixelRatio(quality());
  let sizedK = maxK();
  const renderer = makeRenderer(canvas, W, H, stop.signal, maxK);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, W, 0, -H, -200, 200); // one unit is one frame px, y down as -y
  camera.position.z = 100;

  const inkMat = body({ hi: true, rimW: .32, ortho: true });
  const redMat = body({ hi: true, rimW: .3, ortho: true });
  const shadowMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const ball = new THREE.SphereGeometry(1, 48, 24), disc = new THREE.CircleGeometry(1, 40);

  // what to draw: [the element whose fade and scale it follows, where its centre is, radius, red?]
  const items = [];
  const add = (follow, at, r, red) => {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(disc, shadowMat.clone()); sh.position.set(r * .28, -r * .38, -50); sh.scale.setScalar(r); // down and right, on the paper
    const b = new THREE.Mesh(ball, red ? redMat : inkMat); b.scale.setScalar(r);
    g.add(sh, b);
    if (red) { const h = glow(r, r * 1.6); h.position.z = -40; g.add(h); g.userData.glow = h; }
    scene.add(g);
    items.push({ g, follow, at, r });
  };
  // the chart's stars, at their own SVG coordinates (the chart's viewBox is the frame)
  sec.querySelectorAll(".chart .st").forEach((st) => {
    const c = st.querySelector("circle.star");
    const now = c.classList.contains("now");
    add(st, () => [+c.getAttribute("cx"), +c.getAttribute("cy")], now ? 11 : +c.getAttribute("r") * 1.15, now);
  });
  // the key's two symbols: wherever the key has slid to, in frame px
  const inFrame = (el) => () => {
    const c = canvas.getBoundingClientRect(), b = el.getBoundingClientRect(), k = c.width / W;
    return [(b.left + b.width / 2 - c.left) / k, (b.top + b.height / 2 - c.top) / k];
  };
  sec.querySelectorAll(".expKey .k3d").forEach((el) =>
    add(sec.querySelector(".expKey"), inFrame(el), el.classList.contains("kRed") ? 6.5 : 6, el.classList.contains("kRed")));

  const applyTheme = () => {
    const P = PAL[theme()];
    tone(inkMat, P.base, P.shade, P.rim);
    tone(redMat, RED, "#4a0008", "#ffd9a0");
    items.forEach((it) => it.g.children[0].material.color.set(P.shadow));
    items.forEach((it) => { const h = it.g.userData.glow; if (h) h.material.uniforms.col.value.set(RED); });
  };
  applyTheme();
  addEventListener("themechange", applyTheme, { signal: stop.signal });
  sec.classList.add("kurzStars");

  // compile the shaders and upload every star's shape to the GPU now, while the page loads, not the
  // first time a star appears mid-scroll (both were visible hitches on phones): draw them all once, then clear
  renderer.compile(scene, camera);
  for (const it of items) it.g.visible = true;
  renderer.render(scene, camera);
  renderer.clear();

  const scaleOf = (el) => { const m = /scale\(([^)]+)\)/.exec(el.style.transform); return m ? +m[1] : 1; };
  // place every body where its SVG element is, at its fade and scale; returns how many show
  const update = (t0) => {
    const dark = theme() === "dark";
    const t = fix(5) ? Math.floor(t0 * 30) / 30 : t0; // lab fix 5: the breath moves in 30ths of a second, so it alone draws 30 times a second
    let shown = 0;
    for (const it of items) {
      const op = it.follow.style.opacity === "" ? 1 : +it.follow.style.opacity;
      it.g.visible = op > .01;
      if (!it.g.visible) continue;
      shown++;
      const [x, y] = it.at();
      it.g.position.set(x, -y, 0);
      it.g.scale.setScalar(Math.max(.001, it.follow.classList.contains("st") ? scaleOf(it.follow) : op)); // key symbols grow in as the key fades in
      const h = it.g.userData.glow;
      if (h) h.material.uniforms.k.value = op * (dark ? 1 : .55) * (.8 + .2 * Math.sin(t * 1.6)); // the sun's slow breath
      // fade: the shadow and glow follow the element's opacity; the body pops by scale
      it.g.children[0].material.opacity = PAL[dark ? "dark" : "light"].shadowK * op;
    }
    return shown;
  };
  window.__starsT = null; // test helper
  let drewEmpty = false; // nothing showing: the canvas was cleared once and can rest
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches; // reduced motion: the stars hold still
  let paused = false, lastT = 0; // paused: something else shows the chart (the fold), so the loop rests
  // Lab fix 5: draw only when what is drawn changes (a star's place, size or fade, the sun's breath), and below
  // high at most 30 times a second. A resize clears the canvas and a theme change recolours it, so both draw again.
  let drawn = "", dirty = true, drawnAt = -1;
  const redo = () => { dirty = true; wake(); }; // wake: lab fix 4's resting loop draws at once
  addEventListener("resize", redo, { signal: stop.signal });
  addEventListener("themechange", redo, { signal: stop.signal });
  const looks = () => items.map((it) => it.g.visible
    ? `${it.g.position.x},${it.g.position.y},${it.g.scale.x},${it.g.children[0].material.opacity},${it.g.userData.glow?.material.uniforms.k.value ?? ""}` : "").join("|");
  // returns false when it drew nothing and has nothing to draw (lab fix 4 then lets the loop rest)
  loop(canvas, (t0) => {
    if (paused) return false;
    const t = (lastT = window.__starsT ?? (still ? 2 : t0));
    if (maxK() !== sizedK) { sizedK = maxK(); fitPixels(renderer, canvas, W, H, sizedK); drewEmpty = false; dirty = true; } // the dial moved: resize, then draw again
    if (fix(5) && !dirty && quality() < 2 && t0 - drawnAt < 1 / 30 - .002) return; // below high: 30 a second at most
    const shown = update(t);
    if (!shown && drewEmpty) return false;
    drewEmpty = !shown;
    if (fix(5)) {
      const now = looks();
      if (now === drawn && !dirty) return false; // nothing changed: the canvas already shows it
      drawn = now; dirty = false; drawnAt = t0;
    }
    renderer.render(scene, camera);
    busy(); // lab fix 4: the page-wide watcher times this frame
  }, stop.signal);

  const api = {
    /** Rest the loop (true) or start it again (false). */
    pause(on) { paused = on; drewEmpty = false; dirty = true; if (!on) wake(); },
    /** Draw the stars now and hand the canvas to `copy` in the same task: a WebGL canvas without
     *  preserveDrawingBuffer reads back blank once the frame is done. */
    snapshot(copy) { update(window.__starsT ?? lastT); renderer.render(scene, camera); copy(canvas); dirty = true; },
    dispose() {
      stop.abort();
      sec.classList.remove("kurzStars");
      for (const it of items) {
        it.g.children[0].material.dispose(); // each shadow has its own clone
        const h = it.g.userData.glow;
        if (h) { h.geometry.dispose(); h.material.dispose(); }
      }
      [inkMat, redMat, shadowMat, ball, disc].forEach((x) => x.dispose());
      renderer.dispose(); // frees the GPU side; the canvas stays, and a remount draws on it again
    },
  };
  return api;
}
