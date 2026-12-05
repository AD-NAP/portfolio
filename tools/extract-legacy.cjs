// One-off: split reference/index.html into the Vite app's legacy pieces (step 1 of the port).
//   src/legacy/prototype.css  the <style> block (image urls made absolute, so Vite serves them from public/)
//   src/legacy/defs.ts        the SVG filter defs from <body>, as a string
//   src/legacy/prototype.js   the page script, wrapped in startPrototype()
//   src/legacy/kurz-*.js      the 3D scripts, importing "three" from npm and wrapped in start functions
const fs = require("fs");
const R = (p) => fs.readFileSync(p, "utf8");
const html = R("reference/index.html");
fs.mkdirSync("src/legacy", { recursive: true });

const css = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style>")).replace(/url\(img\//g, "url(/img/");
fs.writeFileSync("src/legacy/prototype.css", "/* The prototype's styles, moved over unchanged (step 1 of the port). */\n" + css.trimEnd() + "\n");

const body = html.slice(html.indexOf("<body>") + 6, html.indexOf("<script>"));
const defs = body.slice(body.indexOf("<defs>"), body.indexOf("</defs>") + 7);
fs.writeFileSync("src/legacy/defs.ts", "// The prototype's shared SVG filters (grain, shadows, glow, haze).\nexport const DEFS = `" + defs.trim() + "`;\n");

const js = html.slice(html.indexOf("<script>") + 8, html.indexOf("</script>"));
const indented = js.split("\n").map((l) => (l ? "  " + l : l)).join("\n");
fs.writeFileSync("src/legacy/prototype.js",
  "// The prototype's page script, moved over unchanged and wrapped in one function (step 1 of the port).\n" +
  "// React calls it once the page shell (#gallery, #after) is on the page. It has no cleanup yet:\n" +
  "// the pieces get real init/dispose as they move into components.\n" +
  "import { startPlanet } from \"./kurz-about.js\";\nimport { startStars } from \"./kurz-stars.js\";\n\n" +
  "export function startPrototype() {\n" + indented.trimEnd() + "\n  startPlanet();\n  startStars();\n}\n");

const wrap = (file, fn, firstLine) => {
  let s = R("reference/" + file).replace(/from "\.\/vendor\/three\.module\.js"/g, 'from "three"');
  if (!fn) return fs.writeFileSync("src/legacy/" + file, s);
  const at = s.indexOf(firstLine);
  if (at < 0) throw new Error(file + ": no " + firstLine);
  const head = s.slice(0, at), rest = s.slice(at);
  fs.writeFileSync("src/legacy/" + file, head + `export function ${fn}() {\n` + rest.split("\n").map((l) => (l ? "  " + l : l)).join("\n").trimEnd() + "\n}\n");
};
wrap("kurz-kit.js");
wrap("kurz-about.js", "startPlanet", "THREE.ColorManagement.enabled = false;");
wrap("kurz-stars.js", "startStars", "const sec = document.getElementById(\"experience\");");
console.log("extracted");
