// The hero scene is drawn at 1440x900 and scaled to cover the window, centred, like a background photo.
// About's content scales to fit the part of the scene that is visible (--fitK). The pinned labels sit on
// the window's edges instead, so cropping never cuts them, and grow less than the scene (0.85x to 1.6x).
// fitHero(frame, hero, pins) fits now and on every resize; it returns dispose().
import { W, H } from "./geometry";

export function fitHero(frame: HTMLElement, hero: HTMLElement, pins: HTMLElement): () => void {
  const fit = () => {
    const fw = frame.clientWidth, fh = frame.clientHeight, s = Math.max(fw / W, fh / H);
    hero.style.transform = `translate(${(fw - W * s) / 2}px, ${(fh - H * s) / 2}px) scale(${s})`;
    hero.style.setProperty("--fitK", String(Math.min(fw / s / W, fh / s / H)));
    pins.style.setProperty("--z", String(Math.min(1.6, Math.max(0.85, s))));
  };
  addEventListener("resize", fit);
  fit();
  return () => removeEventListener("resize", fit);
}
