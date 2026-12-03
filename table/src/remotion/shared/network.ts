// Singapore's rail network as data, for any video in this kit: draw the map at any date.
// Sources: videos/mrt-history/sources.md sections 5 and 10 (station coordinates from Wikidata, rounded; schematic only).
// A stretch opens at `opened` (a decimal year). Its `dots` new stations are spread evenly along its path; the first
// stretch of a line counts its start station too. Waypoints are named stations, so rings and labels find them.

export type LineCode = "NS" | "EW" | "NE" | "CC" | "DT" | "TE" | "LRT" | "JR" | "CR" | "RTS";

export const LINES: Record<LineCode, { name: string; color: string; dark: string }> = {
  NS: { name: "North-South Line", color: "#d42e12", dark: "#8f1f0c" },
  EW: { name: "East-West Line", color: "#009645", dark: "#00642e" },
  NE: { name: "North East Line", color: "#9900aa", dark: "#640070" },
  CC: { name: "Circle Line", color: "#fa9e0d", dark: "#a86906" },
  DT: { name: "Downtown Line", color: "#005ec4", dark: "#003e82" },
  TE: { name: "Thomson-East Coast Line", color: "#9d5b25", dark: "#683c18" },
  LRT: { name: "LRT", color: "#748477", dark: "#4b564d" },
  JR: { name: "Jurong Region Line", color: "#0099aa", dark: "#006570" },
  CR: { name: "Cross Island Line", color: "#97c616", dark: "#64830e" },
  RTS: { name: "RTS Link", color: "#87ceeb", dark: "#4f8ba3" },
};

// [lat, lon]
export const STATIONS: Record<string, [number, number]> = {
  "Jurong East": [1.3334, 103.7421], "Bukit Batok": [1.3492, 103.7497], "Choa Chu Kang": [1.3851, 103.7443], Kranji: [1.425, 103.7619],
  Woodlands: [1.4371, 103.7865], Sembawang: [1.449, 103.8202], Yishun: [1.4295, 103.8352], "Yio Chu Kang": [1.3819, 103.8448],
  "Ang Mo Kio": [1.37, 103.8495], Bishan: [1.3512, 103.8485], Braddell: [1.3404, 103.847], "Toa Payoh": [1.3328, 103.8475],
  Novena: [1.3204, 103.8438], Newton: [1.313, 103.8384], Orchard: [1.3031, 103.8314], Somerset: [1.3007, 103.839],
  "Dhoby Ghaut": [1.2992, 103.8457], "City Hall": [1.2932, 103.8522], "Raffles Place": [1.2839, 103.8514], "Marina Bay": [1.2753, 103.8547],
  "Marina South Pier": [1.2709, 103.8633], "Tuas Link": [1.3469, 103.6375], "Gul Circle": [1.3196, 103.6607], "Joo Koon": [1.3277, 103.6785],
  Pioneer: [1.3376, 103.6972], "Boon Lay": [1.3386, 103.7058], Lakeside: [1.3446, 103.7211], Clementi: [1.315, 103.7653],
  "Buona Vista": [1.3068, 103.7904], "Tiong Bahru": [1.2861, 103.827], "Outram Park": [1.2806, 103.84], "Tanjong Pagar": [1.2764, 103.8457],
  Bugis: [1.3002, 103.8562], "Paya Lebar": [1.3178, 103.8924], Bedok: [1.324, 103.93], "Tanah Merah": [1.3274, 103.9463],
  Tampines: [1.3525, 103.9453], "Pasir Ris": [1.3724, 103.9494], Expo: [1.3355, 103.9618], "Changi Airport": [1.3575, 103.9883],
  HarbourFront: [1.2653, 103.8222], Chinatown: [1.2849, 103.844], "Little India": [1.3067, 103.8492], Serangoon: [1.3499, 103.8731],
  Hougang: [1.3713, 103.8922], Sengkang: [1.3917, 103.8956], Punggol: [1.4053, 103.9025], "Punggol Coast": [1.4153, 103.9111],
  "Bras Basah": [1.2969, 103.8506], Promenade: [1.2925, 103.8608], Stadium: [1.3029, 103.8753], MacPherson: [1.3267, 103.89],
  Bartley: [1.3425, 103.88], Marymount: [1.3491, 103.8395], Caldecott: [1.3378, 103.8394], "Botanic Gardens": [1.3225, 103.8154],
  "Kent Ridge": [1.2934, 103.7844], Keppel: [1.27, 103.8304], Cantonment: [1.2728, 103.8367], "Prince Edward Road": [1.2733, 103.8473],
  Bayfront: [1.2825, 103.8594], "Bukit Panjang": [1.3786, 103.7617], "Beauty World": [1.3411, 103.7758], Stevens: [1.3201, 103.826],
  Rochor: [1.3038, 103.8526], "Fort Canning": [1.2919, 103.8452], Bendemeer: [1.3139, 103.8631], "Bedok North": [1.3345, 103.9183],
  "Upper Changi": [1.3425, 103.9617], Xilin: [1.333, 103.963], "Sungei Bedok": [1.324, 103.956], "Woodlands North": [1.4482, 103.7851],
  "Woodlands South": [1.4273, 103.7939], Springleaf: [1.3981, 103.8181], Lentor: [1.3847, 103.8367], Mayflower: [1.3721, 103.8368],
  "Bright Hill": [1.3638, 103.8351], "Gardens by the Bay": [1.2783, 103.868], "Tanjong Rhu": [1.2971, 103.8731], "Marine Parade": [1.3027, 103.9052],
  Bayshore: [1.3147, 103.9437], "Bedok South": [1.3166, 103.9483], Senja: [1.3827, 103.7623], Tengah: [1.3664, 103.73], Tawas: [1.3506, 103.6919],
  "Peng Kang Hill": [1.3433, 103.6786], "Nanyang Gateway": [1.3536, 103.6867], "Pandan Reservoir": [1.32, 103.745], "Aviation Park": [1.3699, 104.0031],
  Loyang: [1.3719, 103.9719], "Teck Ghee": [1.3656, 103.8436], "King Albert Park": [1.3358, 103.7836], "Turf City": [1.3408, 103.7944],
  "Jurong Lake District": [1.337, 103.732], "Bukit Chagar": [1.468, 103.764],
  // LRT loop waypoints (schematic rings, not stations)
};

// An LRT loop: a ring of waypoints through a station, round a centre, starting and ending at the station.
function ring(tag: string, station: string, centre: [number, number], n = 10): string[] {
  const [la, lo] = STATIONS[station];
  const a0 = Math.atan2(la - centre[0], lo - centre[1]);
  const r = Math.hypot(la - centre[0], lo - centre[1]);
  const names = [station];
  for (let k = 1; k < n; k++) {
    const a = a0 + (2 * Math.PI * k) / n;
    const name = `${tag} ${k}`;
    STATIONS[name] = [centre[0] + r * Math.sin(a), centre[1] + r * Math.cos(a)];
    names.push(name);
  }
  return [...names, station];
}

export type Stretch = { line: LineCode; path: string[]; opened: number; dots: number; label: string; future?: boolean };

// Dates as decimal years: 7 Nov 1987 = 1987.85 and so on. Medium-confidence days (sources.md) only move a line by days.
export const STRETCHES: Stretch[] = [
  // The initial system, 1987 to 1990: 42 stations
  { line: "NS", path: ["Yio Chu Kang", "Ang Mo Kio", "Bishan", "Braddell", "Toa Payoh"], opened: 1987.85, dots: 5, label: "7 Nov 1987" },
  { line: "NS", path: ["Toa Payoh", "Novena", "Newton", "Orchard", "Somerset", "Dhoby Ghaut", "City Hall", "Raffles Place"], opened: 1987.95, dots: 7, label: "Dec 1987" },
  { line: "EW", path: ["Raffles Place", "Tanjong Pagar", "Outram Park"], opened: 1987.95, dots: 2, label: "Dec 1987" },
  { line: "EW", path: ["Outram Park", "Tiong Bahru", "Buona Vista", "Clementi"], opened: 1988.2, dots: 6, label: "Mar 1988" },
  { line: "EW", path: ["Clementi", "Jurong East", "Lakeside"], opened: 1988.85, dots: 3, label: "Nov 1988" },
  { line: "NS", path: ["Yio Chu Kang", "Yishun"], opened: 1988.97, dots: 2, label: "Dec 1988" },
  { line: "EW", path: ["City Hall", "Bugis", "Paya Lebar", "Bedok", "Tanah Merah"], opened: 1989.85, dots: 9, label: "Nov 1989" },
  { line: "NS", path: ["Raffles Place", "Marina Bay"], opened: 1989.85, dots: 1, label: "Nov 1989" },
  { line: "EW", path: ["Tanah Merah", "Tampines", "Pasir Ris"], opened: 1989.96, dots: 3, label: "Dec 1989" },
  { line: "NS", path: ["Jurong East", "Bukit Batok", "Choa Chu Kang"], opened: 1990.19, dots: 3, label: "Mar 1990" },
  { line: "EW", path: ["Lakeside", "Boon Lay"], opened: 1990.51, dots: 1, label: "Jul 1990" },
  // Filling the map
  { line: "NS", path: ["Choa Chu Kang", "Kranji", "Woodlands", "Sembawang", "Yishun"], opened: 1996.11, dots: 6, label: "1996" },
  { line: "LRT", path: ["Choa Chu Kang", "Bukit Panjang", ...ring("BP", "Bukit Panjang", [1.3835, 103.7665])], opened: 1999.85, dots: 6, label: "1999" },
  { line: "EW", path: ["Tanah Merah", "Expo"], opened: 2001.0, dots: 1, label: "2001" },
  { line: "EW", path: ["Expo", "Changi Airport"], opened: 2002.1, dots: 1, label: "Feb 2002" },
  { line: "LRT", path: [...ring("SKW", "Sengkang", [1.3915, 103.8895]), ...ring("SKE", "Sengkang", [1.391, 103.9015]).slice(1)], opened: 2003.05, dots: 5, label: "2003" },
  { line: "NE", path: ["HarbourFront", "Outram Park", "Chinatown", "Dhoby Ghaut", "Little India", "Serangoon", "Hougang", "Sengkang", "Punggol"], opened: 2003.47, dots: 16, label: "Jun 2003" },
  { line: "LRT", path: [...ring("PGW", "Punggol", [1.4065, 103.8975]), ...ring("PGE", "Punggol", [1.4045, 103.908]).slice(1)], opened: 2005.0, dots: 5, label: "2005" },
  { line: "EW", path: ["Boon Lay", "Pioneer", "Joo Koon"], opened: 2009.16, dots: 2, label: "2009" },
  // Rings and downtown
  { line: "CC", path: ["Bartley", "Serangoon", "Bishan", "Marymount"], opened: 2009.4, dots: 5, label: "2009" },
  { line: "CC", path: ["Dhoby Ghaut", "Bras Basah", "Promenade", "Stadium", "Paya Lebar", "MacPherson", "Bartley"], opened: 2010.29, dots: 11, label: "2010" },
  { line: "CC", path: ["Marymount", "Caldecott", "Botanic Gardens", "Buona Vista", "Kent Ridge", "HarbourFront"], opened: 2011.77, dots: 12, label: "2011" },
  { line: "CC", path: ["Promenade", "Bayfront", "Marina Bay"], opened: 2012.04, dots: 2, label: "2012" },
  { line: "DT", path: ["Bugis", "Promenade", "Bayfront", "Chinatown"], opened: 2013.97, dots: 6, label: "2013" },
  { line: "NS", path: ["Marina Bay", "Marina South Pier"], opened: 2014.9, dots: 1, label: "2014" },
  { line: "DT", path: ["Bukit Panjang", "Beauty World", "Botanic Gardens", "Stevens", "Newton", "Little India", "Rochor", "Bugis"], opened: 2015.99, dots: 12, label: "2015" },
  { line: "EW", path: ["Joo Koon", "Gul Circle", "Tuas Link"], opened: 2017.46, dots: 4, label: "2017" },
  { line: "DT", path: ["Chinatown", "Fort Canning", "Bendemeer", "MacPherson", "Bedok North", "Tampines", "Upper Changi", "Expo"], opened: 2017.8, dots: 16, label: "2017" },
  // Today
  { line: "TE", path: ["Woodlands North", "Woodlands", "Woodlands South"], opened: 2020.08, dots: 3, label: "2020" },
  { line: "TE", path: ["Woodlands South", "Springleaf", "Lentor", "Mayflower", "Bright Hill", "Caldecott"], opened: 2021.66, dots: 6, label: "2021" },
  { line: "TE", path: ["Caldecott", "Stevens", "Orchard", "Outram Park", "Marina Bay", "Gardens by the Bay"], opened: 2022.87, dots: 11, label: "2022" },
  { line: "TE", path: ["Gardens by the Bay", "Tanjong Rhu", "Marine Parade", "Bayshore"], opened: 2024.47, dots: 7, label: "2024" },
  { line: "NE", path: ["Punggol", "Punggol Coast"], opened: 2024.94, dots: 1, label: "2024" },
  { line: "CC", path: ["HarbourFront", "Keppel", "Cantonment", "Prince Edward Road", "Marina Bay"], opened: 2026.53, dots: 3, label: "Jul 2026" },
  // What comes next (dashed until they open)
  { line: "TE", path: ["Bayshore", "Bedok South", "Sungei Bedok"], opened: 2026.98, dots: 2, label: "26 Dec 2026", future: true },
  { line: "DT", path: ["Expo", "Xilin", "Sungei Bedok"], opened: 2026.98, dots: 2, label: "26 Dec 2026", future: true },
  { line: "RTS", path: ["Woodlands North", "Bukit Chagar"], opened: 2027.1, dots: 1, label: "2027", future: true },
  { line: "JR", path: ["Choa Chu Kang", "Tengah", "Boon Lay", "Tawas"], opened: 2028.0, dots: 10, label: "2028", future: true },
  { line: "JR", path: ["Tengah", "Jurong East", "Pandan Reservoir"], opened: 2028.5, dots: 7, label: "2028", future: true },
  { line: "JR", path: ["Tawas", "Peng Kang Hill", "Nanyang Gateway"], opened: 2029.0, dots: 7, label: "2029", future: true },
  { line: "CR", path: ["Aviation Park", "Loyang", "Pasir Ris", "Hougang", "Ang Mo Kio", "Teck Ghee", "Bright Hill"], opened: 2030.0, dots: 12, label: "2030", future: true },
  { line: "CR", path: ["Bright Hill", "Turf City", "King Albert Park", "Jurong Lake District"], opened: 2032.0, dots: 6, label: "2032", future: true },
  { line: "CR", path: ["Pasir Ris", "Punggol"], opened: 2032.1, dots: 4, label: "2032", future: true },
];

// The island, a coarse outline [lat, lon] clockwise from the west. Hand-drawn for a paper map, not a survey.
export const ISLAND: [number, number][] = [
  [1.335, 103.605], [1.37, 103.63], [1.39, 103.66], [1.425, 103.69], [1.44, 103.72], [1.445, 103.755], [1.452, 103.775], [1.456, 103.8],
  [1.468, 103.83], [1.455, 103.86], [1.43, 103.875], [1.42, 103.89], [1.418, 103.91], [1.405, 103.93], [1.39, 103.955], [1.392, 103.98],
  [1.393, 104.0], [1.38, 104.03], [1.36, 104.042], [1.333, 104.03], [1.32, 103.99], [1.313, 103.96], [1.302, 103.93], [1.296, 103.9],
  [1.284, 103.875], [1.268, 103.865], [1.264, 103.84], [1.264, 103.82], [1.27, 103.8], [1.28, 103.77], [1.29, 103.75], [1.3, 103.72],
  [1.305, 103.69], [1.29, 103.66], [1.28, 103.64], [1.3, 103.62], [1.32, 103.605],
];
export const ISLETS: [number, number][][] = [
  // Sentosa
  [[1.258, 103.808], [1.259, 103.83], [1.252, 103.842], [1.245, 103.835], [1.247, 103.815]],
  // Jurong Island
  [[1.28, 103.675], [1.275, 103.71], [1.255, 103.715], [1.25, 103.69], [1.262, 103.67]],
  // Pulau Ubin
  [[1.42, 103.935], [1.418, 103.975], [1.405, 103.985], [1.402, 103.95]],
];
// The far shore across the Strait of Johor, for the RTS Link
export const JOHOR: [number, number][] = [
  [1.468, 103.6], [1.458, 103.68], [1.457, 103.74], [1.459, 103.765], [1.462, 103.8], [1.474, 103.83], [1.47, 103.85], [1.46, 103.9], [1.45, 103.96],
  [1.45, 104.05], [1.52, 104.05], [1.52, 103.6],
];

// Map plane: x east, y north, in map units. 1 unit = about 3.1 km.
export const MAP = { lon0: 103.825, lat0: 1.35, k: 36 };
export const project = ([lat, lon]: [number, number]): [number, number] => [(lon - MAP.lon0) * MAP.k, (lat - MAP.lat0) * MAP.k];
export const at = (name: string): [number, number] => {
  const s = STATIONS[name];
  if (!s) throw new Error(`no station ${name}`);
  return project(s);
};

// Points along a stretch's path, and where its dots sit (evenly by length).
export const pathOf = (s: Stretch) => s.path.map(at);
export const lengthOf = (pts: [number, number][]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
export const pointAt = (pts: [number, number][], t: number): [number, number] => {
  let d = t * lengthOf(pts);
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (d <= seg || i === pts.length - 1) {
      const u = seg ? Math.min(1, d / seg) : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
    }
    d -= seg;
  }
  return pts[pts.length - 1];
};
const firsts = new Set<number>();
{
  const seen = new Set<LineCode>();
  // the first stretch of a line counts its start station, unless that station was already opened by another line (EW starts at Raffles Place)
  STRETCHES.forEach((s, i) => { if (!seen.has(s.line)) { seen.add(s.line); if (s.line !== "EW") firsts.add(i); } });
}
export const dotsOf = (i: number): [number, number][] => {
  const s = STRETCHES[i];
  const pts = pathOf(s);
  const n = s.dots;
  if (s.line === "LRT") return Array.from({ length: n }, (_, k) => pointAt(pts, (k + 0.5) / n));
  return firsts.has(i) ? Array.from({ length: n }, (_, k) => pointAt(pts, n === 1 ? 1 : k / (n - 1))) : Array.from({ length: n }, (_, k) => pointAt(pts, (k + 1) / n));
};

// Checks against the facts
const initial = STRETCHES.filter((s) => s.opened < 1991);
const initialDots = initial.reduce((a, s) => a + s.dots, 0);
if (initialDots !== 42) throw new Error(`initial system: ${initialDots} stations, not 42`);
if (STRETCHES[0].dots !== 5) throw new Error("first stretch: five stations");
if (STRETCHES[1].dots + STRETCHES[2].dots !== 9) throw new Error("second stretch: nine stations");
if (STRETCHES.find((s) => s.opened === 1996.11)!.dots !== 6) throw new Error("Woodlands extension: six stations");
STRETCHES.forEach((s) => s.path.forEach(at));
for (let i = 1; i < STRETCHES.length; i++) if (STRETCHES[i].opened < STRETCHES[i - 1].opened) throw new Error(`stretches out of date order at ${i}`);
