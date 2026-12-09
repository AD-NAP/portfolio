// Phone or desktop: phones get their own page (src/phone), laid out for a narrow screen and scrolled freely.
// Read synchronously on the first render, so the desktop scenes never mount on a phone, not even once.
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

const PHONE = "(max-width: 640px)";

const watch = (cb: () => void) => {
  const m = matchMedia(PHONE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** True on a phone-width window. Follows resizes (turning a phone sideways swaps to the desktop page). */
export const usePhone = () => useSyncExternalStore(watch, () => matchMedia(PHONE).matches);

/** Scenes play on arrival: every `.pzA` inside the root gets `data-on` the first time a third of it is on screen. */
export function useArrive<T extends HTMLElement>(): RefObject<T | null> {
  const root = useRef<T>(null);
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>(".pzA");
    if (!els?.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { (e.target as HTMLElement).dataset.on = ""; io.unobserve(e.target); }
    }, { threshold: 0.3 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return root;
}
