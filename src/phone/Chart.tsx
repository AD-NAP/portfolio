// The Experience chart for phones: the desktop's constellations (experience/data.ts) stacked down the screen,
// newest at the top, each keeping its shape and its labels' placement, scaled down until it fits the width.
// The red course still runs through the brightest star of each role, now from the bottom up to Now.
// Each role draws itself as it scrolls in.
import { useEffect, useRef, type CSSProperties } from "react";
import { COURSE, EXP, type Constellation, type Star } from "../experience/data";

const VW = 390, EDGE = 14, STAR_EDGE = 60, MAX_S = 0.8, GAP = 56, CHAR = 6.4; // CHAR: one label character's width at 9.5px mono
const NAME_H = 52; // the role's name, meta and one line, under its stars

/** A label's left and right ends around its star, in phone px. */
function ends(s: Star, x: number): [number, number] {
  const w = s.label.length * CHAR, lx = x + s.dx;
  return s.anchor === "start" ? [lx, lx + w] : s.anchor === "end" ? [lx - w, lx] : [lx - w / 2, lx + w / 2];
}

type Placed = { c: Constellation; pts: [number, number][]; top: number; nameY: number; nameX: number };

type Label = { x: number; y: number; anchor: Star["anchor"] };

/** Labels placed by hand where the shrunken shapes would crowd them (offsets from the star, in phone px). */
const PLACE: Record<string, [dx: number, dy: number, anchor: Star["anchor"]]> = {
  "GraphQL on AppSync": [0, -12, "middle"],
  "Cloud BMS MVP, 9 months": [-6, 20, "start"],
  "Onboarding guide": [-8, 22, "start"],
  "Brick metadata app": [8, 16, "start"],
  "Reads Brick models": [-8, 22, "start"],
  "Writes config files": [8, 22, "end"],
};

/** Lay the roles out newest first: each as large as its stars allow, centred, one under another. A label that
 *  would run off the screen turns inward and sits just above its star instead; a few are placed by hand (PLACE). */
function layout() {
  let y = 40;
  const out: (Placed & { labels: Label[] })[] = [];
  for (const c of [...EXP].reverse()) {
    const xs = c.stars.map((s) => s.x), ys = c.stars.map((s) => s.y);
    const minX = Math.min(...xs), minY = Math.min(...ys), span = Math.max(...xs) - minX;
    const k = Math.min(MAX_S, (VW - 2 * STAR_EDGE) / span);
    const ox = (VW - span * k) / 2;
    const pts = c.stars.map((s) => [ox + (s.x - minX) * k, (s.y - minY) * k] as [number, number]);
    const labels = c.stars.map((s, i): Label => {
      const [x, py] = pts[i], [lo, hi] = ends(s, x), by = PLACE[s.label];
      if (by) return { x: x + by[0], y: py + by[1], anchor: by[2] };
      if (lo < EDGE) return { x: x - 4, y: py - 12, anchor: "start" };
      if (hi > VW - EDGE) return { x: x + 4, y: py - 12, anchor: "end" };
      return { x: x + s.dx, y: py + s.dy, anchor: s.anchor };
    });
    const top = Math.min(0, ...labels.map((l) => l.y - 10));
    const oy = y - top;
    for (const p of pts) p[1] += oy;
    for (const l of labels) l.y += oy;
    const bottom = Math.max(...pts.map((p) => p[1]), ...labels.map((l) => l.y + 4));
    out.push({ c, pts, labels, top: y, nameY: bottom + 30, nameX: EDGE + 6 });
    y = bottom + 30 + NAME_H + GAP;
  }
  return { roles: out, height: y - GAP + 20 };
}

const { roles: ROLES, height: VH } = layout();
const course = COURSE.map((s) => { const r = ROLES.find((p) => p.c.stars.includes(s))!; return r.pts[r.c.stars.indexOf(s)]; });

/** Each role draws itself when a third of it is on screen. Watched through plain HTML markers laid over the
 *  chart (one per role), not the SVG groups themselves, which not every browser observes. */
function useRoles() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = box.current!, groups = root.querySelectorAll<SVGGElement>(".pzRole"), marks = root.querySelectorAll<HTMLElement>(".pzMark");
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { groups[Number((e.target as HTMLElement).dataset.role)].dataset.on = ""; io.unobserve(e.target); }
    }, { threshold: 0.3 });
    marks.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);
  return box;
}

export function Chart() {
  const box = useRoles();
  return (
    <div className="pzChartBox" ref={box}>
      {ROLES.map((r, i) => <div key={i} className="pzMark" data-role={i} aria-hidden="true"
        style={{ top: `${(r.top / VH) * 100}%`, height: `${((r.nameY + NAME_H - r.top) / VH) * 100}%` }} />)}
    <svg className="pzChart" viewBox={`0 0 ${VW} ${VH.toFixed(0)}`} role="img" aria-label="Experience, newest first: the roles and what each one shipped">
      <g className="pzGrid" aria-hidden="true">
        <path d={`M-40 ${VH * 0.95} A ${VW * 1.6} ${VW * 1.6} 0 0 1 ${VW + 40} ${VH * 0.3}`} />
        <path d={`M-40 ${VH * 0.62} A ${VW * 1.4} ${VW * 1.4} 0 0 1 ${VW + 40} ${VH * 0.02}`} />
      </g>
      <path className="pzCourse" d={"M" + course.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")} />
      {ROLES.map(({ c, pts, labels, nameX, nameY }) => (
        <g key={c.name} className="pzRole">
          <g className="pzEdges">{c.edges.map(([a, b], i) => <path key={i} d={`M${pts[a][0]} ${pts[a][1]}L${pts[b][0]} ${pts[b][1]}`} pathLength={1} style={{ "--i": i } as CSSProperties} />)}</g>
          {c.stars.map((s, i) => {
            const [x, y] = pts[i], red = COURSE.includes(s);
            return (
              <g key={s.label} className={red ? "pzStar red" : "pzStar"} style={{ "--i": i } as CSSProperties}>
                <circle cx={x} cy={y} r={red ? 4.5 : 1.6 + s.size * 0.32} />
                <text x={labels[i].x} y={labels[i].y} textAnchor={labels[i].anchor}>{s.label}</text>
              </g>
            );
          })}
          <g className="pzRoleName">
            <text className="n" x={nameX} y={nameY}>{c.name}</text>
            <text className="m" x={nameX} y={nameY + 17}>{c.meta}</text>
            <text className="w" x={nameX} y={nameY + 34}>{c.what}</text>
          </g>
        </g>
      ))}
    </svg>
    </div>
  );
}
