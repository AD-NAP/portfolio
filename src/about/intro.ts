// About's intro: it plays on its own clock once the page lands, and is undone when you scroll back up.
// The person climbs out of the tear, the planet sticker flies in, the links rise; on the sheet, the
// words print in, then the corners, the stack word by word, the note, the sun stamp (the one sharp
// beat) and its captions, and the barcode last.
// playIntro(cards, sheet) starts every animation and returns them, so the caller can cancel them all.

type Frames = Keyframe[];
type Step = [el: Element, frames: Frames, duration: number, delay: number, easing?: string, fill?: FillMode];

const sine = "cubic-bezier(.39,.575,.565,1)";
const up = (y = 26): Frames => [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }];
// Stencil pass: the ink block wipes on, holds, wipes off left to right; the painted letters are already under it.
const IN = "inset(-30px calc(100% + 30px) -30px -30px)", FULL = "inset(-30px -30px -30px -30px)", OUT = "inset(-30px -30px -30px calc(100% + 30px))";
const wipe = { easing: "cubic-bezier(.65,0,.35,1)" };
const stencil: Frames = [{ clipPath: IN, ...wipe }, { clipPath: FULL, offset: 0.35, ...wipe }, { clipPath: FULL, offset: 0.6, ...wipe }, { clipPath: OUT }];
const show: Frames = [{ opacity: 0 }, { opacity: 1 }];

export function playIntro(cards: Element, sheet: Element): Animation[] {
  const steps: Step[] = [
    [cards.querySelector(".climb")!, [{ transform: "translateY(330px)" }, { transform: "translateY(0)" }], 1500, 150],
    [cards.querySelector(".angel")!, [{ transform: "translate(620px,-160px) rotate(14deg)", visibility: "visible" }, { transform: "translate(0,0) rotate(-6deg)", visibility: "visible" }], 1400, 550],
    [cards.querySelector(".aboutLinks")!, [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], 700, 1900],
  ];
  // every element matching `sel` on the sheet, each `step` ms after the one before
  const add = (sel: string, frames: Frames, dur: number, delay: number, step = 0, easing?: string, fill?: FillMode) =>
    sheet.querySelectorAll(sel).forEach((el, i) => steps.push([el, frames, dur, delay + i * step, easing, fill]));
  // the words print in first: FROM, VISION wiping left to right, then TO and RESULTS slamming down with a flash
  add(".w1 .lead", up(-14), 500, 0);
  add(".w1 .knock", stencil, 1150, 100, 0, "linear", "none");
  add(".w1 .huge.eyes", show, 1, 500);
  add(".w2 .lead", up(-14), 500, 700);
  add(".w2 .knock", stencil, 1150, 800, 0, "linear", "none");
  add(".w2 .huge.bolt", show, 1, 1200);
  add(".w2", [{ filter: "brightness(1)" }, { filter: "brightness(2.4)", offset: 0.12 }, { filter: "brightness(1)" }], 700, 1680);
  add(".corner", up(-12), 600, 100, 120);
  add(".stack .reveal", up(), 650, 300, 70);
  add(".aboutNote", up(), 800, 650);
  add(".roast", [{ opacity: 0, transform: "translateY(18px) rotate(-6deg) scale(.92)" }, { opacity: 1, transform: "rotate(-2deg)" }], 700, 900, 0, "cubic-bezier(.34,1.4,.64,1)");
  add(".sunStamp", [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1)" }], 600, 1000, 0, "cubic-bezier(.34,1.6,.64,1)");
  add(".plates b, .plates p", up(16), 600, 1150, 110);
  add(".year, .bc", up(12), 600, 1500, 100);
  return steps.map(([el, frames, duration, delay, easing = sine, fill = "both"]) => el.animate(frames, { duration, delay, easing, fill }));
}
