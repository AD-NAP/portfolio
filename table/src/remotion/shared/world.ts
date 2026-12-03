// The kit's set, built in three.js: the plinth, the map on top, the section on its front face, the line ribbons and the station dots.
// Any video in the kit builds it with `buildWorld` and sets it each frame with the returned controls.
import * as THREE from "three";
import { card, type Art, type CardOpt } from "../popup";
import { map, dot, MAP_SHEET } from "./map";
import { section, SEC, skin } from "./rail";
import { LINES, STRETCHES, dotsOf, pathOf, type Stretch } from "./network";

/** World layout: the map lies on the plinth top (y 0), north is -z, its front edge (south) is z = FRONT. */
export const W = { x0: MAP_SHEET[0] / 100, x1: MAP_SHEET[2] / 100, back: MAP_SHEET[1] / 100, FRONT: MAP_SHEET[3] / 100, depth: SEC.d / 100, lineY: 0.035, ribbon: 0.085 };
/** A map point (network.ts units) in the world, on the map's surface. */
export const onMap = ([x, y]: [number, number], lift = W.lineY): [number, number, number] => [x, lift, -y];
/** A point of the section's drawing (hundredths, y down from the surface) in the world, on its face. */
export const onSec = (x: number, y: number, out = 0.06): [number, number, number] => [x / 100, -y / 100, W.FRONT + out];

export const add = (parent: THREE.Object3D, art: Art, x: number, y: number, z: number, o: CardOpt = {}) => { const c = card(art, o); c.position.set(x, y, z); parent.add(c); return c; };
export const flat = (parent: THREE.Object3D, art: Art, x: number, y: number, z: number, o: CardOpt = {}) => { const c = add(parent, art, x, y, z, o); c.rotation.x = -Math.PI / 2; return c; };
export const group = (parent: THREE.Object3D) => { const g = new THREE.Group(); parent.add(g); return g; };

type Seg = { mesh: THREE.Mesh; a: [number, number]; b: [number, number]; from: number; to: number };
/** One stretch as a ribbon of flat bars that grows along its path: `draw(t)` with t from 0 to 1. Dashed stretches are bars with gaps. */
export class Ribbon {
  group = new THREE.Group();
  private segs: Seg[] = [];
  private total = 0;
  private overlap: number;
  constructor(parent: THREE.Object3D, public s: Stretch, color: string, dashed = false, lift = W.lineY) {
    this.overlap = dashed ? 0 : W.ribbon * 0.9;
    parent.add(this.group);
    const pts = pathOf(s), mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), geo = new THREE.BoxGeometry(1, 0.02, W.ribbon);
    const pieces: [[number, number], [number, number]][] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!dashed) { pieces.push([a, b]); continue; }
      const n = Math.max(3, Math.round(len / 0.18));
      for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 0.5) / n; pieces.push([[a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1]]); }
    }
    let run = 0;
    for (const [a, b] of pieces) {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true; this.group.add(m);
      this.segs.push({ mesh: m, a, b, from: run, to: run + len }); run += len;
    }
    this.total = run;
    this.group.position.y = lift;
    this.draw(0);
  }
  /** Grow to t of its length. Joints get a round cap: each bar overlaps the next by its width. */
  draw(t: number) {
    const upTo = t * this.total;
    for (const s of this.segs) {
      const u = Math.max(0, Math.min(1, (upTo - s.from) / (s.to - s.from)));
      s.mesh.visible = u > 0.001;
      if (!s.mesh.visible) continue;
      const bx = s.a[0] + (s.b[0] - s.a[0]) * u, by = s.a[1] + (s.b[1] - s.a[1]) * u, len = Math.hypot(bx - s.a[0], by - s.a[1]) + this.overlap;
      s.mesh.scale.set(len, 1, 1);
      s.mesh.position.set((s.a[0] + bx) / 2, 0, -(s.a[1] + by) / 2);
      s.mesh.rotation.y = Math.atan2(by - s.a[1], bx - s.a[0]);
    }
  }
  /** Where the growing tip is, for a train or a sound. */
  tip(t: number): [number, number] {
    const upTo = t * this.total;
    for (const s of this.segs) if (upTo <= s.to) { const u = (upTo - s.from) / (s.to - s.from); return [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u]; }
    return this.segs.length ? this.segs[this.segs.length - 1].b : [0, 0];
  }
}

/** The set: table under it all, plinth, map, section (behind its skin), every stretch as a ribbon and its dots. */
export const buildWorld = (scene: THREE.Object3D) => {
  const root = group(scene);
  // the plinth: a block of card under the map
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(W.x1 - W.x0, W.depth, W.FRONT - W.back), new THREE.MeshStandardMaterial({ color: "#cdbf9f", roughness: 0.95 }));
  plinth.position.set((W.x0 + W.x1) / 2, -W.depth / 2 - 0.004, (W.FRONT + W.back) / 2); plinth.receiveShadow = true; plinth.castShadow = true; root.add(plinth);
  // the table the plinth stands on, wide enough for any view
  const table = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: "#5a4636", roughness: 0.9 }));
  table.rotation.x = -Math.PI / 2; table.position.set(0, -W.depth - 0.01, -6); table.receiveShadow = true; root.add(table);
  const mapCard = flat(root, map, 0, 0.012, 0, { thick: 0.02, shadow: false });
  const sec = add(root, section, 0, 0, W.FRONT + 0.012, { thick: 0.02, shadow: false });
  // the skin over the section, in two halves (torn by the scene with Sheet)
  const ribbons = STRETCHES.map((s) => new Ribbon(root, s, LINES[s.line].color, !!s.future));
  const dots = STRETCHES.map((_, i) => dotsOf(i).map(([x, y]) => { const d = flat(root, dot, x, W.lineY + 0.03, -y, { thick: 0.012 }); d.scale.setScalar(0.62); return d; }));
  return { root, plinth, mapCard, sec, ribbons, dots };
};
export const SKIN = { left: skin(-1), right: skin(1) };
