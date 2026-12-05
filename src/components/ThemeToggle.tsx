import { useLayoutEffect, useRef, useState } from "react";
import { useTheme, type Theme } from "../theme/useTheme";
import "./ThemeToggle.css";

const Sun = () => (
  <svg viewBox="0 0 16 16">
    <circle cx="8" cy="8" r="3.2" fill="currentColor" />
    <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="8" y1="1.2" x2="8" y2="3" transform={`rotate(${a} 8 8)`} />)}
    </g>
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 16 16"><path d="M10.5 1.5a6.5 6.5 0 1 0 4 11.2A5.5 5.5 0 0 1 10.5 1.5z" fill="currentColor" /></svg>
);
const OPTIONS: { value: Theme; label: string; icon: () => React.JSX.Element }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** The theme switch, top right: two options, and one filled pill that slides under the active one. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const buttons = useRef<Partial<Record<Theme, HTMLButtonElement | null>>>({});
  const [pill, setPill] = useState({ left: 0, width: 0 });
  const [instant, setInstant] = useState(true); // the first placement doesn't slide

  // Measure the active button and move the pill under it. Runs before paint, so the pill never jumps.
  useLayoutEffect(() => {
    const place = () => { const b = buttons.current[theme]; if (b) setPill({ left: b.offsetLeft, width: b.offsetWidth }); };
    place();
    document.fonts?.ready.then(place); // re-measure once the font has loaded
  }, [theme]);
  useLayoutEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false))); return () => cancelAnimationFrame(id); }, []);

  return (
    <div className={`themeToggle${instant ? " instant" : ""}`} role="group" aria-label="Colour theme">
      <span className="thumb" style={{ width: pill.width, transform: `translateX(${pill.left}px)` }} />
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          ref={(el) => { buttons.current[value] = el; }}
          className={theme === value ? "on" : undefined}
          aria-pressed={theme === value}
          data-v={value}
          onClick={() => setTheme(value)}
        >
          <Icon />{label}
        </button>
      ))}
    </div>
  );
}
