// Contact (No. 04): a postcard on a paper sea at dawn. The red road from the Projects maps
// runs off the sheet it was left on, loops once, and lands on the postcard's stamp; then the card is
// postmarked, the message writes itself in and the links fill the address lines.
// React renders the markup once; the road, the glide and the reveal are an imperative island (trail.ts).
import { LINKS, linkProps } from "../content/links";
import { useEffect, useRef } from "react";
import { FAR, POSTMARK, STAMP, sea } from "./scene";
import { initContact } from "./trail";
import "./contact.css";

const SEA = sea();
/** The message, line by line: each line writes itself in, left to right. */
// (the last two lines are a smaller afterthought, written in the same hand: .cLine.ps)
export const MESSAGE = ["You followed the road", "this far.", "Say hello.", "Looking forward to", "collaborating with you."];
export const PS_FROM = 3;
/** The words written in the red accent. */
export const RED = /(hello|collaborating)/;
const inked = (line: string) => line.split(RED).map((w, i) => (i % 2 ? <em key={i} className="cRed">{w}</em> : w));

export function Contact({ projects }: { projects: HTMLElement | null }) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => (projects ? initContact(section.current!, projects) : undefined), [projects]);

  return (
    <section ref={section} className="contactSec" id="contact">
      <div className="cStage">
        {/* the sky: night, and the dawn laid over it, which fades in as the sun comes up */}
        <div className="cSky night" /><div className="cSky dawn" />
        <div className="cFrame back" aria-hidden="true">
          <div className="cGlow" /><div className="cSun" />
          <svg className="cFar" viewBox="0 0 1440 900" dangerouslySetInnerHTML={{ __html: FAR }} />
        </div>
        <div className="cSea" aria-hidden="true">
          <svg viewBox="0 0 1440 200" preserveAspectRatio="none" dangerouslySetInnerHTML={{ __html: SEA }} />
        </div>
        <div className="cFrame front">
          <svg className="cStreaks" viewBox="0 0 1440 900" aria-hidden="true">
            {[...Array(7)].map((_, i) => {
              const y = 712 + i * 26, w = 34 + i * 20;
              return <rect key={i} x={1290 - w / 2 + ((i * 37) % 26) - 13} y={y} width={w} height={2 + i * 0.4} rx={1.5} />;
            })}
          </svg>
          <div className="mono cCorner">No. 04 / Contact</div>
          <footer className="mono cFoot">© 2026 Shafik Adam · Singapore</footer>
          <div className="cHead"><div className="lead">Contact</div><h2 className="huge">POSTMARKED</h2></div>
          {/* where the road lands: the top of the stamp, on the card at rest (the card itself moves as it arrives) */}
          <i className="cLand" />
          <div className="cCard">
            <div className="cEdge mono">↑ from sheet 03</div>
            <div className="cHalf">
              <div className="mono cMute">Sheet 04 of 04 · Postcard</div>
              <p className="cMsg">{MESSAGE.map((l, i) => <span key={l} className={`cLine${i >= PS_FROM ? " ps" : ""}${i === PS_FROM ? " gap" : ""}`}>{inked(l)}</span>)}</p>
              <div className="mono cMute cSign">Shafik Adam, Singapore, 2026</div>
            </div>
            <div className="cDivider" />
            <svg className="cPostmark" viewBox="0 0 150 80" aria-hidden="true" dangerouslySetInnerHTML={{ __html: POSTMARK }} />
            <svg className="cStamp" viewBox="0 0 92 112" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAMP }} />
            <nav className="cAddr" aria-label="Contact links">
              <div className="mono cMute">To</div>
              {LINKS.map((l) => <a key={l.label} className="cLink" {...linkProps(l)}>{l.label} ↗</a>)}
            </nav>
          </div>
        </div>
      </div>
      {/* the road from the maps (drawn by the island, sized to its own box) and the margin note where it leaves */}
      <svg className="cTrail" aria-hidden="true"><path /></svg>
      <div className="cNote mono" aria-hidden="true">continued on sheet 04 ↓</div>
    </section>
  );
}
