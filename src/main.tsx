import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./legacy/prototype.css";

// ?still turns every CSS animation off (for screenshots and recordings).
if (new URLSearchParams(location.search).has("still")) document.body.classList.add("still");

// StrictMode mounts, unmounts and remounts everything in development, to prove every cleanup works.
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
