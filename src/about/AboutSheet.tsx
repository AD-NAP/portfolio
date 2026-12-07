// The About sheet: everything printed on the paper. The hero cuts the page into nine strips, and each
// strip's tail carries a copy of the sheet; when they land, one whole sheet takes their place. So the
// sheet is printed ten times: nine bare copies (paper, slabs, crosses, the tear) and one full copy
// with the words, the note, the stack, the plates and the barcode.
import { useId } from "react";
import { TEAR } from "./tear";

/** The torn hole with the night sky behind it. Every copy needs its own ids for its clip, gradients
 *  and filter (ids must be unique on the page), so they come from useId. */
function Tear() {
  const p = useId().replace(/[^a-zA-Z0-9_-]/g, "") + "_";
  const url = (name: string) => `url(#${p}${name})`;
  return (
    <svg className="tear" viewBox="0 0 520 400">
      <defs>
        <clipPath id={`${p}hole`}><path d={TEAR.hole} /></clipPath>
        <linearGradient id={`${p}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0f1a" /><stop offset="1" stopColor="#1c1f30" /></linearGradient>
        <filter id={`${p}lift`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="3" dy="8" stdDeviation="6" floodOpacity=".35" /></filter>
        <linearGradient id={`${p}curl`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--curl0)" }} /><stop offset=".55" style={{ stopColor: "var(--curl1)" }} /><stop offset="1" style={{ stopColor: "var(--curl2)" }} />
        </linearGradient>
      </defs>
      <g clipPath={url("hole")}>
        <rect width="520" height="400" fill={url("sky")} />
        {TEAR.stars.map((s, i) => <circle key={i} {...s} fill="#f1ece4" />)}
        {TEAR.city.map((c, i) => <rect key={i} {...c} />)}
      </g>
      <path d={TEAR.hole} fill="none" style={{ stroke: "var(--tearEdge)" }} strokeWidth="5" strokeLinejoin="round" />
      <path d={TEAR.hole} fill="none" style={{ stroke: "var(--tearEdge2)" }} strokeWidth="1.2" transform="translate(1.5 2)" />
      {TEAR.flaps.map(([a, b, c1, c2]) => <path key={a} d={`M${a} C ${c1} ${c2} ${b} Z`} fill={url("curl")} filter={url("lift")} />)}
    </svg>
  );
}

/** A barcode that spells `text` in its bars: each character's 8 bits, every third bar a little wider. */
function Barcode({ text, w = 150, h = 26 }: { text: string; w?: number; h?: number }) {
  const bars = [1, 0, 1];
  for (const c of text) for (let b = 7; b >= 0; b--) bars.push((c.charCodeAt(0) >> b) & 1 ? 1 : 0, 0);
  bars.push(1, 0, 1);
  const unit = w / bars.length;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="currentColor" style={{ position: "static" }}>
      {bars.map((on, i) => on ? <rect key={i} x={(i * unit).toFixed(2)} width={(unit * (i % 3 ? 1 : 1.6)).toFixed(2)} height={h} /> : null)}
    </svg>
  );
}

/** A huge word with its lead-in above it, and the ink stencil copy that wipes over it. */
function Word({ n, lead, word, paint }: { n: 1 | 2; lead: string; word: string; paint: "eyes" | "bolt" }) {
  return (
    <div className={`word w${n}`}>
      <div className="lead reveal">{lead}</div>
      <div className="hw">
        <div className={`huge ${paint} reveal`}>{word}</div>
        <div className="huge knock" aria-hidden="true">{word}</div>
      </div>
    </div>
  );
}

const STACK = ["Python", "TypeScript", "AWS", "Svelte", "GraphQL"];

/** What only the whole sheet prints. Each `.reveal` piece starts hidden and the intro brings it in. */
function Words() {
  return (
    <>
      <Word n={1} lead="From" word="VISION" paint="eyes" />
      <Word n={2} lead="To" word="RESULTS" paint="bolt" />
      <div className="mono corner reveal" style={{ left: 80 }}>No. 01 / About</div>
      <div className="mono corner reveal" style={{ left: 1080 }}>SG / 2026</div>
      <div className="aboutNote reveal"><h2>About me</h2>Shafik Adam.<br />Software engineer<br />at Azbil, Singapore.<br />I build cloud backends<br />and AI tools.</div>
      {/* Claude's roast: the sticker's bubble is left blank and the quote is set in real text over it */}
      <figure className="roast reveal">
        <img src="img/claude-roast.webp" width={720} height={679} decoding="async" alt="Claude Code's pixel mascot, coffee in hand, roasting me" />
        <blockquote>You have a vault with a manager agent, spaced-repetition quizzes and a daily job digest, and the one paragraph you can&apos;t decide on is the one about yourself.</blockquote>
      </figure>
      <div className="stack"><b className="reveal">Stack</b>{STACK.map((t) => <span key={t} className="reveal">{t}</span>)}</div>
      <div className="plates">
        <span className="sunStamp reveal" /><b className="reveal">Plates</b>
        <p className="reveal"><i>I.</i> The eye: see the problem first.</p>
        <p className="reveal"><i>II.</i> The bolt: then ship it, fast.</p>
        <p className="reveal"><i>III.</i> The climb: and keep getting back up.</p>
      </div>
      <div className="year reveal">XXVII.XII.XCVIII</div>
      <div className="bc reveal"><Barcode text="ABOUT-01" /></div>
    </>
  );
}

export function AboutSheet({ full = false }: { full?: boolean }) {
  return (
    <div className="sheet12">
      <div className="sheetContent">
        <div className="slab" style={{ left: 380, top: 60, width: 130, height: 340 }} />
        <div className="slab" style={{ left: 1260, top: 330, width: 100, height: 420 }} />
        <span className="cross" style={{ left: 40, top: 40 }} />
        <span className="cross" style={{ left: 40, top: 860 }} /><span className="cross" style={{ left: 1400, top: 860 }} />
        <Tear />
        {full && <Words />}
      </div>
    </div>
  );
}
