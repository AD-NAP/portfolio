// The Projects section's content: three projects, one folded map sheet each.
// Diagrams are in their own 278 x 300 units (see Diagram in Projects.tsx).
import type { CSSProperties } from "react";

/** One piece of a "How it works" diagram, drawn in order (later pieces sit on top). */
export type DiagramPart =
  | { box: [x: number, y: number, w: number, h: number]; text: string; dash?: boolean }
  | { line: string; cls?: "ln" | "ln dash" | "key" }
  | { dim: [x1: number, x2: number, y: number]; text: string }
  | { note: [x: number, y: number]; text: string };

export type Project = {
  name: string;
  /** One line under the name on the cover. */
  line: string;
  stack: string;
  /** The second cell on the cover: its label and value. */
  cell: [label: string, value: string];
  problem: string;
  diagram: DiagramPart[];
  how: string;
  /** The big red result; each entry is one line. */
  fact: string[];
  /** Two lines under the result; the second is muted. */
  sub: [string, string];
  /** Where the sheet points; no href means it is not out yet. */
  link: { label: string; href?: string };
};

const box = (x: number, y: number, w: number, h: number, text: string, dash = false): DiagramPart => ({ box: [x, y, w, h], text, dash });
const line = (d: string, cls: "ln" | "ln dash" | "key" = "ln"): DiagramPart => ({ line: d, cls });
const dim = (x1: number, x2: number, y: number, text: string): DiagramPart => ({ dim: [x1, x2, y], text });
const note = (x: number, y: number, text: string): DiagramPart => ({ note: [x, y], text });

export const PROJECTS: Project[] = [
  {
    name: "cumulus-coach",
    line: "An AWS study agent: RAG with citations, tools, an eval set.",
    stack: "Python / Docker / CI",
    cell: ["Status", "In progress"],
    problem: "Studying for AWS means digging through long docs.",
    diagram: [
      box(0, 10, 100, 40, "DOCS"), box(0, 100, 100, 40, "RETRIEVE"), box(160, 10, 118, 40, "TOOLS"), box(160, 100, 118, 40, "AGENT"),
      line("M219 100V50"), box(160, 190, 118, 40, "ANSWER + CITES"), box(0, 190, 100, 40, "EVAL SET", true), line("M100 210H160", "ln dash"), note(108, 202, "SCORES"),
      dim(0, 278, 282, "ONE QUESTION, ONE CITED ANSWER"), line("M50 50V100M100 120H160M219 140V190", "key"),
    ],
    how: "Retrieval (RAG) finds the passages. The agent answers, cites its sources and calls tools. An eval set measures it.",
    fact: ["Cites its sources"],
    sub: ["Answers questions over a document set, calls tools, and is measured against an eval set.", "Status: in progress."],
    link: { label: "GitHub ↗", href: "https://github.com/AD-NAP/cumulus-coach" },
  },
  {
    name: "edge-energy-optimizer",
    line: "Day-ahead load forecast and a predictive controller on a simulated building.",
    stack: "Python",
    cell: ["Link", "GitHub"],
    problem: "Buildings spend on heating and cooling they could plan ahead.",
    diagram: [
      box(0, 10, 110, 40, "LOAD HISTORY"), line("M110 30H160"), box(160, 10, 118, 40, "FORECAST"), box(160, 100, 118, 40, "MPC"), box(160, 190, 118, 40, "BUILDING"),
      note(160, 246, "BOPTEST, SIMULATED"), line("M160 210H55V50", "ln dash"), note(62, 180, "MEASURED LOAD"), dim(160, 278, 282, "24 H AHEAD"), line("M219 50V100M219 140V190", "key"),
    ],
    how: "It forecasts the building's load a day ahead. A model predictive controller plans around it and runs a simulated building (BOPTEST).",
    fact: ["14% to 20% less cost"],
    sub: ["Than a fixed thermostat, on unseen periods.", "Forecast 24.5% better than the same hour last week. MAE 34.5 kWh."],
    // the repo link is not public yet, as in the demo
    link: { label: "GitHub ↗", href: "https://github.com/AD-NAP/edge-energy-optimizer" },
  },
  {
    name: "video-studio-code",
    line: "Short explainer videos made in code, in a paper cut-out look.",
    stack: "Claude Code",
    cell: ["Link", "Videos soon"],
    problem: "Explainer videos take days to animate by hand.",
    diagram: [
      box(0, 10, 100, 40, "CLAUDE CODE"), line("M100 30H160M50 50V170H160M50 100H160"), box(160, 10, 118, 40, "SCRIPT"), box(160, 80, 118, 40, "VOICE"),
      box(160, 150, 118, 40, "EVERY FRAME"), box(160, 220, 118, 40, "VIDEO"), dim(0, 100, 282, "IN CODE"), dim(160, 278, 282, "PAPER CUT-OUT"), line("M219 50V80M219 120V150M219 190V220", "key"),
    ],
    how: "Claude Code writes the script, makes the voice and every frame, in a paper cut-out look.",
    fact: ["Every frame", "in code"],
    sub: ["Short explainer videos: script, voice and every frame made in code with Claude Code.", "In a paper cut-out look."],
    link: { label: "Videos soon" },
  },
];

/** A "continued" label at one of a sheet's joins: which panel it sits on, where, and what it says. */
export type Edge = { panel: number; at: CSSProperties; text: string };

/** Each sheet's join labels, at its foot and at its head. */
export const EDGES: Edge[][] = [
  [{ panel: 1, at: { left: 46, bottom: 5 }, text: "continued on sheet 02 ↓" }],
  [{ panel: 0, at: { right: 24, bottom: 5 }, text: "continued on sheet 03 ↓" }, { panel: 1, at: { left: 46, top: 5 }, text: "↑ from sheet 01" }],
  [{ panel: 0, at: { right: 24, top: 5 }, text: "↑ from sheet 02" }],
];
