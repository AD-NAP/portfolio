// The studio's camera: one camera per video, described as keys and read as a pure function of the frame.
// Plain TypeScript with no imports, so it works in any Remotion scene, with any look, at any frame rate.
// The rules for using it are in the camera skill's SKILL.md.

export type V3 = [number, number, number];

// A view. `fov` is the vertical field of view in degrees (default 30). `roll` tilts the frame, in radians.
// `up` replaces roll when the camera looks straight down or up, where "up" has no meaning by itself:
// for a top-down shot use up: [0, 0, -1], which puts the far side of the table at the top of the frame.
export type Cam = { pos: V3; target: V3; fov?: number; roll?: number; up?: V3 };

// A key says: starting at frame `at`, travel for `dur` frames to this view. Between keys the camera rests on the last
// view. A plain key moves in a straight line (a glide, a push in, a pull back). `orbit` swings the camera round the
// target instead, for two views on different sides of the subject: true takes the shorter way round, 1 and -1 force
// the direction (the sign of the turn about the y axis). `dur: 0` is a cut. `name` is only for error messages.
export type CamKey = { at: number; dur: number; cam: Cam; easing?: (t: number) => number; orbit?: true | 1 | -1; name?: string };

export const linear = (t: number) => t;
export const inOut = (t: number) => (t < 0.5 ? Math.pow(t * 2, 3) / 2 : 1 - Math.pow((1 - t) * 2, 3) / 2); // ease-in-out, cubic
export const out = (t: number) => 1 - Math.pow(1 - t, 3); // ease-out, cubic

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: number[], b: number[], t: number) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] as V3;
const upOf = (c: Cam): V3 => c.up ?? [Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0];
const withUp = (a: Cam, b: Cam, t: number) => (a.up || b.up ? { up: mix3(upOf(a), upOf(b), t) } : {});

export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ pos: mix3(a.pos, b.pos, t), target: mix3(a.target, b.target, t), fov: mix(a.fov ?? 30, b.fov ?? 30, t), roll: mix(a.roll ?? 0, b.roll ?? 0, t), ...withUp(a, b, t) });

const polar = (c: Cam) => {
  const d = [c.pos[0] - c.target[0], c.pos[1] - c.target[1], c.pos[2] - c.target[2]];
  const r = Math.hypot(d[0], d[1], d[2]);
  return { r, az: Math.atan2(d[2], d[0]), el: Math.asin(d[1] / r) };
};

export const orbitCam = (a: Cam, b: Cam, t: number, way: true | 1 | -1 = true): Cam => {
  const pa = polar(a);
  const pb = polar(b);
  let turn = pb.az - pa.az;
  if (way === true) turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  else if (way === 1 && turn < 0) turn += 2 * Math.PI;
  else if (way === -1 && turn > 0) turn -= 2 * Math.PI;
  const [r, az, el] = [mix(pa.r, pb.r, t), pa.az + turn * t, mix(pa.el, pb.el, t)];
  const target = mix3(a.target, b.target, t);
  return { target, pos: [target[0] + r * Math.cos(el) * Math.cos(az), target[1] + r * Math.sin(el), target[2] + r * Math.cos(el) * Math.sin(az)], fov: mix(a.fov ?? 30, b.fov ?? 30, t), roll: mix(a.roll ?? 0, b.roll ?? 0, t), ...withUp(a, b, t) };
};

const progress = (k: CamKey, frame: number) => (k.dur <= 0 ? 1 : (k.easing ?? inOut)(Math.min(1, Math.max(0, (frame - k.at) / k.dur))));

// The view at a frame. Keys must be in order, and one may not start before the one before it has finished.
export const camAt = (keys: CamKey[], frame: number): Cam => {
  let cam = keys[0].cam;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (k.at < keys[i - 1].at + keys[i - 1].dur && i > 1) throw new Error(`camera key ${i} starts before key ${i - 1} has finished`);
    if (frame < k.at) break;
    const t = progress(k, frame);
    cam = k.orbit ? orbitCam(cam, k.cam, t, k.orbit) : mixCam(cam, k.cam, t);
  }
  return cam;
};

// Add a creep after every key: over the rest that follows it, the camera closes on its target by `by` (2.5% unless
// told otherwise), as a linear key, so no frame of a hold is frozen. `end` is the last frame of the video. A key with
// no rest after it gets no creep, so a loop's last key can end exactly on the opening view.
export const withCreeps = (keys: CamKey[], end: number, by = 0.025): CamKey[] =>
  keys.flatMap((k, i) => {
    const rest = k.at + k.dur;
    const length = (keys[i + 1]?.at ?? end) - rest;
    if (length <= 0) return [k];
    const pos = mix3(k.cam.target, k.cam.pos, 1 - by);
    return [k, { at: rest, dur: length, cam: { ...k.cam, pos }, easing: linear, name: `creep after ${k.name ?? `key ${i}`}` }];
  });

// Point a three.js PerspectiveCamera at a view. Use it for the canvas camera (inside the canvas, on every render) and
// for an identical camera outside the canvas that projects 3D points to screen pixels for labels.
type ThreeCamera = {
  fov: number;
  aspect: number;
  position: { set: (x: number, y: number, z: number) => unknown };
  up: { set: (x: number, y: number, z: number) => unknown };
  lookAt: (x: number, y: number, z: number) => unknown;
  updateProjectionMatrix: () => unknown;
  updateMatrixWorld: () => unknown;
};
export const aim = (camera: ThreeCamera, cam: Cam, aspect: number) => {
  camera.fov = cam.fov ?? 30;
  camera.aspect = aspect;
  camera.position.set(...cam.pos);
  camera.up.set(...upOf(cam));
  camera.lookAt(...cam.target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};

// ---- The measured check ----

// How much one key changes the picture, as a plain number: the zoom (log of the change in frame size at the target),
// plus how far the aim point travels (in frame heights), plus how far the camera swings round the target (in radians).
// A slow creep over a hold scores about 0.05. A glide from a wide view to a close one scores about 1.5.
export const change = (a: Cam, b: Cam) => {
  const size = (c: Cam) => polar(c).r * Math.tan((((c.fov ?? 30) / 2) * Math.PI) / 180);
  const dir = (c: Cam) => { const p = polar(c); return [(c.pos[0] - c.target[0]) / p.r, (c.pos[1] - c.target[1]) / p.r, (c.pos[2] - c.target[2]) / p.r]; };
  const [da, db] = [dir(a), dir(b)];
  const zoom = Math.abs(Math.log(size(b) / size(a)));
  const shift = Math.hypot(b.target[0] - a.target[0], b.target[1] - a.target[1], b.target[2] - a.target[2]) / (size(a) + size(b));
  const swing = Math.acos(Math.min(1, Math.max(-1, da[0] * db[0] + da[1] * db[1] + da[2] * db[2])));
  return zoom + shift + swing;
};

// Below this much change per second a key is a creep (the camera counts as resting). Above it, it is a move.
export const CREEP_PACE = 0.1;
// The fastest move in an approved video (a pull back: a change of 1.5 in 0.77 seconds). Faster is untried.
export const FASTEST_APPROVED_PACE = 2.0;
// A move shorter than this reads as a jump cut (found on a low poly video: 5 frames at 30 fps).
export const SHORTEST_MOVE_SECONDS = 0.2;

export type Hold = { from: number; to: number; why: string };
export type Move = { key: number; name: string; at: number; seconds: number; kind: "cut" | "creep" | "glide" | "orbit"; change: number; pace: number };

// Check a camera's keys at module load, the way the facts list is checked: a broken rule fails the render.
//   holds: frame ranges where the camera must rest (a creep is fine): the moment a line's key fact is shown or said,
//          a card while it types, a count the viewer has to follow.
//   cuts:  set true only for a narrated video that plans a cut. A reel never cuts.
// It throws on: a move inside a hold, a move shorter than 0.2 seconds, a cut that was not asked for.
// It returns one row per key, and marks `untried` any move faster than the fastest approved one: print the rows and
// render a strip of an untried move before trusting it.
export const checkMoves = (keys: CamKey[], fps: number, opts: { holds?: Hold[]; cuts?: boolean } = {}) => {
  const rows: (Move & { untried: boolean })[] = [];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const before = camAt(keys.slice(0, i), k.at); // the view when this key starts
    const seconds = k.dur / fps;
    const amount = change(before, k.cam);
    const pace = seconds > 0 ? amount / seconds : Infinity;
    const name = k.name ?? `key ${i}`;
    const kind: Move["kind"] = k.dur <= 0 ? (amount < 1e-9 ? "creep" : "cut") : pace < CREEP_PACE ? "creep" : k.orbit ? "orbit" : "glide";
    if (kind === "cut" && !opts.cuts) throw new Error(`camera: "${name}" is a cut (dur 0). Give it a duration, or pass cuts: true if the shot list plans it`);
    if ((kind === "glide" || kind === "orbit") && seconds < SHORTEST_MOVE_SECONDS) throw new Error(`camera: "${name}" moves in ${seconds.toFixed(2)} s. Under ${SHORTEST_MOVE_SECONDS} s reads as a jump cut`);
    if (kind !== "creep") {
      for (const h of opts.holds ?? []) {
        if (k.at < h.to && k.at + Math.max(1, k.dur) > h.from) throw new Error(`camera: "${name}" (frames ${k.at} to ${k.at + k.dur}) moves during a hold: ${h.why} (frames ${h.from} to ${h.to})`);
      }
    }
    rows.push({ key: i, name, at: k.at, seconds, kind, change: amount, pace, untried: kind !== "creep" && kind !== "cut" && pace > FASTEST_APPROVED_PACE });
  }
  return rows;
};

// The rows as text, for a console.log while building or a paste into design.md.
export const movesTable = (rows: ReturnType<typeof checkMoves>, fps: number) =>
  rows.map((r) => `${r.name.padEnd(22)} ${(r.at / fps).toFixed(2).padStart(6)} s  ${r.seconds.toFixed(2)} s  ${r.kind.padEnd(5)}  change ${r.change.toFixed(2)}  pace ${Number.isFinite(r.pace) ? r.pace.toFixed(2) : "cut"}${r.untried ? "  UNTRIED: faster than any approved move" : ""}`).join("\n");
