// The hand-drawn map printed across the three sheets, as SVG strings (inserted with dangerouslySetInnerHTML).
// One land is drawn once in sheet units: three sheets of 960 x 600 (three 320 panels each), 30 units of table
// between them. Each panel then shows its own window onto it, so the lines join across the folds and the gaps.
// The lake sits across the 01/02 join; the Western Gulf reaches in across the 02/03 join. Woodlands, the
// hometown, is on sheet 01's third panel: the red road starts there and ends at the X by the Lighthouse.

type Pt = [number, number];

/** The prototype's seeded random numbers (Lehmer, 16807), kept so the map is the same map. */
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** A polyline through the points. */
const P = (pts: Pt[]) => "M" + pts.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
/** A smooth line through the points (Catmull-Rom), sampled n times per span. */
const cr = (pts: Pt[], n = 8): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let t = 0; t < 1; t += 1 / n) {
      const t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => .5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)) as Pt);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** Sheet height, the table between sheets, and the whole column, in sheet units. */
export const EH = 600, EG = 30, ETOT = 3 * EH + 2 * EG;
/** The top of sheet k. */
export const etop = (k: number) => k * (EH + EG);

/** Symbols, drawn small in ink. */
const gsym = {
  tree: (x: number, y: number) => `<path class="sym" d="M${x} ${y}v-5"/><circle class="sym" cx="${x}" cy="${y - 8}" r="3.2"/>`,
  pine: (x: number, y: number) => `<path class="sym" d="M${x} ${y}v-3M${x - 4} ${y - 3}L${x} ${y - 13}L${x + 4} ${y - 3}Z"/>`,
  house: (x: number, y: number) => `<path class="sym" d="M${x - 3} ${y}h6v-5l-3 -3l-3 3Z"/>`,
  temple: (x: number, y: number) => `<path class="sym" d="M${x - 15} ${y}h30M${x - 13} ${y - 3}h26M${x - 12} ${y - 15}h24M${x - 13} ${y - 16}L${x} ${y - 24}L${x + 13} ${y - 16}Z${[0, 1, 2, 3, 4].map((i) => `M${x - 10 + i * 5} ${y - 3}v-12`).join("")}"/>`,
  lighthouse: (x: number, y: number) => `<path class="sym" d="M${x - 4} ${y}L${x - 2.5} ${y - 20}h5L${x + 4} ${y}ZM${x - 3} ${y - 20}h6v-4h-6ZM${x - 3} ${y - 24}L${x} ${y - 27}L${x + 3} ${y - 24}M${x - 3} ${y - 8}h6M${x - 3.5} ${y - 14}h7"/><path class="ray" d="M${x + 6} ${y - 22}l14 -5M${x + 6} ${y - 21}l15 2M${x - 6} ${y - 22}l-14 -5M${x - 6} ${y - 21}l-15 2"/>`,
  forge: (x: number, y: number) => `<path class="sym" d="M${x - 10} ${y}h20v-9h-20ZM${x - 11} ${y - 9}l11 -6l11 6M${x + 4} ${y - 12}v-8h3v6M${x - 3} ${y}v-5h4v5"/><path class="ray" d="M${x + 5.5} ${y - 22}q3 -3 0 -6q-3 -3 0 -6"/>`,
  windmill: (x: number, y: number) => `<path class="sym" d="M${x - 4} ${y}L${x - 2.5} ${y - 13}h5L${x + 4} ${y}Z${[30, 120, 210, 300].map((a) => { const t = a * Math.PI / 180; return `M${x} ${y - 13}l${(Math.cos(t) * 11).toFixed(1)} ${(Math.sin(t) * 11).toFixed(1)}`; }).join("")}"/>`,
  tower: (x: number, y: number) => `<path class="sym" d="M${x - 4} ${y}v-20h8v20ZM${x - 5} ${y - 20}h10v-4h-2v2h-2v-2h-2v2h-2v-2h-2ZM${x - 1.5} ${y}v-4h3v4M${x - 1} ${y - 14}h2"/>`,
  hill: (x: number, y: number) => `<path class="sym hl" d="M${x - 11} ${y}Q${x} ${y - 16} ${x + 11} ${y}"/>${[0, 1, 2].map((s) => `<line class="hat" x1="${x + 2 + s * 3}" y1="${y - 8 + s * 2.5}" x2="${x + s * 3}" y2="${y}"/>`).join("")}`,
};

/** The world, drawn once. `items` are small marks kept with their place, so each panel only takes the ones near it;
 *  `longs` are the long lines every panel takes whole. */
const GM = (() => {
  const r = rng(4711), j = (v: number) => v + (r() - .5) * 2, items: [number, number, string][] = [], longs: string[] = [];
  const add = (x: number, y: number, s: string) => items.push([x, y, s]);
  const sm = (pts: Pt[], n = 8) => cr(pts, n).map(([x, y]) => [j(x), j(y)] as Pt);
  const inGap = (y: number) => [0, 1].some((k) => y > etop(k) + EH - 3 && y < etop(k + 1) + 3);
  const xAt = (pts: Pt[], y: number) => { for (let i = 1; i < pts.length; i++) if ((pts[i][1] - y) * (pts[i - 1][1] - y) <= 0) return pts[i][0]; return null; };
  const coastN = sm([[360, -40], [250, 80], [150, 170], [60, 250], [-40, 330]]);
  const coastS = sm([[1010, 1430], [944, 1530], [884, 1630], [818, 1730], [744, 1826], [660, 1900]]);
  // the gulf's shore runs in from the west edge on sheet 02, round its head across the join, and back out to the west edge on sheet 03
  const coastG = sm([[-40, 1070], [40, 1074], [140, 1092], [222, 1130], [272, 1180], [290, 1228], [282, 1278], [252, 1330], [196, 1372], [118, 1396], [40, 1404], [-40, 1408]]);
  const gulfIn = (x: number, y: number) => {
    if (y < 1070 || y > 1408) return false;
    let c: number | null = null;
    for (let i = 1; i < coastG.length; i++) {
      const [x0, y0] = coastG[i - 1], [x1, y1] = coastG[i];
      if ((y1 - y) * (y0 - y) <= 0 && y1 !== y0) { const xx = x0 + (x1 - x0) * (y - y0) / (y1 - y0); c = c === null ? xx : Math.max(c, xx); }
    }
    return c !== null && x < c;
  };
  const seaN = (x: number, y: number) => { const c = xAt(coastN, y); return c !== null && x < c - 10; };
  const seaS = (x: number, y: number) => { const c = xAt(coastS, y); return c !== null && x > c + 10; };
  const blob = (cx: number, cy: number, rx: number, ry: number, ph: number) => {
    const p: Pt[] = [];
    for (let i = 0; i <= 56; i++) { const a = i / 56 * 2 * Math.PI, k = 1 + .09 * Math.sin(3 * a + ph) + .06 * Math.sin(5 * a + 2 * ph) + .04 * Math.sin(7 * a); p.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]); }
    return p;
  };
  const [lx, ly] = [566, 612], lake = blob(lx, ly, 156, 96, 1);
  const inW = (x: number, y: number) => ((x - lx) / 168) ** 2 + ((y - ly) / 106) ** 2 < 1 || gulfIn(x + 12, y);
  // the open ground on each sheet, clear of the printed text, where trees and hills may go
  const open = [0, 1, 2].flatMap((k) => [[26, etop(k) + (k === 2 ? 10 : 452), 294, etop(k) + (k === 2 ? 150 : 590)], [440, etop(k) + 410, 630, etop(k) + 590], [666, etop(k) + 300, 934, etop(k) + 548]]);
  const inOpen = (x: number, y: number) => open.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  // the road: 01, a wide sweep from Woodlands over the hills, above the lake, over the bridge and down the lake's west side;
  // 02, a long diagonal, then a loop east by The Forge and Ashwell and back by the Mill; 03, a gentle arc, then a long run east to the lighthouse
  const way: Pt[] = [[788, 422], [748, 452], [690, 476], [604, 480], [512, 474], [430, 478], [360, 492], [302, 512], [298, 552], [322, 588], [350, 630],
    [370, 760], [396, 890], [420, 1010], [462, 1068], [534, 1094], [612, 1100], [690, 1062], [770, 1036], [850, 1066], [846, 1128], [760, 1160], [664, 1176], [572, 1196], [478, 1212], [412, 1226], [384, 1260],
    [398, 1380], [414, 1500], [414, 1620], [440, 1700], [504, 1748], [596, 1786], [688, 1772], [752, 1742], [794, 1716]];
  const route = cr(way, 8), nearR = (x: number, y: number, d = 16) => route.some(([a, b]) => Math.abs(a - x) < d && Math.abs(b - y) < d);
  const T = (x: number, y: number, t: string, a = "middle") => add(x, y, `<text class="pl" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`);
  const ok = (x: number, y: number) => inOpen(x, y) && !inGap(y) && !seaN(x, y) && !seaS(x, y) && !inW(x, y) && !nearR(x, y);
  const forest = (x: number, y: number, n: number, w = 60, h = 26) => { for (let i = 0; i < n; i++) { const tx = x + r() * w, ty = y + r() * h; if (ok(tx, ty)) add(tx, ty, gsym[r() < .5 ? "pine" : "tree"](+tx.toFixed(1), +ty.toFixed(1))); } };
  const hills = (x: number, y: number, n: number, dx = 24) => { for (let i = 0; i < n; i++) { const hx = x + i * dx + (r() - .5) * 6, hy = y + Math.sin(i * 1.3) * 5; if (ok(hx, hy)) add(hx, hy, gsym.hill(+hx.toFixed(1), +hy.toFixed(1))); } };
  const town = (x: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const hx = +(x + (i % 4) * 8 + r() * 3).toFixed(1), hy = +(y + Math.floor(i / 4) * 9 + r() * 2).toFixed(1); add(hx, hy, gsym.house(hx, hy)); } };
  longs.push(`<rect class="landE" x="-40" y="-40" width="1040" height="${ETOT + 80}"/>`);
  // terrain stipple on land
  for (let i = 0; i < 3400; i++) { const x = r() * 960, y = r() * ETOT; if (!inGap(y) && !seaN(x, y) && !seaS(x, y) && !inW(x, y)) add(x, y, `<circle class="stp" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r=".7"/>`); }
  // the seas: the two outer corners and the gulf, all with the same coast: waterline, dotted depth lines following it, hatching inland
  const shore = (c: Pt[], sx: number, sy: number) => {
    let g = `<path class="wl" style="stroke-opacity:.28" d="${P(c.map(([x, y]) => [x + sx * 5, y + sy * 5]))}"/>`;
    [16, 34, 56].forEach((o) => (g += `<path class="dc" d="${P(c.map(([x, y]) => [x + sx * o * .75, y + sy * o * .75]))}"/>`));
    g += `<path class="coast" d="${P(c)}"/>`;
    c.forEach(([x, y], i) => { if (i % 2) for (let k = 0; k < 3; k++) g += `<line class="hat" x1="${(x - sx * (2 + k)).toFixed(1)}" y1="${(y - sy * (1 + k * 2)).toFixed(1)}" x2="${(x - sx * (8 + k)).toFixed(1)}" y2="${(y - sy * (4 + k * 2)).toFixed(1)}"/>`; });
    return g;
  };
  [`${P(coastN)}L-40 -40Z`, `${P(coastS)}L1010 1900Z`, `${P(coastG)}Z`].forEach((d) => longs.push(`<path class="wpaper" d="${d}"/><path class="wat" d="${d}"/>`));
  longs.push(shore(coastN, -1, -1) + shore(coastS, 1, 1));
  // the gulf's shore: depth lines step out toward open water, which lies west
  {
    let g = `<path class="wl" style="stroke-opacity:.28" d="${P(coastG.map(([x, y]) => [x - 6, y]))}"/>`;
    [20, 44, 72].forEach((o) => (g += `<path class="dc" d="${P(coastG.map(([x, y]) => [x - o * (.4 + .6 * Math.min(1, (x + 40) / 300)), y + (y < 1228 ? 1 : -1) * o * .35]))}"/>`));
    g += `<path class="coast" d="${P(coastG)}"/>`;
    coastG.forEach(([x, y], i) => { if (i % 2) for (let k = 0; k < 3; k++) g += `<line class="hat" x1="${(x + 2 + k).toFixed(1)}" y1="${(y + (y < 1228 ? -1 : 1) * (1 + k * 2)).toFixed(1)}" x2="${(x + 8 + k).toFixed(1)}" y2="${(y + (y < 1228 ? -1 : 1) * (4 + k * 2)).toFixed(1)}"/>`; });
    longs.push(g);
  }
  const sn: Pt[] = [];
  const sound = (x: number, y: number) => { if (sn.some(([a, b]) => Math.abs(a - x) < 24 && Math.abs(b - y) < 14)) return; sn.push([x, y]); add(x, y, `<text class="snd" x="${x.toFixed(0)}" y="${y.toFixed(0)}">${Math.round(4 + r() * 16)}</text>`); };
  for (let i = 0; i < 500 && sn.length < 20; i++) { const n = r() < .5, x = n ? r() * 340 : 700 + r() * 260, y = n ? r() * 320 : 1450 + r() * 410; if ((n ? seaN(x, y) : seaS(x, y)) && !inGap(y) && x > 6 && x < 950) sound(x, y); }
  ([[30, 1092], [92, 1118], [40, 1160], [140, 1150], [200, 1182], [60, 1206], [214, 1290], [150, 1336], [40, 1356], [94, 1380], [24, 1300]] as Pt[]).forEach(([x, y]) => { if (!inGap(y)) sound(x, y); });
  // a couple of wave marks on the open water
  ([[70, 1132], [180, 1214], [36, 1324], [190, 1306]] as Pt[]).forEach(([x, y]) => { if (!inGap(y)) add(x, y, `<path class="wave" d="M${x - 8} ${y}q4 -4 8 0q4 4 8 0"/>`); });
  // a river from the lake's west shore to the north-west sea; the road crosses it on a bridge
  const river = sm([[412, 580], [366, 550], [304, 516], [250, 472], [206, 410], [166, 340], [120, 284], [70, 240]], 6);
  longs.push(`<path class="riv" d="${P(river)}"/><path class="riv2" d="${P(river)}"/>`);
  const lakeD = `${P(lake)}Z`;
  {
    let g = `<path class="wpaper" d="${lakeD}"/><path class="wat" d="${lakeD}"/>`;
    [.72, .46, .22].forEach((s) => (g += `<path class="dc" d="${P(lake.map(([x, y]) => [lx + (x - lx) * s, ly + (y - ly) * s]))}Z"/>`));
    g += `<path class="coast" d="${lakeD}"/>`;
    lake.forEach(([x, y]) => { const dx = (x - lx) / 156, dy = (y - ly) / 96, L = Math.hypot(dx, dy) || 1; g += `<line class="hat" x1="${(x + dx / L * 2).toFixed(1)}" y1="${(y + dy / L * 2).toFixed(1)}" x2="${(x + dx / L * 8).toFixed(1)}" y2="${(y + dy / L * 8).toFixed(1)}"/>`; });
    longs.push(g);
  }
  T(lx + 10, 562, "Lake of Forethought"); T(96, 1098, "Western Gulf");
  // the boat on the gulf, with its wake; Atlantis, sunk further in
  const [sx, sy] = [150, 1190];
  add(sx, sy, `<path class="sym" d="M${sx - 13} ${sy}h26l-5 6h-16ZM${sx} ${sy}v-24M${sx} ${sy - 23}l11 18h-11M${sx - 1} ${sy - 21}l-9 15h9"/><path class="ray" d="M${sx + 16} ${sy + 4}q14 4 28 0q12 -4 22 2"/>`);
  const [ax, ay] = [118, 1318];
  add(ax, ay, `<circle class="atl" cx="${ax}" cy="${ay}" r="15"/><path class="sym" d="M${ax - 8} ${ay + 6}v-9l2 -2M${ax - 3} ${ay + 6}v-13M${ax + 2} ${ay + 6}v-6l1 -1M${ax + 7} ${ay + 6}v-11M${ax - 11} ${ay + 6}h22"/><text class="pl" x="${ax}" y="${ay + 30}" text-anchor="middle">Atlantis?</text>`);
  // the compass rose, once, in the foot of sheet 01's first panel
  const [rx, ry] = [84, 524];
  let rg = `<circle class="wpaper" cx="${rx}" cy="${ry}" r="44"/><circle class="rose" cx="${rx}" cy="${ry}" r="44"/><circle class="rose" cx="${rx}" cy="${ry}" r="38"/>`;
  for (let a = 0; a < 360; a += 10) { const t = a * Math.PI / 180, l = a % 30 ? 3 : 6; rg += `<line class="rose" x1="${rx + Math.cos(t) * 38}" y1="${ry + Math.sin(t) * 38}" x2="${rx + Math.cos(t) * (38 - l)}" y2="${ry + Math.sin(t) * (38 - l)}"/>`; }
  for (let a = 0; a < 360; a += 45) {
    const t = a * Math.PI / 180, L = a % 90 ? 20 : 34, w = .16, tip: Pt = [rx + Math.cos(t) * L, ry + Math.sin(t) * L];
    rg += `<path class="rosef" d="${P([[rx, ry], [rx + Math.cos(t + w) * 7, ry + Math.sin(t + w) * 7], tip])}Z"/><path class="rose" d="${P([[rx, ry], [rx + Math.cos(t - w) * 7, ry + Math.sin(t - w) * 7], tip])}Z"/>`;
  }
  add(rx, ry, rg + `<text x="${rx - 3}" y="${ry - 48}" style="font-size:7px;fill-opacity:.6">N</text>`);
  // sheet 01, kept calm: Woodlands under the hills, ringed by trees; the Old Temple; the bridge
  hills(704, 326, 6, 26);
  const [wx, wy] = [800, 398];
  town(wx - 14, wy - 8, 8);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI + .2, tx = wx + Math.cos(a) * (40 + (i % 2) * 6), ty = wy + 4 + Math.sin(a) * 26; if (!nearR(tx, ty, 10)) add(tx, ty, gsym[i % 2 ? "pine" : "tree"](+tx.toFixed(1), +ty.toFixed(1))); }
  add(wx + 22, wy - 22, `<path class="sym" d="M${wx + 22} ${wy - 12}v-12l8 3l-8 3"/>`);
  T(wx, wy + 44, "Woodlands");
  add(wx - 12, wy + 24, `<circle class="red" cx="${way[0][0]}" cy="${way[0][1]}" r="4.5" style="stroke-width:1.8"/>`);
  add(200, 566, gsym.temple(200, 566)); T(246, 564, "Old Temple", "start");
  add(302, 512, `<path class="brg" d="M296 500v24M308 500v24M293 498l3 2M311 498l-3 2M293 526l3 -2M311 526l-3 -2"/>`);
  // sheet 02
  add(540, 1084, gsym.forge(540, 1084)); T(540, 1056, "The Forge");
  town(770, 994, 9); T(796, 1024, "Ashwell", "start");
  add(560, 1168, gsym.windmill(560, 1168)); T(586, 1166, "Mill", "start");
  forest(680, 940, 8, 200, 30); hills(700, 1110, 5); forest(860, 1100, 6, 60, 50); hills(460, 1140, 3); forest(600, 1130, 4, 40, 20);
  // sheet 03
  add(504, 1730, gsym.tower(504, 1730)); T(504, 1702, "Watchtower");
  town(580, 1770, 8); T(612, 1814, "Lanternport");
  add(824, 1692, gsym.lighthouse(824, 1692)); T(816, 1650, "Lighthouse");
  forest(690, 1600, 10, 120, 40); hills(700, 1560, 4); forest(460, 1800, 6, 80, 30); hills(560, 1840 - 20, 2);
  const red = `<path class="red" d="${P(route)}" style="stroke-width:1.7;stroke-dasharray:6 4;stroke-linecap:round"/>`;
  const [ex, ey] = way[way.length - 1];
  const road = red + `<path class="red" d="M${ex - 9} ${ey - 9}l18 18M${ex + 9} ${ey - 9}l-18 18" style="stroke-width:2.6;stroke-linecap:round"/>`;
  return { items, longs: longs.join(""), road, red, lakeD, gulfD: P(coastG) };
})();

/** The viewBox of panel i on sheet k. */
export const mapBox = (k: number, i: number) => `${i * 320} ${etop(k)} 320 600`;

/** The inside of panel i on sheet k: the long lines, the marks near this window, and the road on top. */
export function mapPanel(k: number, i: number) {
  const x0 = i * 320, y0 = etop(k);
  const pts = GM.items.filter(([x, y]) => x > x0 - 70 && x < x0 + 390 && y > y0 - 70 && y < y0 + 670).map((it) => it[2]).join("");
  return `${GM.longs}${pts}<g class="groad">${GM.road}</g>`;
}

/** What shows on the table between sheet k and the next, once both are open: the lake's (or the gulf's) shore
 *  dotted across the gap, and the road. Its viewBox is `bridgeBox(k)`. */
export const bridge = (k: number) => `<path class="eb" d="${k ? GM.gulfD : GM.lakeD}"/>${GM.red}`;
export const bridgeBox = (k: number) => `0 ${etop(k) + EH} 960 ${EG}`;

/** Wear on one panel: scuffs along both folds, and rubbed corners on the sheet's outer edge ("l" or "r"). */
export function wear(seed: number, edge: "l" | "r" | "") {
  const r = rng(seed * 104729 + 7), dash = () => Array.from({ length: 8 }, () => (2 + r() * 26).toFixed(0)).join(" ");
  let g = `<path class="sc" d="M1.5 0V600" stroke-dasharray="${dash()}"/><path class="sc" d="M318.5 0V600" stroke-dasharray="${dash()}"/>`;
  [[0, 0], [320, 0], [0, 600], [320, 600]].filter(([x]) => (edge === "l" ? x === 0 : edge === "r" ? x === 320 : false))
    .forEach(([x, y]) => (g += `<circle cx="${x}" cy="${y}" r="${(10 + r() * 10).toFixed(1)}" fill="url(#projRub)"/>`));
  return g;
}

/** The cartouche frame behind each cover's title, in a panel-wide svg of height h. */
export const CARTOUCHE = `<path class="cartf" d="M42 22H278L294 38V106L278 122H42L26 106V38Z"/><path class="cart" d="M42 22H278L294 38V106L278 122H42L26 106V38Z"/><path class="cart" d="M46 27H274L289 42V102L274 117H46L31 102V42Z" style="stroke-opacity:.25"/>`;
