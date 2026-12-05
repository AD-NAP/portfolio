import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

/** The colour theme. index.html sets <html data-theme> before the first paint (from localStorage or the
 *  system setting); this hook starts from that, and on each change writes it back, remembers it, and
 *  announces it with a "themechange" event for the canvas and 3D code, which redraw their colours. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));

  useEffect(() => {
    // Nothing to do when the page already shows this theme: on the first run, and when StrictMode runs
    // the effect a second time in development. (A "first run" flag would miss the second case.)
    if (document.documentElement.dataset.theme === theme) return;
    document.documentElement.dataset.theme = theme; // the CSS colour variables key off this
    localStorage.setItem("theme", theme);
    dispatchEvent(new Event("themechange"));
  }, [theme]);

  return [theme, setTheme] as const;
}
