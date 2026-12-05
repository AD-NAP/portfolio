import { StrictMode, useState } from "react";
import { DEFS } from "./legacy/defs";
import { ThemeToggle } from "./components/ThemeToggle";
import { Placeholders } from "./components/Placeholders";
import { InkFilters } from "./about/About";
import { Hero } from "./hero/Hero";
import { Experience } from "./experience/Experience";

export function App() {
  // The hero's sticky frame, which Experience takes over from. Passing the state setter as a ref
  // means React hands over the element as soon as it is on the page (and null when it goes).
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: DEFS }} />
      <InkFilters />
      {/* StrictMode mounts, unmounts and remounts its children in development, to prove their cleanup works. */}
      <StrictMode>
        <Hero frameRef={setFrame} />
        <div id="after" className="withExp">
          <Experience about={frame} />
          <Placeholders />
        </div>
      </StrictMode>
      <ThemeToggle />
    </>
  );
}
