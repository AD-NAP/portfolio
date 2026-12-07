// Frame times on a "MacBook": a 1440 x 900 window at 2x (a 14-inch Retina screen), through five scenes:
// the hero sunset scroll, About's intro, the hand-over to Experience, the chart playing, and the fold into
// Projects. One run per variant of the ?fix= flags, so the fixes can be compared on the same build.
// The dial is NOT pinned: where it starts and where it steps down is part of what is measured.
//   node tools/parity/mac-perf.cjs <page url> [soft|gpu] [variants] [shots dir]
//   soft: SwiftShader, software rendering, standing in for a weak integrated GPU (the default)
//   gpu:  the real GPU (reference, like the owner's PC); free: the same without the 60 Hz cap
//   variants: comma list of none, 1..5, all, and combos joined with "+" (e.g. none,1,2,1+2+5,all)
// Prints one JSON line per variant, and a table at the end. With a shots dir it also saves the hero and
// About at 2x per variant (the moving parts frozen, like the parity shots).
// Scroll scenes move the page once per frame, like a trackpad; timed scenes just watch frames.
// Env: REPEAT (runs per variant, the table shows medians; 0 only takes shots), STEP (scroll px per frame, default 16),
// CSS (extra CSS to inject, for trying things by hand), QUALITY (pin the dial: high, medium or low),
// THEME (dark or light, default dark), JSON_OUT (a file for the table's numbers), WAIT (ms before the shots).
const path = require("path");
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");

const [url, mode = "soft", list = "none,1,2,3,4,5,all", shots] = process.argv.slice(2);
const ARGS = {
  soft: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  gpu: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"],
};
// free: the real GPU without the 60 Hz cap, so a frame takes as long as its work (otherwise every scene reads 16.7 ms)
ARGS.free = [...ARGS.gpu, "--disable-gpu-vsync", "--disable-frame-rate-limit"];
const STEP = +(process.env.STEP || 16);
const inject = process.env.CSS || "";
const theme = process.env.THEME || "dark";

// a variant: none, 1..5, all, combos like 1+2+5; a trailing "p" adds fix 3's ?bakepunch (e.g. 3p, allp)
const withFix = (v) => {
  const u = new URL(url);
  if (v.endsWith("p")) { u.searchParams.set("bakepunch", ""); v = v.slice(0, -1); }
  if (v !== "none") u.searchParams.set("fix", v.replace(/\+/g, ","));
  if (process.env.QUALITY) u.searchParams.set("quality", process.env.QUALITY);
  return u.toString();
};

// in the page: frame times while scrolling from a to b, one step per frame
const scrollScene = async ([a, b, step]) => {
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  scrollTo(0, a); await frame(); await frame();
  const times = [];
  let last = performance.now();
  for (let y = a; y <= b; y += step) {
    scrollTo(0, y); await frame();
    const now = performance.now(); times.push(now - last); last = now;
  }
  return times;
};
// in the page: frame times while watching for ms
const watchScene = async (ms) => {
  const times = [], t0 = performance.now();
  let last = t0;
  while (performance.now() - t0 < ms) {
    await new Promise((r) => requestAnimationFrame(r));
    const now = performance.now(); times.push(now - last); last = now;
  }
  return times;
};
const stats = (times) => {
  const s = [...times].sort((x, y) => x - y), avg = s.reduce((x, y) => x + y, 0) / s.length;
  return { n: s.length, avg: +avg.toFixed(1), p90: +s[Math.floor(s.length * 0.9)].toFixed(1), worst: +s[s.length - 1].toFixed(1) };
};
const freeze = () => {
  window.__kurzT = 3; window.__starsT = 1;
  document.getAnimations().forEach((a) => { if (a.effect && a.effect.getTiming().iterations === Infinity) { a.pause(); a.currentTime = 600; } });
  window.__ringFrozen = 1; if (window.__ringDraw) window.__ringDraw(5);
};

const SC = ["sunset", "lights", "split", "intro", "handover", "chart", "fold", "contact"];
const LV = ["L", "M", "H"]; // the dial's level, low medium high

// one run of the five scenes on a fresh page
async function measure(b, v) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.addInitScript((t) => localStorage.setItem("theme", t), theme);
  await p.goto(withFix(v));
  if (inject) await p.addStyleTag({ content: inject });
  await p.waitForTimeout(1500);
  const level = () => p.evaluate(() => document.querySelector(".hero12").dataset.quality);
  const out = { variant: v, start: await level() };
  const scene = async (name, fn) => { const t = await fn(); out[name] = { ...stats(t), q: await level() }; };
  const expTop = await p.evaluate(() => document.getElementById("experience").getBoundingClientRect().top + scrollY);
  // 1. the sunset: the sun sinks behind the skyline, the ring spins, the windows light up
  await scene("sunset", () => p.evaluate(scrollScene, [0, 1600, STEP]));
  // 1b. the windows lighting up (the second part of the sunset), scrolled again from the start of the lights
  await scene("lights", () => p.evaluate(scrollScene, [480, 1600, STEP]));
  // 1c. the split: the strips slide away and About's tails land (one screen)
  await scene("split", () => p.evaluate(scrollScene, [1600, 1600 + 900, STEP]));
  // 2. About's intro: land on About and watch it play (the planet flies in and keeps turning)
  await scene("intro", async () => { await p.evaluate(() => scrollTo(0, 1600 + innerHeight)); return p.evaluate(watchScene, 3500); });
  // 3. the hand-over: About lifts off, its cut lines bend into the chart's arcs (stops short of the drawing)
  await scene("handover", () => p.evaluate(scrollScene, [1600 + 900 + 100, expTop + 900, STEP]));
  // 4. the chart plays on its own clock (3.5 s) once the page is a little past the lift
  await scene("chart", async () => { await p.evaluate((y) => scrollTo(0, y), expTop + 900 * 1.1); return p.evaluate(watchScene, 3800); });
  // 5. the fold: the hold (copies made), then the whole fold into Projects
  await scene("fold", () => p.evaluate(scrollScene, [expTop + 900 * 1.25, expTop + 900 * 3.15, STEP]));
  // 6. Contact: one step past the end of Projects plays the road, the glide and the postcard on their own clock
  await scene("contact", async () => {
    await p.evaluate(() => { const c = document.getElementById("contact"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const c = document.getElementById("contact"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight + 40); });
    return p.evaluate(watchScene, 4000);
  });
  out.errors = errs.length;
  await ctx.close();
  return out;
}

// the hero and About, frozen like the parity shots, into <shots>/<variant>/hero.png and about.png
async function shoot(b, v) {
  const dir = path.join(shots, v);
  require("fs").mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const s = await ctx.newPage();
  await s.addInitScript((t) => { localStorage.setItem("theme", t); window.__kurzT = 3; window.__starsT = 1; }, theme);
  await s.goto(withFix(v)); await s.waitForTimeout(+(process.env.WAIT || 3000)); // fix 3 makes its shadow pictures after load
  await s.evaluate(freeze); await s.waitForTimeout(200);
  await s.screenshot({ path: path.join(dir, "hero.png") });
  await s.evaluate(() => { window.__ringFrozen = undefined; scrollTo(0, 1600 + innerHeight); }); await s.waitForTimeout(4500);
  await s.evaluate(freeze); await s.mouse.move(0, 0); await s.waitForTimeout(300);
  await s.screenshot({ path: path.join(dir, "about.png") });
  const q = await s.evaluate(() => document.querySelector(".hero12").dataset.quality);
  await ctx.close();
  return q;
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

(async () => {
  const b = await chromium.launch({ args: ARGS[mode] });
  const repeat = +(process.env.REPEAT ?? 1); // REPEAT=3 reports the median of three runs; REPEAT=0 only takes the shots
  const rows = [];
  for (const v of list.split(",")) {
    const runs = [];
    for (let i = 0; i < repeat; i++) { const r = await measure(b, v); console.log(JSON.stringify(r)); runs.push(r); }
    if (runs.length) {
      // per scene: the median of each number over the runs, and the levels each run was at when the scene ended
      const row = { variant: v, start: runs.map((r) => LV[r.start]).join(""), errors: runs.reduce((n, r) => n + r.errors, 0) };
      for (const s of SC) row[s] = { avg: median(runs.map((r) => r[s].avg)), p90: median(runs.map((r) => r[s].p90)), worst: median(runs.map((r) => r[s].worst)), q: runs.map((r) => LV[r[s].q]).join("") };
      rows.push(row);
    }
    if (shots) console.log(`shots ${v}: level ${LV[await shoot(b, v)]}`);
  }
  await b.close();
  if (!rows.length) return;
  // the table: median avg / p90 / worst ms per scene, then the level after each scene (one letter per run)
  console.log(`\n${mode}, 1440x900 at 2x, ${theme}${process.env.QUALITY ? `, dial pinned ${process.env.QUALITY}` : ""}, median of ${repeat}`);
  console.log(["variant", "start", ...SC, "errors"].join(" | "));
  for (const r of rows) console.log([r.variant, r.start, ...SC.map((s) => `${r[s].avg}/${r[s].p90}/${r[s].worst} ${r[s].q}`), r.errors].join(" | "));
  if (process.env.JSON_OUT) require("fs").writeFileSync(process.env.JSON_OUT, JSON.stringify(rows, null, 1));
})();
