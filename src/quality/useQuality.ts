import { useCallback, useState } from "react";
import { startingQuality, type Quality } from "./quality";

/** The quality dial for the whole page: the current level, and `slower()` to turn it down one step
 *  (ignored when ?quality= pins it). The level is state: it changes the markup (data-quality) and is
 *  passed to every section, but it changes at most twice. */
export function useQuality() {
  const [start] = useState(startingQuality); // worked out once, on the first render
  const [level, setLevel] = useState<Quality>(start.level);
  // useCallback keeps the same function across renders, so islands that hold on to it stay valid
  const slower = useCallback(() => {
    if (!start.pinned) setLevel((q) => (q > 0 ? ((q - 1) as Quality) : q));
  }, [start]);
  return { level, slower };
}
