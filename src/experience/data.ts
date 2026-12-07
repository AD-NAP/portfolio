// The Experience chart's content: one constellation per role, rising left to right with the years.
// Everything is in the 1440x900 frame.

/** One thing I shipped: where it sits, its label, its size, and where the label goes. */
export type Star = {
  x: number;
  y: number;
  label: string;
  size: number;
  dx: number;
  dy: number;
  anchor: "start" | "middle" | "end";
};

/** One role: its name, meta line and one plain line on what it was (placed at `at`), its stars, and the lines that join them. */
export type Constellation = {
  name: string;
  meta: string;
  what: string;
  at: [number, number];
  stars: Star[];
  edges: [number, number][];
};

// The stars were first laid out over 500..1370; the chart now spreads them across 170..1370.
const sx = (x: number) => Math.round(170 + (x - 500) * 1.38);
const star = (x: number, y: number, label: string, size: number, dx: number, dy: number, anchor: Star["anchor"]): Star =>
  ({ x: sx(x), y, label, size, dx, dy, anchor });

export const EXP: Constellation[] = [
  {
    name: "The Window", meta: "2022 / Ground Labs / Intern", what: "A data discovery UI", at: [sx(470), 836],
    stars: [
      star(500, 700, "Data discovery", 5, 0, -18, "middle"),
      star(620, 630, "Four-pane viewer", 7, 0, -26, "middle"),
      star(740, 700, "Resizable panes", 5, 14, 4, "start"),
      star(620, 770, "Match highlighting", 5, 14, 22, "start"),
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
  },
  {
    name: "The Shortcut", meta: "2025 / Azbil / Intern", what: "Building models to config, automated", at: [sx(1070), 560],
    stars: [
      star(800, 470, "Reads Brick models", 5, -14, 4, "end"),
      star(915, 400, "SPARQL queries", 5, 0, -18, "middle"),
      star(1030, 470, "Writes config files", 5, 14, 4, "start"),
      star(920, 550, "Setup: 3 days to 5 min", 9, 0, 56, "middle"),
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 3]],
  },
  {
    name: "The Platform", meta: "2026 / Azbil / Engineer", what: "Cloud building platform", at: [sx(960), 150],
    stars: [
      star(1080, 260, "Cloud BMS MVP, 9 months", 7, -22, 4, "end"),
      star(1170, 180, "GraphQL on AppSync", 5, 0, 26, "middle"),
      star(1290, 130, "Cursor pagination", 5, 0, -18, "middle"),
      star(1370, 230, "Svelte infinite scroll", 5, 10, 26, "end"),
      star(1250, 300, "Brick metadata app", 5, 0, 26, "middle"),
      star(1150, 350, "Onboarding guide", 4, -14, 4, "end"),
      star(1360, 380, "Now", 8, 0, 50, "middle"),
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [4, 6]],
  },
];

/** The course: one red line through the brightest star of each role, ending on Now. */
export const COURSE = [EXP[0].stars[1], EXP[1].stars[3], EXP[2].stars[6]];

/** Screens of scroll: About lifts off over the first. Scrolling a little past it (DRAW_AT, one wheel step) plays
 *  the drawing on its own clock (PLAY_MS); the track holds a moment for it, to EXP_LEN.
 *  The fold into Projects (fold.ts) makes the track longer. */
export const DRAW_AT = 1.02, PLAY_MS = 3500, EXP_LEN = 1.5;

/** The fold into Projects (fold.ts), in screens of scroll: it starts at the end of that hold and runs to the end
 *  of the pinned track, which it extends. */
export const FOLD_AT = 1.5, FOLD_LEN = 1.6;

/** The pole the chart's arcs and hour lines are drawn around, off the top right of the frame. */
export const POLE: [number, number] = [1500, -260];
