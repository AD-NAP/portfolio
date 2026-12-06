// Does the dial step down when only About and the chart are slow (lab fix 4), or only on the hero (live)?
// The real GPU with the CPU slowed (RATE, default 20x), at 2x. The page loads already past the hero, so the hero
// ring's own watcher never sees a frame. (In SwiftShader frames take over a second here, which every watcher reads
// as a pause, not as slow frames.)
//   node tools/parity/watch-check.cjs <page url> [variants, default none,4]
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const [url, list = "none,4"] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  for (const v of list.split(",")) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: +(process.env.RATE || 20) });
    const u = new URL(url); if (v !== "none") u.searchParams.set("fix", v.replace(/\+/g, ","));
    await p.goto(u.toString(), { waitUntil: "load" });
    // straight past the hero: the ring's own watcher needs 0.5 s of warm-up before it judges anything
    await p.evaluate(() => scrollTo(0, 1600 + innerHeight));
    const level = () => p.evaluate(() => document.querySelector(".hero12").dataset.quality);
    const seen = [];
    for (let i = 0; i < 8; i++) { await p.waitForTimeout(1000); seen.push(await level()); }
    // then the chart, playing
    await p.evaluate(() => { const e = document.getElementById("experience"); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 1.1); });
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(1000); seen.push(await level()); }
    console.log(`${v}: level each second (8 s on About, then 6 s on the chart): ${seen.join(" ")}`);
    await ctx.close();
  }
  await b.close();
})();
