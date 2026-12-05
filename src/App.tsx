import { StrictMode, useEffect, useState } from "react";
import { DEFS } from "./legacy/defs";
import { ThemeToggle } from "./components/ThemeToggle";
import { About, type AboutSlots } from "./about/About";
import { Experience } from "./experience/Experience";
import { startPrototype } from "./legacy/prototype.js";

let started = false; // the legacy hero can only run once per page (it has no cleanup yet)

export function App() {
  // What the legacy hero hands over once it has built itself: About's frame (Experience takes over
  // from it) and the empty slots About fills. Both are null until then.
  const [hero, setHero] = useState<{ frame: HTMLElement; slots: AboutSlots } | null>(null);
  // Two moments from the hero's scroll. They are state because they change what is shown, but they
  // flip only a few times: the scroll calls the setters on every frame, and React skips the render
  // whenever the value is the same as before.
  const [landed, setLanded] = useState(false);
  const [figureShown, setFigureShown] = useState(false);

  useEffect(() => {
    if (started) return;
    started = true;
    setHero(startPrototype({ onLand: setLanded, onFigure: setFigureShown }));
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: DEFS }} />
      <main className="gallery" id="gallery" />
      {/* StrictMode mounts, unmounts and remounts its children in development, to prove their cleanup
          works. It wraps only the pieces that have real cleanup; the legacy hero has none yet. */}
      <StrictMode>
        {hero && <About slots={hero.slots} landed={landed} figureShown={figureShown} />}
      </StrictMode>
      <div id="after" className="withExp">
        <StrictMode>
          <Experience about={hero?.frame ?? null} />
        </StrictMode>
        <div id="placeholders" />
      </div>
      <ThemeToggle />
    </>
  );
}
