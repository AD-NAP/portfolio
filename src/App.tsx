import { Suspense, lazy, useEffect, useState } from "react";
import { usePhone } from "./phone/usePhone";
import { fix } from "./perf/flags";
import { onPageSlow } from "./quality/pageWatch";
import { DEFS } from "./styles/defs";
import { ThemeToggle } from "./components/ThemeToggle";
import { Contact } from "./contact/Contact";
import { InkFilters } from "./about/About";
import { Hero } from "./hero/Hero";
import { Experience } from "./experience/Experience";
import { Projects } from "./projects/Projects";
import { useQuality } from "./quality/useQuality";

// The phone page is its own small tree, loaded only on phones.
const PhoneSite = lazy(() => import("./phone/PhoneSite"));

export function App() {
  const phone = usePhone();
  if (phone) return <Suspense fallback={null}><PhoneSite /></Suspense>;
  return <DesktopApp />;
}

function DesktopApp() {
  // The hero's sticky frame, which Experience takes over from. Passing the state setter as a ref
  // means React hands over the element as soon as it is on the page (and null when it goes).
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  // the Projects section, which Experience folds into at the end (handed over the same way)
  const [projects, setProjects] = useState<HTMLElement | null>(null);
  // the quality dial (src/quality): one level for the whole page, turned down when the hero's frames are slow
  const quality = useQuality();
  // lab fix 4: the page-wide frame watcher turns the same dial down, from any scene (quality/pageWatch.ts)
  useEffect(() => (fix(4) ? onPageSlow(quality.slower) : undefined), [quality.slower]);

  return (
    <>
      {/* first in the tab order: past the scenes, to the first things to press, and the theme */}
      <a className="skip" href="#projects">Skip to projects</a>
      <ThemeToggle />
      <svg width="0" height="0" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: DEFS }} />
      <InkFilters />
      <Hero frameRef={setFrame} quality={quality.level} onSlow={quality.slower} />
      <div id="after" className="withExp">
        <Experience about={frame} projects={projects} quality={quality.level} />
        <Projects sectionRef={setProjects} />
        <Contact projects={projects} />
      </div>
    </>
  );
}
