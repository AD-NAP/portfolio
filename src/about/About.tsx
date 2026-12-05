// No. 01 / About. The hero (still legacy code) cuts the page into strips and leaves empty slots in
// them; React fills the slots with portals: nine bare copies of the sheet on the strip tails, the
// full sheet underneath, and the cards on top (the person, the planet sticker, the links).
// The hero tells App two things as you scroll, and App passes them down as props:
//   landed: the strips have landed, so the intro plays (and is undone when you scroll back up)
//   figureShown: the sheet has closed up, so the person can show through the tear
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AboutSheet } from "./AboutSheet";
import { playIntro } from "./intro";
import { startPlanet } from "./kurz-planet.js";
import { TEAR } from "./tear";
import "./about.css";

/** The empty elements the hero leaves for About to fill. */
export type AboutSlots = { tails: HTMLElement[]; whole: HTMLElement; cards: HTMLElement };

const CHIN = 180; // the person's head rises over the paper above this line; the shoulders stay in the hole
const LINKS = ["Email", "GitHub", "LinkedIn", "Resume"];

/** The person behind the sheet, pushing out through the tear. Clipped to the hole plus everything
 *  above the chin, with a soft shadow round the inside of the hole below it. */
function Figure({ shown }: { shown: boolean }) {
  return (
    <svg className="figure" viewBox="0 0 520 400" style={{ opacity: shown ? 1 : 0 }}>
      <defs>
        <clipPath id="figClip"><path d={TEAR.hole} /><rect x="-200" y="-500" width="920" height={500 + CHIN} /></clipPath>
        <clipPath id="holeOnly"><path d={TEAR.hole} /></clipPath>
        <clipPath id="belowChin"><rect x="-200" y={CHIN} width="920" height="600" /></clipPath>
        <filter id="figShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dy="12" stdDeviation="10" floodColor="#10131c" floodOpacity=".45" /></filter>
        <filter id="figSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10" /></filter>
      </defs>
      <g clipPath="url(#figClip)"><g className="climb" filter="url(#figShadow)"><image href="img/thinker.webp" x="112" y="12" width="323" height="905" /></g></g>
      <g clipPath="url(#belowChin)"><g clipPath="url(#holeOnly)"><path d={TEAR.hole} fill="none" stroke="#000" strokeWidth="38" opacity=".7" filter="url(#figSoft)" /></g></g>
    </svg>
  );
}

/** The planet sticker and the links: the planet's beam swings onto a hovered link, so they start together. */
function StickerAndLinks() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => startPlanet(canvas.current!, [...nav.current!.querySelectorAll("a")]), []);
  return (
    <>
      <div className="sticker angel kurz"><canvas ref={canvas} aria-label="A small paper planet with a lighthouse, a ring and a red moon" /></div>
      <nav ref={nav} className="aboutLinks">{LINKS.map((l) => <a key={l}>{l}</a>)}</nav>
    </>
  );
}

/** The duotone filters that print the paintings inside VISION and RESULTS. */
function InkFilters() {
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

export function About({ slots, landed, figureShown }: { slots: AboutSlots; landed: boolean; figureShown: boolean }) {
  // the intro: play when the page lands; the cleanup cancels it when you scroll back up (or on unmount)
  useEffect(() => {
    if (!landed) return;
    const anims = playIntro(slots.cards, slots.whole);
    return () => anims.forEach((a) => a.cancel());
  }, [landed, slots]);

  return (
    <>
      <InkFilters />
      {slots.tails.map((tail, i) => createPortal(<AboutSheet />, tail, `tail${i}`))}
      {createPortal(<AboutSheet full />, slots.whole)}
      {createPortal(<><Figure shown={figureShown} /><StickerAndLinks /></>, slots.cards)}
    </>
  );
}
