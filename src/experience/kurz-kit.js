// Shared bits for the kurz 3D pieces (after video-studio-code's kurzgesagt-3d skill): every body is a
// flat fill, no outline, no lit material; round bodies get a dark crescent, a hot rim on the dark
// limb and a glow in their own hue. Hex in, same hex out.
import * as THREE from "three";
import { napper } from "../quality/pageWatch";
export { THREE };

THREE.ColorManagement.enabled = false;

export const LIGHT = new THREE.Vector3(-.55, .5, .67).normalize(); // view space: from the top left, a little in front
export const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** A transparent renderer sized to the canvas. Its resize listener goes when `signal` aborts. */
export function renderer(canvas, W, H, signal, maxK = () => 2) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // premultiplied: soft edges stay clean over the page
  fitPixels(r, canvas, W, H, maxK());
  addEventListener("resize", () => fitPixels(r, canvas, W, H, maxK()), { signal });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  return r;
}

const bodyVert = `
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const bodyFrag = `
  uniform vec3 base, shade, rim, light; uniform float night, rimW, hi, flatFace, ortho;
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main() {
    vec3 N = normalize(vN);
    if (flatFace > .5) N = normalize(cross(dFdx(vP), dFdy(vP)));
    float l = dot(N, light), aa = fwidth(l) * .8 + .002;
    vec3 c = base;
    float dark = 1. - smoothstep(night - aa, night + aa, l);
    c = mix(c, mix(c, shade, .55), dark);
    if (rimW > 0.) { vec3 V = ortho > .5 ? vec3(0., 0., 1.) : normalize(vV); float f = 1. - max(dot(N, V), 0.); float fa = fwidth(f) + .002; c = mix(c, rim, smoothstep(1. - rimW - fa, 1. - rimW + fa, f) * dark); }
    if (hi > 0.) { vec3 H = normalize(light + vec3(0., 0., 1.)); float h = dot(N, H); float ha = fwidth(h) + .001; c = mix(c, vec3(1.), .5 * smoothstep(.985 - ha, .985 + ha, h)); }
    gl_FragColor = vec4(c, 1.);
  }`;

/** Render at the pixels the canvas really covers on screen (the page scales it with the frame), at most 2x.
 *  Sized by the desktop frame times the device ratio instead, a phone asked for canvases of 4000+ px.
 *  `maxK` lowers the cap (the quality dial: 1x on low). */
export function fitPixels(r, canvas, W, H, maxK = 2) {
  const shown = canvas.getBoundingClientRect().width / W || 1;
  r.setPixelRatio(Math.max(.5, Math.min(maxK, devicePixelRatio * shown * 1.15)));
  r.setSize(W, H, false);
}

/** A flat-toned solid: base, a crescent of shade on the night side, optional rim and highlight dot. */
export function body(o = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: bodyVert, fragmentShader: bodyFrag, side: o.side ?? THREE.FrontSide,
    uniforms: {
      base: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, rim: { value: new THREE.Color() },
      light: { value: LIGHT }, night: { value: o.night ?? -.05 }, rimW: { value: o.rimW ?? 0 },
      hi: { value: o.hi ? 1 : 0 }, flatFace: { value: o.flat ? 1 : 0 }, ortho: { value: o.ortho ? 1 : 0 },
    },
  });
}
export const tone = (m, b, s, r) => { const u = m.uniforms; u.base.value.set(b); u.shade.value.set(s); if (r != null) u.rim.value.set(r); };

/** A glow: a camera-facing disc in the body's own hue, alpha .55 at the body's edge, gone at the reach. */
export function glow(r, reach) {
  const m = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform vec3 col; uniform float inner, k; varying vec2 vUv;
      void main() { float d = length(vUv - .5) * 2.; float t = clamp((d - inner) / (1. - inner), 0., 1.);
        float a = d < inner ? .55 : mix(.55, 0., pow(t, .55)); gl_FragColor = vec4(col, a * k); }`,
    transparent: true, depthWrite: false,
    uniforms: { col: { value: new THREE.Color() }, inner: { value: r / (r + reach) }, k: { value: 1 } },
  });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * (r + reach), 2 * (r + reach)), m);
  s.renderOrder = -1;
  return s;
}

/** Turn camera-facing things (glows) to face the camera, whatever their parents do. */
const q = new THREE.Quaternion();
export function faceCamera(objs, camera) {
  for (const g of objs) { g.quaternion.copy(camera.quaternion); g.parent.getWorldQuaternion(q).invert(); g.quaternion.premultiply(q); }
}

/** Run a draw loop only while the canvas is on screen. fn(t seconds). It stops for good when `signal` aborts.
 *  Lab fix 4: when fn returns false (nothing to draw) or the canvas is off screen, the loop stops asking for frames;
 *  a scroll, wake() (quality/pageWatch.ts), coming on screen, or a look every 100 ms starts it again. */
export function loop(canvas, fn, signal) {
  let visible = true, frame = 0;
  const nap = napper(() => { if (!frame) frame = requestAnimationFrame(tick); });
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && nap && !frame) frame = requestAnimationFrame(tick); });
  seen.observe(canvas);
  const t0 = performance.now();
  function tick() {
    frame = requestAnimationFrame(tick);
    const did = visible ? fn((performance.now() - t0) / 1000) : false;
    if (nap && did === false) { cancelAnimationFrame(frame); frame = 0; if (visible) nap.rest(); } // off screen: the observer wakes it
  }
  tick();
  signal?.addEventListener("abort", () => { cancelAnimationFrame(frame); nap?.stop(); seen.disconnect(); });
}

/** The whole piece leans a little toward the cursor. Returns a function giving the eased lean [x, y]. */
export function lean(sx = .45, sy = .3) {
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener("pointermove", (e) => { tx = (e.clientX / innerWidth - .5) * sx; ty = (e.clientY / innerHeight - .5) * sy; });
  return () => { cx += (tx - cx) * .05; cy += (ty - cy) * .05; return [cx, cy]; };
}
