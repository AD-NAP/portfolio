import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./legacy/prototype.css";

// No <StrictMode> yet: in development it mounts everything twice on purpose to catch missing cleanup,
// and the legacy prototype has no cleanup. It comes back once the pieces have real dispose functions.
createRoot(document.getElementById("root")!).render(<App />);
