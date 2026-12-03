// Build "Singapore on Paper", the table behind the title block: npm run -s table
// Source: table/src (moved from video-studio-code, see table/SOURCE.md). Writes assets/table/table.js and table.css,
// which are committed: the site itself keeps no build step.
// - live.src.html is split: its <style> becomes table.css, scoped under #table-view; its markup goes into table.js.
// - the video's popup.ts imports ./studio (React and Remotion); the browser gets a small shim instead.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";

const at = (f) => fileURLToPath(new URL(f, import.meta.url));
const SRC = at("../table/src/");
const OUT = at("../assets/table/");
const html = readFileSync(SRC + "artifact/live/live.src.html", "utf8");
if (/—/.test(html + readFileSync(SRC + "artifact/live/facts.ts", "utf8"))) throw new Error("em dash in the table's text");

// ---- check every event's shown date against its time on the clock (from the prototype's build-live.mjs)
{
  const f = await build({ entryPoints: [SRC + "artifact/live/facts.ts"], bundle: true, format: "esm", platform: "node", write: false, logLevel: "warning" });
  const { TOPICS } = await import("data:text/javascript;base64," + Buffer.from(f.outputFiles[0].text).toString("base64"));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let n = 0;
  for (const t of TOPICS) for (const e of t.events) {
    const yr = Math.floor(e.at), m = e.date.match(/(\d{4})(s?)/);
    if (!m) throw new Error(`${t.id}.${e.id}: no year in "${e.date}"`);
    if (m[2] ? !(yr >= +m[1] && yr < +m[1] + 10) : +m[1] !== yr) throw new Error(`${t.id}.${e.id}: "${e.date}" vs ${e.at.toFixed(2)}`);
    const mm = e.date.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}/);
    if (mm && MON[Math.floor((e.at - yr) * 12)] !== mm[1]) throw new Error(`${t.id}.${e.id}: month "${e.date}" vs ${e.at.toFixed(3)}`);
    if (!e.where) throw new Error(`${t.id}.${e.id}: no place`);
    n++;
  }
  console.log("facts ok:", n, "events");
}

// ---- CSS: every rule scoped under #table-view, so nothing leaks into the portfolio (or in from it)
const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const scopeSel = (sel) => sel.split(",").map((s) => {
  s = s.trim();
  if (s === ":root" || s === "body" || s === "html") return "#table-view";
  if (s.startsWith("body.")) return "#table-view" + s.slice(4);          // body.ready .loading -> #table-view.ready .loading
  return "#table-view " + s;
}).join(", ");
const scope = (css) => {
  let out = "", i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) { out += css.slice(i); break; }
    const head = css.slice(i, open), sel = head.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (sel.startsWith("@media")) {                                       // scope the rules inside
      let depth = 1, j = open + 1;
      while (depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
      out += head + "{" + scope(css.slice(open + 1, j - 1)) + "}";
      i = j; continue;
    }
    const close = css.indexOf("}", open);
    if (sel.startsWith("@keyframes")) {                                   // keep as it is (frames are one level deep)
      let depth = 1, j = open + 1;
      while (depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
      out += head + "{" + css.slice(open + 1, j - 1) + "}"; i = j; continue;
    }
    const lead = head.slice(0, head.length - head.trimStart().length), comments = (head.match(/\/\*[\s\S]*?\*\//g) || []).join("\n");
    if (sel === "html, body") { i = close + 1; continue; }                // the portfolio owns the page
    out += lead + (comments ? comments + "\n" : "") + scopeSel(sel) + " " + css.slice(open, close + 1);
    i = close + 1;
  }
  return out;
};
const css = "/* Singapore on Paper: built by tools/build-table.mjs from table/src/artifact/live/live.src.html. Do not edit. */\n" + scope(style).trim() + "\n";

// ---- JS: the markup between </style> and <script>, served to entry.ts as a module
const markup = html.slice(html.indexOf("</style>") + 8, html.indexOf("<script>")).trim();
const shim = { name: "studio-shim", setup(b) {
  b.onResolve({ filter: /^\.\/studio$/ }, (a) => (/popup\.ts$/.test(a.importer) ? { path: SRC + "artifact/live/shim-studio.ts" } : undefined));
  b.onResolve({ filter: /^table:markup$/ }, () => ({ path: "markup", namespace: "table" }));
  b.onLoad({ filter: /.*/, namespace: "table" }, () => ({ contents: `export default ${JSON.stringify(markup)};`, loader: "js" }));
} };
const out = await build({ entryPoints: [SRC + "entry.ts"], bundle: true, format: "iife", platform: "browser", target: "es2020", minify: true, write: false, plugins: [shim], legalComments: "none", logLevel: "warning" });
const js = "/* Singapore on Paper: built by tools/build-table.mjs from table/src. three.js (MIT) is bundled. Do not edit. */\n" + out.outputFiles[0].text;

mkdirSync(OUT, { recursive: true });
writeFileSync(OUT + "table.js", js);
writeFileSync(OUT + "table.css", css);
console.log(`wrote assets/table/table.js ${(js.length / 1024).toFixed(0)} KB, table.css ${(css.length / 1024).toFixed(1)} KB`);
