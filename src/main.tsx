import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/fonts.css";
import "./styles/page.css"; // first, so each component's own CSS comes after it
import { App } from "./App";
import { BAKE_PUNCH, HUD, fix } from "./perf/flags";
import { startHud } from "./perf/hud";
import "./perf/lab.css"; // after the components' CSS; every rule in it waits for a lab flag

// ?still turns every CSS animation off (for screenshots and recordings).
if (new URLSearchParams(location.search).has("still")) document.body.classList.add("still");
// the perf lab (public/lab.html): ?hud shows the frame meter; fixes 3 and 4 have CSS under html.fx3 and html.fx4
if (HUD) startHud();
if (fix(3)) document.documentElement.classList.add("fx3");
if (BAKE_PUNCH) document.documentElement.classList.add("fx3p");
if (fix(4)) document.documentElement.classList.add("fx4");

// StrictMode mounts, unmounts and remounts everything in development, to prove every cleanup works.
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
