// Make a copy of the prototype with only concept 12: no v1..v11, no gallery list, no ?v= gate.
const fs = require("fs");
const [src, dst, ...drop] = process.argv.slice(2);
let s = fs.readFileSync(src, "utf8");
const cutFn = (name) => { // remove a top-level "function name(...) { ... }" (ends at the first line that is exactly "}")
  const a = s.indexOf(`\nfunction ${name}(`); if (a < 0) throw new Error("no " + name);
  // also remove the comment lines directly above it
  let start = a; while (true) { const prev = s.lastIndexOf("\n", start - 1); const line = s.slice(prev + 1, start); if (line.startsWith("//")) start = prev; else break; }
  const e = s.indexOf("\n}\n", a); s = s.slice(0, start) + s.slice(e + 2);
};
for (let i = 1; i <= 11; i++) cutFn("v" + i);
for (const n of drop) cutFn(n);
const ca = s.indexOf("const concepts = ["), ce = s.indexOf("];\n", ca) + 3;
s = s.slice(0, ca) + `const concepts = [["12 / Sliced ring", "", v12]];\n` + s.slice(ce);
s = s.replace(`  if (solo && Number(solo) !== i + 1) return;
`, "");
s = s.replace(`const solo = params.get("v");`, `const solo = "12"; // the only concept left`);
s = s.replace(`if (new URLSearchParams(location.search).get("v") === "12") {`, `{`);
fs.writeFileSync(dst, s);
console.log(s.split("\n").length, "lines");
