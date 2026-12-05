import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./legacy/prototype.css";

// No <StrictMode> yet: in development it mounts everything twice on purpose to catch missing cleanup,
// and the legacy prototype has no cleanup. Pieces with real cleanup get it locally (see App.tsx).
createRoot(document.getElementById("root")!).render(<App />);
