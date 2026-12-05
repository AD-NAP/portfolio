// How long frames take while scrolling through the About-to-Experience hand-over, on the real GPU with
// the CPU slowed (6x is roughly a mid-range phone). Scrolls in small steps, one per frame, like a finger.
// node tools/parity/handover-perf.cjs <page url> [cpu slowdown]
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
(async () => {
  const rate = +(process.argv[3] || 6);
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await p.goto(process.argv[2]); await p.waitForTimeout(2000);
  await p.evaluate(() => scrollTo(0, 1600 + innerHeight + 500)); await p.waitForTimeout(3500); // About, landed and held
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const sec = document.getElementById("experience");
    const start = scrollY, end = sec.getBoundingClientRect().top + scrollY + innerHeight; // the whole lift-off
    const times = [];
    let last = performance.now();
    for (let y = start; y <= end; y += 12) {
      scrollTo(0, y);
      await new Promise((res) => requestAnimationFrame(() => res()));
      const now = performance.now(); times.push(now - last); last = now;
    }
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    return { frames: times.length, avgMs: +avg.toFixed(1), p90Ms: +times[Math.floor(times.length * .9)].toFixed(1), worstMs: +times[times.length - 1].toFixed(1), quality: document.querySelector(".hero12").dataset.quality };
  });
  console.log(`CPU ${rate}x`, r);
  await b.close();
})();
