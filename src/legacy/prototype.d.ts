// The seam between React and the hero script that is still legacy JavaScript.
import type { AboutSlots } from "../about/About";

export type HeroHooks = {
  /** Called on every scroll: true once the strips have landed and About shows. */
  onLand(landed: boolean): void;
  /** Called on every scroll: true once the sheet has closed up, so the person can show through the tear. */
  onFigure(shown: boolean): void;
};

/** Builds the hero and starts its scroll. Runs once: it has no cleanup. */
export function startPrototype(hooks: HeroHooks): { frame: HTMLElement; slots: AboutSlots };
