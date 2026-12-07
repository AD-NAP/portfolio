// The frame meter for the perf lab (?hud): a small box, bottom left, with the frames per second now, the
// average frame time over the last 2 s, the dial's level, which fixes are on, and the GPU the page sees.
// It runs its own animation frame loop to time frames, so with ?hud the page never fully rests.
// startHud() returns its undo.
import { BAKE_PUNCH, FIXES } from "./flags";
import { gpuInfo } from "../quality/quality";

const LEVELS = ["low", "medium", "high"];

export function startHud(): () => void {
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed", left: "12px", bottom: "12px", zIndex: "100", pointerEvents: "none",
    font: "11px/1.5 Consolas, 'Consolas Sub', 'SF Mono', monospace", letterSpacing: ".06em", whiteSpace: "pre",
    padding: "8px 10px", background: "rgba(16,19,28,.86)", color: "#f1ece4", borderLeft: "3px solid #ff3b2a",
  });
  document.body.appendChild(box);
  const gpu = gpuInfo();
  const fixes = (FIXES.size ? [...FIXES].join(",") : "none") + (BAKE_PUNCH ? " +bakepunch" : "");
  const times: number[] = []; // frame end times, last 2 s
  let raf = 0, last = 0, shown = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (last && now - last > 1000) times.length = 0; // a pause (background tab): start over
    last = now;
    times.push(now);
    while (times.length && now - times[0] > 2000) times.shift();
    if (now - shown < 250 || times.length < 2) return; // the text changes four times a second
    shown = now;
    const recent = times.filter((t) => now - t <= 500);
    const fps = recent.length > 1 ? (1000 * (recent.length - 1)) / (recent[recent.length - 1] - recent[0]) : 0;
    const avg = (times[times.length - 1] - times[0]) / (times.length - 1);
    const q = document.querySelector<HTMLElement>(".hero12")?.dataset.quality;
    box.textContent = `${fps.toFixed(0).padStart(3)} fps   ${avg.toFixed(1)} ms avg (2 s)\n`
      + `quality ${q == null ? "?" : LEVELS[+q]}   fix ${fixes}\n`
      + `gpu ${gpu.kind}   ${(gpu.pixels / 1e6).toFixed(1)} M px/frame`;
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); box.remove(); };
}
