// The row of folded maps, as an imperative island. Each sheet has an open amount, 0 (folded in its slot) to 1
// (open in the middle), played on its own clock. Opening one lifts it, moves it to the middle and unfolds it
// panel by panel, as large as the frame allows (over FORETHOUGHT), while the other two tuck in behind its right
// edge, turned, their titles peeping out, still there to click. Clicks are queued, so the open sheet
// folds back before the next one opens. Everything moving is set on the elements here; React only hears which
// sheet is open (onOpen), for the labels, aria and inert.
// The frame is Experience's: 1440 x 900, centred and scaled to fit the screen, so the content lines up with the
// sections above. Only the stage's paper (with its faint graticule) runs to the screen's edges.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** The progress of p inside [a, b]. */
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const inOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const back = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The folded angles of panels II and III; open, they lie flat. */
const REST1 = 166, REST2 = 156;
/** The design: 1440 x 900 units. The left edge of everything (Experience's), the plate column (230 wide, 60 from
 *  the right edge), the gap kept to it, the row's top, and the open sheet's margin: it fills the frame but this, over
 *  FORETHOUGHT, the plate and the pile, which fade as it opens. */
const W = 1440, H = 900, LEFT = 80, COL_W = 230, COL_R = 60, GUTTER = 40, ROW_TOP = 300, OPEN_M = 50;
/** Each slot's small offset down and turn, as in 03b; the widest gap between two sheets in the row. */
const LILT = [[8, -1.6], [0, 1.1], [12, -.9]], MAX_GAP = 260;

/** The two sheets that aren't open peep out from behind the open one's right edge, turned 45 degrees, at PEEK_S,
 *  so their titles read and they can be clicked: they need PEEK_W units right of it. Their cartouche (PEEK_AT, in
 *  the sheet's own units) sits on these heights. */
const PEEK_W = 230, PEEK_S = .58, PEEK_TURN = 45, PEEK_AT = [160, 140], PEEK_Y = [260, 590];

/** Where everything goes for a frame of w x h units, with `ex` more units of screen on each side of it (a screen
 *  wider than the frame): the row [x, y, turn] and its scale, the open sheet's place and scale (as large as fits,
 *  leaving PEEK_W on the right, which the extra screen counts toward), and where the other two peep out
 *  [x, y, turn] and their scale. */
function layout(w: number, h: number, ex = 0) {
  const col = w - COL_R - COL_W, span = col - GUTTER - LEFT;
  const rs = Math.min((h - ROW_TOP - 44) / 600, (span - 2 * 36) / 960), gap = Math.min(MAX_GAP, (span - 960 * rs) / 2);
  const slot = LILT.map(([dy, r], k) => [LEFT + k * (320 * rs + gap), ROW_TOP + dy, r]);
  const os = Math.min((w - LEFT - Math.max(LEFT, PEEK_W - ex)) / 960, (h - 2 * OPEN_M) / 600), ow = 960 * os, oh = 600 * os;
  // the peeking sheets: transformed about their top-left corner, so place that corner to put the cartouche where wanted
  const right = LEFT + ow, room = w + ex - right, th = PEEK_TURN * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
  const [ux, uy] = [PEEK_AT[0] * PEEK_S, PEEK_AT[1] * PEEK_S], cx = right + Math.min(room, 260) * .42;
  const pile = PEEK_Y.map((y) => [cx - (ux * c - uy * sn), y - (ux * sn + uy * c), PEEK_TURN]);
  return { rs, slot, open: [LEFT, (h - oh) / 2, os], ps: PEEK_S, pile };
}
/** How long an open and a fold take, in ms. */
const OPEN_MS = 1250, CLOSE_MS = 900;
/** The open amount where a sheet is folded but still in the middle, as large as open: going back up to Experience,
 *  the open sheet folds only this far (park), and the Experience fold plays back from it there. */
const PARK = .32;

export type Row = { toggle: (k: number) => void; park: () => void; reset: () => void; home: () => void; land: () => void; dispose: () => void };

/** `root` holds the stage (`.projStage`), the sheets (`.gi`), and the line and note
 *  that fade as one opens (`.tag`, `.hint`). */
export function initRow(root: HTMLElement, onOpen: (k: number) => void): Row {
  const items = [...root.querySelectorAll<HTMLElement>(".gi")], fades = [...root.querySelectorAll<HTMLElement>(".tag, .hint, .plate, .projHead")];
  const stage = root.querySelector<HTMLElement>(".projStage")!;
  let L = layout(W, H);
  // the same scale as Experience's frame (handover.ts), centred by CSS; the graticule behind follows it
  const fit = () => {
    const k = Math.min(innerWidth / W, innerHeight / H);
    stage.style.setProperty("--pk", String(k));
    L = layout(W, H, Math.max(0, (innerWidth / k - W) / 2));
    draw();
  };
  const t = items.map(() => 0);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a panel darkens as it turns away and its back lightens a little
  const tone = (v: number, k = .42) => (v > 0 ? `rgba(0,0,0,${(v * k).toFixed(3)})` : `rgba(255,255,255,${(-v * .14).toFixed(3)})`);
  const shade = (pn: HTMLElement, A: number) => {
    const s = Math.sin(A * Math.PI / 180), [f, b] = pn.querySelectorAll<HTMLElement>(":scope > .gf > .gsh2");
    f.style.background = tone(s); b.style.background = tone(-s, .3);
  };

  const draw = () => {
    const o = Math.max(...t), a = t.indexOf(o), pile = inOut(seg(o, 0, .4)), { rs, slot: SLOT, open, ps, pile: PILE } = L;
    fades.forEach((el) => (el.style.opacity = String(1 - seg(o, 0, .12))));
    let slot = 0;
    items.forEach((it, k) => {
      const v = t[k], [sx, sy, sr] = SLOT[k];
      let x, y, r, sc, op = 1;
      if (k === a && o > 0) {
        // lift, move to the middle and grow a little on the way, then open panel by panel
        const m = inOut(seg(v, 0, .32)), lift = Math.sin(m * Math.PI);
        x = lerp(sx, open[0], m); y = lerp(sy, open[1], m) - lift * 26; r = lerp(sr, 0, m); sc = lerp(rs, open[2], m) * (1 + lift * .03);
      } else {
        const [px, py, pr] = PILE[slot++] ?? PILE[0];
        x = lerp(sx, px, pile); y = lerp(sy, py, pile); r = lerp(sr, pr, pile); sc = lerp(rs, ps, pile);
      }
      it.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sc})`;
      it.style.opacity = String(op);
      it.style.zIndex = String(k === a && o > 0 ? 10 : k + 1);

      // the panels: II swings out, then III
      const a1 = lerp(REST1, 0, inOut(seg(v, .3, .62))), a2 = lerp(REST2, 0, inOut(seg(v, .55, .86)));
      const [q0, q1, q2] = it.querySelectorAll<HTMLElement>(".gpn");
      q1.style.transform = `rotateY(${a1}deg)`; q2.style.transform = `rotateY(${-a2}deg)`;
      shade(q0, 0); shade(q1, a1); shade(q2, a1 - a2);
      const e1 = 320 + 320 * Math.cos(a1 * Math.PI / 180), e2 = e1 + 320 * Math.cos((a1 - a2) * Math.PI / 180);
      it.querySelector<HTMLElement>(".gsh")!.style.width = `${Math.max(320, e1, e2) + (v === 0 ? 6 : 0)}px`;

      // what is printed inside comes in as it opens: the problem, the road and join labels, then the result
      it.querySelector<HTMLElement>(".gprob")!.style.opacity = String(seg(v, .25, .45));
      const o2 = String(seg(v, .5, 1));
      it.querySelector<SVGElement>(".gpn > .gf .groad")!.style.opacity = o2;
      it.querySelectorAll<HTMLElement>(".gedge").forEach((el) => (el.style.opacity = o2));
      const fx = it.querySelector<HTMLElement>(".fact")!, fv = back(seg(v, .84, 1));
      fx.style.opacity = String(Math.min(1, fv)); fx.style.transform = `translateY(${(1 - fv) * 18}px)`;
      // the toggle's label fades out as a sheet leaves its slot, and back in as "Fold back" once it is open
      it.querySelector<HTMLElement>(".gtg span")!.style.opacity = String(it.classList.contains("on") ? seg(v, .5, .8) : 1 - seg(v, 0, .15));
    });
  };

  // time-based play of one sheet's open amount; a newer reset (gen) stops it
  let gen = 0, raf = 0;
  const play = (k: number, to: number, ms: number) => new Promise<void>((done) => {
    const g = gen, from = t[k], t0 = performance.now(), dur = still ? 0 : ms * Math.abs(to - from);
    const step = (now: number) => {
      if (g !== gen) return done();
      const q = dur ? clamp((now - t0) / dur) : 1;
      t[k] = lerp(from, to, q); draw();
      if (q < 1) raf = requestAnimationFrame(step); else done();
    };
    raf = requestAnimationFrame(step);
  });
  let cur = -1, queue = Promise.resolve(), pending = 0, parked = -1;
  // which sheet is open once the row has settled (data-map-open: "-1" for none, "moving" from a click until every
  // queued fold and unfold is done: a switch folds one and opens the next, and is "moving" all the way through), for
  // Contact's trail, which picks up where the open sheet's road leaves it
  const settled = (v: string) => (root.dataset.mapOpen = v);
  settled("-1");
  // data-last-map: the sheet opened last, which the Experience fold lands on and folds back from (fold.ts)
  const open = async (k: number) => { cur = k; root.dataset.lastMap = String(k); onOpen(k); await play(k, 1, OPEN_MS); };
  const close = async (k: number) => { onOpen(-1); await play(k, 0, CLOSE_MS); cur = -1; };
  // runs fn after everything queued; "moving" until the queue is empty. A reset (gen) drops what was queued, and
  // its count: only this generation's moves count down.
  const enqueue = (fn: (g: number) => Promise<void> | void) => {
    const g = gen;
    pending++; settled("moving");
    queue = queue.then(() => (g === gen ? fn(g) : undefined)).finally(() => { if (g === gen && --pending === 0) settled(String(cur)); });
  };

  fit();
  addEventListener("resize", fit);
  return {
    toggle(k) {
      if (items[k].hasAttribute("data-wait")) return; // still waiting to drop in (the Experience fold, fold.ts)
      enqueue(async (g) => {
        if (cur === k) return close(k);
        if (cur >= 0) await close(cur);
        if (g === gen) return open(k);
      });
    },
    // going back up to Experience: the open sheet folds where it is, as large as open, and stays there for the
    // Experience fold to take it back up (with reduced motion there is no fold: it folds back into its slot)
    park() {
      enqueue(async (g) => {
        const k = cur;
        if (k < 0) return;
        onOpen(-1);
        await play(k, still ? 0 : PARK, CLOSE_MS);
        if (g === gen) { cur = -1; if (!still) parked = k; }
      });
    },
    // the Experience fold, scrolled back into: everything folds at once, the open sheet (if it is that far) parked
    reset() {
      const k = cur >= 0 ? cur : parked, far = k >= 0 && t[k] >= PARK - 1e-6; // still opening, short of PARK: into its slot
      gen++; queue = Promise.resolve(); pending = 0; cur = -1; parked = -1; t.fill(0);
      if (far && !still) { t[k] = PARK; parked = k; }
      onOpen(-1); settled("-1"); draw();
    },
    // the fold is back on the chart, the row off screen: the parked sheet goes back to its slot
    home() { if (parked < 0) return; t[parked] = 0; parked = -1; draw(); },
    // the fold landed on the parked sheet (scrolled back down before it got home): it folds back into its slot
    land() {
      if (parked < 0) return;
      const k = parked;
      parked = -1;
      enqueue(() => play(k, 0, CLOSE_MS));
    },
    dispose() { gen++; cancelAnimationFrame(raf); removeEventListener("resize", fit); stage.style.removeProperty("--pk"); },
  };
}
