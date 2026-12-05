// What the parity shots can't see in About: the page has no duplicate ids (ten tears), one planet canvas,
// the intro plays on landing, is undone on scrolling back up and replays, and the beam lights a hovered link.
// node tools/parity/about-check.cjs <page url> <out png>
const { chromium } = require("module").createRequire("C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
// pin the quality dial to high: a test browser's slow software rendering would otherwise turn it down
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(high(process.argv[2])); await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => ({
    anims: document.querySelector(".aboutCards").getAnimations({ subtree: true }).length + document.querySelector(".wholeSheet").getAnimations({ subtree: true }).length,
    linksOp: getComputedStyle(document.querySelector(".aboutLinks")).opacity,
    fig: document.querySelector(".figure").style.opacity,
  }));
  const ids = await p.evaluate(() => { const a = [...document.querySelectorAll("[id]")].map((e) => e.id); return { n: a.length, dup: a.filter((x, i) => a.indexOf(x) !== i) }; });
  const counts = await p.evaluate(() => ({ sheets: document.querySelectorAll(".sheet12").length, tears: document.querySelectorAll(".tear").length, canvases: document.querySelectorAll(".angel canvas").length, links: document.querySelectorAll(".aboutLinks a").length }));
  console.log("ids", ids, counts);
  console.log("top", await st());
  await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); await p.waitForTimeout(3500);
  console.log("landed", await st());
  await p.evaluate(() => scrollTo(0, 1600)); await p.waitForTimeout(1500);
  console.log("back up", await st());
  await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); await p.waitForTimeout(3500);
  console.log("landed again", await st());
  await p.hover(".aboutLinks a >> nth=1"); await p.waitForTimeout(1200);
  console.log("lit", await p.evaluate(() => [...document.querySelectorAll(".aboutLinks a")].map((a) => a.className)));
  await p.screenshot({ path: process.argv[3] });
  console.log(errs.length ? errs : "no errors"); await b.close();
})();
