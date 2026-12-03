// The live table: the video's paper map on its plinth, drawn in real time, with a timeline from 1930 to 2040.
// Everything on the table is a function of the history clock T (decimal years) and the ambient clock t (seconds),
// so pause, slow motion and scrubbing all come for free.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { card, type Art } from "../../remotion/popup";
import { buildWorld, W } from "../../remotion/shared/world";
import { map as mapArt } from "../../remotion/shared/map";
import { section } from "../../remotion/shared/rail";
import { STRETCHES, LINES, pathOf, project } from "../../remotion/shared/network";
import NET from "../network.json";
import * as A from "./art-live";
import * as SG from "../../remotion/shared/skyline-sg";
import { TOPICS, CARDS, type Topic, type Ev } from "./facts";

// ---------------------------------------------------------------- constants
const T0 = 1925, T1 = 2040, TODAY = 2026.92;
const LIGHT = { key: 2.3, keyColor: "#fff3e2", from: [-0.55, 0.95, 0.85] as const, soft: 1.5, sky: "#e4f0ff", skyI: 0.75, bounce: "#d9e2ee", bounceI: 0.5, dof: 0.02, exposure: 1.2 }; // the video's SET over the kit's DAY
const STAGE = { center: new THREE.Vector3(0, -0.5, -1), size: 14 };
const phone = matchMedia("(max-width: 700px), (pointer: coarse)").matches;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sm = (u: number) => { u = clamp(u); return u * u * (3 - 2 * u); };
const back = (u: number) => { u = clamp(u); const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
/** [lat, lon] to the world: x east, z south, on the map's surface. */
const LL = (lat: number, lon: number, y = 0.03): THREE.Vector3 => { const [x, my] = project([lat, lon]); return new THREE.Vector3(x, y, -my); };

export type Table = { ready: Promise<void>; start(): void; stop(): void; running(): boolean };

/** Build the table inside `root` (the portfolio's #table-view, which holds the markup from live.src.html).
 *  Nothing draws until start(); stop() halts the loop, so a closed table costs nothing. `ready` resolves after the first frame. */
export function mount(root: HTMLElement): Table {
// ---------------------------------------------------------------- the renderer: steady while anything moves, averaged when all is still
const canvas = root.querySelector("#table") as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
const maxTex = r.capabilities.maxTextureSize;
// keep the big printed sheets inside this device's texture limit (the video prints them much larger)
const fit = (art: Art, want: number) => { const w = art.box[2] - art.box[0] + 20; art.dense = Math.min(want, (Math.min(maxTex, phone ? 4096 : 8192) - 8) / w); };
fit(mapArt, phone ? 1.6 : 2.6);
fit(section, phone ? 1.2 : 2);
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#8fa3b6");
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
const key = new THREE.DirectionalLight(LIGHT.keyColor, LIGHT.key), dome = new THREE.DirectionalLight(LIGHT.sky, LIGHT.skyI * Math.PI * 1.24);
for (const l of [key, dome]) {
  const s = STAGE.size;
  l.castShadow = true; l.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  l.shadow.normalBias = 0.0047 * s; l.shadow.bias = -0.0006; l.shadow.radius = 3;
  Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 6 });
  l.target.position.copy(STAGE.center); scene.add(l, l.target);
}
scene.add(new THREE.HemisphereLight(LIGHT.sky, LIGHT.bounce, LIGHT.bounceI));
const QUAD = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const BLEND = "uniform sampler2D t;uniform float a;varying vec2 v;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(12.)),a);}";
// The final pass also draws the hovered prop's outline (mask m, strength o, one pixel px): a 2.5px navy line hugging
// the prop's cut shape, with a soft white halo beyond it, in the sticker's colours. Navy reads on pale paper props and
// the cream map; the halo keeps it readable on the sea. It sits on top of the soft averaged picture, so it stays crisp.
const OUT = `uniform sampler2D t;uniform sampler2D m;uniform float e;uniform float o;uniform vec2 px;varying vec2 v;
vec3 neutral(vec3 c){float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float dd=1.-s;float np=1.-dd*dd/(p+dd-s);c*=np/p;float g=1.-1./(d*(p-np)+1.);return mix(c,vec3(np),g);}
float near(float r){float a=0.;for(int k=0;k<12;k++){float t=float(k)*.5236;a=max(a,texture2D(m,v+vec2(cos(t),sin(t))*px*r).r);}return a;}
void main(){vec3 c=neutral(texture2D(t,v).rgb*e);vec2 q=v-.5;c*=1.-.22*dot(q,q);c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
if(o>0.){float in0=texture2D(m,v).r;if(in0<.5){float line=near(2.5),halo=near(4.5);c=mix(c,vec3(1.),o*.85*halo*(1.-line));c=mix(c,vec3(.149,.208,.278),o*line);}}
gl_FragColor=vec4(c,1.);}`;
const blendMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, vertexShader: QUAD, fragmentShader: BLEND, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, transparent: true });
const outMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, m: { value: null }, e: { value: LIGHT.exposure }, o: { value: 0 }, px: { value: new THREE.Vector2(1, 1) } }, vertexShader: QUAD, fragmentShader: OUT, depthTest: false, depthWrite: false });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blendMat); quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad);
const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let one: THREE.WebGLRenderTarget, acc: THREE.WebGLRenderTarget, mask: THREE.WebGLRenderTarget, Wpx = 1, Hpx = 1;
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75), w = canvas.clientWidth, h = canvas.clientHeight;
  Wpx = Math.max(1, Math.round(w * dpr)); Hpx = Math.max(1, Math.round(h * dpr));
  r.setPixelRatio(1); r.setSize(Wpx, Hpx, false);
  one?.dispose(); acc?.dispose(); mask?.dispose();
  one = new THREE.WebGLRenderTarget(Wpx, Hpx, { type: THREE.HalfFloatType, samples: 4 });
  acc = new THREE.WebGLRenderTarget(Wpx, Hpx, { type: THREE.HalfFloatType, depthBuffer: false });
  mask = new THREE.WebGLRenderTarget(Wpx, Hpx);
  outMat.uniforms.px.value.set(dpr / Wpx, dpr / Hpx);   // one CSS pixel, so the line is the same width on every screen
  cam.aspect = w / h; frameView(); cam.updateProjectionMatrix(); dirty();
}

// ---------------------------------------------------------------- the hovered prop's outline
// The prop's meshes go on layer 1 and are drawn alone, in white, into `mask`: same texture and alphaTest, so the mask
// follows the paper's cut shape, not the card's rectangle. Steady camera (no jitter) and no shadow update.
let outlined: THREE.Object3D | null = null, outline = 0, outlineTo = 0;
const maskMats = new WeakMap<THREE.Material, THREE.Material>();
const maskOf = (m: THREE.Material) => {
  let k = maskMats.get(m);
  if (!k) { const s = m as THREE.MeshStandardMaterial; k = new THREE.MeshBasicMaterial({ color: 0xffffff, map: s.map ?? null, alphaTest: s.alphaTest || 0, side: s.side }); maskMats.set(m, k); }
  return k;
};
function setOutlined(obj: THREE.Object3D | null) {
  if (obj === outlined) return;
  if (obj) { outlined?.traverse((x) => x.layers.disable(1)); outlined = obj; obj.traverse((x) => x.layers.enable(1)); }
  outlineTo = obj ? 1 : 0;   // when it goes, keep the old mask while the line fades out
}
function drawMask() {
  if (!outlined) return;
  const swaps: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
  outlined.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh && !Array.isArray(me.material)) { swaps.push([me, me.material]); me.material = maskOf(me.material); } });
  const bg = scene.background, auto = r.shadowMap.autoUpdate;
  scene.background = null; r.shadowMap.autoUpdate = false; cam.layers.set(1);
  const clear = r.getClearColor(new THREE.Color()), clearA = r.getClearAlpha();
  r.setRenderTarget(mask); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, cam);
  r.setClearColor(clear, clearA);
  cam.layers.set(0); scene.background = bg; r.shadowMap.autoUpdate = auto;
  for (const [me, m] of swaps) me.material = m;
}
/** Show the averaged picture, with the outline on top. Cheap: one quad (plus the one-prop mask). */
function present() {
  outMat.uniforms.o.value = outline;
  if (outline > 0) drawMask();
  outMat.uniforms.m.value = mask.texture;
  quad.material = outMat; outMat.uniforms.t.value = acc.texture;
  r.setRenderTarget(null); r.render(qs, qc);
}
const halton = (i: number, b: number) => { let f = 1, q = 0; while (i > 0) { f /= b; q += f * (i % b); i = Math.floor(i / b); } return q; };
let n = 0; // samples since the picture last changed
const dirty = () => { n = 0; };
function renderSample(moving: boolean) {
  const eye = cam.position.clone(), target = controls.target.clone();
  const fwd = target.clone().sub(eye).normalize(), right = fwd.clone().cross(cam.up).normalize(), up = right.clone().cross(fwd);
  const kd = new THREE.Vector3(...LIGHT.from).normalize(), kx = kd.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), ky = kx.clone().cross(kd), far = STAGE.size * 2.6;
  // while anything moves, every frame uses the same steady light (jittered light that never settles reads as flicker);
  // only a fully still table averages jittered samples into the video's soft look
  const i = moving ? 0 : n, h = (b: number) => (i === 0 ? 0 : halton(i, b));
  if (i > 0) { const a = h(2) * Math.PI * 2, rad = Math.sqrt(h(3)) * LIGHT.dof; cam.position.addScaledVector(right, Math.cos(a) * rad).addScaledVector(up, Math.sin(a) * rad); cam.lookAt(target); cam.setViewOffset(Wpx, Hpx, h(5) - 0.5, h(7) - 0.5, Wpx, Hpx); }
  cam.updateMatrixWorld();
  const b = h(11) * Math.PI * 2, q = Math.sqrt(h(13)) * LIGHT.soft * 0.089 * far;
  key.position.copy(kd).multiplyScalar(far).addScaledVector(kx, Math.cos(b) * q).addScaledVector(ky, Math.sin(b) * q).add(key.target.position);
  if (i === 0) dome.position.set(0.2, 1, 0.35).normalize().multiplyScalar(far).add(dome.target.position);
  else { const y = h(17) * 0.96 + 0.04, ph = h(19) * Math.PI * 2, rr = Math.sqrt(1 - y * y); dome.position.set(Math.cos(ph) * rr, y, Math.abs(Math.sin(ph) * rr)).multiplyScalar(far).add(dome.target.position); }
  r.setRenderTarget(one); r.render(scene, cam);
  cam.position.copy(eye); cam.clearViewOffset(); cam.lookAt(target);
  // blend into the running picture: a true average while still, a short memory while things move
  quad.material = blendMat; blendMat.uniforms.t.value = one.texture;
  blendMat.uniforms.a.value = moving || n === 0 ? 1 : 1 / (n + 1);
  r.autoClear = false; r.setRenderTarget(acc); r.render(qs, qc); r.autoClear = true;
  present();
  n++;
}

// ---------------------------------------------------------------- the camera
const controls = new OrbitControls(cam, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.09;
controls.minDistance = 3.2; controls.maxDistance = 44;
controls.minPolarAngle = 0.12; controls.maxPolarAngle = 1.22;
controls.minAzimuthAngle = -1.05; controls.maxAzimuthAngle = 1.05;
controls.screenSpacePanning = false; controls.zoomToCursor = true;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
const HOME = { target: new THREE.Vector3(0, 0, 1.15), dir: new THREE.Vector3(0, 21.14, 14.259).normalize(), dist: 25.5 };
function frameView() {
  const a = cam.aspect;
  cam.fov = a >= 1.5 ? 24 : a >= 1 ? 30 : 40;
  HOME.dist = a >= 1.5 ? 25.5 * Math.max(1, 1.78 / a) : a >= 1 ? 26 * (1.5 / a) : 33;
  // portrait: look down more steeply, so the wide island uses the tall screen
  HOME.dir.set(0, 21.14, a >= 1 ? 14.259 : 8).normalize();
}
function goHome(now = false) { flyTo(HOME.target.clone(), HOME.dir.clone().multiplyScalar(HOME.dist), now); }
let fly: { from: [THREE.Vector3, THREE.Vector3]; to: [THREE.Vector3, THREE.Vector3]; t0: number } | null = null;
function flyTo(target: THREE.Vector3, offset: THREE.Vector3, now = false) {
  const to: [THREE.Vector3, THREE.Vector3] = [target, target.clone().add(offset)];
  if (now || reduceMotion) { controls.target.copy(to[0]); cam.position.copy(to[1]); controls.update(); dirty(); return; }
  fly = { from: [controls.target.clone(), cam.position.clone()], to, t0: performance.now() };
}
function focus(p: THREE.Vector3, dist = 8) { const dir = cam.position.clone().sub(controls.target).normalize(); flyTo(new THREE.Vector3(p.x, 0, p.z), dir.multiplyScalar(dist)); }
controls.addEventListener("change", () => {
  const t = controls.target; t.x = clamp(t.x, -9, 9); t.z = clamp(t.z, -6, 4.6); t.y = 0;
  dirty();
});

// ---------------------------------------------------------------- the world: plinth, map, section, every stretch and its dots
const world = buildWorld(scene);
const RIB_LEN = 0.35; // years a stretch takes to draw itself
function updateRail(T: number) {
  world.ribbons.forEach((rb, i) => {
    const s = STRETCHES[i], u = sm((T - s.opened) / RIB_LEN);
    rb.draw(u);
    const ds = world.dots[i], k = ds.length;
    ds.forEach((d, j) => { const need = (j + 0.5) / k; d.visible = u >= need; if (d.visible) d.position.y = W.lineY + 0.03 + 0.25 * (1 - clamp((u - need) * 8)); });
  });
}

// ---------------------------------------------------------------- helpers for things that stand on the table
const things: { topic: string; label: string; obj: THREE.Object3D; anchor: THREE.Vector3; live: () => boolean }[] = [];
/** A cut-out standing at p, scaled, facing south (towards the default camera). */
function stand(art: Art, p: THREE.Vector3, s: number, o: { flat?: boolean; ry?: number } = {}) {
  const g = new THREE.Group(), c = card(art, { thick: 0.02 });
  c.scale.setScalar(s); g.add(c); g.position.copy(p);
  if (o.flat) c.rotation.x = -Math.PI / 2;
  if (o.ry) g.rotation.y = o.ry;
  g.userData.flat = !!o.flat;
  g.visible = false; scene.add(g);
  return g;
}
/** Pop a standing card up from flat (u 0 to 1), then fold it away again (v 0 to 1). */
function pop(g: THREE.Object3D, u: number, v = 0) {
  g.visible = u > 0 && v < 1;
  if (!g.visible) return;
  const up = back(u) * (1 - sm(v));
  if (g.userData.flat) { g.scale.setScalar(Math.max(0.001, up)); g.position.y = g.userData.y ?? 0.024; return; }
  g.rotation.x = -Math.PI / 2 * (1 - up);
  g.position.y = (g.userData.y ?? 0.03);
}
const ev = (topic: string, id: string): Ev => { const e = TOPICS.find((x) => x.id === topic)!.events.find((x) => x.id === id); if (!e) throw new Error(`no event ${topic}.${id}`); return e; };
const at = (topic: string, id: string) => ev(topic, id).at;
const POP = 0.3; // years a card takes to stand up
const updaters: ((T: number, t: number) => void)[] = [];
function register(topic: string, label: string, obj: THREE.Object3D, anchor: THREE.Vector3, live: () => boolean) { things.push({ topic, label, obj, anchor, live }); obj.traverse((o) => { o.userData.thing = things.length - 1; }); }

// ---------------------------------------------------------------- the Merlion
const E = (topic: string, id: string) => { const e = ev(topic, id); return LL(e.where![0], e.where![1]); };
{
  // the 2002 move was about 120 m; drawn longer here so it shows at this scale
  const a = E("merlion", "unveil"), b = E("merlion", "moved"); b.x += 0.16; b.z += 0.12;
  const m = stand(SG.merlion, a, 0.2), sen = stand(SG.merlion, E("merlion", "sentosa-open"), 0.3), zap = stand(A.bolt, b.clone().add(new THREE.Vector3(-0.08, 0.5, 0)), 0.3);
  const tUnveil = at("merlion", "unveil"), tMove = at("merlion", "moved"), tSenOpen = at("merlion", "sentosa-open"), tSenGone = at("merlion", "sentosa-closed"), tZap = at("merlion", "lightning");
  updaters.push((T, t) => {
    pop(m, (T - tUnveil) / POP);
    const u = sm((T - tMove) / 0.25);
    m.position.lerpVectors(a, b, u); m.position.y = 0.03 + Math.sin(Math.PI * u) * 0.5;
    pop(sen, (T - tSenOpen) / POP, (T - tSenGone) / POP);
    zap.visible = T >= tZap && T < tZap + 0.12 && Math.sin(t * 40) > -0.3; zap.rotation.x = 0;
  });
  register("merlion", "The Merlion", m, a, () => m.visible);
  register("merlion", "The Sentosa Merlion (1995 to 2019)", sen, sen.position, () => sen.visible);
}

// ---------------------------------------------------------------- Marina Bay Sands
{
  const p = E("mbs", "open"); p.x += 0.5; p.z += 0.12; // across the bay from the Merlion
  const towers = stand(A.mbsTowers, p, 0.28), park = stand(A.skyPark, p, 0.28), t4 = stand(A.ghost(130, 230, "4th tower"), p.clone().add(new THREE.Vector3(0.45, 0, 0.1)), 0.22);
  const tOpen = at("mbs", "open"), tSky = at("mbs", "skypark"), tG = at("mbs", "tower4-ground");
  updaters.push((T) => {
    pop(towers, (T - tOpen) / POP);
    const u = (T - tSky) / 0.25; park.visible = u > 0; park.position.y = 0.03 + 1.0 * (1 - back(u)); park.rotation.x = 0;
    pop(t4, (T - tG) / POP);
  });
  register("mbs", "Marina Bay Sands", towers, p, () => towers.visible);
  register("mbs", "The SkyPark", park, p, () => park.visible);
  register("mbs", "A fourth tower (planned, about 2031)", t4, t4.position, () => t4.visible);
}

// ---------------------------------------------------------------- airports
const planes: { g: THREE.Group; from: THREE.Vector3; dir: THREE.Vector3; live: (T: number) => boolean; phase: number }[] = [];
const AIR = (id: string) => TOPICS.find((x) => x.id === "airports")!.events.find((e) => e.id === id)!;
const WE = (id: string) => { const e = AIR(id); return LL(e.where![0], e.where![1]); };
/** A runway (flat), with planes taking off while `flying(T)`. */
function runwayAt(p: THREE.Vector3, bearing: number, len: number, tIn: number, flying: (T: number) => boolean) {
  const dir = new THREE.Vector3(Math.sin(bearing), 0, -Math.cos(bearing));
  const rw = stand(A.runway(len * 100), p, 1, { flat: true, ry: -bearing + Math.PI / 2 });
  rw.userData.y = 0.024;
  const pl = new THREE.Group(), jc = card(A.jet, { thick: 0.01 }); jc.scale.setScalar(0.16); pl.add(jc); pl.visible = false; scene.add(pl);
  planes.push({ g: pl, from: p.clone().addScaledVector(dir, -len / 2), dir, live: flying, phase: planes.length * 3.1 });
  updaters.push((T) => pop(rw, (T - tIn) / POP));
}
/** A building that pops up at tIn and folds away at tOut. */
function building(label: string, art: Art, p: THREE.Vector3, s: number, tIn: number, tOut = 9999) {
  const g = stand(art, p, s);
  updaters.push((T) => pop(g, (T - tIn) / POP, (T - tOut) / POP));
  register("airports", label, g, p, () => g.visible);
  return g;
}
{
  const tSel = AIR("seletar-civil").at, tK = AIR("kallang-open").at, tPL = AIR("payalebar-open").at, tC = AIR("changi-ops").at, tSel2 = AIR("seletar-2018").at;
  // Seletar: civil flights until Kallang opened, and again from the new terminal
  runwayAt(WE("seletar-civil").add(new THREE.Vector3(-0.1, 0, 0.12)), 0.6, 0.7, tSel, (T) => (T >= tSel && T < tK) || T >= tSel2);
  building("RAF Seletar (civil flights 1930 to 1937)", A.sign("SELETAR"), WE("seletar-civil").add(new THREE.Vector3(0.15, 0, 0)), 0.26, tSel);
  building("Seletar Airport terminal (2018)", A.terminal("SELETAR", 120), WE("seletar-2018").add(new THREE.Vector3(0.3, 0, 0.12)), 0.34, tSel2);
  // Kallang
  runwayAt(WE("kallang-open").add(new THREE.Vector3(0.2, 0, 0.12)), 0.75, 0.55, tK, (T) => T >= tK && T < tPL);
  building("Kallang Airport (1937 to 1955)", A.decoTerminal, WE("kallang-open").add(new THREE.Vector3(-0.1, 0, 0.05)), 0.26, tK);
  // Paya Lebar: civil until Changi, an air base after
  runwayAt(WE("payalebar-open").add(new THREE.Vector3(0.05, 0, 0.1)), 0.35, 0.85, tPL, (T) => T >= tPL && T < tC);
  building("Paya Lebar Airport (1955 to 1981), then an air base", A.terminal("PAYA LEBAR", 170), WE("payalebar-open").add(new THREE.Vector3(-0.3, 0, 0.1)), 0.34, tPL);
  // Changi: two runways along the east coast, then its terminals (spread out a little so each can be seen)
  const c1 = WE("changi-ops");
  runwayAt(c1.clone().add(new THREE.Vector3(0.45, 0, 0.1)), 0.2, 1.4, tC, (T) => T >= tC);
  runwayAt(c1.clone().add(new THREE.Vector3(0.85, 0, 0.25)), 0.2, 1.4, tC + 2.8, (T) => T >= tC + 2.8); // runway 2: 17 Apr 1984 (CAG milestones)
  building("Changi Airport Terminal 1", A.terminal("T1", 150), c1.clone().add(new THREE.Vector3(0, 0, -0.15)), 0.36, tC);
  building("Changi control tower", A.controlTower, c1.clone().add(new THREE.Vector3(0.22, 0, 0.05)), 0.34, tC);
  building("Changi Airport Terminal 2", A.terminal("T2", 150), WE("t2-open").add(new THREE.Vector3(0.05, 0, 0.2)), 0.36, AIR("t2-open").at);
  building("Budget Terminal (2006 to 2012)", A.terminal("BUDGET", 130), WE("budget-open").add(new THREE.Vector3(-0.2, 0, 0.25)), 0.3, AIR("budget-open").at, AIR("budget-closed").at);
  building("Changi Airport Terminal 3", A.terminal("T3", 170), WE("t3-open").add(new THREE.Vector3(-0.35, 0, 0.05)), 0.36, AIR("t3-open").at);
  building("Changi Airport Terminal 4", A.terminal("T4", 130), WE("t4-open").add(new THREE.Vector3(-0.2, 0, 0.45)), 0.34, AIR("t4-open").at);
  building("Jewel Changi Airport", A.glassDome, WE("jewel-open").add(new THREE.Vector3(-0.3, 0, -0.05)), 0.3, AIR("jewel-open").at);
  building("Changi Terminal 5 (planned, mid-2030s)", A.ghost(220, 90, "T5"), WE("t5").add(new THREE.Vector3(0.4, 0, 0.35)), 0.36, AIR("t5-ground").at);
}
function updatePlanes(T: number, t: number) {
  for (const p of planes) {
    p.g.visible = p.live(T);
    if (!p.g.visible) continue;
    const cyc = ((t + p.phase) % 9) / 9, run = Math.min(1, cyc / 0.55), lift = Math.max(0, (cyc - 0.4) / 0.6);
    const pos = p.from.clone().addScaledVector(p.dir, run * 1.1 + lift * 3);
    pos.y = 0.06 + lift * lift * 2.2;
    p.g.position.copy(pos);
    p.g.rotation.set(0, -Math.atan2(p.dir.z, p.dir.x), lift * 0.35);
    p.g.visible = cyc < 0.97;
  }
}

// ---------------------------------------------------------------- zoos and wildlife parks
{
  const zoo = E("zoos", "zoo-open"); // the Mandai parks sit close together; spread out here so each can be seen
  const spot = (dx: number, dz: number) => zoo.clone().add(new THREE.Vector3(dx, 0, dz));
  const group = (label: string, p: THREE.Vector3, parts: [Art, number, number, number][], tIn: number, tOut = 9999) => {
    const gs = parts.map(([art, dx, dz, s]) => stand(art, p.clone().add(new THREE.Vector3(dx, 0, dz)), s));
    updaters.push((T) => gs.forEach((g, k) => pop(g, (T - tIn - k * 0.06) / POP, (T - tOut) / POP)));
    gs.forEach((g) => register("zoos", label, g, p, () => g.visible));
    return gs;
  };
  const Z = (id: string) => at("zoos", id);
  // Punggol's pre-war zoo, near the LRT loops
  group("Ponggol Zoo (1928 to 1942)", E("zoos", "ponggol-open").add(new THREE.Vector3(0.4, 0, -0.25)), [[A.oldZoo, 0, 0, 0.3]], Z("ponggol-open"), Z("ponggol-closed"));
  const jbp = E("zoos", "birdpark-open"), bp = spot(-0.45, -0.6);
  group("Jurong Bird Park (1971 to 2023)", jbp, [[A.sign("JURONG BIRD PARK"), 0, 0, 0.27]], Z("birdpark-open"), Z("birdpark-closed"));
  // the flamingo flies from Jurong to Mandai when the bird park moves
  const fl = stand(A.flamingo, jbp.clone().add(new THREE.Vector3(0.32, 0, 0.05)), 0.3);
  const flTo = bp.clone().add(new THREE.Vector3(0.3, 0, 0.06)), flFrom = fl.position.clone(), tJ = Z("birdpark-open"), tJc = Z("birdpark-closed");
  updaters.push((T, t) => {
    pop(fl, (T - tJ - 0.06) / POP);
    const u = sm((T - tJc) / 0.35);
    fl.position.lerpVectors(flFrom, flTo, u); fl.position.y = 0.03 + Math.sin(Math.PI * u) * 1.6 + (u > 0 && u < 1 ? Math.sin(t * 9) * 0.05 : 0);
  });
  register("zoos", "A flamingo from the bird park", fl, jbp, () => fl.visible);
  group("Singapore Zoo", spot(0, 0), [[A.sign("SINGAPORE ZOO"), 0, 0, 0.27], [A.giraffe, 0.34, 0.06, 0.27], [A.elephant, -0.36, 0.1, 0.27]], Z("zoo-open"));
  group("Night Safari", spot(-0.8, 0.22), [[A.nightArch, 0, 0, 0.32]], Z("nightsafari-open"));
  group("River Safari, now River Wonders", spot(0.4, -0.55), [[A.riverBoat, 0, 0, 0.32]], Z("panda"));
  group("Bird Paradise", bp, [[A.sign("BIRD PARADISE"), 0, 0, 0.27], [A.parrot, -0.26, 0.05, 0.27]], Z("birdparadise-open"));
  group("Rainforest Wild Asia", spot(-0.2, 0.5), [[A.tree(7), 0, 0, 0.45], [A.sign("RAINFOREST WILD"), 0.3, 0.05, 0.24]], Z("rainforest-open"));
  group("Rainforest Wild Adventure East", spot(0.2, 0.62), [[A.tree(2), 0, 0, 0.45], [A.tree(5), 0.18, 0.06, 0.38]], Z("east-open"));
}

// ---------------------------------------------------------------- paper trees in the nature reserves (merged: a few draw calls)
{
  const inPoly = (x: number, y: number, poly: number[][]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const kinds = [0, 1, 2, 3].map((k) => card(A.tree(k + 1), { thick: 0.012 }));
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const counts = [phone ? 70 : 120, 16, 10];
  NET.green.forEach((poly: number[][], gi: number) => {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    let placed = 0, tries = 0;
    while (placed < counts[gi] && tries++ < 5000) {
      const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys));
      if (!inPoly(x, y, poly)) continue;
      const k = kinds[Math.floor(rnd() * 4)], m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.024, -y), new THREE.Quaternion(), new THREE.Vector3().setScalar(0.17 + rnd() * 0.08));
      k.updateMatrixWorld(true);
      k.traverse((o) => { const mesh = o as THREE.Mesh; if (!mesh.isMesh) return; const g = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(m4, mesh.matrixWorld)); const mat = mesh.material as THREE.Material; if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat)!.push(g); });
      placed++;
    }
  });
  for (const [mat, gs] of byMat) { const idx = gs.filter((g) => g.index), non = gs.filter((g) => !g.index); for (const set of [idx, non]) if (set.length) { const m = new THREE.Mesh(mergeGeometries(set), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m); } }
}

// ---------------------------------------------------------------- paper rivers that flow
const flows: THREE.Texture[] = [];
{
  const tex = () => {
    const c = Object.assign(document.createElement("canvas"), { width: 256, height: 64 }), g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#6aa6c8"); gr.addColorStop(0.5, "#8fc1db"); gr.addColorStop(1, "#6aa6c8");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 3; g.lineCap = "round";
    for (const [x, y] of [[20, 18], [110, 40], [180, 22], [60, 48], [220, 46]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 5, x + 24, y); g.quadraticCurveTo(x + 36, y + 5, x + 48, y); g.stroke(); }
    g.fillStyle = "#4d86a8"; g.fillRect(0, 0, 256, 4); g.fillRect(0, 60, 256, 4);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const river = (lls: [number, number][], width: number) => {
    const pts = lls.map(([la, lo]) => LL(la, lo, 0.027));
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let run = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).normalize(), nrm = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(width / 2);
      if (i) run += p.distanceTo(pts[i - 1]);
      pos.push(p.x + nrm.x, p.y, p.z + nrm.z, p.x - nrm.x, p.y, p.z - nrm.z);
      uv.push(run / 0.5, 0, run / 0.5, 1);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const t = tex(); flows.push(t);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
  };
  // schematic courses, upstream to the sea
  river([[1.2950, 103.8330], [1.2925, 103.8380], [1.2905, 103.8430], [1.2895, 103.8478], [1.2868, 103.8545], [1.2800, 103.8610], [1.2740, 103.8660]], 0.09); // Singapore River to Marina Bay
  river([[1.3720, 103.8250], [1.3600, 103.8450], [1.3420, 103.8540], [1.3280, 103.8600], [1.3120, 103.8640], [1.3000, 103.8690], [1.2930, 103.8760]], 0.07); // Kallang River
}

// ---------------------------------------------------------------- clouds
const clouds = [0, 1, 2, 3, 4].map((k) => {
  const g = new THREE.Group(), c = card(A.cloud(k + 2), { thick: 0.02 }); c.scale.setScalar(0.32 + (k % 3) * 0.06); g.add(c); scene.add(g);
  return { g, x0: -10 + k * 4.4 + (k % 2) * 1.3, z: -4.5 + ((k * 2.3) % 7.5), y: 2.4 + (k % 3) * 0.45, speed: 0.12 + (k % 3) * 0.035 };
});
function updateClouds(t: number) {
  const az = controls.getAzimuthalAngle();
  for (const c of clouds) { const span = 24; c.g.position.set(((c.x0 + 12 + t * c.speed) % span + span) % span - 12, c.y, c.z); c.g.rotation.y = az; }
}

// ---------------------------------------------------------------- the clock
let T = TODAY, t = 0, speed = 1, playing = false, last = performance.now(), prevT = T;
const YEARS_PER_SEC = 1.6;
const ui = {
  slider: document.getElementById("year") as HTMLInputElement, box: document.getElementById("box")!, mon: document.getElementById("mon")!, fill: document.getElementById("fill")!,
  play: document.getElementById("play")!, panel: document.getElementById("panel")!, labels: document.getElementById("labels")!,
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function setT(v: number) { T = clamp(v, T0, T1); }
function showTime() {
  const y = Math.floor(T), m = Math.floor((T - y) * 12);
  document.getElementById("yr")!.textContent = String(y); ui.mon.textContent = MONTHS[Math.min(11, m)];
  ui.box.classList.toggle("future", T > TODAY);
  const p = (T - T0) / (T1 - T0);
  ui.box.style.left = `calc(24px + (100% - 48px) * ${p})`;
  ui.fill.style.width = `calc((100% - 48px) * ${(Math.min(T, TODAY) - T0) / (T1 - T0)})`;
  if (document.activeElement !== ui.slider) ui.slider.value = String(T);
  ui.slider.setAttribute("aria-valuetext", `${MONTHS[Math.min(11, m)]} ${y}`);
}
{ // decades on the strip, and today
  const ticks = document.getElementById("ticks")!, x = (v: number) => `calc(24px + (100% - 48px) * ${(v - T0) / (T1 - T0)})`;
  for (let d = 1930; d <= 2040; d += 10) ticks.insertAdjacentHTML("beforeend", `<div class="tk" style="left:${x(d)}"></div><div class="dc${d % 20 ? " odd" : ""}" style="left:${x(d)}">${d}</div>`);
  ticks.insertAdjacentHTML("beforeend", `<div class="now" style="left:${x(TODAY)}" title="Today, 2 Dec 2026"></div>`);
  const lb = document.getElementById("listBtn")!, list = document.getElementById("list")!;
  lb.addEventListener("click", () => { const o = list.classList.toggle("open"); lb.setAttribute("aria-expanded", String(o)); if (o) closePanel(); });
}
ui.slider.min = String(T0); ui.slider.max = String(T1); ui.slider.step = "0.01";
ui.slider.addEventListener("input", () => { setT(+ui.slider.value); dirty(); });
function setPlaying(on: boolean) {
  playing = on;
  ui.play.innerHTML = on ? '<svg viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M5 3 L17 10 L5 17Z"/></svg>';
  ui.play.setAttribute("aria-label", on ? "Pause" : "Play");
}
ui.play.addEventListener("click", () => { if (!playing && T >= T1 - 0.01) setT(T0); setPlaying(!playing); });
document.querySelectorAll<HTMLButtonElement>("[data-speed]").forEach((b) => b.addEventListener("click", () => {
  speed = +b.dataset.speed!; document.querySelectorAll("[data-speed]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
}));
document.getElementById("home")!.addEventListener("click", () => goHome());
root.addEventListener("keydown", (e) => {   // only while focus is in the table, so the portfolio's Space still scrolls
  if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type !== "range") return;
  if ((e.target as HTMLElement).closest("button, a")) return;   // Space on a button presses that button
  if (e.code === "Space") { e.preventDefault(); ui.play.click(); }
});

// ---------------------------------------------------------------- one label, only for the prop under the mouse
// No text pops up on its own (Shafik, 2026-12-03: too many stickers, and they overlapped). Hovering a prop or a rail line
// shows one sticker standing just above it, which follows it as the camera moves. It never takes the pointer.
const label = document.createElement("div");
label.className = "sticker"; label.hidden = true; label.setAttribute("aria-hidden", "true");
label.innerHTML = `<span class="sbar"></span><span class="txt"><span class="tt"></span><span class="dt"></span></span>`;
ui.labels.appendChild(label);
const v3 = new THREE.Vector3(), box = new THREE.Box3();
let shown: { hit: Hit; at: THREE.Vector3 } | null = null, fadeOut = 0;
// It fades: in over 0.15s, out over 0.25s (CSS), and is hidden once faded. The outline fades with it.
const hideLabel = () => {
  if (!shown) return;
  shown = null; setOutlined(null);
  label.classList.remove("is-on");
  clearTimeout(fadeOut); fadeOut = window.setTimeout(() => { if (!shown) label.hidden = true; }, reduceMotion ? 0 : 260);
};
/** Where a hit stands in the world: a prop's top centre, or the point on the rail under the mouse. */
function topOf(h: Hit, out: THREE.Vector3): boolean {
  if (h.kind === "rail") { out.copy(h.at); return true; }
  const th = things[h.i];
  if (!th.live()) return false;
  box.setFromObject(th.obj); box.getCenter(out); out.y = box.max.y; return true;
}
/** A world point to page pixels inside the canvas, or null when it is behind the camera. */
function toScreen(p: THREE.Vector3) {
  v3.copy(p).project(cam);
  if (v3.z > 1) return null;
  const rect = canvas.getBoundingClientRect();
  return { x: rect.left + (v3.x + 1) / 2 * rect.width, y: rect.top + (1 - v3.y) / 2 * rect.height };
}
function showLabel(h: Hit) {
  const tp = tipFor(h);
  (label.querySelector(".tt") as HTMLElement).textContent = tp.title;
  (label.querySelector(".dt") as HTMLElement).textContent = tp.sub;
  label.style.setProperty("--c", tp.color);
  const fresh = !shown;
  shown = { hit: h, at: h.kind === "rail" ? h.at.clone() : new THREE.Vector3() };
  setOutlined(h.kind === "thing" ? things[h.i].obj : null);
  clearTimeout(fadeOut);
  if (fresh) { label.hidden = false; requestAnimationFrame(() => { if (shown) label.classList.add("is-on"); }); }
}
const top = new THREE.Vector3();
function placeLabel() {
  if (!shown) return;
  if (!topOf(shown.hit, top)) { hideLabel(); return; }   // the prop folded away as time moved
  const s = toScreen(top);
  if (!s) { hideLabel(); return; }
  label.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%) translateY(-10px)`;
}

// ---------------------------------------------------------------- hover and click
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const pickables = () => things.filter((x) => x.live()).map((x) => x.obj);
type Hit = { kind: "thing"; i: number } | { kind: "rail"; i: number; at: THREE.Vector3 };
function pick(cx: number, cy: number): Hit | null {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  const hits = ray.intersectObjects(pickables(), true);
  for (const h of hits) { const i = h.object.userData.thing; if (i !== undefined) return { kind: "thing", i }; }
  // the rail: the nearest drawn stretch to where the ray meets the map
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -W.lineY), q = new THREE.Vector3();
  if (!ray.ray.intersectPlane(pl, q)) return null;
  const mx = q.x, my = -q.z, tol = 0.012 * cam.position.distanceTo(q);
  let best = -1, bd = tol;
  STRETCHES.forEach((s, i) => {
    if (T < s.opened + RIB_LEN * 0.5) return;
    const pts = pathOf(s);
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1, u = clamp(((mx - ax) * vx + (my - ay) * vy) / l2), d = Math.hypot(ax + vx * u - mx, ay + vy * u - my);
      if (d < bd) { bd = d; best = i; }
    }
  });
  return best >= 0 ? { kind: "rail", i: best, at: new THREE.Vector3(q.x, W.lineY + 0.05, q.z) } : null;
}
function tipFor(h: Hit) {
  if (h.kind === "rail") { const s = STRETCHES[h.i]; return { title: s.line === "LRT" ? CARDS[h.i][1].split(",")[0] : LINES[s.line].name, sub: `${CARDS[h.i][1]}, ${CARDS[h.i][2]}`, topic: "mrt", color: LINES[s.line].color }; }
  const th = things[h.i], tp = TOPICS.find((x) => x.id === th.topic)!;
  const kind = tp.kind === "video" ? "Video" : "Video idea";
  return { title: th.label, sub: th.label === tp.name ? kind : `${tp.name} · ${kind}`, topic: th.topic, color: tp.color };
}
const sameHit = (a: Hit | null, b: Hit | null) => !!a && !!b && a.kind === b.kind && a.i === b.i;
let down: { x: number; y: number } | null = null;
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  if (e.buttons) { hideLabel(); return; }   // turning or moving the table: no label
  const h = pick(e.clientX, e.clientY);
  canvas.style.cursor = h ? "pointer" : "grab";
  if (!h) { hideLabel(); return; }
  if (!sameHit(h, shown?.hit ?? null) || h.kind === "rail") showLabel(h);   // a rail label follows the mouse along the line
  placeLabel();
});
canvas.addEventListener("pointerleave", hideLabel);
canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; hideLabel(); });
canvas.addEventListener("pointerup", (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
  down = null;
  const h = pick(e.clientX, e.clientY);
  if (!h) { closePanel(); return; }
  openPanel(tipFor(h).topic, h);
});

// ---------------------------------------------------------------- the panel
function openPanel(id: string, h?: Hit) {
  const tp = TOPICS.find((x) => x.id === id)!;
  const p = ui.panel;
  p.innerHTML = "";
  p.style.setProperty("--c", tp.color);
  const el = (tag: string, cls: string, text?: string) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const head = el("div", "ph");
  head.append(el("span", `badge ${tp.kind}`, tp.kind === "video" ? "Video" : "Video idea"), el("h2", "pt", tp.name));
  const x = el("button", "px", "Close"); x.setAttribute("aria-label", "Close"); x.addEventListener("click", closePanel); head.append(x);
  p.append(head);
  if (h?.kind === "rail") p.append(el("p", "pnow", `${CARDS[h.i][1]}, ${CARDS[h.i][2]}`));
  if (h?.kind === "thing") p.append(el("p", "pnow", things[h.i].label));
  p.append(el("p", "pb", tp.blurb));
  if (tp.kind === "video") {
    if (tp.video?.url) { const a = el("a", "watch", "Watch the video") as HTMLAnchorElement; a.href = tp.video.url; a.target = "_blank"; a.rel = "noopener"; p.append(a); }
    else p.append(el("p", "soon", `Video: ${tp.video?.title ?? ""}. Link coming soon.`));
  }
  const list = el("ol", "evs");
  for (const e of tp.events) {
    const li = el("li", "");
    const b = el("button", "ev"); b.type = "button";
    b.append(el("span", "evd", e.date), el("span", "evt", e.text));
    b.addEventListener("click", () => { setPlaying(false); setT(e.at + 0.02); dirty(); if (e.where) focus(LL(e.where[0], e.where[1]), 7); });
    li.append(b); list.append(li);
  }
  p.append(el("h3", "ph3", "Jump to a moment"), list);
  p.hidden = false;
  if (phone) { document.getElementById("list")!.classList.remove("open"); document.getElementById("listBtn")!.setAttribute("aria-expanded", "false"); }
}
function closePanel() { ui.panel.hidden = true; }

// ---------------------------------------------------------------- the topics list
{
  const ul = document.getElementById("topics")!;
  for (const tp of TOPICS) {
    const b = document.createElement("button"); b.type = "button"; b.className = "topic"; b.style.setProperty("--c", tp.color);
    b.innerHTML = `<span class="sw"></span><span class="nm"></span><span class="kd"></span>`;
    (b.querySelector(".nm") as HTMLElement).textContent = tp.name; (b.querySelector(".kd") as HTMLElement).textContent = tp.kind === "video" ? "video" : "idea";
    b.addEventListener("click", () => { openPanel(tp.id); if (tp.focus) focus(LL(tp.focus[0], tp.focus[1]), tp.id === "mrt" ? 18 : 7); });
    const li = document.createElement("li"); li.append(b); ul.append(li);
  }
}

// ---------------------------------------------------------------- the loop
function updateWorld() {
  updateRail(T);
  for (const u of updaters) u(T, t);
  updatePlanes(T, t);
  updateClouds(t);
  for (const f of flows) f.offset.x = -t * 0.12;
}
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const ambient = !reduceMotion;
  if (ambient) t += dt * speed;
  if (playing) { setT(T + dt * YEARS_PER_SEC * speed); if (T >= T1) setPlaying(false); }
  if (T !== prevT) {
    prevT = T; showTime();
  }
  if (fly) {
    const u = sm((now - fly.t0) / 900);
    controls.target.lerpVectors(fly.from[0], fly.to[0], u); cam.position.lerpVectors(fly.from[1], fly.to[1], u);
    if (u >= 1) fly = null;
    dirty();
  }
  const moved = controls.update();
  if (moved) dirty();
  const changing = playing || ambient || n === 0;
  // the outline eases toward on or off with the label (0.15s in, 0.25s out); once off, its prop leaves layer 1
  let outlineMoved = false;
  if (outline !== outlineTo) {
    outline = reduceMotion ? outlineTo : outline + (outlineTo - outline) * Math.min(1, dt * (outlineTo > outline ? 20 : 12));
    if (Math.abs(outline - outlineTo) < 0.02) outline = outlineTo;
    if (outline === 0 && outlined) { outlined.traverse((x) => x.layers.disable(1)); outlined = null; }
    outlineMoved = true;
  }
  if (changing || n < 64) { updateWorld(); renderSample(playing || ambient); }
  else if (outlineMoved) present();   // a still, fully averaged table: just redraw the last pass, keep the soft look
  placeLabel();
  if (!drawn) { drawn = true; root.classList.add("ready"); onReady(); }
  if (on) raf = requestAnimationFrame(frame);
}

// size follows the canvas's own box (it sits in the portfolio, not alone in a window)
new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientHeight) resize(); }).observe(canvas);
resize();
goHome(true);
updateWorld();
showTime(); setPlaying(false);
let on = false, raf = 0, drawn = false, onReady = () => {};
const ready = new Promise<void>((res) => { onReady = res; });
// for checking from the console: __table.go(1990, 1.36, 103.98)
(window as unknown as { __table: unknown }).__table = { go: (yr: number, lat?: number, lon?: number, d = 6) => { setPlaying(false); setT(yr); dirty(); if (lat !== undefined) focus(LL(lat, lon!), d); }, running: () => on,
  // the page position of the middle of a topic's first prop on the table now (for the checker's hover test)
  screenOf: (topic: string) => { const th = things.find((x) => x.topic === topic && x.live()); if (!th) return null; box.setFromObject(th.obj); return toScreen(box.getCenter(new THREE.Vector3())); } };
return {
  ready,
  start() { if (on) return; on = true; last = performance.now(); dirty(); raf = requestAnimationFrame(frame); },
  stop() { on = false; cancelAnimationFrame(raf); setPlaying(false); hideLabel(); },
  running: () => on,
};
}
