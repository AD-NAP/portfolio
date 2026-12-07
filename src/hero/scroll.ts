// The hero's scroll. The frame is sticky, so it stays on screen while you scroll:
//   1. the sunset, over SUNSET_SCROLL px: the sun sinks, the haze fades, the windows light up step by step;
//   2. one screen more: the strips slide up along their slant and About's tails rise into their place,
//      then the gaps snap shut and the page lands on one whole sheet;
//   3. ABOUT_SCROLL more (one wheel step), still pinned: About's animation pauses, then Experience takes over.
// The sunset is scrubbed, at SUNSET_GAIN times the wheel (scroll/steps.ts: about eight notches, softly eased). One step past it
// plays the split to About; one step up from About glides back to the night skyline. Scrolled some other way (the
// scrollbar, touch), a small scroll past the sunset glides the rest of the way, the same.
// GSAP's ScrollTrigger reports the scroll position; the maths below turns it into the scene. (No GSAP
// pinning: the frame is pinned by CSS position: sticky, which Experience's overlap relies on.)
// initHeroScroll(hero12, pins, state, hooks) starts it and returns dispose().
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ABOUT_SCROLL, CUT_SLOPE, H, SUNSET_SCROLL } from "./geometry";
import { WIN_STEPS } from "./skyline.js";
import type { Quality } from "../quality/quality";
import { busy } from "../quality/pageWatch";
import { addStop, addZone, stepping } from "../scroll/steps";
import { intro } from "../about/About";

/** What the ring reads every frame: the sunset's progress, how far each strip has slid (by order), and the quality level. */
export type HeroState = { p: number; splits: number[]; quality: Quality };
export type HeroHooks = {
  /** true once the strips have landed and About shows */
  onLand(landed: boolean): void;
  /** true once the sheet has closed up, so the person can show through the tear */
  onFigure(shown: boolean): void;
  /** true once the scroll has moved on past the landing (About's animation pauses before the hand-over) */
  onPast(past: boolean): void;
  /** Lab fix 6: how many of the WIN_STEPS steps of windows are lit, instead of the .onN classes */
  onLights?(n: number): void;
};

gsap.registerPlugin(ScrollTrigger);

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Every strip has landed by here; the gaps snap shut between LAND and 1. */
const LAND = 0.85;
/** Every other strip leaves a little later, so neighbours pull apart at the cuts though they all move the same way. */
const LAG = 0.15;
/** How much farther than the wheel the sunset scrubs (about eight notches), and how softly each notch eases (lower is softer). */
const SUNSET_GAIN = 2, SUNSET_EASE = .09;

export function initHeroScroll(hero12: HTMLElement, pins: HTMLElement, state: HeroState, hooks: HeroHooks): () => void {
  const splits = [...hero12.querySelectorAll<HTMLElement>(".split")];
  const creams = [...hero12.querySelectorAll<HTMLElement>(".cream")];
  const whole = hero12.querySelector<HTMLElement>(".wholeSheet")!;
  const haze = hero12.querySelector<HTMLElement>(".sunHaze")!;
  const cards = hero12.querySelector<HTMLElement>(".aboutCards");

  let lastP = -1, lastQ = -1;
  const render = (y: number) => {
    hooks.onPast(y > SUNSET_SCROLL + innerHeight + 1); // React skips the update when it hasn't changed
    const p = clamp01(y / SUNSET_SCROLL), q = clamp01((y - SUNSET_SCROLL) / innerHeight);
    if (p === lastP && q === lastQ) return; // past the landing, every value below stays the same: skip the work
    lastP = p; lastQ = q;
    busy(); // lab fix 4: the page-wide watcher times the sunset and the split
    state.p = p;
    haze.style.opacity = String(1 - p);
    // the windows switch on in the second part of the sunset, one step at a time
    const lights = Math.max(0, (p - 0.3) / 0.7);
    if (hooks.onLights) hooks.onLights(Math.max(0, Math.min(WIN_STEPS, Math.ceil(lights * WIN_STEPS - 0.5))));
    else for (let b = 0; b < WIN_STEPS; b++) hero12.classList.toggle(`on${b}`, lights > (b + 0.5) / WIN_STEPS);

    // the split: strips slide up along their own slant (parallel to the cut lines), so they part exactly at the cuts
    const qs = Math.min(1, q / LAND);
    state.splits = [...Array(9).keys()].map((o) => ease(clamp01((qs - (o % 2 ? 0 : LAG)) / (1 - LAG))) * H); // one screen: tails land in place
    for (const el of splits) {
      const v = state.splits[+el.dataset.order!] * +el.dataset.dir!;
      el.style.transform = `translate(${-v * CUT_SLOPE}px, ${v}px)`;
    }

    // the beat at the end of the glide: every tail drops its offset and the gaps close, overshooting a little
    const sn = clamp01((q - LAND) / (1 - LAND)), back = sn === 1 ? 1 : 1 + 2.7 * Math.pow(sn - 1, 3) + 1.7 * Math.pow(sn - 1, 2);
    for (const c of creams) {
      const k = 1 - back;
      c.style.transform = `translate(${-H * CUT_SLOPE}px,${H}px) translate(0,${+c.dataset.dy! * k}px) rotate(${+c.dataset.rot! * k}deg)`;
      c.style.filter = sn >= 1 ? "none" : "";
    }
    whole.style.opacity = sn >= 0.9 ? "1" : "0";
    // until About shows, its sheet and cards (the links: Email, GitHub, LinkedIn) can't be clicked or tabbed to
    if (whole.inert !== sn < 0.9) { whole.inert = sn < 0.9; if (cards) cards.inert = sn < 0.9; }
    // the whole sheet is opaque now and covers the strips, the ring and the haze: stop painting them
    hero12.classList.toggle("covered", sn >= 0.9);
    hooks.onFigure(sn >= 0.9);
    hooks.onLand(q >= 1);
    pins.style.opacity = String(1 - Math.min(1, q * 2.5));
  };

  // the snap glide, for scrolls the steps don't make (the scrollbar, touch)
  const aboutTop = () => SUNSET_SCROLL + innerHeight;
  let gliding = 0, lastY = scrollY; // gliding: the glide's animation frame, 0 when not gliding
  const glide = (to: number) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { scrollTo(0, to); lastY = to; return; } // reduced motion: a jump
    const from = scrollY, t0 = performance.now(), dur = 1100;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      scrollTo(0, from + (to - from) * ease(k));
      if (k < 1) gliding = requestAnimationFrame(step);
      else { gliding = 0; lastY = scrollY; }
    };
    gliding = requestAnimationFrame(() => step(t0));
  };
  const onSnap = () => {
    if (gliding) return;
    const y = scrollY, down = y > lastY;
    lastY = y;
    if (stepping()) return;
    if (down && y > SUNSET_SCROLL + 30 && y < aboutTop() - 2) glide(aboutTop());
    else if (!down && y < aboutTop() - 30 && y > SUNSET_SCROLL + 2) glide(SUNSET_SCROLL);
  };

  // over the whole page, so every scroll position reaches render(), always the live one
  const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: (self) => render(self.scroll()) });
  addEventListener("scroll", onSnap, { passive: true });
  // the steps: the top, the night skyline (the sunset scrubbed between them), and About (pinned for ABOUT_SCROLL)
  const stops = [
    addStop({ order: 0, lo: () => 0, ms: 0 }),
    addStop({ order: 1, lo: () => SUNSET_SCROLL, ms: 1700 }),
    addStop({ order: 2, lo: aboutTop, hi: () => aboutTop() + ABOUT_SCROLL, ms: 1100, playing: intro.playing, hurry: intro.hurry }),
    addZone({ lo: () => 0, hi: () => SUNSET_SCROLL, gain: SUNSET_GAIN, ease: SUNSET_EASE }),
  ];
  render(scrollY);

  return () => {
    trigger.kill();
    stops.forEach((s) => s());
    removeEventListener("scroll", onSnap);
    cancelAnimationFrame(gliding);
  };
}
