// The pop-up book layer: printed card cut to shape, a book whose pages raise their own scenery, and flat puppets that live in it.
// Everything is a card: a drawing on a canvas, cut along its own outline, with a thickness and a pale cut edge.
//
// Drawings are in hundredths of a stage unit, y DOWN, with the pivot at 0,0: a thing that stands on its foot is drawn at
// negative y. In a spread the spine is at z = 0: the floor page runs towards the viewer (+z), the wall page stands at z = 0.
import * as THREE from "three";
import type { V3 } from "./camera";
import { backdrop, clamp, held, type Rig } from "./studio";

/** The two choices a video makes once, for its whole cast. They combine freely. */
export type Treatment = { motion: "smooth" | "stepped"; border: boolean };
/** The frame the cast is posed at. The book, its scenery and the camera always use the real frame. */
export const castFrame = (t: Treatment, frame: number, fps: number) => (t.motion === "stepped" ? held(frame, fps, 0.1) : frame);

type G = CanvasRenderingContext2D;
/** `box` is [left, top, right, bottom] of the drawing. `rim` is the width of the white die-cut border, 0 or left out for none.
 *  The cast's art sets it (3.5) and the treatment decides if it is printed. Scenery sets none. */
export type Art = { box: readonly [number, number, number, number]; draw: (g: G) => void; rim?: number; paper?: string; dense?: number };

const DENSE0 = 3; // canvas pixels per hundredth
export const THICK = 0.05;
export const PAPER = "#f6efe0";

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const ctx = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true }) as G;
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- the paper

const N = 512; // one tile of grain is 2 units across
let stock: { bump: THREE.Texture; mottle: HTMLCanvasElement } | null = null;
const paper = () => {
  if (stock) return stock;
  const R = rng(11), h = new Float32Array(N * N);
  for (const [sc, w] of [[2, 0.5], [4, 0.7], [8, 0.5], [32, 0.25]]) {
    const n = N / sc, g = Float32Array.from({ length: n * n }, () => R()), at = (a: number, b: number) => g[(b % n) * n + (a % n)];
    const s = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const ix = Math.floor(x / sc), iy = Math.floor(y / sc), u = s(x / sc - ix), v = s(y / sc - iy);
      h[y * N + x] += w * ((at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v);
    }
  }
  for (let k = 0; k < 160; k++) { // fibres
    let x = R() * N, y = R() * N, a = R() * 6.3;
    for (let i = 8 + R() * 30; i > 0; i--) { x += Math.cos(a); y += Math.sin(a); a += (R() - 0.5) * 0.3; h[(((y | 0) + N) % N) * N + (((x | 0) + N) % N)] += 0.25; }
  }
  const c = canvas(N, N), id = ctx(c).createImageData(N, N), m = canvas(N, N), md = ctx(m).createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const v = clamp(h[i] / 2) * 255, t = 128 + (h[i] - 0.97) * 46;
    id.data.set([v, v, v, 255], i * 4);
    md.data.set([t, t, t, 255], i * 4);
  }
  ctx(c).putImageData(id, 0, 0);
  ctx(m).putImageData(md, 0, 0);
  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = 8;
  return (stock = { bump, mottle: m });
};

// ---------------------------------------------------------------- a drawing, printed and cut

type Print = { map: THREE.Texture; bump: THREE.Texture; l: number; t: number; w: number; h: number; edge: THREE.BufferGeometry };

const prints = new Map<Art, Map<number, Print>>();
/** Each drawing is printed once, however many cards are cut from it. */
const print = (art: Art, thick: number): Print => {
  const had = prints.get(art)?.get(thick);
  if (had) return had;
  const made = press(art, thick);
  if (!prints.has(art)) prints.set(art, new Map());
  prints.get(art)!.set(thick, made);
  return made;
};
const press = (art: Art, thick: number): Print => {
  const DENSE = art.dense ?? DENSE0, rim = art.rim ?? 0, pad = rim + 3, [x0, y0, x1, y1] = art.box, l = x0 - pad, t = y0 - pad, w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad;
  const W = Math.ceil(w * DENSE), H = Math.ceil(h * DENSE);
  const ink = canvas(W, H), ig = ctx(ink);
  ig.setTransform(DENSE, 0, 0, DENSE, -l * DENSE, -t * DENSE);
  ig.lineCap = ig.lineJoin = "round";
  ig.beginPath();
  ig.rect(x0, y0, x1 - x0, y1 - y0);
  ig.clip();
  ig.beginPath();
  art.draw(ig);
  const full = canvas(W, H), fg = ctx(full);
  if (rim) {
    const flat = canvas(W, H), g = ctx(flat);
    g.drawImage(ink, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = art.paper ?? PAPER;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) fg.drawImage(flat, Math.cos((i / 40) * 6.2832) * rim * DENSE, Math.sin((i / 40) * 6.2832) * rim * DENSE);
    fg.drawImage(flat, 0, 0);
  }
  fg.drawImage(ink, 0, 0);
  // the print sits in the paper: an uneven tone
  const { bump, mottle } = paper(), tone = canvas(W, H), tg = ctx(tone), pat = tg.createPattern(mottle, "repeat")!;
  pat.setTransform(new DOMMatrix().scale((200 * DENSE) / N));
  tg.fillStyle = pat;
  tg.fillRect(0, 0, W, H);
  tg.globalCompositeOperation = "destination-in";
  tg.drawImage(full, 0, 0);
  fg.globalAlpha = 0.5;
  fg.globalCompositeOperation = "soft-light";
  fg.drawImage(tone, 0, 0);
  fg.globalAlpha = 1;
  fg.globalCompositeOperation = "source-over";

  // the cut edge, along alpha = 0.5
  const cw = W, ch = H, data = fg.getImageData(0, 0, W, H).data, A = (x: number, y: number) => (x < 0 || y < 0 || x >= cw || y >= ch ? 0 : data[(y * cw + x) * 4 + 3]);
  const pos: number[] = [], nor: number[] = [], k = 1 / DENSE / 100, half = thick / 2;
  type P2 = [number, number];
  const put = (p: P2, q: P2, nx: number, ny: number) => {
    const P = (c: P2, z: number) => [l / 100 + (c[0] + 0.5) * k, -(t / 100 + (c[1] + 0.5) * k), z];
    pos.push(...P(p, half), ...P(p, -half), ...P(q, -half), ...P(p, half), ...P(q, -half), ...P(q, half));
    for (let i = 0; i < 6; i++) nor.push(nx, -ny, 0);
  };
  for (let y = -1; y < ch; y++) for (let x = -1; x < cw; x++) {
    const v = [A(x, y), A(x + 1, y), A(x + 1, y + 1), A(x, y + 1)], on = v.map((q) => q >= 128), n = on.filter(Boolean).length;
    if (!n || n === 4) continue;
    const C: P2[] = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], cut: P2[] = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (on[i] === on[j]) continue;
      const f = (127.5 - v[i]) / (v[j] - v[i]);
      cut.push([C[i][0] + (C[j][0] - C[i][0]) * f, C[i][1] + (C[j][1] - C[i][1]) * f]);
    }
    let gx = 0, gy = 0; // which way is out, over a few pixels, so the edge is lit evenly
    for (let j = -4; j <= 5; j++) for (let i = -4; i <= 5; i++) { const q = A(x + i, y + j); gx -= q * (i - 0.5); gy -= q * (j - 0.5); }
    const gl = Math.hypot(gx, gy) || 1;
    for (let i = 0; i + 1 < cut.length; i += 2) put(cut[i], cut[i + 1], gx / gl, gy / gl);
  }
  const edge = new THREE.BufferGeometry();
  edge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  edge.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));

  // colors carry on past the edge, so there is no dark fringe
  const bleed = canvas(W, H), bg = ctx(bleed);
  for (let i = 0; i < 12; i++) bg.drawImage(full, Math.cos((i / 12) * 6.2832) * 4, Math.sin((i / 12) * 6.2832) * 4);
  const a = fg.getImageData(0, 0, W, H), b = bg.getImageData(0, 0, W, H).data, flip = new Uint8Array(a.data.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, src = a.data[i + 3] < 250 && b[i + 3] > 0 ? b : a.data;
    flip[j] = src[i]; flip[j + 1] = src[i + 1]; flip[j + 2] = src[i + 2]; flip[j + 3] = a.data[i + 3];
  }
  const map = new THREE.DataTexture(flip, W, H, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 16;
  map.needsUpdate = true;
  const bp = bump.clone();
  bp.repeat.set(w / 200, h / 200);
  bp.needsUpdate = true;
  return { map, bump: bp, l: l / 100, t: t / 100, w: W / DENSE / 100, h: H / DENSE / 100, edge };
};

// ---------------------------------------------------------------- a card that bends

/** How a puppet curls in its own space. uK.x along its height (a bow), uK.y along its width. 1 / radius, in units. */
export type Bend = { uA: { value: THREE.Matrix4 }; uAi: { value: THREE.Matrix4 }; uK: { value: THREE.Vector2 }; uF: { value: THREE.Vector3 } };
const BEND = `uniform mat4 uA,uAi;uniform vec2 uK;uniform vec3 uF;
void curl(inout vec2 p,inout vec2 n,float k){if(abs(k)<1e-4)return;float a=k*p.x,s=sin(a),c=cos(a);p=vec2(s/k-p.y*s,(1.-c)/k+p.y*c);n=vec2(n.x*c-n.y*s,n.x*s+n.y*c);}
void bendAll(inout vec3 p,inout vec3 n){vec2 a=p.yz,b=n.yz;curl(a,b,uK.x);p.yz=a;n.yz=b;float ky=uK.y*mix(1.,smoothstep(uF.x-uF.y,uF.x,p.y),uF.z);a=p.xz;b=n.xz;curl(a,b,ky);p.xz=a;n.xz=b;}`;
const patch = (src: string, anchor: string, add: string) => {
  if (!src.includes(anchor)) throw new Error(`popup.ts: three.js no longer has ${anchor}. Use three 0.187.0`);
  return src.replace(anchor, `${anchor}\n${add}`);
};
const bendable = (m: THREE.Material, b: Bend, lit: boolean) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, b);
    let v = patch(sh.vertexShader, "#include <common>", BEND);
    const go = "mat4 bA=uAi*modelMatrix;mat4 bI=inverse(bA);vec3 bp=(bA*vec4(position,1.)).xyz;";
    if (lit) v = patch(v, "#include <beginnormal_vertex>", `{${go}vec3 bn=normalize(mat3(bA)*objectNormal);bendAll(bp,bn);objectNormal=normalize(mat3(bI)*bn);}`);
    v = patch(v, "#include <begin_vertex>", `{${go}vec3 bn=vec3(0.,0.,1.);bendAll(bp,bn);transformed=(bI*vec4(bp,1.)).xyz;}`);
    sh.vertexShader = v;
  };
  m.customProgramCacheKey = () => (lit ? "popup-bend-lit" : "popup-bend-depth");
};

export type CardOpt = { back?: "plain" | "art"; thick?: number; edge?: string; shadow?: boolean; bend?: Bend; glow?: number; fine?: number };
/** A card in its own group: upright, facing +z, its drawing's 0,0 at the group's origin. */
export const card = (art: Art, o: CardOpt = {}): THREE.Group => {
  const thick = o.thick ?? THICK, p = print(art, thick), g = new THREE.Group();
  const face = (z: number, side: THREE.Side, plain: boolean) => {
    const geo = new THREE.PlaneGeometry(p.w, p.h, o.bend ? (o.fine ?? 1) * 10 : 1, o.bend ? (o.fine ?? 1) * 20 : 1);
    geo.translate(p.l + p.w / 2, -(p.t + p.h / 2), z);
    const m = new THREE.MeshStandardMaterial({ map: p.map, bumpMap: p.bump, bumpScale: 1.1, roughness: 0.93, alphaTest: 0.5, side });
    m.shadowSide = THREE.DoubleSide;
    if (o.glow) { m.emissive.set("#ffffff"); m.emissiveMap = p.map; m.emissiveIntensity = o.glow; }
    if (plain) {
      m.onBeforeCompile = (sh) => { sh.fragmentShader = patch(sh.fragmentShader, "#include <map_fragment>", "diffuseColor.rgb=vec3(.80,.72,.60);"); };
      m.customProgramCacheKey = () => "popup-plain";
    }
    const mesh = new THREE.Mesh(geo, m);
    mesh.receiveShadow = true;
    mesh.castShadow = o.shadow !== false;
    mesh.frustumCulled = false;
    if (o.bend) {
      bendable(m, o.bend, true);
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: p.map, alphaTest: 0.5 });
      bendable(dm, o.bend, false);
      mesh.customDepthMaterial = dm;
    }
    g.add(mesh);
  };
  face(thick / 2, THREE.FrontSide, false);
  face(-thick / 2, THREE.BackSide, (o.back ?? "plain") === "plain");
  const em = new THREE.MeshStandardMaterial({ color: o.edge ?? "#efe6d3", roughness: 1, side: THREE.DoubleSide });
  if (o.bend) bendable(em, o.bend, true);
  const e = new THREE.Mesh(p.edge, em);
  e.receiveShadow = true;
  e.frustumCulled = false;
  g.add(e);
  return g;
};

// ---------------------------------------------------------------- the book

const R90 = Math.PI / 2;
export type Spread = {
  /** The spread's own space: spine at z = 0, floor towards +z. */
  space: THREE.Group;
  /** 0 shut, 90 open. */
  angle: () => number;
  /** A piece that stands `d` in front of the spine and folds flat with the page. Its art's 0,0 is at [x, y].
   *  `struts` are paper arms back to the wall, [x, y, width], for a piece that hangs in the air. */
  stand: (art: Art, d: number, o?: { x?: number; y?: number; struts?: [number, number, number?][] } & CardOpt) => THREE.Group;
  /** A level strip that starts d0 in front of the spine, at height y: a table, a step, a roof. Its art starts at y 0 and runs to the viewer. */
  shelf: (art: Art, d0: number, y: number, x?: number, o?: CardOpt) => THREE.Group;
  /** A foot for something free, such as a puppet: it stands when the page is open and folds with it. */
  foot: (d: number) => THREE.Group;
};
export type Page = { wall: Art; floor: Art };

export class Book {
  group = new THREE.Group();
  spreads: Spread[] = [];
  private leaves: THREE.Group[] = [];
  private folds: { spread: number; g: THREE.Group; sign: number }[] = [];
  private phi: number[] = [];
  private gap = 0.075;

  /** `at` is where the spine's middle is on the table. Pages are drawn with x centred: a floor from y 0 (the spine) down
   *  to its near edge, a wall from y 0 (the spine) up. */
  constructor(rig: Rig, at: V3, cover: Art, private pages: Page[]) {
    rig.scene.add(this.group);
    const n = pages.length;
    this.group.position.set(at[0], at[1] + n * this.gap + 0.05, at[2]);
    // leaf 0 is the cover with wall 0 inside it. Leaf k + 1 carries floor k on top and wall k + 1 underneath
    for (let k = 0; k <= n; k++) {
      const leaf = new THREE.Group();
      leaf.position.set(0, -k * this.gap, k * this.gap);
      const up = card(k === 0 ? cover : pages[k - 1].floor, { thick: 0.04, edge: k ? "#efe6d3" : "#7b2f35" });
      up.rotation.x = -R90;
      leaf.add(up);
      if (k < n) {
        const under = card(pages[k].wall, { thick: 0.03 });
        under.rotation.x = R90;
        under.position.y = -0.035;
        leaf.add(under);
      }
      this.group.add(leaf);
      this.leaves.push(leaf);
      this.phi.push(0);
      if (k > 0) this.spreads.push(this.spread(k - 1, leaf));
    }
  }

  private spread(i: number, leaf: THREE.Group): Spread {
    const space = new THREE.Group();
    space.position.y = 0.02;
    leaf.add(space);
    const hinge = (d: number) => {
      const g = new THREE.Group();
      g.position.z = d;
      space.add(g);
      this.folds.push({ spread: i, g, sign: 1 });
      return g;
    };
    const foot = (d: number) => {
      const up = new THREE.Group();
      up.rotation.x = R90;
      hinge(d).add(up);
      return up;
    };
    const shelf: Spread["shelf"] = (art, d0, y, x = 0, o = {}) => {
      const arm = new THREE.Group();
      arm.position.set(x, 0, y); // a point up the wall's direction, then level with the floor again
      hinge(d0).add(arm);
      this.folds.push({ spread: i, g: arm, sign: -1 });
      const c = card(art, { thick: 0.025, ...o });
      c.rotation.x = -R90;
      arm.add(c);
      return c;
    };
    return {
      space, foot, shelf,
      angle: () => this.angle(i),
      stand: (art, d, o = {}) => {
        const [l, t, right] = art.box, [pl, , pr, pb] = this.pages[i].floor.box, x = (o.x ?? 0) * 100, y = (o.y ?? 0) * 100;
        if (x + l < pl || x + right > pr || d * 100 + y - t > pb + 10) throw new Error(`book: the piece ${d} in front of spread ${i}'s spine sticks out of the shut book. Keep x inside the page, and d + height within ${pb / 100}`);
        const c = card(art, o);
        c.position.set(o.x ?? 0, o.y ?? 0, 0);
        foot(d).add(c);
        for (const [x, y, w = 16] of o.struts ?? []) shelf({ box: [-w / 2, 0, w / 2, d * 100 - 3], draw: (g) => { g.fillStyle = "#e9dfca"; g.fillRect(-w / 2, 0, w, d * 100 - 3); } }, 0, y, x);
        return c;
      },
    };
  }
  private angle(i: number) { return this.phi[i] - this.phi[i + 1]; }

  /** How far each leaf is lifted, in degrees: 0 flat, 90 upright. The cover first. A leaf never passes the one before it. */
  set(lift: number[]) {
    this.leaves.forEach((leaf, k) => {
      const v = Math.min(lift[k] ?? 0, k ? this.phi[k - 1] : 180);
      this.phi[k] = v;
      leaf.rotation.x = (-v * Math.PI) / 180;
    });
    for (const f of this.folds) f.g.rotation.x = (-f.sign * this.angle(f.spread) * Math.PI) / 180;
    this.spreads.forEach((s, i) => { s.space.visible = this.angle(i) > 2; });
  }
}

// ---------------------------------------------------------------- puppets

/** `at` is the joint, in hundredths, y down, from the puppet's foot (or from the joint of the part it is `in`). The part's
 *  art has its joint at 0,0. `layer` is its place in the stack: front high. */
export type PartDef = { art: Art; at: readonly [number, number]; layer: number; in?: string };
export type Pose = { x?: number; y?: number; z?: number; yaw?: number; roll?: number; lean?: number; squash?: number; bow?: number; curl?: number };

export class Puppet {
  group = new THREE.Group();
  private turn = new THREE.Group();
  private tip = new THREE.Group();
  private parts = new Map<string, { g: THREE.Group; layer: number; own: number }>();
  private bend: Bend = { uA: { value: new THREE.Matrix4() }, uAi: { value: new THREE.Matrix4() }, uK: { value: new THREE.Vector2() }, uF: { value: new THREE.Vector3() } };
  /** `open` is the spread's angle: the layers press together as the page shuts, and nothing pokes through it. */
  constructor(parent: THREE.Object3D, defs: Record<string, PartDef>, look: Treatment, private open: () => number) {
    parent.add(this.group);
    this.group.add(this.turn);
    this.turn.add(this.tip);
    for (const [id, d] of Object.entries(defs)) {
      const g = new THREE.Group(), up = d.in ? this.parts.get(d.in) : undefined;
      if (d.in && !up) throw new Error(`puppet: "${id}" is in "${d.in}", which is not made yet`);
      g.position.set(d.at[0] / 100, -d.at[1] / 100, 0);
      g.add(card(look.border ? d.art : { ...d.art, rim: 0 }, { back: "art", bend: this.bend, thick: 0.045 }));
      (up ? up.g : this.tip).add(g);
      this.parts.set(id, { g, layer: d.layer, own: d.layer - (up?.layer ?? 0) });
    }
  }
  private get(id: string) {
    const p = this.parts.get(id);
    if (!p) throw new Error(`puppet: no part "${id}"`);
    return p.g;
  }
  /** Turn a part about its joint, in degrees, anticlockwise when the puppet faces as drawn. */
  part(id: string, deg: number) { this.get(id).rotation.z = (deg * Math.PI) / 180; }
  show(id: string, on: boolean) { this.get(id).visible = on; }
  /** yaw 0 faces as drawn, 180 the other way, 90 is edge on. */
  pose(p: Pose) {
    const r = Math.PI / 180, k = p.squash ?? 1, yaw = (p.yaw ?? 0) * r;
    this.group.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    this.group.rotation.x = (p.lean ?? 0) * r;
    this.turn.rotation.y = yaw;
    this.tip.rotation.z = (p.roll ?? 0) * r;
    this.tip.scale.set(1 / Math.sqrt(k), k, 1);
    const air = clamp((this.open() - (p.lean ?? 0)) / 60, 0.02);
    // the front layer stays in front, whichever way it faces
    for (const q of this.parts.values()) q.g.position.z = q.own * 0.055 * Math.cos(yaw) * air;
    this.bend.uK.value.set(p.bow ?? 0, p.curl ?? 0);
  }
  /** Once a frame, after the book and everything above the puppet has moved. */
  settle() {
    this.turn.updateWorldMatrix(true, false);
    this.bend.uA.value.copy(this.turn.matrixWorld);
    this.bend.uAi.value.copy(this.turn.matrixWorld).invert();
  }
}

// ---------------------------------------------------------------- moves, all from the frame alone

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Quick, with one overshoot: something sprung. 0 to 1. */
export const spring = (frame: number, at: number, len: number) => {
  const t = clamp((frame - at) / len);
  return t >= 1 ? 1 : 1 - Math.exp(-5 * t) * Math.cos(t * 9) * (1 - t);
};
/** The flip: yaw from `a` to `b` in a third of a second, the card bellied by the air, with a small hop. `frame` is castFrame's.
 *  Stepped, it takes four steps and starts on one, so a held pose is always edge on. */
export const flip = (look: Treatment, frame: number, at: number, a: number, b: number, fps: number) => {
  const n = Math.max(1, Math.round(fps * 0.1)), step = look.motion === "stepped", from = step ? Math.round(at / n) * n : at, t = clamp((frame - from) / (step ? n * 4 : Math.round(fps / 3))), s = Math.sin(Math.PI * t);
  return { yaw: a + (b - a) * smooth(t), y: 0.14 * s, curl: 0.35 * s };
};
/** The paper walk: hops of `step` frames from x0 to x1, rocking from foot to foot. */
export const walk = (frame: number, at: number, len: number, x0: number, x1: number, step = 8) => {
  const t = clamp((frame - at) / len), n = Math.max(1, Math.round(len / step)), u = t * n, on = t > 0 && t < 1, i = Math.floor(u), f = u - i;
  const hop = on ? Math.sin(Math.PI * f) : 0, side = i % 2 ? 1 : -1;
  return { x: x0 + (x1 - x0) * t, y: 0.17 * hop, roll: 5.5 * side * hop, squash: 1 + 0.04 * hop - (on ? 0.07 * Math.exp(-f * 9) : 0), bow: -0.05 * hop, stride: on ? side * hop : 0 };
};

/** The table the book lies on. */
export const table = (rig: Rig, back = -9) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  m.shadowSide = THREE.FrontSide;
  return backdrop(rig, m, back, 60);
};

// ---------------------------------------------------------------- a sheet that is torn away (this project's own)

/** A sheet held at its pivot's side. `set(t, k)`: t 0 whole, 1 peeled from its top to its bottom, rolled to 1 / k units. */
export class Sheet {
  group = new THREE.Group();
  private bend: Bend = { uA: { value: new THREE.Matrix4() }, uAi: { value: new THREE.Matrix4() }, uK: { value: new THREE.Vector2() }, uF: { value: new THREE.Vector3(0, 1, 1) } };
  constructor(parent: THREE.Object3D, art: Art, private top: number, private bottom: number, private soft = 3) {
    this.group.add(card(art, { bend: this.bend, fine: 4, thick: 0.03, edge: "#ffffff" }));
    parent.add(this.group);
  }
  set(t: number, k: number) {
    this.bend.uK.value.set(0, k);
    this.bend.uF.value.set(this.top + this.soft - t * (this.top - this.bottom + this.soft), this.soft, 1);
    this.group.visible = true;
    this.group.updateWorldMatrix(true, false);
    this.bend.uA.value.copy(this.group.matrixWorld);
    this.bend.uAi.value.copy(this.group.matrixWorld).invert();
  }
}
