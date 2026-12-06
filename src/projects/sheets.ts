// The unfolding, as an imperative island. React says which sheets should be open (set); this file moves each
// sheet's progress toward that on its own clock (1 s, time-based) and sets the panel angles, the shading on
// each panel, the shadow's width and the fades directly on the elements. Nothing here goes through React state.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** The progress of p inside [a, b]. */
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const inOut = (t: number) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One unfold or fold, in ms; and the folded angles of panels II and III. */
const DUR = 1000, REST1 = 166, REST2 = 156;

export type Sheets = { set: (k: number, on: boolean) => void; dispose: () => void };

/** `column` holds the sheets (`.gi`) and the bridges between them (`.gbr`). */
export function initSheets(column: HTMLElement): Sheets {
  const items = [...column.querySelectorAll<HTMLElement>(".gi")];
  const brs = [...column.querySelectorAll<SVGElement>(".gbr")];
  const t = items.map(() => 0), to = items.map(() => 0);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a panel darkens as it turns away and its back lightens a little
  const tone = (v: number, k = .42) => (v > 0 ? `rgba(0,0,0,${(v * k).toFixed(3)})` : `rgba(255,255,255,${(-v * .14).toFixed(3)})`);
  const shade = (pn: HTMLElement, A: number) => {
    const s = Math.sin(A * Math.PI / 180), [f, b] = pn.querySelectorAll<HTMLElement>(":scope > .gf > .gsh2");
    f.style.background = tone(s); b.style.background = tone(-s, .3);
  };

  const draw = (k: number) => {
    // fold in three only: panel II swings out first, then panel III; height and place stay put, so the column never moves
    const v = t[k], it = items[k], h1 = inOut(seg(v, 0, .58)), h2 = inOut(seg(v, .38, 1));
    const a1 = lerp(REST1, 0, h1), a2 = lerp(REST2, 0, h2), [q0, q1, q2] = it.querySelectorAll<HTMLElement>(".gpn");
    q1.style.transform = `rotateY(${a1}deg)`; q2.style.transform = `rotateY(${-a2}deg)`;
    shade(q0, 0); shade(q1, a1); shade(q2, a1 - a2);
    const e1 = 320 + 320 * Math.cos(a1 * Math.PI / 180), e2 = e1 + 320 * Math.cos((a1 - a2) * Math.PI / 180);
    it.querySelector<HTMLElement>(".gsh")!.style.width = `${Math.max(320, e1, e2) + (v === 0 ? 6 : 0)}px`;
    // on the folded cover the road, the join labels and the problem stay hidden; they come in as the sheet opens
    const o = String(seg(v, .5, 1));
    it.querySelector<HTMLElement>(".gprob")!.style.opacity = o;
    it.querySelector<SVGElement>(".gpn > .gf .groad")!.style.opacity = o;
    it.querySelectorAll<HTMLElement>(".gedge").forEach((el) => (el.style.opacity = o));
    // the shore and the road continue across the table once the sheets on both sides are open
    brs.forEach((b, i) => b.classList.toggle("on", t[i] === 1 && t[i + 1] === 1));
  };

  let raf = 0, last = 0;
  const tick = (now: number) => {
    const dt = last ? now - last : 16; last = now;
    let moving = false;
    t.forEach((v, k) => {
      if (v === to[k]) return;
      t[k] = still ? to[k] : clamp(v + Math.sign(to[k] - v) * dt / DUR);
      draw(k);
      moving = moving || t[k] !== to[k];
    });
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!raf) last = 0;
  };

  items.forEach((_, k) => draw(k));

  return {
    set(k, on) {
      to[k] = on ? 1 : 0;
      if (!raf && t[k] !== to[k]) raf = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(raf);
    },
  };
}

/** Scales the 1440-wide design to the window the way Experience does, and gives the section the scaled height
 *  (a transform doesn't change layout). */
export function fitProjects(section: HTMLElement, frame: HTMLElement) {
  const fit = () => {
    const k = Math.min(innerWidth / 1440, innerHeight / 900);
    section.style.setProperty("--pk", String(k));
    section.style.height = `${frame.offsetHeight * k}px`;
  };
  fit();
  addEventListener("resize", fit);
  return () => { removeEventListener("resize", fit); section.style.removeProperty("--pk"); section.style.height = ""; };
}
