// Start light, land on About, click "Dark": the result should match the dark parity shot of About.
const PW = process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json";
const { chromium } = require("module").createRequire(PW)("playwright");
const [url, out] = process.argv.slice(2);
// pin the quality dial to high: a test browser's slow software rendering would otherwise turn it down
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem("theme", "light"); window.__kurzT = 3; window.__starsT = 1; });
  await p.goto(high(url)); await p.waitForTimeout(800);
  await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); await p.waitForTimeout(4200);
  await p.click(".themeToggle button[data-v=dark]"); await p.waitForTimeout(900);
  await p.evaluate(() => { window.__kurzT = 3; document.getAnimations().forEach((a) => { if (a.effect && a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 600; } }); window.__ringFrozen = 1; if (window.__ringDraw) window.__ringDraw(5); });
  await p.mouse.move(0, 0); await p.waitForTimeout(150);
  await p.screenshot({ path: out + "/dark-1440-about.png" });
  console.log(await p.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem("theme"), document.querySelector(".themeToggle .on")?.dataset.v].join(" ")), errs);
  await b.close();
})();
