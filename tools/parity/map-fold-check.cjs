// Open map k (02, 03), scroll up: it folds, then the Experience fold plays back from sheet k's cover; scroll down: it
// lands on k and the other two drop in. Shots in <out>.   node tools/parity/map-fold-check.cjs <out dir>
const { chromium } = require("module").createRequire("C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const out = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  let bad = 0;
  for (const k of [1, 2]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem("theme", "dark"));
    await p.goto("http://localhost:5340/portfolio-redesign/?quality=high"); await p.waitForTimeout(1500);
    await p.evaluate(() => { const e = document.getElementById("projects"); scrollTo(0, e.getBoundingClientRect().top + scrollY); }); await p.waitForTimeout(2500);
    const r = await p.evaluate((k) => { const e = document.querySelector(`#projSheet${k} .gtg`).getBoundingClientRect(); return { x: e.x + e.width / 2, y: e.y + e.height * .7 }; }, k);
    await p.mouse.click(r.x, r.y); await p.waitForTimeout(2600); await p.mouse.move(720, 450);
    await p.mouse.wheel(0, -100);
    const seen = [];
    for (let i = 0; i < 14; i++) { await p.waitForTimeout(250); seen.push(await p.evaluate(() => [document.querySelector(".projSec").dataset.mapOpen, (window.__fold ?? -1).toFixed(2), document.querySelector(".fCover .gcart i")?.textContent])); if ([1,3,5,7].includes(i)) await p.screenshot({ path: `${out}/back${k}-up${i}.png` }); }
    await p.waitForTimeout(1500);
    // and down again: it lands on sheet k
    await p.mouse.wheel(0, 100);
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(250); if (i === 4) await p.screenshot({ path: `${out}/back${k}-down.png` }); }
    await p.waitForTimeout(2000);
    const land = await p.evaluate((k) => { const s = [...document.querySelectorAll(".gi")].map((g) => g.hasAttribute("data-wait")); return { fold: window.__fold, waits: s, cover: document.querySelector(".fCover .gcart i").textContent }; }, k);
    console.log(k, JSON.stringify(seen.map((s) => s.join("|"))), JSON.stringify(land), errs);
    await p.screenshot({ path: `${out}/back${k}-landed.png` });
    await p.close();
  }
  await b.close();
})();
