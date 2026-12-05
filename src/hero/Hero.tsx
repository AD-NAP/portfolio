// The hero: a cut-paper skyline at sunset, the red sun with the name on a 3D ring, all sliced into
// nine slanted paper strips. Scrolling sets the sun; then the strips slide away and About, printed on
// their tails, lands as one sheet.
// Two strip layers share the same cuts: the sky behind the sun, the skyline in front of it, so the sun
// can set behind the buildings. React renders the markup once; fitting, the ring and the scroll are
// imperative islands started and stopped by effects.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { AboutSheet } from "../about/AboutSheet";
import { AboutCards, useIntro } from "../about/About";
import { ABOUT_SCROLL, CUTS, CUT_LINES, CUT_SLOPE, H, RING, SUNSET_SCROLL, W, clipOf, type Cut } from "./geometry";
import { SKY } from "./skyline.js";
import { fitHero } from "./fit";
import { startRing } from "./ring.js";
import { initHeroScroll, type HeroState } from "./scroll";
import { grainTile } from "./grain";
import type { Quality } from "../quality/quality";
import "./hero.css";

const fill: CSSProperties = { position: "absolute", inset: 0 };
const stripStyle = (c: Cut): CSSProperties => ({ transform: `translate(0,${c.dy.toFixed(1)}px) rotate(${c.rot.toFixed(2)}deg)` });

/** One strip: the slanted outline, offset and tilted a little like paper placed by hand. */
function Strip({ cut, children }: { cut: Cut; children: ReactNode }) {
  return (
    <div className="strip" style={stripStyle(cut)}>
      <div style={{ ...fill, clipPath: clipOf(cut) }}>{children}</div>
    </div>
  );
}

/** A strip's About tail: the same column one screen lower along the slant. When the strip slides up
 *  by one screen, the tail lands exactly in the strip's place, still with its offset. */
function Tail({ cut }: { cut: Cut }) {
  return (
    <div className="cream" data-dy={cut.dy} data-rot={cut.rot}
      style={{ transform: `translate(${-H * CUT_SLOPE}px,${H}px) translate(0,${cut.dy.toFixed(1)}px) rotate(${cut.rot.toFixed(2)}deg)` }}>
      <div style={{ ...fill, clipPath: clipOf(cut) }}><AboutSheet /></div>
    </div>
  );
}

/** The labels on the window's edges (fitHero scales them less than the scene). */
function Pins({ pinsRef }: { pinsRef: Ref<HTMLDivElement> }) {
  return (
    <div ref={pinsRef} className="pinLayer punch">
      <div className="t pin tag" style={{ left: 80, top: 70, padding: "6px 14px", fontWeight: 800, letterSpacing: ".2em", fontSize: 15 }}>PORTFOLIO</div>
      <div className="hair pin" style={{ left: 80, top: 120, width: 1, height: 240 }} />
      <div className="t label pin" style={{ left: 96, top: 130, lineHeight: 2 }}>Developer<br />Singapore<br />2026</div>
      <div className="t label pin" style={{ right: 70, top: "50%", transform: "translateY(-50%)", writingMode: "vertical-rl", letterSpacing: ".5em" }}>Cut by hand</div>
      <div className="hair pin" style={{ right: 80, bottom: 70, width: 260, height: 1 }} />
      <div className="t label pin" style={{ right: 80, bottom: 40 }}>Scroll</div>
    </div>
  );
}

/** `frameRef` receives the sticky frame, which Experience takes over from. `quality` is the dial's
 *  level (quality.ts), and `onSlow` turns it down when the ring's frames are too slow. */
export function Hero({ frameRef, quality, onSlow }: { frameRef: Ref<HTMLDivElement>; quality: Quality; onSlow: () => void }) {
  const frame = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const hero12 = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLCanvasElement>(null);
  // Shared between the scroll (which writes it) and the ring (which reads it every frame). A ref, not
  // state: it changes on every scroll event and nothing React renders depends on it.
  const state = useRef<HeroState>({ p: 0, splits: [], quality });
  // Two moments from the scroll that do change what is rendered. The scroll reports them on every
  // event, but they only flip a few times, and React skips the render when the value is unchanged.
  const [landed, setLanded] = useState(false);
  const [figureShown, setFigureShown] = useState(false);
  const [past, setPast] = useState(false); // scrolled on past About's landing: its planet pauses
  const intro = useIntro(landed);
  // the ring reads the quality level from the shared box, so the box is kept in step with the prop
  useEffect(() => { state.current.quality = quality; }, [quality]);
  // on low, the grain filter is swapped for a picture of it, made once (grain.ts)
  const [tile, setTile] = useState<string | null>(null);
  useEffect(() => {
    if (quality !== 0) { setTile(null); return; }
    let live = true;
    grainTile().then((url) => live && setTile(url), () => {}); // if it fails, the filter stays
    return () => { live = false; };
  }, [quality]);

  // fit first, before paint: the ring sizes its canvas from the scale, and Experience measures the cut lines
  useLayoutEffect(() => fitHero(frame.current!, hero.current!, pins.current!), []);
  useEffect(() => initHeroScroll(hero12.current!, pins.current!, state.current, { onLand: setLanded, onFigure: setFigureShown, onPast: setPast }), []);
  useEffect(() => startRing(ring.current!, { cuts: CUTS, state: state.current, onSlow }), []);

  // the frame is needed here and by App (for Experience), so both refs get it
  const setFrame = (el: HTMLDivElement | null) => {
    frame.current = el;
    if (typeof frameRef === "function") frameRef(el); else if (frameRef) frameRef.current = el;
  };

  return (
    <main className="gallery" id="gallery" style={{ height: `calc(200vh + ${SUNSET_SCROLL + ABOUT_SCROLL}px)` }}>
      <section>
        <div ref={setFrame} className="frame">
          <div ref={hero} className="hero">
            <div ref={hero12} className="punch hero12" style={fill} data-quality={quality}>
              <div className="heroBase" style={{ ...fill, background: "var(--base)" }} />
              <div className="sunHaze" style={{ position: "absolute", left: RING.cx - 450, top: RING.cy - 450, width: 900, height: 900, borderRadius: "50%",
                background: "radial-gradient(circle,rgba(255,59,42,.32),rgba(255,59,42,0) 65%)" }} />
              {CUTS.map((c) => (
                <div key={c.order} className="split" data-dir={c.dir} data-order={c.order}>
                  <Strip cut={c}><div className="scene12" /></Strip>
                </div>
              ))}
              <canvas ref={ring} className="ringCanvas" style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />
              {CUTS.map((c) => (
                <div key={c.order} className="split" data-dir={c.dir} data-order={c.order}>
                  <Strip cut={c}>
                    <div className="scene12 front">
                      <svg viewBox={`0 0 ${W} ${H}`} style={fill} dangerouslySetInnerHTML={{ __html: SKY }} />
                    </div>
                  </Strip>
                  <Tail cut={c} />
                </div>
              ))}
              <div ref={intro.sheet} className="wholeSheet">
                <AboutSheet full />
                <svg viewBox={`0 0 ${W} ${H}`} className="cutLines">{CUT_LINES.map((l) => <line key={l.x2} {...l} />)}</svg>
              </div>
              <div ref={intro.cards} className="aboutCards"><AboutCards figureShown={figureShown} paused={past} /></div>
              {tile
                ? <div className="grainTile" style={{ ...fill, backgroundImage: `url(${tile})` }} />
                : <svg viewBox={`0 0 ${W} ${H}`} style={{ ...fill, pointerEvents: "none" }}><rect width={W} height={H} filter="url(#grain)" /></svg>}
            </div>
          </div>
          <Pins pinsRef={pins} />
        </div>
      </section>
    </main>
  );
}
