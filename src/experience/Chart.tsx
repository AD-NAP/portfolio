// The printed star chart: the field (arcs, hour lines, the ecliptic, faint stars), the red course,
// and one constellation per role. Static markup only: the scroll fades, scales and line draws are
// set on these elements by initExperience (handover.ts), so nothing here has a style that moves.
import { COURSE, EXP, POLE, type Constellation, type Star } from "./data";

/** Arcs and hour lines from the pole, the ecliptic, and 260 faint field stars. Drawn past the
 *  frame so wide windows never see its edge. */
function Field() {
  const [px, py] = POLE;
  const arcs = [];
  for (let r = 300; r <= 2100; r += 140) arcs.push(<circle key={r} className={`grid${r % 280 ? " fine" : ""}`} cx={px} cy={py} r={r} />);
  const hours = [];
  for (let a = 95; a <= 175; a += 10) {
    const t = (a * Math.PI) / 180;
    hours.push(<line key={a} className="grid fine" x1={px} y1={py} x2={px + Math.cos(t) * 2400} y2={py + Math.sin(t) * 2400} />);
  }
  // the same seeded random numbers as the prototype, in the same order, so the sky is the same sky
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = [];
  for (let i = 0; i < 260; i++) {
    const x = -500 + rnd() * 2440, y = 60 + rnd() * 800;
    if (x < 430 && x > 60) continue; // keep the headline's column clear
    dots.push(<circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={(0.6 + rnd() * 1.2).toFixed(2)} fill="var(--mute)" opacity={(0.25 + rnd() * 0.5).toFixed(2)} />);
  }
  return (
    <g className="field">
      {arcs}
      {hours}
      <path className="eclip" d="M-200 1200 C 300 1000, 760 640, 1000 420 S 1500 60, 1900 -120" />
      {dots}
    </g>
  );
}

/** The sparkle behind a bright star: a + and an x (the + turned 45 degrees) that take turns,
 *  each growing in and shrinking away. The delay staggers them across the chart. */
function Glints({ x, y, s, cls }: { x: number; y: number; s: number; cls: string }) {
  const d = -x / 300;
  const spark = <path className={cls} d={`M${x} ${y - s * 3.6} L${x + 1.2} ${y} L${x} ${y + s * 3.6} L${x - 1.2} ${y} Z M${x - s * 3.6} ${y} L${x} ${y - 1.2} L${x + s * 3.6} ${y} L${x} ${y + 1.2} Z`} />;
  return (
    <>
      <g className="glint" style={{ animationDelay: `${d.toFixed(2)}s` }}>{spark}</g>
      <g transform={`rotate(45 ${x} ${y})`}>
        <g className="glint" style={{ animationDelay: `${(d - 2.4).toFixed(2)}s` }}>{spark}</g>
      </g>
    </>
  );
}

function StarMark({ star }: { star: Star }) {
  const { x, y, label, size, dx, dy, anchor } = star;
  const now = label === "Now";
  const cls = `star${now ? " now nowCore" : ""}`;
  return (
    <g className="st">
      {now && <circle className="halo" cx={x} cy={y} r={18} />}
      {now && <circle className="halo" cx={x} cy={y} r={28} opacity=".5" />}
      <circle className={cls} cx={x} cy={y} r={size} />
      {size >= 7 && <Glints x={x} y={y} s={size} cls={cls} />}
      <text className={`lbl${size >= 8 && !now ? " big" : ""}${now ? " metaR" : ""}`} x={x + dx} y={y + dy} textAnchor={anchor}>{label}</text>
    </g>
  );
}

function ConstellationMark({ con, last }: { con: Constellation; last: boolean }) {
  const { stars, edges, at } = con;
  return (
    <g className="con">
      {edges.map(([a, b]) => (
        <line key={`${a}-${b}`} className="lines" x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} pathLength={1} />
      ))}
      {stars.map((s) => <StarMark key={s.label} star={s} />)}
      <text className="name" x={at[0]} y={at[1]}>{con.name}</text>
      <text className={`meta${last ? " metaR" : ""}`} x={at[0]} y={at[1] + 22}>{con.meta}</text>
      <text className="meta what" x={at[0]} y={at[1] + 40}>{con.what}</text>
    </g>
  );
}

export function Chart() {
  return (
    <svg className="chart" viewBox="0 0 1440 900">
      <Field />
      <path className="path" d={`M${COURSE.map((s) => `${s.x} ${s.y}`).join(" L")}`} pathLength={1} />
      {EXP.map((con, k) => <ConstellationMark key={con.name} con={con} last={k === EXP.length - 1} />)}
    </svg>
  );
}
