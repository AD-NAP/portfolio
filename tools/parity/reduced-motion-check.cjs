// Reduced motion: at rest, nothing moves on its own (two shots 1.2 s apart must match), About shows complete, and every
// step jumps. Shots in <out>.   node tools/parity/reduced-motion-check.cjs <out dir>  (against the dev server on 5340)
const { chromium } = require("module").createRequire("C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("http://localhost:5340/portfolio/?quality=high"); await p.waitForTimeout(2000);
  const same = async (name) => { const a = await p.screenshot(); await p.waitForTimeout(1200); const c = await p.screenshot(); let d = 0; for (let i = 0; i < a.length && i < c.length; i++) if (a[i] !== c[i]) d++; await p.screenshot({ path: `${out}/rm-${name}.png` }); return d === 0 && a.length === c.length ? "still" : "MOVES"; };
  const res = { hero: await same("hero") };
  await p.mouse.move(720, 450);
  const step = async () => { const t = Date.now(), y0 = await p.evaluate(() => scrollY); await p.mouse.wheel(0, 100); await p.waitForTimeout(150); return `${y0}>${await p.evaluate(() => scrollY)} in ${Date.now() - t}ms`; };
  res.toAbout = await step(); await p.waitForTimeout(1500);
  res.about = await same("about");
  // the end state: the middle moved left, the note written out, the button shown, Claude's sticker still tucked away
  res.aboutShown = await p.evaluate(() => [getComputedStyle(document.querySelector(".wholeSheet .centre")).translate, getComputedStyle(document.querySelector(".aboutCol .typed:last-child")).clipPath, getComputedStyle(document.querySelector(".claudeBtn")).opacity, getComputedStyle(document.querySelector(".roast")).visibility].join(" | "));
  res.toChart = await step(); await p.waitForTimeout(1500);
  res.chart = await same("chart");
  res.toProjects = await step(); await p.waitForTimeout(1500);
  res.toContact = await step(); await p.waitForTimeout(1500);
  res.contact = await same("contact");
  console.log(res, errs); await b.close();
})();
