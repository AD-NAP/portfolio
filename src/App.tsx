import { useEffect } from "react";
import { DEFS } from "./legacy/defs";
import { ThemeToggle } from "./components/ThemeToggle";
import { startPrototype } from "./legacy/prototype.js";

let started = false; // the legacy script can only run once per page (it has no cleanup yet)

export function App() {
  useEffect(() => {
    if (started) return;
    started = true;
    startPrototype();
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: DEFS }} />
      <main className="gallery" id="gallery" />
      <div id="after" />
      <ThemeToggle />
    </>
  );
}
