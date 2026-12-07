// No. 02 / Experience: a printed star chart, pulled up under About by one screen. About lifts off
// it, then the constellations draw in as you scroll. React renders the markup once; the scroll
// animation, the 3D stars and the fold into Projects are imperative islands started in one effect and
// stopped by its cleanup.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Chart } from "./Chart";
import { EXP_LEN, FOLD_AT } from "./data";
import { initExperience } from "./handover";
import { startStars } from "./kurz-stars.js";
import { initFold } from "./fold";
import { addStop, addZone } from "../scroll/steps";
import { ABOUT_SCROLL } from "../hero/geometry";
import type { Quality } from "../quality/quality";
import "./experience.css";

/** How much farther than the wheel About's lift scrubs (about seven notches), and how softly each notch eases. */
const LIFT_GAIN = 1.4, LIFT_EASE = 0.08;

const CROSSES = [[40, 40], [1400, 40], [40, 860], [1400, 860]];

/** One line of the key: a little symbol, then what it means. */
function KeyRow({ children, text }: { children: ReactNode; text: string }) {
  return <p><svg viewBox="0 0 36 20">{children}</svg>{text}</p>;
}

function Key() {
  return (
    <div className="expKey abs">
      <div className="lead">Key</div>
      <KeyRow text="A star is one thing I shipped."><circle cx="18" cy="10" r="4.5" className="kInk k3d" /></KeyRow>
      <KeyRow text="Lines join the work of one role.">
        <line x1="3" y1="15" x2="33" y2="5" className="kLine" /><circle cx="3" cy="15" r="2.5" className="kInk" /><circle cx="33" cy="5" r="2.5" className="kInk" />
      </KeyRow>
      <KeyRow text="Each role is a constellation."><text x="2" y="15" className="kName">Aa</text></KeyRow>
      <KeyRow text="The course, from the first role on."><line x1="2" y1="10" x2="34" y2="10" className="kCourse" /></KeyRow>
      <KeyRow text="Now. Where I am."><circle cx="18" cy="10" r="10" className="kHalo" /><circle cx="18" cy="10" r="4.5" className="kRed k3d" /></KeyRow>
    </div>
  );
}

/** `about` is the hero's frame the chart takes over from (null until the hero is on the page).
 *  `projects` is the Projects section the chart folds into at the end (null until it is on the page).
 *  `quality` is the dial's level (src/quality). */
export function Experience({ about, projects, quality }: { about: HTMLElement | null; projects: HTMLElement | null; quality: Quality }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // the islands ask for the level when they need it, so a change doesn't restart them
  const level = useRef(quality);
  useEffect(() => { level.current = quality; }, [quality]);

  useEffect(() => {
    if (!about || !section.current || !canvas.current) return;
    const play = initExperience(section.current, about, () => level.current);
    const stars = startStars(section.current, canvas.current, () => level.current);
    const stopFold = projects ? initFold(section.current, projects, stars, play) : () => {};
    // the steps. About lifting off the chart is scrubbed, at LIFT_GAIN times the wheel (about seven notches), each notch eased softly. The
    // chart then rests, drawn, just short of the fold, in its hold, so the fold's copies are made while the finished
    // chart waits; the pinned stretch between looks the same, so the page jumps across it. A step down while the
    // chart still draws plays it faster; once it is drawn, the next one folds.
    const sec = section.current, top = () => sec.getBoundingClientRect().top + scrollY;
    const chartAt = () => top() + (FOLD_AT - 0.05) * innerHeight;
    const stops = [
      addZone({ lo: () => top() - ABOUT_SCROLL, hi: () => top() + innerHeight, gain: LIFT_GAIN, ease: LIFT_EASE, rest: chartAt }),
      addStop({ order: 4, lo: chartAt, ms: 2400, playing: () => !play.complete(), hurry: play.hurry }),
    ];
    return () => { stops.forEach((s) => s()); stopFold(); stars.dispose(); play.dispose(); };
  }, [about, projects]);

  return (
    <section ref={section} className="expSec" id="experience" style={{ "--expLen": `${EXP_LEN * 100}vh` } as CSSProperties}>
      <div className="expStage">
        <div className="expFrame">
          {CROSSES.map(([x, y]) => <span key={`${x},${y}`} className="cross" style={{ left: x, top: y }} />)}
          <div className="mono corner abs" style={{ left: 80 }}>No. 02 / Experience</div>
          <div className="mono corner abs" style={{ left: 1180, top: 842 }}>Chart of 2022 to now</div>
          <div className="expHead abs"><div className="lead">Experience</div><h2 className="huge">CHARTED</h2></div>
          <Chart />
          <canvas ref={canvas} className="starCanvas abs" aria-hidden="true" />
          <Key />
        </div>
      </div>
    </section>
  );
}
