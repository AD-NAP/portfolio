import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/page.css"; // first, so each component's own CSS comes after it
import { App } from "./App";

// ?still turns every CSS animation off (for screenshots and recordings).
if (new URLSearchParams(location.search).has("still")) document.body.classList.add("still");

// StrictMode mounts, unmounts and remounts everything in development, to prove every cleanup works.
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
