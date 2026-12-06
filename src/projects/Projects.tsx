// No. 03 / Projects: three project maps, each a sheet folded in three, in one column. A cover is a button that
// unfolds its sheet rightward in place, one at a time. The map inside continues from sheet to sheet (an easter egg: the edges line up).
// React renders the sheets once and owns which one is open. The unfolding is an
// imperative island (sheets.ts) that follows that state on its own clock.
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { EDGES, PROJECTS, type DiagramPart, type Project } from "./data";
import { CARTOUCHE, mapBox, mapPanel, wear } from "./map";
import { fitProjects, initSheets, type Sheets } from "./sheets";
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
  // sheet 03's cover sits lower, under the gulf
  const off = k === 2 ? 150 : 0;
  return (
    <div className={`gi${open ? " on" : ""}`} id={`projSheet${k}`}>
      <div className="gs E" style={{ transform: "scale(1.2)" }}>
        <b className="gsh" />
        <div className="glift"><div className="gsheet">
          <div className="gpn">
            <Face k={k} i={0}>
              <div className="gcov" style={{ left: 0, top: off, width: 320, height: 600 - off }}>
                <svg className="gmap" viewBox={`0 0 320 ${600 - off}`} style={{ height: 600 - off }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: CARTOUCHE }} />
                <div className="gcart"><span className="m">Sheet {no(k)} of 03</span><i>{p.name}</i><span className="m">Projects series</span></div>
                <p className="gsum w">{p.line}</p>
                <div className="gcells m w"><div>Stack<br /><span>{p.stack}</span></div><div>{p.cell[0]}<br /><span>{p.cell[1]}</span></div></div>
                <div className="gprob w"><div className="m lab">I. The problem</div><p className="q">{p.problem}</p></div>
                <button ref={toggleRef} className="gtg" type="button" aria-expanded={open} aria-controls={`projSheet${k}`}
                  aria-label={`${open ? "Fold back" : "Unfold"} sheet ${no(k)}, ${p.name}`} onClick={() => onToggle(k)}>
                  <span>{open ? "Fold back ×" : "Unfold the sheet ↗"}</span>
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
                  {p.link.href ? <a className="go m w" href={p.link.href}>{p.link.label}</a> : <span className="go m w">{p.link.label}</span>}
                </Face>
              </div>
            </div>
          </div>
        </div></div>
      </div>
    </div>
  );
}

/** `sectionRef` gets the section element, for the fold that lands on sheet 01's cover (src/experience/fold.ts). */
export function Projects({ sectionRef }: { sectionRef?: (el: HTMLElement | null) => void }) {
  const section = useRef<HTMLElement | null>(null);
  const setSection = useCallback((el: HTMLElement | null) => { section.current = el; sectionRef?.(el); }, [sectionRef]);
  const frame = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const sheets = useRef<Sheets | null>(null);
  const toggles = useRef<(HTMLButtonElement | null)[]>([]);
  // the open sheet: one at a time, so opening one folds the other. (A list, so "none open" is just empty.)
  // A ref mirrors it for the key handler.
  const [order, setOrder] = useState<number[]>([]);
  const orderRef = useRef(order);

  const set = useCallback((k: number, on: boolean) => {
    const cur = orderRef.current;
    if (cur.includes(k) === on) return;
    const next = on ? [k] : cur.filter((x) => x !== k);
    orderRef.current = next;
    setOrder(next);
  }, []);
  const toggle = useCallback((k: number) => set(k, !orderRef.current.includes(k)), [set]);

  // the island: started once, told about every change of the open set
  useEffect(() => {
    if (!section.current || !frame.current || !column.current) return;
    const stopFit = fitProjects(section.current, frame.current);
    const s = initSheets(column.current);
    sheets.current = s;
    return () => { s.dispose(); sheets.current = null; stopFit(); };
  }, []);
  useEffect(() => { PROJECTS.forEach((_, k) => sheets.current?.set(k, order.includes(k))); }, [order]);

  // Esc folds the most recently opened sheet and puts focus back on its cover
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cur = orderRef.current;
      if (e.key !== "Escape" || !cur.length) return;
      const r = section.current?.getBoundingClientRect(); // only while Projects is on screen
      if (!r || r.bottom < 0 || r.top > innerHeight) return;
      const k = cur[cur.length - 1];
      set(k, false);
      toggles.current[k]?.focus();
    };
    // a click on the page outside the open sheet folds it back
    const onDown = (e: PointerEvent) => {
      const k = orderRef.current[0];
      if (k == null) return;
      const open = column.current?.children[k];
      if (open && !open.contains(e.target as Node)) set(k, false);
    };
    // the Experience fold, scrolled back into, folds the open sheet
    const onFoldBack = () => { const k = orderRef.current[0]; if (k != null) set(k, false); };
    const sec = section.current;
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onDown);
    sec?.addEventListener("foldback", onFoldBack);
    return () => { removeEventListener("keydown", onKey); removeEventListener("pointerdown", onDown); sec?.removeEventListener("foldback", onFoldBack); };
  }, [set]);


  return (
    <section ref={setSection} className="projSec" id="projects">
      <Defs />
      <div ref={frame} className="projFrame">
        <div className="mono projCorner">No. 03 / Projects</div>
        <div className="projHead">
          <div>
            <div className="lead">Projects</div>
            <h2 className="huge">FORETHOUGHT</h2>
            <p className="tag">Prometheus: forethought. Plan it, then build it.</p>
          </div>
          <div className="plate"><span>Prometheus, forethought. Figure to come.</span></div>
        </div>
        <div className="lookG">
          <div className="mono gbar">
            <span>Three projects, folded. Open one to read it. Esc folds it back.</span>
          </div>
          <div ref={column} className="gcol">
            {PROJECTS.map((p, k) => (
              <Sheet key={p.name} k={k} p={p} open={order.includes(k)} onToggle={toggle} toggleRef={(el) => { toggles.current[k] = el; }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
