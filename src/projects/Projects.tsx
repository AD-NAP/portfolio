// No. 03 / Projects (concept 03b): three project maps, each a sheet folded in three, side by side on the table.
// A cover is a button: its sheet moves to the middle and unfolds, and the other two collect in a pile on the
// right, still clickable. One open at a time. The map inside continues from sheet to sheet (an easter egg: the
// edges line up). React renders the sheets once and holds which one is open; the moving is an imperative
// island (sheets.ts) that plays the clicks in order and tells React when the open sheet changes.
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { EDGES, PROJECTS, type DiagramPart, type Project } from "./data";
import { CARTOUCHE, mapBox, mapPanel, wear } from "./map";
import { initRow, type Row } from "./sheets";
import "./projects.css";

/** Sheet numbers as printed: 01, 02, 03. */
const no = (k: number) => `0${k + 1}`;
/** Gap between two staggered unfolds when they all go at once, in ms. */

/** The rubbed-corner gradient the wear uses. It lives inside the section so its colour follows the section's theme. */
function Defs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <radialGradient id="projRub"><stop offset="0" style={{ stopColor: "var(--corner)" }} /><stop offset="1" style={{ stopColor: "var(--corner)", stopOpacity: 0 }} /></radialGradient>
      </defs>
    </svg>
  );
}

/** A "How it works" diagram: boxes, lines, dimensions and notes, in 278 x 300 units. */
function Diagram({ parts }: { parts: DiagramPart[] }) {
  return (
    <svg className="dg w gdg" viewBox="0 0 278 300" style={{ position: "absolute", left: 120, top: 54 }}>
      {parts.map((p, i) => {
        if ("box" in p) {
          const [x, y, w, h] = p.box;
          return <g key={i}><rect className={`bx ${p.dash ? "dash" : ""}`} x={x} y={y} width={w} height={h} /><text x={x + w / 2} y={y + h / 2 + 3.5} textAnchor="middle">{p.text}</text></g>;
        }
        if ("line" in p) return <path key={i} className={p.cls ?? "ln"} d={p.line} />;
        if ("dim" in p) {
          const [x1, x2, y] = p.dim;
          return <g key={i} className="dim"><path d={`M${x1} ${y}H${x2}M${x1} ${y - 5}v10M${x2} ${y - 5}v10`} /><text className="tm" x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">{p.text}</text></g>;
        }
        return <text key={i} className="tm" x={p.note[0]} y={p.note[1]}>{p.text}</text>;
      })}
    </svg>
  );
}

/** One panel's face: its window onto the map, the paper tone, the wear, what is printed on it, the join labels,
 *  and the shading the island sets. Then its back. */
function Face({ k, i, inert, children }: { k: number; i: number; inert?: boolean; children: ReactNode }) {
  return (
    <>
      <div className="gf" inert={inert} data-cover={i === 0 ? "" : undefined}>
        <svg className="gmap E" viewBox={mapBox(k, i)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: mapPanel(k, i) }} />
        <b className="gtone" />
        <svg className="gwear wear" viewBox="0 0 320 600" aria-hidden="true" dangerouslySetInnerHTML={{ __html: wear(k * 3 + i + 90, i === 0 ? "l" : i === 2 ? "r" : "") }} />
        {children}
        {EDGES[k].filter((e) => e.panel === i).map((e) => <span key={e.text} className="gedge" style={e.at}>{e.text}</span>)}
        <b className="gsh2" />
      </div>
      <div className="gf gb"><b className="gsh2" /></div>
    </>
  );
}

type SheetProps = { k: number; p: Project; open: boolean; onToggle: (k: number) => void; toggleRef: (el: HTMLButtonElement | null) => void };

/** One folded sheet: the cover (panel I) and panels II and III folded behind it, each hinged on the one before. */
function Sheet({ k, p, open, onToggle, toggleRef }: SheetProps) {
  return (
    // sheets 02 and 03 drop onto the table once the Experience fold has landed on sheet 01 (dl, in turn by --i)
    <div className={`gi${k ? " dl" : ""}${open ? " on" : ""}`} id={`projSheet${k}`} style={{ "--i": k - 1 } as CSSProperties}>
      <div className="gs E">
        <b className="gsh" />
        <div className="glift"><div className="gsheet">
          <div className="gpn">
            <Face k={k} i={0}>
              <div className="gcov" style={{ left: 0, top: 0, width: 320, height: 600 }}>
                <svg className="gmap" viewBox="0 0 320 600" style={{ height: 600 }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: CARTOUCHE }} />
                <div className="gcart"><span className="m">Sheet {no(k)} of 03</span><i>{p.name}</i><span className="m">Projects series</span></div>
                <p className="gsum w">{p.line}</p>
                <div className="gcells m w"><div>Stack<br /><span>{p.stack}</span></div><div>{p.cell[0]}<br /><span>{p.cell[1]}</span></div></div>
                <div className="gprob w"><div className="m lab">I. The problem</div><p className="q">{p.problem}</p></div>
                <button ref={toggleRef} className="gtg" type="button" aria-expanded={open} aria-controls={`projSheet${k}`}
                  aria-label={`${open ? "Fold back" : "Unfold"} map ${no(k)}, ${p.name}`} onClick={() => onToggle(k)}>
                  <span>{open ? "Fold back ×" : "Unfold this map ↗"}</span>
                </button>
              </div>
            </Face>
            <div className="gpn">
              <Face k={k} i={1} inert={!open}>
                <div className="m lab w" style={{ left: 120, top: 26 }}>II. How it works</div>
                <Diagram parts={p.diagram} />
                <p className="cap w" style={{ left: 120, right: 10, top: 268 }}>{p.how}</p>
              </Face>
              <div className="gpn">
                <Face k={k} i={2} inert={!open}>
                  <div className="m lab w" style={{ left: 26, top: 26 }}>III. The result</div>
                  <div style={{ left: 26, right: 26, top: 52 }}>
                    <div className="fact w">{p.fact.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{l}</Fragment>)}</div>
                    {p.sub.map((s) => <p key={s} className="sub w">{s}</p>)}
                  </div>
                  {/* bottom right: where it lives (GitHub), then on to the next map (the last one goes back to the first) */}
                  <div className="gact w">
                    {p.link.href ? <a className="go m" href={p.link.href} target="_blank" rel="noopener noreferrer">{p.link.label}</a> : <span className="go m soon">{p.link.label}</span>}
                    <button className="gnext m" type="button" onClick={() => onToggle((k + 1) % PROJECTS.length)}>
                      {k < PROJECTS.length - 1 ? `Next map: ${no(k + 1)} →` : "Back to map 01 ↺"}
                    </button>
                  </div>
                </Face>
              </div>
            </div>
          </div>
        </div></div>
      </div>
    </div>
  );
}

/** The four corner marks, 40 units in from the frame's edges (the frame stretches with the screen). */
const CROSSES: CSSProperties[] = [{ left: 40, top: 40 }, { right: 29, top: 40 }, { left: 40, bottom: 29 }, { right: 29, bottom: 29 }]; // right and bottom: the mark is 22 wide, pulled 11 up and left

/** `sectionRef` gets the section element, for the fold that lands on sheet 01's cover (src/experience/fold.ts). */
export function Projects({ sectionRef }: { sectionRef?: (el: HTMLElement | null) => void }) {
  const section = useRef<HTMLElement | null>(null);
  const setSection = useCallback((el: HTMLElement | null) => { section.current = el; sectionRef?.(el); }, [sectionRef]);
  const row = useRef<Row | null>(null);
  const toggles = useRef<(HTMLButtonElement | null)[]>([]);
  // the open sheet (-1: none), as the island reports it; a ref mirrors it for the key and pointer handlers
  const [open, setOpen] = useState(-1);
  const openRef = useRef(open);

  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const r = initRow(sec, (k) => { openRef.current = k; setOpen(k); });
    row.current = r;
    // the Experience fold: scrolled back into, everything folds at once (an open sheet where it is); going up, the open
    // sheet folds where it is first (park); back on the chart, it goes home; landed on again, it folds into its slot
    const onFoldBack = () => r.reset(), onPark = () => r.park(), onHome = () => r.home(), onLand = () => r.land();
    // only while Projects is on screen
    const shown = () => { const b = sec.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
    // Esc folds the open sheet and puts focus back on its cover
    const onKey = (e: KeyboardEvent) => {
      const k = openRef.current;
      if (e.key !== "Escape" || k < 0 || !shown()) return;
      r.toggle(k);
      toggles.current[k]?.focus({ preventScroll: true });
    };
    // a click outside the open sheet folds it back (a click on another cover switches, through its own button)
    const onDown = (e: PointerEvent) => {
      const k = openRef.current, el = e.target as Element;
      if (k < 0 || !shown() || el.closest?.(".gi.on") || el.closest?.(".gtg")) return;
      r.toggle(k);
    };
    sec.addEventListener("foldback", onFoldBack);
    sec.addEventListener("foldpark", onPark);
    sec.addEventListener("foldhome", onHome);
    sec.addEventListener("foldland", onLand);
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onDown);
    return () => {
      sec.removeEventListener("foldback", onFoldBack);
      sec.removeEventListener("foldpark", onPark);
      sec.removeEventListener("foldhome", onHome);
      sec.removeEventListener("foldland", onLand);
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onDown);
      r.dispose(); row.current = null;
    };
  }, []);
  const toggle = useCallback((k: number) => row.current?.toggle(k), []);

  return (
    <section ref={setSection} className="projSec" id="projects">
      <Defs />
      <div className="projStage"><div className="projFrame">
        {CROSSES.map((at, i) => <span key={i} className="cross" style={at} />)}
        <div className="mono projCorner">No. 03 / Projects</div>
        <div className="projHead"><div className="lead">Projects</div><h2 className="huge">FORETHOUGHT</h2></div>
        <p className="tag">Plan it, then build it.</p>
        <figure className="plate">
          <img src="img/thinker-laptop.webp" width={690} height={853} decoding="async"
            alt="A sticker of a Greek marble philosopher on an office chair, chin on hand, reading a laptop that rests on a column" />
        </figure>
        <p className="hint poem">Three maps, folded small,<br />each road planned before the walk.<br />Unfold, and explore.</p>
        <div className="gcol">
          {PROJECTS.map((p, k) => (
            <Sheet key={p.name} k={k} p={p} open={open === k} onToggle={toggle} toggleRef={(el) => { toggles.current[k] = el; }} />
          ))}
        </div>
      </div></div>
    </section>
  );
}
