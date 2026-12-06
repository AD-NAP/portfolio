// The row of folded maps, as an imperative island. Each sheet has an open amount, 0 (folded in its slot) to 1
// (open in the middle), played on its own clock. Opening one lifts it, moves it to the middle and unfolds it
// panel by panel, while the other two shrink into a pile on the right. Clicks are queued, so the open sheet folds
// back before the next one opens. Everything moving is set on the elements here; React only hears which sheet
// is open (onOpen), for the labels, aria and inert.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** The progress of p inside [a, b]. */
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const inOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const back = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The folded angles of panels II and III; open, they lie flat. */
const REST1 = 166, REST2 = 156;
/** Scale of a sheet in the row; the row on the table [x, y, turn]; where the open one goes; where the others wait. */
export const RS = .9;
export const SLOT = [[90, 304, -1.6], [432, 296, 1.1], [774, 308, -.9]];
const CENTRE = [90, 296], PILE = [[985, 318, -3], [1005, 580, 2]];
/** How long an open and a fold take, in ms. */
const OPEN_MS = 1250, CLOSE_MS = 900;

export type Row = { toggle: (k: number) => void; reset: () => void; dispose: () => void };

/** `root` holds the sheets (`.gi`) and the help note (`.hint`). */
export function initRow(root: HTMLElement, onOpen: (k: number) => void): Row {
  const items = [...root.querySelectorAll<HTMLElement>(".gi")], hint = root.querySelector<HTMLElement>(".hint");
  const t = items.map(() => 0);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a panel darkens as it turns away and its back lightens a little
  const tone = (v: number, k = .42) => (v > 0 ? `rgba(0,0,0,${(v * k).toFixed(3)})` : `rgba(255,255,255,${(-v * .14).toFixed(3)})`);
  const shade = (pn: HTMLElement, A: number) => {
    const s = Math.sin(A * Math.PI / 180), [f, b] = pn.querySelectorAll<HTMLElement>(":scope > .gf > .gsh2");
    f.style.background = tone(s); b.style.background = tone(-s, .3);
  };

  const draw = () => {
    const o = Math.max(...t), a = t.indexOf(o), pile = inOut(seg(o, 0, .4));
    if (hint) hint.style.opacity = String(1 - seg(o, 0, .12));
    let slot = 0;
    items.forEach((it, k) => {
      const v = t[k], [sx, sy, sr] = SLOT[k];
      let x, y, r, sc, op = 1;
      if (k === a && o > 0) {
        // lift, move to the middle and grow a little on the way, then open panel by panel
        const m = inOut(seg(v, 0, .32)), lift = Math.sin(m * Math.PI);
        x = lerp(sx, CENTRE[0], m); y = lerp(sy, CENTRE[1], m) - lift * 26; r = lerp(sr, 0, m); sc = RS * (1 + lift * .03);
      } else {
        const [px, py, pr] = PILE[slot++] ?? PILE[0];
        x = lerp(sx, px, pile); y = lerp(sy, py, pile); r = lerp(sr, pr, pile); sc = lerp(RS, .4, pile); op = lerp(1, .8, pile);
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
  let cur = -1, queue = Promise.resolve();
  const open = async (k: number) => { cur = k; onOpen(k); await play(k, 1, OPEN_MS); };
  const close = async (k: number) => { onOpen(-1); await play(k, 0, CLOSE_MS); cur = -1; };

  draw();
  return {
    toggle(k) {
      if (items[k].hasAttribute("data-wait")) return; // still waiting to drop in (the Experience fold, fold.ts)
      const g = gen;
      queue = queue.then(async () => {
        if (g !== gen) return;
        if (cur === k) return close(k);
        if (cur >= 0) await close(cur);
        if (g === gen) return open(k);
      });
    },
    // everything folded back at once (the Experience fold, scrolled back into)
    reset() { gen++; queue = Promise.resolve(); cur = -1; t.fill(0); onOpen(-1); draw(); },
    dispose() { gen++; cancelAnimationFrame(raf); },
  };
}

/** Scales the 1440 x 900 design to the window the way Experience does. */
export function fitProjects(section: HTMLElement) {
  const fit = () => section.style.setProperty("--pk", String(Math.min(innerWidth / 1440, innerHeight / 900)));
  fit();
  addEventListener("resize", fit);
  return () => { removeEventListener("resize", fit); section.style.removeProperty("--pk"); };
}
