// About's intro: it plays on its own clock once the page lands, and is undone when you scroll back up.
// The person climbs out of the tear while the words print in round it (FROM VISION TO RESULTS); then the whole
// middle moves left (one group on the sheet, one in the cards, moved alike), and the column on the right reads in:
// "About me" written out line by line, the stack word by word, the links, and the button for Claude's take.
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

/** How far the middle moves left once the words have printed, and when (ms). */
const SHIFT = -270, SHIFT_AT = 1850, SHIFT_MS = 800;
/** How long each character of the note takes to write. */
const CHAR_MS = 18;

export function playIntro(cards: Element, sheet: Element): Animation[] {
  const steps: Step[] = [
    [cards.querySelector(".climb")!, [{ transform: "translateY(330px)" }, { transform: "translateY(0)" }], 1500, 150],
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
  // the middle moves left, both layers alike (translate: the words keep their own centring transform)
  const left: Frames = [{ translate: "0 0" }, { translate: `${SHIFT}px 0` }];
  [sheet.querySelector(".centre"), cards.querySelector(".centre")].forEach((el) => el && steps.push([el, left, SHIFT_MS, SHIFT_AT, "cubic-bezier(.65,0,.35,1)"]));
  // the column: its first label, then the note written out a line at a time (each line unclipped in steps, one per
  // character), then the stack, the links and the button
  let t = SHIFT_AT + SHIFT_MS - 250;
  const lbls = [...sheet.querySelectorAll(".aboutCol .lbl")];
  if (lbls[0]) steps.push([lbls[0], up(10), 450, t]);
  t += 250;
  sheet.querySelectorAll<HTMLElement>(".aboutCol .typed").forEach((el) => {
    const n = el.textContent!.length, ms = n * CHAR_MS;
    steps.push([el, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], ms, t, `steps(${n}, end)`]);
    t += ms + 40;
  });
  if (lbls[1]) steps.push([lbls[1], up(10), 450, t]);
  add(".aboutCol .stack span", up(12), 450, t + 120, 70);
  t += 120 + 5 * 70 + 150;
  if (lbls[2]) steps.push([lbls[2], up(10), 450, t]);
  add(".aboutLinks a", up(12), 450, t + 120, 80);
  add(".claudeBtn", up(12), 500, t + 120 + 3 * 80 + 120);
  return steps.map(([el, frames, duration, delay, easing = sine, fill = "both"]) => el.animate(frames, { duration, delay, easing, fill }));
}
