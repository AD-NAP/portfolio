// Parity shots: the same moments of the page, so the port can be compared with the vanilla prototype.
// node tools/parity/parity.cjs <page url> <out dir>
// WAIT=ms waits longer after loading (the perf lab's fix 3 makes its shadow pictures after load, slowly in a software browser).
// Freezes everything that moves on its own: the 3D clocks (__kurzT, __starsT), the hero ring (__ringFrozen, __ringDraw),
// and every looping CSS animation. The snap glide is skipped (it animates on its own clock).
const path = require("path");
const PW = process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json";
const { chromium } = require("module").createRequire(PW)("playwright");
const [url, out] = process.argv.slice(2);
const SIZES = [[1440, 900], [1902, 911]];
// [name, how to get there]: y is a scroll position, or a function of the page
const STATES = [
  ["hero", async (p) => p.evaluate(() => scrollTo(0, 0))],
  ["sunset", async (p) => p.evaluate(() => scrollTo(0, 1600))],
  ["about", async (p) => { await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); await p.waitForTimeout(4200); }],
  ["handover", async (p) => p.evaluate(() => { const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * .3); })],
  // the drawing plays on its own clock once the page is a little past the lift (1.02 screens); __expT holds it
  ["chart-mid", async (p) => p.evaluate(() => { window.__expT = .5; const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 1.1); })],
  ["chart", async (p) => p.evaluate(() => { window.__expT = 1; const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 1.2); })],
  // Contact, landed on directly: shown complete, with no road (the road only plays from the end of Projects)
  ["contact", async (p) => { await p.evaluate(() => { const c = document.getElementById("contact"); scrollTo(0, c.getBoundingClientRect().top + scrollY); }); await p.waitForTimeout(300); }],
];
// pin the quality dial to high: a test browser's slow software rendering would otherwise turn it down
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const report = [];
  for (const theme of ["light", "dark"]) for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    await p.addInitScript((t) => { localStorage.setItem("theme", t); window.__kurzT = 3; window.__starsT = 1; }, theme);
    await p.goto(high(url)); await p.waitForTimeout(+(process.env.WAIT || 800));
    for (const [name, go] of STATES) {
      await go(p); await p.waitForTimeout(500);
      await p.evaluate(() => { window.__kurzT = 3; window.__starsT = 1; document.getAnimations().forEach((a) => { if (a.effect && a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 600; } }); window.__ringFrozen = 1; if (window.__ringDraw) window.__ringDraw(5); });
      await p.waitForTimeout(150);
      await p.screenshot({ path: path.join(out, `${theme}-${w}-${name}.png`) });
    }
    report.push(`${theme} ${w}x${h}: ${errs.length ? errs.join(" | ") : "no errors"}`);
    await p.close();
  }
  console.log(report.join("\n")); await b.close();
})();
