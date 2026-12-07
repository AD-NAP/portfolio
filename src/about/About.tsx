// No. 01 / About. The hero cuts the page into paper strips; each strip's tail carries a bare copy of
// the sheet (AboutSheet), the whole sheet lies underneath, and the cards sit on top (the person, the
// planet sticker, the links). The hero renders these pieces in its own markup and tells them two
// things from its scroll:
//   landed: the strips have landed, so the intro plays (and is undone when you scroll back up)
//   figureShown: the sheet has closed up, so the person can show through the tear
import { LINKS, linkProps } from "../content/links";
import { useEffect, useRef } from "react";
import { playIntro } from "./intro";
import { startPlanet } from "./kurz-planet.js";
import { TEAR } from "./tear";
import type { Quality } from "../quality/quality";
import "./about.css";

const CHIN = 165; // the person's head rises over the paper above this line (the ears overlap VISION a little); the shoulders stay in the hole
/** Breaking the fourth wall: the arm on the left reaches out past the hole's edge, over the paper, everywhere left
 *  of ARM_X between the chin and ARM_Y (in the figure's units), a little way into RESULTS, and the word's own letters
 *  are cut out of it (RESULTS_AT: where the sheet sets the word, in the figure's units), so it goes behind them. The
 *  hole's inner shadow stays off it, so the sleeve is one shade in and out of the hole. */
const ARM_X = 250, ARM_Y = 372;
const RESULTS_AT = { x: -79.6, y: 507.4, size: 214, spacing: -4 }; // .w2 .huge in about.css (Impact 214px, -4px), at the sheet's 1440 x 900
/** The cut-out, as large as fills the hole: its place in the figure's units. */
const FIG = { x: 56, y: -78, w: 388, h: 1100 };

/** The person behind the sheet, pushing out through the tear. Clipped to the hole plus everything
 *  above the chin, with a soft shadow round the inside of the hole below it. */
function Figure({ shown }: { shown: boolean }) {
  return (
    <svg className="figure" viewBox="0 0 520 400" style={{ opacity: shown ? 1 : 0 }} role="img" aria-label="Me in a grey suit and a panda mascot head, climbing out of a tear in the page">
      <defs>
        <clipPath id="figClip"><path d={TEAR.hole} /><rect x="-200" y="-500" width="920" height={500 + CHIN} /><rect x="-200" y={CHIN} width={200 + ARM_X} height={ARM_Y - CHIN} /></clipPath>
        <clipPath id="holeOnly"><path d={TEAR.hole} /></clipPath>
        <mask id="behindResults" maskUnits="userSpaceOnUse" x="-600" y="-600" width="1800" height="1600">
          <rect x="-600" y="-600" width="1800" height="1600" fill="#fff" />
          <text x={RESULTS_AT.x} y={RESULTS_AT.y} fontFamily='Impact, "Impact Sub", "Arial Black", sans-serif' fontSize={RESULTS_AT.size} letterSpacing={RESULTS_AT.spacing} fill="#000">RESULTS</text>
        </mask>
        <mask id="noArm" maskUnits="userSpaceOnUse" x="-600" y="-600" width="1800" height="1600">
          <rect x="-600" y="-600" width="1800" height="1600" fill="#fff" /><rect x="-200" y={CHIN} width={200 + ARM_X} height={ARM_Y - CHIN} fill="#000" />
        </mask>
        <clipPath id="belowChin"><rect x="-200" y={CHIN} width="920" height="600" /></clipPath>
        <filter id="figShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dy="12" stdDeviation="10" floodColor="#10131c" floodOpacity=".45" /></filter>
        <filter id="figSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10" /></filter>
      </defs>
      <g clipPath="url(#figClip)" mask="url(#behindResults)"><g className="climb" filter="url(#figShadow)"><image href="img/panda.webp" x={FIG.x} y={FIG.y} width={FIG.w} height={FIG.h} /></g></g>
      <g clipPath="url(#belowChin)" mask="url(#noArm)"><g clipPath="url(#holeOnly)"><path d={TEAR.hole} fill="none" stroke="#000" strokeWidth="38" opacity=".7" filter="url(#figSoft)" /></g></g>
    </svg>
  );
}

/** The planet sticker and the links: the planet's beam swings onto a hovered link, so they start together. */
/** `paused` holds the planet still (the page has scrolled on toward Experience). */
function StickerAndLinks({ paused, quality }: { paused: boolean; quality: Quality }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nav = useRef<HTMLElement>(null);
  // the loop asks for these every frame, so a change doesn't restart the planet
  const hold = useRef(paused);
  useEffect(() => { hold.current = paused; }, [paused]);
  const level = useRef(quality);
  useEffect(() => { level.current = quality; }, [quality]);
  useEffect(() => startPlanet(canvas.current!, [...nav.current!.querySelectorAll("a")], () => hold.current, () => level.current), []);
  return (
    <>
      <div className="sticker angel kurz"><canvas ref={canvas} aria-label="A small paper planet with a lighthouse, a ring and a red moon" /></div>
      <nav ref={nav} className="aboutLinks">{LINKS.map((l) => <a key={l.label} {...linkProps(l)}>{l.label}</a>)}</nav>
    </>
  );
}

/** The cards on top of the sheet: the person in the tear, the planet sticker and the links. */
export function AboutCards({ figureShown, paused, quality }: { figureShown: boolean; paused: boolean; quality: Quality }) {
  return <><Figure shown={figureShown} /><StickerAndLinks paused={paused} quality={quality} /></>;
}

/** The duotone filters that print the paintings inside VISION and RESULTS. */
export function InkFilters() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      {/* red and black: grey levels map ink (#10131c) -> red (#ff3b2a) -> paper (#f1ece4), so the bolt stays the brightest thing */}
      <filter id="redInk" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer><feFuncR type="table" tableValues="0.063 0.28 0.85 1 0.97" /><feFuncG type="table" tableValues="0.075 0.08 0.2 0.3 0.94" /><feFuncB type="table" tableValues="0.11 0.1 0.15 0.2 0.9" /></feComponentTransfer>
      </filter>
      <filter id="liftInk" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer><feFuncR type="linear" slope="1.7" intercept="-.3" /><feFuncG type="linear" slope="1.7" intercept="-.3" /><feFuncB type="linear" slope="1.7" intercept="-.3" /></feComponentTransfer>
        <feComponentTransfer><feFuncR type="table" tableValues="0.25 0.55 0.97" /><feFuncG type="table" tableValues="0.26 0.54 0.95" /><feFuncB type="table" tableValues="0.3 0.53 0.91" /></feComponentTransfer>
      </filter>
      <filter id="redInkDark" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer><feFuncR type="linear" slope="1.9" intercept="-.45" /><feFuncG type="linear" slope="1.9" intercept="-.45" /><feFuncB type="linear" slope="1.9" intercept="-.45" /></feComponentTransfer>
        <feComponentTransfer><feFuncR type="table" tableValues="0.3 0.8 1 1 0.95" /><feFuncG type="table" tableValues="0.05 0.12 0.23 0.55 0.92" /><feFuncB type="table" tableValues="0.05 0.09 0.16 0.47 0.88" /></feComponentTransfer>
      </filter>
    </svg>
  );
}

// The intro now playing, for the page's steps (scroll/steps.ts): a step down waits while it plays, so it can't be
// skipped by accident; extra steps play it faster, in tiers, as the chart's drawing does: up to 2, as is; 3 to 5,
// 1.75x; 6 or more, 2.5x.
let live: Animation[] = [], hurried = 0;
export const intro = {
  playing: () => live.some((a) => a.playState === "running"),
  hurry() {
    hurried++;
    const rate = hurried >= 6 ? 2.5 : hurried >= 3 ? 1.75 : 1;
    live.forEach((a) => a.updatePlaybackRate(rate));
  },
};

/** The intro: plays while `landed` is true, and its cleanup cancels it when you scroll back up (or on
 *  unmount). Returns the two refs it needs: put `cards` on the cards' container and `sheet` on the whole sheet. */
export function useIntro(landed: boolean) {
  const cards = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!landed || !cards.current || !sheet.current) return;
    const anims = playIntro(cards.current, sheet.current);
    // reduced motion: everything in its final place at once
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) anims.forEach((a) => a.finish());
    live = anims; hurried = 0;
    return () => { anims.forEach((a) => a.cancel()); if (live === anims) live = []; };
  }, [landed]);
  return { cards, sheet };
}
