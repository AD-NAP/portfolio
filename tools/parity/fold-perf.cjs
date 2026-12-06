// How long frames take while scrolling through the fold from Experience into Projects, on the real GPU with
// the CPU slowed (6x is roughly a mid-range phone). Scrolls in small steps, one per frame, like a finger.
// node tools/parity/fold-perf.cjs <page url> [cpu slowdown]
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
(async () => {
  const rate = +(process.argv[3] || 6);
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2]); await p.waitForTimeout(2000);
  // past the lift, so the drawing plays (3.5 s); then from before the hold (1.4), so the copies made there are timed too
  await p.evaluate(() => { const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 1.1); });
  await p.waitForTimeout(4500);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const top = document.getElementById("experience").getBoundingClientRect().top + scrollY;
    const start = top + innerHeight * 1.25, end = top + innerHeight * 3.15; // the hold, then the whole fold (1.5 to 3.1 screens)
    const times = [];
    let last = performance.now();
    for (let y = start; y <= end; y += 12) {
      scrollTo(0, y);
      await new Promise((res) => requestAnimationFrame(() => res()));
      const now = performance.now(); times.push(now - last); last = now;
    }
    const worstAt = times.indexOf(Math.max(...times)); // which step: the first fold frame builds the copies
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    return { frames: times.length, avgMs: +avg.toFixed(1), p90Ms: +times[Math.floor(times.length * .9)].toFixed(1), worstMs: +times[times.length - 1].toFixed(1), worstAt, holdStep: Math.ceil(innerHeight * .15 / 12), firstFoldStep: Math.ceil(innerHeight * .25 / 12), fold: window.__fold, quality: document.querySelector(".hero12").dataset.quality };
  });
  console.log(`CPU ${rate}x`, r);
  await b.close();
})();
