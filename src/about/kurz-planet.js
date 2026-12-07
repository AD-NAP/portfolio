// The About sticker as a live 3D piece in the kurz 3D look (video-studio-code's kurzgesagt-3d skill):
// every body is a flat fill, no outline and no lit material, with a dark crescent on its night side, a hot
// rim on its dark limb and a glow in its own hue. A small planet with a lighthouse (the light-bringer)
// sweeping its beam, a thin ring like the hero's, and a red moon. Red stays the only hot colour.
// An imperative island: startPlanet(canvas, links) starts it and returns dispose(). The beam swings onto
// whichever of `links` is hovered. While `paused()` is true it holds still, and it carries on from there.
import * as THREE from "three";
import { maxPixelRatio } from "../quality/quality";
import { busy, napper } from "../quality/pageWatch";
import { BAKE_PUNCH, fix } from "../perf/flags";
import { punch } from "../perf/punch";

export function startPlanet(canvas, links, paused = () => false, quality = () => 2) {
  THREE.ColorManagement.enabled = false; // hex in, same hex out: no colour conversion anywhere
  const stop = new AbortController(), { signal } = stop; // one switch for every listener and the loop
  {
    const W = 480, H = 590; // tall: the top 90px is room for the beam to reach the links
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // premultiplied alpha (the default), so soft edges over the page don't go dark
    // render at the pixels the canvas really covers on screen, at most 2x (see fitPixels in kurz-kit.js).
    // Lab fix 2: at most the dial's cap instead (1.5x on 2x screens), so the planet follows the dial too.
    let sizedFor = quality();
    const maxK = () => (fix(2) ? maxPixelRatio(sizedFor) : 2);
    const fitPx = () => { const shown = canvas.getBoundingClientRect().width / W || 1; renderer.setPixelRatio(Math.max(.5, Math.min(maxK(), devicePixelRatio * shown * 1.15))); renderer.setSize(W, H, false); };
    fitPx(); addEventListener("resize", fitPx, { signal });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(22, W / H, .1, 60); // long lens, so round things stay round
    camera.position.set(0, .82, 17.2);
    camera.lookAt(0, .72, 0);
    const LIGHT = new THREE.Vector3(-.55, .5, .67).normalize(); // in view space: from the top left, a little in front

    // ---------- the one shader: base, an optional patch tone, the crescent, the rim, the highlight dot
    const bodyVert = `
      varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec3 vP;
      void main() {
        vO = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`;
    const bodyFrag = `
      uniform vec3 base, patchC, shade, rim, light; uniform float night, rimW, patchOn, hi, flatFace;
      varying vec3 vN; varying vec3 vV; varying vec3 vO; varying vec3 vP;
      float n3(vec3 p) { return sin(p.x * 2.3 + 1.1) * cos(p.y * 2.9 - .4) + .7 * sin(p.z * 3.1 + p.x * 1.9) + .4 * sin((p.x + p.y - p.z) * 5.3); }
      void main() {
        vec3 N = normalize(vN);
        if (flatFace > .5) N = normalize(cross(dFdx(vP), dFdy(vP))); // faceted parts: one tone per face
        float l = dot(N, light), aa = fwidth(l) * .8 + .002;
        vec3 c = base;
        if (patchOn > .5) { float p = n3(normalize(vO) * 1.6); float pa = fwidth(p) + .001; c = mix(c, patchC, smoothstep(.35 - pa, .35 + pa, p)); }
        float dark = 1. - smoothstep(night - aa, night + aa, l);
        c = mix(c, mix(c, shade, .55), dark);
        if (rimW > 0.) { float f = 1. - max(dot(N, normalize(vV)), 0.); float fa = fwidth(f) + .002; c = mix(c, rim, smoothstep(1. - rimW - fa, 1. - rimW + fa, f) * dark); }
        if (hi > 0.) { vec3 H = normalize(light + vec3(0., 0., 1.)); float h = dot(N, H); float ha = fwidth(h) + .001; c = mix(c, vec3(1.), .5 * smoothstep(.985 - ha, .985 + ha, h)); }
        gl_FragColor = vec4(c, 1.);
      }`;
    const body = (o = {}) => new THREE.ShaderMaterial({
      vertexShader: bodyVert, fragmentShader: bodyFrag,
      uniforms: {
        base: { value: new THREE.Color() }, patchC: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, rim: { value: new THREE.Color() },
        light: { value: LIGHT }, night: { value: o.night ?? -.05 }, rimW: { value: o.rimW ?? .3 }, patchOn: { value: o.patch ? 1 : 0 },
        hi: { value: o.hi ? 1 : 0 }, flatFace: { value: o.flat ? 1 : 0 },
      },
    });
    const tone = (m, b, s, r, p) => { const u = m.uniforms; u.base.value.set(b); u.shade.value.set(s); if (r != null) u.rim.value.set(r); if (p != null) u.patchC.value.set(p); };

    // a glow: a camera-facing disc in the body's own hue, alpha .55 at the edge of the body, gone at the reach
    const glowFrag = `
      uniform vec3 col; uniform float inner, k; varying vec2 vUv;
      void main() {
        float d = length(vUv - .5) * 2.;
        float t = clamp((d - inner) / (1. - inner), 0., 1.);
        float a = d < inner ? .55 : mix(.55, 0., pow(t, .55));
        gl_FragColor = vec4(col, a * k);
      }`;
    const glow = (r, reach) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: glowFrag, transparent: true, depthWrite: false,
        uniforms: { col: { value: new THREE.Color() }, inner: { value: r / (r + reach) }, k: { value: 1 } },
      });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * (r + reach), 2 * (r + reach)), m);
      s.renderOrder = -1;
      return s;
    };
    const flatMat = (o = {}) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: o.depthWrite ?? true, ...o });

    // ---------- palettes, per theme. The planet is ink blue so it holds on cream paper; the rims are red.
    const PAL = {
      // light paper uses the pastel treatment: a lighter body, no glows (they turn to grey haze on cream), a solid amber beam
      light: { planet: "#8d9fe2", patch: "#aab8ee", pShade: "#06125a", pRim: "#ff3b2a", pGlow: "#8d9fe2", pGlowK: 0, lampGlowK: 0, beamSharp: .7, poolK: 1,
        tower: "#f7f2ea", tShade: "#120040", ring: "#10131c", beam: "#ffa928", beamK: .62, moonGlowK: 0, stars: "#10131c" },
      dark: { planet: "#3f4b78", patch: "#53619a", pShade: "#06125a", pRim: "#ff3b2a", pGlow: "#4d5c96", pGlowK: .75, lampGlowK: 1, beamSharp: 1.6, poolK: .85,
        tower: "#f1ece4", tShade: "#120040", ring: "#ece6dc", beam: "#fff1cf", beamK: .3, moonGlowK: 1, stars: "#ece6dc" },
    };
    const RED = "#ff3b2a", RED_SHADE = "#4a0008", INK = "#10131c";
    const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

    const world = new THREE.Group();
    world.rotation.z = -.16;
    scene.add(world);

    // ---------- planet
    const R = 1.25;
    const planetMat = body({ patch: true, hi: true, night: -.05, rimW: .3 });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 64), planetMat);
    world.add(planet);
    // light paper: a crisp cut-paper shadow behind the planet, drawn here so the beam casts none
    const paperShadow = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({ color: "#10131c", transparent: true, opacity: .13, depthWrite: false }));
    paperShadow.renderOrder = -2; paperShadow.scale.setScalar((17.2 + 2.2) / 17.2); scene.add(paperShadow); // sized up so it reads as big as the planet
    const pGlow = glow(R, Math.max(R * .25, .45));
    world.add(pGlow);

    // ---------- lighthouse, standing on the planet, with flat faced parts
    const towerMat = body({ flat: true, night: .05, rimW: 0 }), bandMat = body({ flat: true, night: .05, rimW: 0 }), inkMat = body({ flat: true, night: .05, rimW: 0 });
    const lh = new THREE.Group();
    const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; lh.add(m); return m; };
    add(new THREE.CylinderGeometry(.11, .17, .66, 12), towerMat, .33);
    add(new THREE.CylinderGeometry(.148, .16, .09, 12), bandMat, .2);
    add(new THREE.CylinderGeometry(.122, .134, .08, 12), bandMat, .47);
    add(new THREE.CylinderGeometry(.17, .17, .035, 14), inkMat, .67);
    const lamp = add(new THREE.CylinderGeometry(.085, .085, .13, 10), flatMat({ color: "#fff3da", transparent: false }), .75);
    add(new THREE.ConeGeometry(.13, .15, 12), bandMat, .89);
    const lampGlow = glow(.09, .22); lampGlow.position.y = .75; lh.add(lampGlow);
    lh.position.y = R * .985;
    const holder = new THREE.Group(); holder.add(lh); holder.rotation.set(.2, 0, .26);
    planet.add(holder);

    // ---------- the ring: flat, two thin bands, like the hero's
    const ringMat = flatMat({ opacity: .9 });
    const ringG = new THREE.Group();
    ringG.add(new THREE.Mesh(new THREE.RingGeometry(1.8, 1.84, 200), ringMat), new THREE.Mesh(new THREE.RingGeometry(1.93, 1.94, 200), ringMat));
    ringG.rotation.set(-Math.PI / 2 + .3, 0, .08); // the near side dips below the planet's middle
    world.add(ringG);

    // ---------- the red moon, on its own orbit, with its own red glow
    const moonMat = body({ hi: true, night: -.05, rimW: .3 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(.22, 64, 32), moonMat);
    const moonGlow = glow(.22, .34);
    const moonG = new THREE.Group(); moonG.add(moonGlow, moon);
    const orbit = new THREE.Group(); orbit.rotation.set(.42, 0, -.3); orbit.add(moonG); world.add(orbit);

    // ---------- stars: dots and a few 4-point sparkles, fixed (no randomness between loads)
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const starMat = flatMat({ depthWrite: false });
    const stars = new THREE.Group(); scene.add(stars);
    const sparkle = (s) => { const g = new THREE.Shape(); g.moveTo(0, s); g.lineTo(s * .14, s * .14); g.lineTo(s, 0); g.lineTo(s * .14, -s * .14); g.lineTo(0, -s); g.lineTo(-s * .14, -s * .14); g.lineTo(-s, 0); g.lineTo(-s * .14, s * .14); return new THREE.ShapeGeometry(g); };
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, r = 2.1 + rnd() * 1.1, big = i % 9 === 0;
      const m = new THREE.Mesh(big ? sparkle(.09 + rnd() * .06) : new THREE.CircleGeometry(.018 + rnd() * .02, 10), starMat);
      m.position.set(Math.cos(a) * r, (rnd() - .5) * 4.2, -2 - rnd() * 2);
      m.userData.tw = rnd() < .2 ? rnd() * 6 : -1;
      stars.add(m);
    }

    // ---------- the beam: one soft cone with volume. Its sides fade by the angle we see them at, so it
    // never turns into a flat shape when it swings past us. It aims at a target that eases between
    // five spots on the planet's near side (a pool of light where it lands), or at a hovered link.
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: `varying float vAl; varying float vF;
        void main() { vAl = -position.y; vec4 mv = modelViewMatrix * vec4(position, 1.);
          vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 col; uniform float k, sharp; varying float vAl; varying float vF;
        void main() { float a = k * pow(vF, sharp) * (1. - smoothstep(.55, 1., vAl)) * smoothstep(0., .06, vAl); gl_FragColor = vec4(col, a); }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color() }, k: { value: .5 }, sharp: { value: 1.6 } },
    });
    const coneGeo = new THREE.ConeGeometry(1, 1, 64, 1, true); coneGeo.translate(0, -.5, 0); // tip at 0, open end at y = -1
    const beam = new THREE.Mesh(coneGeo, beamMat); beam.renderOrder = 2; scene.add(beam);
    const beamCore = new THREE.Mesh(coneGeo, beamMat); beamCore.renderOrder = 3; scene.add(beamCore); // a tighter, brighter middle
    const poolMat = new THREE.ShaderMaterial({
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform vec3 col; uniform float k; varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(col, k * (1. - smoothstep(.35, 1., d)) * .85); }",
      transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color() }, k: { value: 0 } },
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 48), poolMat); pool.renderOrder = 1; scene.add(pool);
    // five spots on the side facing us, as directions from the planet's centre (world space, so they stay in view)
    // Four spots the lighthouse can actually see: on a ring round its own foot, well inside the horizon
    // seen from the lamp (that cap is about 50 degrees wide here; the ring sits at 37 to 45), and always
    // on the side facing us. Each is [angle from the foot, turn round the foot], measured from "towards us".
    const SPOTS = [[41, -46], [37, 34], [42, -74], [40, 52]].map(([a, b]) => [a * Math.PI / 180, b * Math.PI / 180]);
    const axis = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3(), toCam = new THREE.Vector3(0, 0, 1);
    const spotPoint = (i, out) => {
      axis.subVectors(lampW, centre).normalize();                                  // from the centre up through the lighthouse
      fwd.copy(toCam).addScaledVector(axis, -toCam.dot(axis)).normalize();          // along the surface, towards the camera
      side.crossVectors(axis, fwd);
      const [a, b0] = SPOTS[i];
      // the pool must also face us, or it hides behind the planet's edge and the beam points at nothing:
      // swing the spot round toward the front until it does (but never right in front, where the beam would cross the tower)
      for (let f = 1; ; f -= .12) {
        const b = Math.sign(b0) * Math.max(Math.abs(b0) * f, 24 * Math.PI / 180);
        out.copy(axis).multiplyScalar(Math.cos(a)).addScaledVector(fwd, Math.sin(a) * Math.cos(b)).addScaledVector(side, Math.sin(a) * Math.sin(b));
        if (out.dot(toCam) > .42 || f < .3) break;
      }
      return out.multiplyScalar(R * 1.01).add(centre);
    };
    const SPOT_HOLD = 2.6; // seconds on each spot
    const aim = new THREE.Vector3(), want = new THREE.Vector3(), lampW = new THREE.Vector3(), centre = new THREE.Vector3(), up = new THREE.Vector3(0, -1, 0), dir = new THREE.Vector3();
    let poolBase = 1, aimReady = false, hovered = null, poolK = 0;
    // a hovered link: the point under the button's centre, on the plane through the planet facing us
    links.forEach((a) => {
      a.addEventListener("pointerenter", () => (hovered = a), { signal });
      a.addEventListener("pointerleave", () => { if (hovered === a) hovered = null; a.classList.remove("lit"); }, { signal });
    });
    const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -.3), ndc = new THREE.Vector2();
    const linkPoint = (a, out) => {
      // the sticker is scaled with the scene and turned a few degrees (its fly-in animation); undo both
      const c = canvas.getBoundingClientRect(), b = a.getBoundingClientRect();
      const m = getComputedStyle(canvas.parentElement).transform, ang = m && m !== "none" ? Math.atan2(new DOMMatrix(m).b, new DOMMatrix(m).a) : 0;
      const cs = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
      const k = c.width / (W * cs + H * sn); // screen px per canvas px
      const x = b.left + b.width / 2 - (c.left + c.width / 2), y = b.top + b.height / 2 - (c.top + c.height / 2);
      const lx = (x * Math.cos(ang) + y * Math.sin(ang)) / k, ly = (-x * Math.sin(ang) + y * Math.cos(ang)) / k;
      ndc.set(lx / (W / 2), -ly / (H / 2));
      ray.setFromCamera(ndc, camera);
      return ray.ray.intersectPlane(plane, out);
    };
    const updateBeam = (t, dt) => {
      lamp.getWorldPosition(lampW);
      planet.getWorldPosition(centre);
      let onPlanet = true;
      if (hovered && linkPoint(hovered, want)) { onPlanet = false; hovered.classList.add("lit"); }
      else spotPoint(Math.floor(t / SPOT_HOLD) % SPOTS.length, want);
      if (!aimReady) { aim.copy(want); aimReady = true; }
      aim.lerp(want, 1 - Math.exp(-dt * (onPlanet ? 2.4 : 7))); // easy drift between spots, quick to a link
      dir.subVectors(aim, lampW); const len = dir.length(); dir.normalize();
      lampW.addScaledVector(dir, .09); // start just outside the lantern glass, so it never paints over the tower
      const place = (m, r) => { m.position.copy(lampW); m.quaternion.setFromUnitVectors(up, dir); m.scale.set(r, len * 1.08, r); };
      place(beam, len * .2); place(beamCore, len * .09);
      // the pool lies on the surface where the beam lands, and fades while the beam is off the planet
      const n = aim.clone().sub(centre); const onSurf = Math.abs(n.length() - R) < .2;
      poolK += ((onPlanet && onSurf ? 1 : 0) - poolK) * (1 - Math.exp(-dt * 6));
      pool.position.copy(centre).add(n.normalize().multiplyScalar(R * 1.012));
      pool.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      pool.scale.setScalar(Math.max(.3, len * .25));
      poolMat.uniforms.k.value = poolK * poolBase;
    };

    // lab fix 3 with ?bakepunch: the hero's colour punch is baked into the palette, not filtered over the whole frame (perf/punch.ts)
    const c = BAKE_PUNCH ? punch : (x) => x;
    const applyTheme = () => {
      const P = PAL[theme()];
      tone(planetMat, c(P.planet), c(P.pShade), c(P.pRim), c(P.patch));
      tone(towerMat, c(P.tower), c(P.tShade)); tone(bandMat, c(RED), c(RED_SHADE)); tone(inkMat, c(INK), "#000000");
      tone(moonMat, c(RED), c(RED_SHADE), c("#ffd9a0"));
      paperShadow.visible = theme() === "light"; paperShadow.material.color.set(c("#10131c"));
      lamp.material.color.set(c("#fff3da"));
      pGlow.material.uniforms.col.value.set(c(P.pGlow)); pGlow.material.uniforms.k.value = P.pGlowK;
      moonGlow.material.uniforms.col.value.set(c(RED)); moonGlow.material.uniforms.k.value = P.moonGlowK;
      lampGlow.material.uniforms.col.value.set(c("#fff3da"));
      beamMat.uniforms.col.value.set(c(P.beam)); beamMat.uniforms.k.value = P.beamK; poolMat.uniforms.col.value.set(c(P.beam)); beamMat.uniforms.sharp.value = P.beamSharp; poolBase = P.poolK;
      lampGlow.material.uniforms.k.value = P.lampGlowK;
      ringMat.color.set(c(P.ring)); starMat.color.set(c(P.stars));
    };
    applyTheme();
    addEventListener("themechange", applyTheme, { signal });

    // ---------- pointer: the whole piece leans toward the cursor a little
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener("pointermove", (e) => { tx = (e.clientX / innerWidth - .5) * .45; ty = (e.clientY / innerHeight - .5) * .3; }, { signal });

    const q = new THREE.Quaternion(), SHADOW_OFF = new THREE.Vector3(.13, -.17, -2.2); // down-right and well behind
    let visible = true, frame = 0;
    // lab fix 4: while resting, stop asking for frames; a scroll, coming on screen, or a look every 100 ms starts it again
    const nap = napper(() => { if (!frame) frame = requestAnimationFrame(loop); });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && nap && !frame) frame = requestAnimationFrame(loop); });
    seen.observe(canvas);
    // the planet's own clock: it only runs while the planet is drawn, so after a pause it carries on where it stopped
    let clock = 0, lastNow = null, lastT = null, drawnAt = -1;
    // reduced motion: the planet holds one pose (its clock stays at STILL_T) and draws once, then rests; a resize,
    // a theme change or a hovered link draws it again
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, STILL_T = 3;
    let stillDrawn = false;
    const redrawStill = () => { stillDrawn = false; if (!frame) frame = requestAnimationFrame(loop); };
    if (still) { addEventListener("resize", redrawStill, { signal }); addEventListener("themechange", redrawStill, { signal }); links.forEach((a) => { a.addEventListener("pointerenter", redrawStill, { signal }); a.addEventListener("pointerleave", redrawStill, { signal }); }); }
    window.__kurzT = null; // test helper: a fixed time in seconds
    function loop() {
      frame = requestAnimationFrame(loop);
      // rest while off screen, while paused, or while on screen but hidden (About faded out under the
      // hand-over, or before its intro; checkVisibility looks up through the parents for opacity 0 and visibility: hidden)
      if (!visible || paused() || (still && stillDrawn) || (canvas.checkVisibility && !canvas.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) {
        lastNow = null;
        if (nap) { cancelAnimationFrame(frame); frame = 0; if (visible) nap.rest(); } // off screen: the observer wakes it
        return;
      }
      const now = performance.now();
      if (fix(2) && quality() !== sizedFor) { sizedFor = quality(); fitPx(); drawnAt = -1; } // the dial moved: resize (which clears), then draw
      // lab fix 5: below high, at most 30 frames a second (the planet always moves, so there is nothing to skip at high)
      if (fix(5) && quality() < 2 && drawnAt >= 0 && now - drawnAt < 1000 / 30 - 2) return;
      drawnAt = now;
      busy(); // lab fix 4: the page-wide watcher times this frame
      clock += lastNow == null ? 0 : Math.min(.1, (now - lastNow) / 1000); lastNow = now;
      const t = window.__kurzT ?? (still ? STILL_T : clock);
      const dt = window.__kurzT != null ? 1 : Math.min(.1, t - (lastT ?? t)); lastT = t;
      planet.rotation.y = t * .16;
      orbit.rotation.y = t * .5; moonG.position.set(2.05, 0, 0);
      cx += (tx - cx) * .05; cy += (ty - cy) * .05;
      world.rotation.y = cx; world.rotation.x = cy;
      world.position.y = Math.sin(t * .9) * .05;
      // glows always face the camera
      for (const g of [pGlow, moonGlow, lampGlow]) { g.quaternion.copy(camera.quaternion); g.parent.getWorldQuaternion(q).invert(); g.quaternion.premultiply(q); }
      stars.children.forEach((s) => { if (s.userData.tw >= 0) s.scale.setScalar(.6 + .4 * Math.abs(Math.sin(t * 1.1 + s.userData.tw))); s.quaternion.copy(camera.quaternion); });
      scene.updateMatrixWorld(); updateBeam(t, dt);
      planet.getWorldPosition(paperShadow.position); paperShadow.position.add(SHADOW_OFF);
      renderer.render(scene, camera);
      stillDrawn = true;
    }
    loop();

    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      nap?.stop();
      seen.disconnect();
      links.forEach((a) => a.classList.remove("lit"));
      // free every geometry and material on the GPU (shared ones are freed more than once, which is harmless)
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      renderer.dispose(); // the canvas stays: React owns it, and a remount draws on it again
    };
  }
}
