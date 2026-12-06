// Start light, scroll to the finished chart, click "Dark": the shot should match the dark chart parity shot.
// It checks the 3D stars still hear theme changes after StrictMode has mounted Experience twice.
// node tools/parity/click-theme-chart.cjs <page url> <out png>
const { chromium } = require("module").createRequire("C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
// pin the quality dial to high: a test browser's slow software rendering would otherwise turn it down
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.addInitScript(() => { localStorage.setItem("theme", "light"); window.__kurzT = 3; window.__starsT = 1; window.__expT = 1; }); // the chart drawn
  await p.goto(high(process.argv[2])); await p.waitForTimeout(1500);
  await p.evaluate(() => { const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 1.2); });
  await p.waitForTimeout(800);
  await p.click('button[data-v="dark"]'); await p.waitForTimeout(800);
  await p.evaluate(() => { window.__starsT = 1; document.getAnimations().forEach((a) => { if (a.effect && a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 600; } }); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: process.argv[3] });
  console.log(errs.length ? errs : "no errors"); await b.close();
})();
