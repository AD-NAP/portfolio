// Contact, scrolled into right after a map opens or the maps switch: the road must be laid only once the maps have
// settled (data-map-open), and still land on the stamp. Shots in <out>.   node tools/parity/fast-scroll-check.cjs <out dir>
const { chromium } = require("module").createRequire("C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  for (const mode of ["open", "switch"]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.addInitScript(() => localStorage.setItem("theme", "dark"));
    await p.goto("http://localhost:5340/portfolio-redesign/?quality=high"); await p.waitForTimeout(1500);
    await p.evaluate(() => { const c = document.getElementById("contact"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight); }); await p.waitForTimeout(2500);
    const click = async (k) => { const r = await p.evaluate((k) => { const e = document.querySelector(`#projSheet${k} .gcart i`).getBoundingClientRect(); return { x: e.x + e.width / 2, y: e.y + e.height / 2 }; }, k); await p.mouse.click(r.x, r.y); };
    if (mode === "switch") { await click(0); await p.waitForTimeout(2600); await click(1); } else await click(1);
    await p.evaluate(() => {
      window.__log = []; const sec = document.querySelector(".projSec"), road = document.querySelector("#contact .cTrail path");
      new MutationObserver(() => window.__log.push(["map", sec.dataset.mapOpen, performance.now()])).observe(sec, { attributes: true, attributeFilter: ["data-map-open"] });
      new MutationObserver(() => window.__log.push(["road", "", performance.now()])).observe(road, { attributes: true, attributeFilter: ["d"] });
    });
    await p.waitForTimeout(150); await p.mouse.move(720, 450); await p.mouse.wheel(0, 100);
    await p.waitForTimeout(8000);
    const log = await p.evaluate(() => window.__log);
    const road = log.find((l) => l[0] === "road"), settle = log.filter((l) => l[0] === "map" && l[1] !== "moving").pop();
    const ok = road && settle && road[2] >= settle[2] && settle[1] === (mode === "open" ? "1" : "1");
    const miss = await p.evaluate(() => { const c = document.getElementById("contact"), road = c.querySelector(".cTrail path"), land = c.querySelector(".cLand").getBoundingClientRect(); const L = road.getTotalLength(), e = road.getPointAtLength(L), m = road.getScreenCTM(), end = new DOMPoint(e.x, e.y).matrixTransform(m); return Math.hypot(end.x - land.left, end.y - land.top).toFixed(1); });
    console.log(mode, ok ? "ok" : "FAIL", JSON.stringify(log.map((l) => l[0] + ":" + l[1])), "miss", miss);
    await p.mouse.wheel(0, -100); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/fast-${mode}.png` });
    await p.close();
  }
  await b.close();
})();
