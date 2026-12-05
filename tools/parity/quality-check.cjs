// The quality dial and the ring's rest, on the real GPU:
//   - the ring draws every frame on the hero, and not at all once About has landed;
//   - unthrottled, the dial stays where the device started it;
//   - with the CPU slowed 6x (roughly a mid-range phone), the dial steps down.
// node tools/parity/quality-check.cjs <page url>
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const level = (p) => p.evaluate(() => document.querySelector(".hero12").dataset.quality);
// ring frames per second: count the ring canvas's stamps (one drawImage per strip per frame)
const ringFps = (p) => p.evaluate(async () => {
  const c = document.querySelector(".ringCanvas").getContext("2d"), orig = c.drawImage; let n = 0;
  c.drawImage = function (...a) { n++; return orig.apply(this, a); };
  await new Promise((r) => setTimeout(r, 1000)); c.drawImage = orig; return Math.round(n / 9);
});
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(process.argv[2]); await p.waitForTimeout(1500);
  console.log("start level", await level(p), "| ring fps on the hero", await ringFps(p));
  await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); await p.waitForTimeout(1500);
  console.log("ring fps on About", await ringFps(p));
  await p.evaluate(() => scrollTo(0, 800)); await p.waitForTimeout(5000);
  console.log("unthrottled after 5 s:", await level(p));
  const cdp = await p.context().newCDPSession(p);
  for (const rate of [6, 20]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const seen = [];
    for (let i = 0; i < 10; i++) { await p.waitForTimeout(1000); seen.push(await level(p)); }
    console.log(`CPU slowed ${rate}x: ring fps ${await ringFps(p)} (0 once on low: it holds still while scrolled), level each second:`, seen.join(" "));
  }
  await b.close();
})();
