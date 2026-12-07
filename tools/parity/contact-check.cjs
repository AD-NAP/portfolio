// Contact's move, with real wheel steps: from the end of Projects (no map open, or sheet 01, 02 or 03 open), one
// step down plays the road, the glide and the postcard; one step up goes back. Checks that the page lands on
// Contact, that the road ends on the stamp, and that going back takes the road away. Shots in <out>.
//   node tools/parity/contact-check.cjs <page url> <out dir> [none,0,1,2] [WxH,...]
const path = require("path");
const PW = process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json";
const { chromium } = require("module").createRequire(PW)("playwright");
const [url, out, which = "none,0,1,2", sizes = "1440x900,1902x911,900x1100"] = process.argv.slice(2);
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  let bad = 0;
  for (const size of sizes.split(",")) for (const start of which.split(",")) {
    const [w, h] = size.split("x").map(Number);
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem("theme", "dark"));
    await p.goto(high(url)); await p.waitForTimeout(1500);
    // the end of Projects: Contact's top less one screen
    await p.evaluate(() => { const c = document.getElementById("contact"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight); });
    await p.waitForTimeout(2500);
    if (start !== "none") {
      const r = await p.evaluate((k) => { const e = document.querySelector(`#projSheet${k} .gtg`).getBoundingClientRect(); return { x: e.x + e.width / 2, y: e.y + e.height * 0.7 }; }, +start);
      await p.mouse.click(r.x, r.y); await p.waitForTimeout(2600);
    }
    await p.mouse.move(w / 2, h / 2);
    const tag = `${size}-${start === "none" ? "none" : "open" + (+start + 1)}`;
    await p.mouse.wheel(0, 120);
    for (const ms of [250, 900, 4300]) {
      await p.waitForTimeout(ms === 250 ? 250 : ms === 900 ? 650 : 3400);
      await p.screenshot({ path: path.join(out, `${tag}-${ms}.png`) });
    }
    const res = await p.evaluate(() => {
      const c = document.getElementById("contact"), road = c.querySelector(".cTrail path"), land = c.querySelector(".cLand").getBoundingClientRect();
      const L = road.getTotalLength(), e = road.getPointAtLength(L), m = road.getScreenCTM(), end = new DOMPoint(e.x, e.y).matrixTransform(m);
      return { atContact: Math.abs(c.getBoundingClientRect().top) < 2, miss: Math.hypot(end.x - land.left, end.y - land.top), dash: road.style.strokeDasharray.length > 20 };
    });
    await p.mouse.wheel(0, -120); await p.waitForTimeout(1800);
    const backRes = await p.evaluate(() => {
      const c = document.getElementById("contact");
      return { atProjectsEnd: Math.abs(c.getBoundingClientRect().top - innerHeight) < 2, roadGone: /^0(px)?[ ,]/.test(c.querySelector(".cTrail path").style.strokeDasharray) };
    });
    await p.screenshot({ path: path.join(out, `${tag}-back.png`) });
    const ok = res.atContact && res.miss < 3 && res.dash && backRes.atProjectsEnd && backRes.roadGone && !errs.length;
    if (!ok) bad++;
    console.log(`${tag}: ${ok ? "ok" : "FAIL"}`, JSON.stringify({ ...res, miss: +res.miss.toFixed(1), ...backRes, errors: errs }));
    await ctx.close();
  }
  await b.close();
  console.log(bad ? `${bad} failed` : "all passed");
})();
