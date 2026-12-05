import { StrictMode, useEffect, useState } from "react";
import { DEFS } from "./legacy/defs";
import { ThemeToggle } from "./components/ThemeToggle";
import { Experience } from "./experience/Experience";
import { startPrototype } from "./legacy/prototype.js";

let started = false; // the legacy script can only run once per page (it has no cleanup yet)

export function App() {
  // About's frame, built by the legacy hero. Experience needs it for the hand-over, so it waits
  // (as null) until the legacy script has run, then gets it as a prop.
  const [about, setAbout] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (started) return;
    started = true;
    setAbout(startPrototype());
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: DEFS }} />
      <main className="gallery" id="gallery" />
      <div id="after" className="withExp">
        {/* StrictMode mounts, unmounts and remounts Experience in development, to prove its cleanup works.
            It wraps only the pieces that have real cleanup; the legacy script has none yet. */}
        <StrictMode>
          <Experience about={about} />
        </StrictMode>
        <div id="placeholders" />
      </div>
      <ThemeToggle />
    </>
  );
}
