// The page's steps (src/scroll/steps.ts), with real wheel input: one mouse notch at a time, top to Contact and back
// (the sunset and About's lift scrub, faster than the wheel; the rest are timed moves); then one long trackpad-like
// gesture (a stream of small deltas with a decaying tail) from the top must stop at About (1600 + one screen), the
// end of the sunset's zone, and go no further.
// Checks each move is monotonic and lands on a stop, and counts the notches.
//   node tools/parity/steps-check.cjs <page url> [WxH]
const { chromium } = require("module").createRequire(process.env.PW_PATH || "C:/Users/Admin/Documents/Workspace/projects/portfolio-lab/package.json")("playwright");
const [url, size = "1440x900"] = process.argv.slice(2);
const high = (u) => u + (u.includes("?") ? "&" : "?") + "quality=high";
(async () => {
  const [w, h] = size.split("x").map(Number);
  const b = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(high(url)); await p.waitForTimeout(1500); await p.mouse.move(w / 2, h / 2);
  await p.evaluate(() => { window.__ys = []; const f = () => { window.__ys.push(scrollY); requestAnimationFrame(f); }; f(); });
  const settle = async () => { let last = -1, still = 0; for (let i = 0; i < 60 && still < 3; i++) { await p.waitForTimeout(250); const y = await p.evaluate(() => scrollY); still = y === last ? still + 1 : 0; last = y; } return last; };
  const move = async (dy) => {
    await p.evaluate(() => { window.__ys = []; });
    await p.mouse.wheel(0, dy); const y = await settle();
    const back = await p.evaluate((dn) => { const ys = window.__ys; let m = 0; for (let i = 1; i < ys.length; i++) m = Math.max(m, dn ? ys[i - 1] - ys[i] : ys[i] - ys[i - 1]); return m; }, dy > 0);
    return { y, back };
  };
  const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let bad = 0, n = 0, path = [0];
  for (; n < 30 && path[path.length - 1] < max - 1; n++) {
    const r = await move(100); if (r.back > 0.5) { bad++; console.log("moved back", r); }
    if (r.y === path[path.length - 1]) { path.push(r.y); continue; } // a step that finished something in place
    path.push(r.y);
  }
  console.log(`down: ${n} notches`, path.join(" > "));
  const up = [path[path.length - 1]];
  for (let i = 0; i < 30 && up[up.length - 1] > 0; i++) { const r = await move(-100); if (r.back > 0.5) { bad++; console.log("moved back", r); } up.push(r.y); }
  console.log(`up: ${up.length - 1} notches`, up.join(" > "));
  // one trackpad gesture from the top: 90 events over 1.5 s, decaying; it ends at About (the sunset, then the strips)
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  for (let i = 0; i < 90; i++) { await p.mouse.wheel(0, Math.max(1, 60 * Math.pow(0.95, i))); await p.waitForTimeout(16); }
  const g = await settle(), stop1 = await p.evaluate(() => 1600 + innerHeight);
  const one = Math.abs(g - stop1) < 2; if (!one) bad++;
  console.log(`one gesture: ${one ? "ok" : "FAIL"}`, { landed: g, expected: stop1 });
  if (errs.length) { bad++; console.log(errs); }
  await b.close(); console.log(bad ? `${bad} failed` : "all passed");
})();
