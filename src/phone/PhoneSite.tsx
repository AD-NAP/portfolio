// The phone page: the same five sections as the desktop, recomposed for a narrow screen and scrolled freely
// (no steps, pins or hand-overs). Each scene plays once as it arrives (useArrive). Content comes from the same
// data as the desktop, so the two never drift apart.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SKY } from "../hero/skyline.js";
import { NOTE, STACK } from "../about/AboutSheet";
import { MESSAGE, PS_FROM, RED } from "../contact/Contact";
import { POSTMARK, STAMP } from "../contact/scene";
import { LINKS, linkProps } from "../content/links";
import { PROJECTS, type DiagramPart } from "../projects/data";
import { ThemeToggle } from "../components/ThemeToggle";
import { useArrive } from "./usePhone";
import { Chart } from "./Chart";
import { startPhoneRing } from "./ring";
import "./phone.css";

/** A delay for the arrival animations, in ms, as the --d variable. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** No. 00: the sun with the name on it sets behind the skyline as the page scrolls. */
function Hero() {
  const sun = useRef<HTMLDivElement>(null), ring = useRef<HTMLCanvasElement>(null);
  useEffect(() => startPhoneRing(ring.current!), []);
  useEffect(() => {
    const el = sun.current!;
    let raf = 0;
    const set = () => { raf = 0; el.style.setProperty("--p", Math.min(1, scrollY / (innerHeight * 0.7)).toFixed(3)); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(set); };
    set();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <header className="pzHero">
      <div className="pzTag">PORTFOLIO</div>
      <div className="pzMono pzMeta">Software engineer<br />Singapore<br />2026</div>
      <div className="pzSun" ref={sun}><canvas className="pzRing" ref={ring} aria-hidden="true" /><h1 className="pzName">Shafik Adam</h1></div>
      <svg className="pzSky" viewBox="360 560 720 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SKY }} />
      <div className="pzMono pzHint" aria-hidden="true">↓ Scroll</div>
    </header>
  );
}

/** No. 01: FROM VISION TO RESULTS with the person climbing out between them, then the column reads in. */
function About() {
  const root = useArrive<HTMLElement>();
  const [roast, setRoast] = useState(false);
  let t = 150; // the column has its own arrival, so it starts as soon as it is on screen
  const next = (ms: number) => { const s = t; t += ms; return d(s); };
  return (
    <section className="pzSec pzAbout" aria-labelledby="pzAboutH" ref={root}>
      <div className="pzMono pzPin">No. 01 / About</div>
      <div className="pzMid pzA">
        <div className="pzLead" style={d(0)}>From</div>
        <div className="pzBig pzWord pzEyes" style={d(100)}>VISION</div>
        <div className="pzHole" style={d(500)} />
        <div className="pzFig" style={d(700)}><img src="img/panda.webp" alt="Me, in a suit and a panda head, climbing out of the page" decoding="async" /></div>
        <div className="pzLead pzTo" style={d(300)}>To</div>
        <div className="pzBig pzWord pzRed pzBolt" style={d(400)}>RESULTS</div>
      </div>
      <div className="pzCol pzA">
        <h2 className="pzLbl pzIn" id="pzAboutH" style={next(250)}><i>01</i>About me</h2>
        <p className="pzNote">{NOTE.map((l) => <span key={l} className="pzTyped" style={{ ...next(l.length * 22 + 40), "--n": l.length } as CSSProperties}>{l}</span>)}</p>
        <h3 className="pzLbl pzIn" style={next(250)}><i>02</i>Stack</h3>
        <p className="pzStack">{STACK.map((s) => <span key={s} className="pzIn" style={next(90)}>{s}</span>)}</p>
        <h3 className="pzLbl pzIn" style={next(250)}><i>03</i>Get in touch</h3>
        <nav className="pzLinks" aria-label="Contact">{LINKS.map((l) => <a key={l.label} className="pzIn" style={next(110)} {...linkProps(l)}>{l.label}{l.external ? " ↗" : ""}</a>)}</nav>
        <button type="button" className="pzClaude pzIn" style={next(0)} aria-expanded={roast} aria-controls="pzRoast" onClick={() => setRoast((v) => !v)}>
          What Claude thinks of me <span aria-hidden="true">{roast ? "↑" : "↓"}</span>
        </button>
        <div className={roast ? "pzRoastBox open" : "pzRoastBox"}>
          <figure id="pzRoast" className="pzRoast" inert={!roast}>
            <img src="img/claude-roast.webp" width={720} height={679} decoding="async" alt="Claude Code's pixel mascot, coffee in hand, roasting me" />
            <blockquote>You have a vault with a manager agent, spaced-repetition quizzes and a daily job digest, and the one paragraph you can&apos;t decide on is the one about yourself.</blockquote>
          </figure>
        </div>
      </div>
    </section>
  );
}

/** No. 02: the star chart, turned upright: Now at the top, the first role at the bottom. */
function Experience() {
  const root = useArrive<HTMLElement>();
  return (
    <section className="pzSec pzExp" aria-labelledby="pzExpH" ref={root}>
      <div className="pzMono pzPin">No. 02 / Experience</div>
      <div className="pzHead pzA"><div className="pzLead">Experience</div><h2 className="pzBig" id="pzExpH">CHARTED</h2></div>
      <Chart />
    </section>
  );
}

/** A "How it works" diagram, the same parts as the desktop maps (278 x 300 units). */
function Diagram({ parts }: { parts: DiagramPart[] }) {
  return (
    <svg className="pzDg" viewBox="0 -12 278 312" aria-hidden="true">
      {parts.map((p, i) => {
        if ("box" in p) {
          const [x, y, w, h] = p.box;
          return <g key={i}><rect className={p.dash ? "bx dash" : "bx"} x={x} y={y} width={w} height={h} /><text x={x + w / 2} y={y + h / 2 + 3.5} textAnchor="middle">{p.text}</text></g>;
        }
        if ("line" in p) return <path key={i} className={p.cls ?? "ln"} d={p.line} />;
        if ("dim" in p) {
          const [x1, x2, y] = p.dim;
          return <g key={i} className="dim"><path d={`M${x1} ${y}H${x2}M${x1} ${y - 5}v10M${x2} ${y - 5}v10`} /><text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">{p.text}</text></g>;
        }
        return <text key={i} className="note" x={p.note[0]} y={p.note[1]}>{p.text}</text>;
      })}
    </svg>
  );
}

/** No. 03: the three maps stacked; tapping a cover unfolds its sheet in place, downward. One open at a time. */
function Projects() {
  const root = useArrive<HTMLElement>();
  const [open, setOpen] = useState(-1);
  const sheets = useRef<(HTMLElement | null)[]>([]);
  const toggle = (k: number) => {
    const prev = open, map = sheets.current[k];
    setOpen(prev === k ? -1 : k);
    if (!map) return;
    // Bring the cover to the top of the screen: when opening, and when folding up from the sheet's foot (the cover
    // is then above the screen). A sheet folding away above it is still open now, so take its height off the target.
    const top = map.getBoundingClientRect().top;
    if (prev === k && top >= 0) return;
    let y = top + scrollY - 16;
    if (prev !== -1 && prev < k) y -= sheets.current[prev]?.querySelector(".pzSheet")?.getBoundingClientRect().height ?? 0;
    scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section className="pzSec pzProj" id="projects" aria-labelledby="pzProjH" ref={root}>
      <div className="pzMono pzPin">No. 03 / Projects</div>
      <div className="pzHead pzA"><div className="pzLead">Projects</div><h2 className="pzBig pzLong" id="pzProjH">FORETHOUGHT</h2></div>
      {PROJECTS.map((p, k) => (
        <article key={p.name} className={`pzMap pzA${open === k ? " open" : ""}`} style={d(k * 120)} ref={(el) => { sheets.current[k] = el; }}>
          <button type="button" className="pzCover" aria-expanded={open === k} aria-controls={`pzSheet${k}`} onClick={() => toggle(k)}>
            <span className="pzMono">Sheet 0{k + 1} of 03</span>
            <span className="pzMapName">{p.name}</span>
            <span className="pzMapLine">{p.line}</span>
            <span className="pzCells">
              <span><span className="pzMono">Stack</span><span className="pzMono pzInk">{p.stack}</span></span>
              <span><span className="pzMono">{p.cell[0]}</span><span className="pzMono pzInk">{p.cell[1]}</span></span>
            </span>
            <span className="pzUnfold">{open === k ? "Fold up ↑" : "Unfold ↓"}</span>
          </button>
          <div className="pzSheet" id={`pzSheet${k}`} inert={open !== k}>
            <div className="pzSheetIn">
              <div className="pzPanel"><h3 className="pzLbl">The problem</h3><p className="pzSerif">{p.problem}</p></div>
              <div className="pzPanel"><h3 className="pzLbl">How it works</h3><Diagram parts={p.diagram} /><p className="pzSerif pzSmall">{p.how}</p></div>
              <div className="pzPanel">
                <h3 className="pzLbl">Result</h3>
                <p className="pzFact">{p.fact.map((f) => <span key={f}>{f}</span>)}</p>
                <p className="pzSerif pzSmall">{p.sub[0]}</p><p className="pzSerif pzSmall pzMute">{p.sub[1]}</p>
                <div className="pzFoot2">
                  {p.link.href ? <a className="pzBtn" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a> : <span className="pzBtn pzOff">{p.link.label}</span>}
                  <button type="button" className="pzBtn" onClick={() => toggle(k)}>Fold up ↑</button>
                </div>
              </div>
            </div>
          </div>
        </article>
      ))}
      <div className="pzAsideRow">
        <p className="pzAside">Three maps, folded small: each road planned before the walk.</p>
        <img className="pzThinker" src="img/thinker-laptop.webp" alt="" decoding="async" />
      </div>
    </section>
  );
}

const inked = (line: string) => line.split(RED).map((w, i) => (i % 2 ? <em key={i}>{w}</em> : w));

/** No. 04: the postcard, stood upright, on the sea at dawn. */
function Contact() {
  const root = useArrive<HTMLElement>();
  return (
    <section className="pzSec pzContact" aria-labelledby="pzContactH" ref={root}>
      <div className="pzMono pzPin">No. 04 / Contact</div>
      <div className="pzHead pzA"><div className="pzLead">Contact</div><h2 className="pzBig pzLong" id="pzContactH">POSTMARKED</h2></div>
      <div className="pzDawn" aria-hidden="true" />
      <div className="pzCard pzA">
        <div className="pzMono">Sheet 04 of 04 · Postcard</div>
        <svg className="pzStamp" viewBox="0 0 92 112" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAMP }} />
        <svg className="pzPost" viewBox="0 0 150 80" aria-hidden="true" dangerouslySetInnerHTML={{ __html: POSTMARK }} />
        <p className="pzMsg">{MESSAGE.map((l, i) => <span key={l} className={i >= PS_FROM ? "ps" : ""} style={d(300 + i * 260)}>{inked(l)}</span>)}</p>
        <nav className="pzAddr" aria-label="Contact links">
          <div className="pzMono">To</div>
          {LINKS.map((l, i) => <a key={l.label} style={d(1700 + i * 150)} {...linkProps(l)}>{l.label}<span aria-hidden="true">↗</span></a>)}
        </nav>
        <div className="pzMono pzSign">Shafik Adam, Singapore, 2026</div>
      </div>
      <footer className="pzMono pzFoot">© 2026 Shafik Adam · Singapore</footer>
    </section>
  );
}

export default function PhoneSite() {
  return (
    <div className="pz">
      <a className="skip" href="#projects">Skip to projects</a>
      <ThemeToggle />
      <Hero />
      <main>
        <About />
        <Experience />
        <Projects />
        <Contact />
      </main>
    </div>
  );
}
