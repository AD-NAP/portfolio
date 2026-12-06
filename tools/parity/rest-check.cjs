// Which loops still work when nothing on screen moves? Per second, in five resting places: the ring's frames
// (its stamps / 9), the planet's and the stars' WebGL draws, the animation frame callbacks of every loop, and the
// CSS animations still running. Run once per variant to compare, on the real GPU.
//   node tools/parity/rest-check.cjs <page url> [variants, default none,4,5,all]   (QUALITY=medium pins another level)
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const [url, list = "none,4,5,all"] = process.argv.slice(2);

// in the page, before its scripts: count draws by canvas, and animation frame requests
const counters = () => {
  const c = (window.__counts = { ring: 0, planet: 0, stars: 0, raf: 0 });
  const which = (cv) => (cv.classList.contains("starCanvas") ? "stars" : cv.closest?.(".angel") ? "planet" : null);
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const f of ["drawElements", "drawArrays"]) {
      const orig = P[f];
      P[f] = function (...a) { const w = which(this.canvas); if (w) c[w]++; return orig.apply(this, a); };
    }
  }
  // the ring stamps once per strip per frame
  const di = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (this.canvas.classList?.contains("ringCanvas")) c.ring++; return di.apply(this, a); };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => { c.raf++; return raf(fn); };
  window.__rawRaf = raf; // for the sampler, so it doesn't count itself
};
const sample = (p) => p.evaluate(async () => {
  const c = window.__counts, before = { ...c };
  // one render is many WebGL draws: sample the counters every frame and count the frames in which they grew
  let lastP = c.planet, lastS = c.stars, rp = 0, rs = 0;
  const t0 = performance.now();
  await new Promise((done) => {
    const tick = () => {
      if (c.planet > lastP) rp++; if (c.stars > lastS) rs++;
      lastP = c.planet; lastS = c.stars;
      if (performance.now() - t0 < 2000) window.__rawRaf(tick); else done();
    };
    window.__rawRaf(tick);
  });
  const s = (performance.now() - t0) / 1000;
  return {
    ring: Math.round((c.ring - before.ring) / 9 / s), planet: Math.round(rp / s), stars: Math.round(rs / s),
    rafs: Math.round((c.raf - before.raf) / s),
    css: document.getAnimations().filter((a) => a.playState === "running").length,
  };
});

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  for (const v of list.split(",")) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.addInitScript(counters);
    const u = new URL(url); u.searchParams.set("quality", process.env.QUALITY || "high"); if (v !== "none") u.searchParams.set("fix", v.replace(/\+/g, ","));
    await p.goto(u.toString()); await p.waitForTimeout(2000);
    const expTop = await p.evaluate(() => document.getElementById("experience").getBoundingClientRect().top + scrollY);
    const at = async (name, y, wait) => { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(wait); return [name, await sample(p)]; };
    const rows = [
      await at("hero", 0, 500),
      await at("about", 1600 + 900, 5000),
      await at("chart", expTop + 900 * 1.2, 5000),
      await at("projects", expTop + 900 * 3.2, 2500),
      await at("further", expTop + 900 * 5, 1500),
    ];
    console.log(`\n${v}: per second (ring frames, planet renders, star renders, animation frame requests by all loops, running CSS animations)`);
    for (const [n, r] of rows) console.log(`  ${n.padEnd(9)} ring ${r.ring}  planet ${r.planet}  stars ${r.stars}  rAF ${r.rafs}  css ${r.css}`);
    await p.close();
  }
  await b.close();
})();
