// What the parity shots can't see in the hero: clicking the sun spins the ring faster (and the pointer
// cursor shows over it), a small wheel scroll past the sunset glides to About and back, and a reload
// mid-page comes back in the right state.
// node tools/parity/hero-check.cjs <page url>
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
// pin the quality dial to high: a test browser's slow software rendering would otherwise turn it down
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  // on the real GPU: with software WebGL a frame can take over a second, and the glide timing is not like a real browser
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  // wait until the scroll stops moving (frames are slow in a headless browser, so a glide can take well over its 1.1 s)
  const settle = async (page) => { let last = -1, still = 0; for (let i = 0; i < 40 && still < 4; i++) { await page.waitForTimeout(250); const y = await page.evaluate(() => scrollY); still = y === last ? still + 1 : 0; last = y; } return last; }; // still for 1 s
  await p.goto(high(process.argv[2])); await p.waitForTimeout(1500);
  await p.mouse.move(720, 400); await p.waitForTimeout(100);
  const cursor = await p.evaluate(() => document.body.style.cursor);
  await p.mouse.click(720, 400); await p.mouse.click(720, 400); await p.waitForTimeout(100);
  console.log("ring", { cursor, speed: +(await p.evaluate(() => window.__ringSpeed())).toFixed(2) });
  await p.evaluate(() => scrollTo(0, 1600)); await p.waitForTimeout(400);
  await p.mouse.wheel(0, 120); await settle(p);
  console.log("glide down", await p.evaluate(() => ({ y: scrollY, aboutTop: 1600 + innerHeight })));
  await p.mouse.wheel(0, -120); await settle(p);
  console.log("glide up", await p.evaluate(() => scrollY));
  // reload while parked on About, on a fresh page (a wheel scroll still easing out would move it)
  const q = await b.newPage({ viewport: { width: 1440, height: 900 } });
  q.on("pageerror", (e) => errs.push(e.message));
  await q.goto(high(process.argv[2])); await q.waitForTimeout(1500);
  await q.evaluate(() => scrollTo(0, 1600 + innerHeight)); await q.waitForTimeout(1500);
  await q.reload(); await q.waitForTimeout(3000);
  console.log("reload on About", await q.evaluate(() => ({ y: scrollY, whole: document.querySelector(".wholeSheet").style.opacity, anims: document.querySelector(".aboutCards").getAnimations({ subtree: true }).length })));
  console.log(errs.length ? errs : "no errors"); await b.close();
})();
