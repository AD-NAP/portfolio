#!/usr/bin/env node
// Design-review checker for this static site.
// Serves the repo, opens every theme × width in Chromium, and records:
//   - screenshots (first screen + every screen down the page)
//   - horizontal overflow, console/page errors
//   - axe-core WCAG 2.1 AA violations
//   - token contrast (text ≥ 4.5:1, focus ≥ 3:1) per theme
//   - touch targets under 44px at phone widths
//   - the card: on the first screen with no bar, the button opens the portfolio, the name lands on the bar's name,
//     the theme icon lands on the bar's, every visit opens on the card, the replay link, keyboard focus, the theme switches
//   - the same checks again landing past the card with every project story unfolded
//   - Singapore on Paper: nothing loads before the title block is near; the button grows a panel (the page under it does not move)
//     and opens the table; Esc mid-grow plays it back,
//     which draws (software WebGL); Esc and Back close it; #table opens it; resting at the bottom then scrolling opens it,
//     a flick does not; reduced motion and phones; axe, overflow and touch targets on the open table
//   - the project stories: folded at first, Enter and a click open them, focus ring, Highlights still land
// Usage: node .claude/skills/design-review/scripts/check.js [--out DIR] [--widths 390,1280] [--themes dark,light]
// Exit code 1 when any check fails, so it can gate hooks and CI.

const http = require("http");
const fs = require("fs");
const path = require("path");

let chromium;
try { ({ chromium } = require("playwright")); }
catch { console.error("Playwright not found. Run: npm i -D playwright && npx playwright install chromium"); process.exit(2); }

const ROOT = path.resolve(__dirname, "../../../..");
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1]]);
  return acc;
}, []));
const OUT = path.resolve(args.out || path.join(ROOT, ".review"));
const WIDTHS = (args.widths || "390,1280").split(",").map(Number);
const THEMES = (args.themes || "dark,light").split(",");
const MAX_SCREENS = 12;

let axeSrc;
try { axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js", { paths: [ROOT] }), "utf8"); }
catch { console.error("axe-core not found. Run: npm install"); process.exit(2); }

// Minimal static server so the check doesn't depend on anything else running.
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".gltf": "model/gltf+json", ".bin": "application/octet-stream" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

// WCAG relative-luminance contrast.
const lum = hex => {
  const c = hex.replace("#", "").match(/../g).map(h => parseInt(h, 16) / 255)
    .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
// Token pairs that must pass in every theme: [foreground, background, minimum].
const TOKEN_PAIRS = [
  ["--text", "--paper", 4.5], ["--ink", "--paper", 4.5], ["--muted", "--paper", 4.5],
  ["--text", "--paper-deep", 4.5], ["--muted", "--paper-deep", 4.5], ["--on-accent", "--accent", 4.5],
  ["--paper", "--ink", 4.5], ["--focus", "--paper", 3], ["--focus", "--paper-deep", 3],
  ["--ink", "--card", 4.5], ["--text", "--card", 4.5], ["--muted", "--card", 4.5], ["--focus", "--card", 3],
];

// Checks that read the page as it stands: overflow, axe, small touch targets.
const audit = async (page, phone) => {
  await page.waitForTimeout(1500);   // let the scrubbed card transition catch up with the last scroll
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.addScriptTag({ content: axeSrc });
  const axe = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } });
    return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help,
      targets: v.nodes.slice(0, 5).map(n => n.target.join(" ")) }));
  });
  const smallTargets = phone ? await page.evaluate(() =>
    [...document.querySelectorAll("a[href], button, input, summary")]
      .map(el => { const r = el.getBoundingClientRect(); return { el, r }; })
      .filter(({ el, r }) => r.width > 0 && getComputedStyle(el).visibility !== "hidden" && !el.classList.contains("skip"))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) => ({ name: (el.getAttribute("aria-label") || el.textContent || el.id).trim().replace(/\s+/g, " ").slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }))
  ) : [];
  return { overflow, axe, smallTargets };
};

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  // Cloud sessions ship one Chromium at this path; Playwright's own download may not match the pinned version.
  const CLOUD_CHROMIUM = "/opt/pw-browsers/chromium";
  // Software WebGL (SwiftShader), so Singapore on Paper draws on machines without a GPU.
  const GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
  const browser = await chromium.launch(fs.existsSync(CLOUD_CHROMIUM) ? { executablePath: CLOUD_CHROMIUM, args: GL_ARGS } : { args: GL_ARGS });
  // Dark is the site's default theme. Seed each page's saved theme from its colour scheme,
  // so the light runs really are light.
  const newPage = async opts => {
    const p = await browser.newPage(opts);
    await p.addInitScript(t => { try { if (!localStorage.getItem("theme")) localStorage.setItem("theme", t); } catch (e) {} },
      opts.colorScheme === "light" ? "light" : "dark");
    return p;
  };
  // Read one of the card transition's CSS variables.
  const cardVar = (page, el, name) => page.evaluate(([el, name]) => parseFloat(getComputedStyle(document.querySelector(el)).getPropertyValue(name)), [el, name]);
  const results = [];
  const cfResults = [];

  for (const theme of THEMES) for (const width of WIDTHS) {
    const tag = `${theme}-${width}`;
    const phone = width < 600;
    const page = await newPage({
      viewport: { width, height: phone ? 844 : 800 },
      deviceScaleFactor: phone ? 2 : 1,
      colorScheme: theme === "light" ? "light" : "dark",
    });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);                      // let the load animation finish

    // Screen 1 is the card. One wheel step opens it (the 1.5s transition); then the page scrolls normally.
    const screens = [];
    const cardShot = path.join(OUT, `${tag}-01.png`);
    await page.screenshot({ path: cardShot });
    screens.push(path.relative(ROOT, cardShot));
    await page.mouse.move(width / 2, 300);
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(2200);

    // Warm-up pass: scroll the whole page once so every scroll-triggered animation
    // runs to its final state before screenshots.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const vh = page.viewportSize().height;
    for (let y = 0; y < height; y += vh / 2) {
      await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(4500);

    // Screens: scroll one viewport at a time so fixed UI renders as a visitor sees it.
    for (let i = 1, y = 0; y < height && i < MAX_SCREENS; i++, y += vh) {
      await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(300);
      const file = path.join(OUT, `${tag}-${String(i + 1).padStart(2, "0")}.png`);
      await page.screenshot({ path: file });
      screens.push(path.relative(ROOT, file));
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    const { overflow, axe, smallTargets } = await audit(page, phone);

    const tokens = await page.evaluate(names => {
      const cs = getComputedStyle(document.documentElement);
      return Object.fromEntries(names.map(n => [n, cs.getPropertyValue(n).trim()]));
    }, [...new Set(TOKEN_PAIRS.flatMap(([f, b]) => [f, b]))]);
    const contrast = TOKEN_PAIRS.map(([f, b, min]) => {
      const fg = tokens[f], bg = tokens[b];
      if (!/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg)) return { pair: `${f} on ${b}`, skipped: `${fg} / ${bg}` };
      const r = ratio(fg, bg);
      return { pair: `${f} on ${b}`, fg, bg, ratio: +r.toFixed(2), min, pass: r >= min };
    });

    // Contact sheet: every screen side by side in one image, for a quick visual pass.
    const sheet = path.join(OUT, `${tag}-sheet.png`);
    const thumbs = screens.map(s => `data:image/png;base64,${fs.readFileSync(path.join(ROOT, s)).toString("base64")}`);
    const cols = phone ? 6 : 3;
    const sheetPage = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    await sheetPage.setContent(`<body style="margin:0;padding:12px;background:#777;display:grid;grid-template-columns:repeat(${cols},1fr);gap:12px;font:14px sans-serif">
      ${thumbs.map((t, i) => `<figure style="margin:0"><img src="${t}" style="width:100%;display:block"><figcaption style="color:#fff">${tag} #${i + 1}</figcaption></figure>`).join("")}</body>`);
    await sheetPage.screenshot({ path: sheet, fullPage: true });
    await sheetPage.close();

    results.push({ theme, width, sheet: path.relative(ROOT, sheet), screens, overflow, errors, axe, contrast, smallTargets });
    await page.close();

    // Same theme and width, landing past the card with every project story unfolded.
    const cfPage = await newPage({
      viewport: { width, height: phone ? 844 : 800 },
      deviceScaleFactor: phone ? 2 : 1,
      colorScheme: theme === "light" ? "light" : "dark",
    });
    const cfErrors = [];
    cfPage.on("pageerror", e => cfErrors.push(e.message));
    cfPage.on("console", m => { if (m.type() === "error") cfErrors.push(m.text()); });
    await cfPage.goto(url + "#about", { waitUntil: "networkidle" });
    await cfPage.waitForTimeout(2500);
    // Every project story open, so axe, overflow and the screenshots cover them open.
    await cfPage.evaluate(() => document.querySelectorAll(".story__more").forEach(d => { d.open = true; }));
    const cfScreens = [];
    for (const [name, sel] of [["about", "#about"], ["projects", "#projects"], ["contact", "#contact"]]) {
      await cfPage.evaluate(s => document.querySelector(s).scrollIntoView({ behavior: "instant", block: "start" }), sel);
      await cfPage.waitForTimeout(700);
      const file = path.join(OUT, `${tag}-cf-${name}.png`);
      await cfPage.screenshot({ path: file });
      cfScreens.push(path.relative(ROOT, file));
    }
    await cfPage.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    cfResults.push({ theme, width, screens: cfScreens, errors: cfErrors, ...(await audit(cfPage, phone)) });
    await cfPage.close();
  }

  // Project stories: shut at first, Enter and a click open them, a click shuts them, the focus ring shows,
  // and the Highlights still land on each project.
  const stories = {};
  const sp = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
  await sp.goto(url + "#projects", { waitUntil: "networkidle" });
  await sp.waitForTimeout(1500);
  const storyOpen = () => sp.evaluate(() => [...document.querySelectorAll(".story__more")].map(d => d.open));
  stories.count = (await storyOpen()).length;
  stories.shutAtStart = (await storyOpen()).every(o => !o);
  await sp.focus("#cumulus-coach .story__more > summary");
  await sp.keyboard.press("Enter");
  stories.enterOpens = (await storyOpen())[0] === true;
  stories.focusRing = await sp.evaluate(() => { const s = document.activeElement; const cs = getComputedStyle(s);
    return s.matches("summary:focus-visible") && cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2; });
  await sp.click("#edge-energy-optimizer .story__more > summary");
  stories.clickOpens = (await storyOpen())[1] === true;
  await sp.click("#edge-energy-optimizer .story__more > summary");
  stories.clickShuts = (await storyOpen())[1] === false;
  await sp.goto(url + "#about", { waitUntil: "networkidle" });
  await sp.waitForTimeout(1500);
  stories.highlightsLand = true;
  for (const id of ["cumulus-coach", "edge-energy-optimizer"]) {
    await sp.click(`.highlights a[href="#${id}"]`);
    await sp.waitForTimeout(1200);
    const top = await sp.evaluate(i => document.getElementById(i).getBoundingClientRect().top, id);
    if (!(top >= -2 && top < 400)) stories.highlightsLand = false;
    await sp.evaluate(() => document.getElementById("about").scrollIntoView({ behavior: "instant" }));
    await sp.waitForTimeout(300);
  }
  await sp.close();

  // Singapore on Paper: the table behind the title block.
  const tbl = {};
  const isTableFile = u => /\/assets\/table\//.test(u);
  const tableOpen = p => p.evaluate(() => document.getElementById("table-view").classList.contains("is-open") && location.hash === "#table");
  const tableReady = p => p.waitForFunction(() => { const v = document.getElementById("table-view"); return v.classList.contains("is-open") && v.classList.contains("ready"); }, null, { timeout: 90000 }).then(() => true, () => false);
  const toBottom = p => p.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  // How much the centre of the screen varies: a drawn table is far from flat.
  const centreSpread = async p => {
    const png = (await p.screenshot({ clip: { x: 440, y: 250, width: 400, height: 300 } })).toString("base64");
    return p.evaluate(async src => {
      const img = new Image(); img.src = "data:image/png;base64," + src; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d"); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 16) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; n++; }
      return Math.sqrt(s2 / n - (s / n) ** 2);
    }, png);
  };
  {
    // Desktop: nothing before intent; the title block in view prefetches; the button grows the panel and opens the table.
    const tp = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
    const reqs = [], errs = [];
    tp.on("request", r => reqs.push(r.url()));
    tp.on("pageerror", e => errs.push(e.message));
    tp.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
    await tp.goto(url, { waitUntil: "networkidle" });
    await tp.waitForTimeout(1500);
    tbl.nothingOnCard = !reqs.some(isTableFile);
    await tp.goto(url + "#about", { waitUntil: "networkidle" });
    await tp.waitForTimeout(1500);
    tbl.nothingAtTop = !reqs.some(isTableFile);
    await toBottom(tp);
    await tp.waitForTimeout(1500);
    tbl.prefetchNear = reqs.some(u => /table\.js$/.test(u));
    tbl.doorway = await tp.evaluate(() => !!document.querySelector(".table-open")?.getBoundingClientRect().height);
    const tbLeft = () => tp.evaluate(() => document.querySelector(".titleblock").getBoundingClientRect().left);
    const leftBefore = await tbLeft();
    await tp.click(".table-open");
    await tp.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const leftAfter = await tbLeft();
    await tp.waitForTimeout(250);
    tbl.grows = await tp.evaluate(() => !!document.querySelector(".table-grow"));
    tbl.noJump = Math.abs(leftAfter - leftBefore) < 0.5 && Math.abs((await tbLeft()) - leftBefore) < 0.5;
    tbl.opens = await tableReady(tp) && await tableOpen(tp);
    await tp.waitForTimeout(1500);
    tbl.focusBack = await tp.evaluate(() => document.activeElement?.matches("[data-table-close]"));
    tbl.pageInert = await tp.evaluate(() => document.querySelector("main").inert && document.documentElement.classList.contains("is-table-open"));
    tbl.drawn = await centreSpread(tp);
    await tp.screenshot({ path: path.join(OUT, "table-1280.png") });
    tbl.audit = await audit(tp, false);
    // Text only on hover: playing the timeline shows no labels; the mouse on a prop shows one, just above it.
    const labels = () => tp.evaluate(() => [...document.querySelectorAll("#labels .sticker")].filter(s => !s.hidden).map(s => {
      const r = s.getBoundingClientRect(); return { text: s.textContent, cx: r.left + r.width / 2, bottom: r.bottom };
    }));
    await tp.click("#play");
    await tp.waitForTimeout(3000);
    tbl.noPopups = (await labels()).length === 0;
    await tp.evaluate(() => window.__table.go(2026));
    await tp.waitForTimeout(1500);
    const mbs = await tp.evaluate(() => window.__table.screenOf("mbs"));
    // The area around the prop as raw pixels; the outline is the pixels that change clearly when it is hovered.
    const area = async () => {
      const clip = { x: Math.max(0, mbs.x - 90), y: Math.max(0, mbs.y - 110), width: 180, height: 180 };
      const png = (await tp.screenshot({ clip })).toString("base64");
      return tp.evaluate(async src => {
        const img = new Image(); img.src = "data:image/png;base64," + src; await img.decode();
        const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
        return Array.from(g.getImageData(0, 0, c.width, c.height).data);
      }, png);
    };
    const changed = (a, b) => { let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 120) k++; return k; };
    const hideLabels = () => tp.evaluate(() => document.getElementById("labels").style.visibility = "hidden");   // count the outline, not the label
    const showLabels = () => tp.evaluate(() => document.getElementById("labels").style.visibility = "");
    let before = null, during = 0, afterOut = 0;
    if (mbs) {
      await hideLabels(); before = await area(); await showLabels();
      await tp.mouse.move(mbs.x - 30, mbs.y); await tp.mouse.move(mbs.x, mbs.y, { steps: 3 }); await tp.waitForTimeout(1000);
    }
    const over = mbs ? await labels() : [];
    tbl.hoverLabel = over.length === 1 && /Marina Bay Sands/.test(over[0].text) && Math.abs(over[0].cx - mbs.x) < 140 && over[0].bottom <= mbs.y + 12;
    tbl.hoverSeen = over.map(o => o.text);
    if (mbs) { await hideLabels(); during = changed(before, await area()); await showLabels(); }
    await tp.screenshot({ path: path.join(OUT, "table-hover-1280.png") });
    // Leaving fades it: in the same moment the pointer leaves, the label is still shown but fading (a timing-free check,
    // since software rendering is too slow to catch a 0.25s fade mid-way).
    tbl.fades = await tp.evaluate(() => {
      const s = document.querySelector("#labels .sticker");
      document.getElementById("table").dispatchEvent(new PointerEvent("pointerleave"));
      return !!s && !s.hidden && !s.classList.contains("is-on") && parseFloat(getComputedStyle(s).transitionDuration) >= 0.2;
    });
    await tp.mouse.move(640, 760);   // onto the controls, off the table
    await tp.waitForTimeout(900);
    tbl.hoverAway = (await labels()).length === 0;
    if (mbs) { await hideLabels(); afterOut = changed(before, await area()); await showLabels(); }
    tbl.outline = { changedDuring: during, changedAfter: afterOut };
    tbl.outlines = !!mbs && during > 60 && afterOut < 15;
    // Esc closes: rendering stops, focus returns, the hash goes.
    await tp.keyboard.press("Escape");
    await tp.waitForTimeout(1600);
    tbl.escCloses = await tp.evaluate(() => !document.getElementById("table-view").classList.contains("is-open") && !window.__table.running()
      && location.hash !== "#table" && document.activeElement?.classList.contains("table-open") && !document.querySelector("main").inert
      && !document.documentElement.classList.contains("is-table-open") && !document.querySelector(".table-grow"));
    // The browser's Back closes it too.
    await tp.click(".table-open");
    tbl.reopens = await tableReady(tp);
    await tp.goBack();
    await tp.waitForTimeout(1600);
    tbl.backCloses = await tp.evaluate(() => !document.getElementById("table-view").classList.contains("is-open") && !window.__table.running());
    // Changing your mind mid-grow: Esc 300ms after the click plays the panel back, and the table never appears.
    await tp.click(".table-open");
    await tp.waitForTimeout(300);
    await tp.keyboard.press("Escape");
    await tp.waitForTimeout(2500);
    tbl.cancelMidGrow = await tp.evaluate(() => !document.getElementById("table-view").classList.contains("is-open") && !window.__table.running()
      && !document.documentElement.classList.contains("is-table-open") && !document.querySelector(".table-grow") && !document.querySelector("main").inert
      && location.hash !== "#table");
    tbl.errors = errs;
    await tp.close();

    // Arriving on #table: the table at once; "Back to the portfolio" leaves the portfolio, not the site.
    const dl = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
    await dl.goto(url + "#table", { waitUntil: "domcontentloaded" });
    tbl.deepLink = await tableReady(dl);
    await dl.waitForTimeout(500);
    await dl.click("[data-table-close]");
    await dl.waitForTimeout(800);
    tbl.deepLinkBack = await dl.evaluate(() => location.pathname === "/" && location.hash === "" && !document.getElementById("table-view").classList.contains("is-open")
      && getComputedStyle(document.querySelector(".bar")).visibility === "visible");
    await dl.close();

    // Scrolling on past the end: after resting at the bottom, one wheel step opens it; a flick that runs into the bottom does not.
    const sp2 = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
    await sp2.goto(url + "#contact", { waitUntil: "networkidle" });
    await sp2.waitForTimeout(1200);
    await sp2.mouse.move(640, 400);
    await sp2.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight - 1500, behavior: "instant" }));
    for (let i = 0; i < 40; i++) { await sp2.mouse.wheel(0, 120); await sp2.waitForTimeout(25); }   // a long flick, still going at the bottom
    await sp2.waitForTimeout(100);
    tbl.flickStays = await sp2.evaluate(() => !document.documentElement.classList.contains("is-table-open"));
    await sp2.waitForTimeout(700);
    await sp2.mouse.wheel(0, 60);
    await sp2.waitForTimeout(300);
    tbl.restedOpens = await sp2.evaluate(() => document.documentElement.classList.contains("is-table-open"));
    await sp2.close();

    // Reduced motion: no grow, the table just opens.
    const rmT = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark", reducedMotion: "reduce" });
    await rmT.goto(url + "#contact", { waitUntil: "networkidle" });
    await toBottom(rmT);
    await rmT.evaluate(() => { window.__grew = false; new MutationObserver(() => { if (document.querySelector(".table-grow")) window.__grew = true; }).observe(document.body, { childList: true }); });
    await rmT.click(".table-open");
    tbl.reducedOpens = await tableReady(rmT) && !(await rmT.evaluate(() => window.__grew));
    await rmT.close();

    // Phone: the same button opens it; the table's phone layout passes the audit.
    const ph = await newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", hasTouch: true });
    await ph.goto(url + "#contact", { waitUntil: "networkidle" });
    await toBottom(ph);
    await ph.waitForTimeout(500);
    tbl.phoneNoPrefetch = !(await ph.evaluate(() => performance.getEntriesByType("resource").some(e => /assets\/table\//.test(e.name))));
    await ph.tap(".table-open");
    tbl.phoneOpens = await tableReady(ph);
    await ph.waitForTimeout(1500);
    await ph.screenshot({ path: path.join(OUT, "table-390.png") });
    tbl.phoneAudit = await audit(ph, true);
    await ph.close();
  }

  // Reduced motion: the card, the bar and About show as plain sections, with nothing animating.
  const rm = await newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "dark", reducedMotion: "reduce" });
  await rm.goto(url, { waitUntil: "networkidle" });
  await rm.waitForTimeout(300);
  const reducedMotion = await rm.evaluate(() => ({
    running: document.getAnimations().filter(a => a.playState === "running").length,
    cardPinned: document.documentElement.classList.contains("has-card-motion"),
    cardAndAboutShown: !!document.querySelector("#card-name")?.getBoundingClientRect().height && !!document.querySelector("#about-title")?.getBoundingClientRect().height
      && getComputedStyle(document.querySelector("#about")).opacity === "1",
    barShown: getComputedStyle(document.querySelector(".bar")).visibility === "visible" && getComputedStyle(document.querySelector(".bar__nav li")).opacity === "1",
    arrowHidden: getComputedStyle(document.querySelector(".intro__arrow")).display === "none",
  }));

  // The card, at phone and desktop width: first visit, the scroll arrow, a key and the wheel (paced), landing, closing at the top,
  // keyboard, a returning visitor, the replay link.
  const card = [];
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    const r = { width };
    const cp = await newPage({ viewport: { width, height }, colorScheme: "light" });
    await cp.goto(url, { waitUntil: "networkidle" });
    await cp.waitForTimeout(1200);
    r.frontOnFirstScreen = await cp.evaluate(() => {
      const inView = el => { const b = el?.getBoundingClientRect(); return !!b && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; };
      return inView(document.getElementById("card-name")) && inView(document.querySelector(".card__email a")) && inView(document.querySelector(".intro__arrow"));
    });
    r.arrowBobs = await cp.evaluate(() => { const a = document.querySelector(".intro__arrow"); return getComputedStyle(a).animationName === "bob" && a.getAnimations().some(x => x.playState === "running"); });
    r.barHiddenOnCard = await cp.evaluate(() => getComputedStyle(document.querySelector(".bar")).visibility === "hidden");
    // One ArrowDown plays the transition over about 1.5s: still under way at 0.5s, done by 2.2s.
    await cp.keyboard.press("ArrowDown");
    await cp.waitForTimeout(500);
    r.buttonPaced = await cardVar(cp, "#about", "--about-alpha") < .5 && await cardVar(cp, "#card", "--paper-sx") > 1.01;
    await cp.waitForTimeout(1700);
    r.buttonOpensPortfolio = await cp.evaluate(() => { const t = document.getElementById("about-title").getBoundingClientRect(); return t.top > 0 && t.top < innerHeight / 2 && getComputedStyle(document.querySelector(".intro__arrow")).visibility === "hidden"; });
    r.barShownAfter = await cp.evaluate(() => getComputedStyle(document.querySelector(".bar")).visibility === "visible" && getComputedStyle(document.querySelector(".bar__nav li:last-child")).opacity === "1");
    // The card's name, at its landing spot, must sit exactly on the bar's name (they swap in one frame).
    r.landingOffset = await cp.evaluate(() => {
      const box = el => { const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect(); };
      const a = box(document.getElementById("card-name")), b = box(document.querySelector(".bar__name"));
      return Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top), Math.abs(a.width - b.width));
    });
    // The card's sun or moon, at its landing spot, must sit on the bar's.
    r.iconOffset = await cp.evaluate(() => {
      const a = document.querySelector(".card-theme .theme-icon").getBoundingClientRect(), b = document.querySelector(".theme-toggle .theme-icon").getBoundingClientRect();
      return Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top));
    });
    // At the top of the page, one wheel step up plays it back to the card, at the same pace.
    await cp.mouse.move(width / 2, height / 2);
    await cp.waitForTimeout(500);
    await cp.mouse.wheel(0, -40);
    await cp.waitForTimeout(2200);
    r.wheelUpCloses = await cp.evaluate(() => getComputedStyle(document.querySelector(".bar")).visibility === "hidden" && document.getElementById("card-name").getBoundingClientRect().top > 60);
    await cp.close();

    // Any scroll opens it: one small wheel step plays the whole transition, at the button's pace.
    const wp = await newPage({ viewport: { width, height }, colorScheme: "light" });
    await wp.goto(url, { waitUntil: "networkidle" });
    await wp.waitForTimeout(1200);
    await wp.mouse.move(width / 2, height / 2);
    await wp.mouse.wheel(0, 40);
    await wp.waitForTimeout(500);
    r.wheelPaced = await cardVar(wp, "#about", "--about-alpha") < .5 && await cardVar(wp, "#card", "--paper-sx") > 1.01;
    const midShot = path.join(OUT, `light-${width}-card-mid.png`);
    await wp.screenshot({ path: midShot });
    r.midFlipScreenshot = path.relative(ROOT, midShot);
    await wp.waitForTimeout(1700);
    r.wheelOpens = await wp.evaluate(() => window.scrollY === 0 && getComputedStyle(document.querySelector(".bar")).visibility === "visible"
      && getComputedStyle(document.getElementById("about")).opacity === "1" && !document.documentElement.classList.contains("is-card-locked"));
    // Below the top, the page scrolls normally.
    await wp.mouse.wheel(0, 400);
    await wp.waitForTimeout(800);
    r.scrollsAfterOpen = await wp.evaluate(() => window.scrollY > 100);
    await wp.close();

    // Keyboard: tabbing past the card must never leave focus hidden under it.
    const kp = await newPage({ viewport: { width, height }, colorScheme: "light" });
    await kp.goto(url, { waitUntil: "networkidle" });
    await kp.waitForTimeout(1200);
    await kp.evaluate(() => document.querySelector(".card__links li:last-child a").focus());
    await kp.keyboard.press("Tab");
    await kp.waitForTimeout(400);
    r.tabPastCardVisible = await kp.evaluate(() => {
      const a = document.activeElement, b = a.getBoundingClientRect();
      const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !a.closest("#card") && (top === a || a.contains(top));
    });
    await kp.close();

    // Every visit opens on the card, even for a visitor the page used to remember ("card" = "seen" before v1.2.2).
    const rv = await browser.newPage({ viewport: { width, height }, colorScheme: "light" });   // no saved theme: dark by default
    await rv.addInitScript(() => { try { localStorage.setItem("card", "seen"); } catch (e) {} });
    await rv.goto(url, { waitUntil: "networkidle" });
    await rv.waitForTimeout(1200);
    r.returningOpensOnCard = await rv.evaluate(() => getComputedStyle(document.querySelector(".bar")).visibility === "hidden" && document.getElementById("card-name").getBoundingClientRect().top > 60);
    // The card's switch: dark (the default) shows the sun and offers light; one press switches and swaps both buttons.
    const themeState = () => rv.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      text: document.querySelector(".theme-toggle__text").textContent.trim(),
      label: document.querySelector(".card-theme").getAttribute("aria-label"),
      sun: getComputedStyle(document.querySelector(".card-theme .theme-icon__sun")).display !== "none",
      moon: getComputedStyle(document.querySelector(".card-theme .theme-icon__moon")).display !== "none",
    }));
    const before = await themeState();
    await rv.click(".card-theme");
    const after = await themeState();
    r.themeSwitch = before.theme === "dark" && before.text === "Light mode" && before.label === "Switch to light mode" && before.sun && !before.moon
      && after.theme === "light" && after.text === "Dark mode" && after.label === "Switch to dark mode" && !after.sun && after.moon;
    await rv.mouse.move(width / 2, height / 2);
    await rv.mouse.wheel(0, 40);
    await rv.waitForTimeout(2200);
    await rv.click(".card-replay");
    await rv.waitForTimeout(3600);
    r.replayShowsCard = await rv.evaluate(() => getComputedStyle(document.querySelector(".bar")).visibility === "hidden" && document.activeElement?.id === "card-name");
    await rv.close();
    card.push(r);
  }
  // Dark by default: a first-time visitor whose system is set to light still gets the dark theme.
  const dp = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "light" });
  await dp.goto(url, { waitUntil: "networkidle" });
  const darkByDefault = await dp.evaluate(() => document.documentElement.dataset.theme === "dark");
  await dp.close();
  await browser.close();
  server.close();

  // Summary
  const fails = [];
  for (const r of results) {
    const t = `${r.theme} @ ${r.width}px`;
    if (r.overflow > 0) fails.push(`${t}: horizontal overflow ${r.overflow}px`);
    r.errors.forEach(e => fails.push(`${t}: JS error: ${e}`));
    r.axe.forEach(v => fails.push(`${t}: axe ${v.impact} ${v.id} (${v.help}) at ${v.targets.join(", ")}`));
    r.contrast.filter(c => c.pass === false).forEach(c => fails.push(`${t}: contrast ${c.pair} = ${c.ratio}:1 (needs ${c.min}:1)`));
    r.smallTargets.forEach(s => fails.push(`${t}: touch target "${s.name}" is ${s.w}×${s.h}px (needs 44×44)`));
  }
  for (const r of cfResults) {
    const t = `${r.theme} @ ${r.width}px, stories open`;
    if (r.overflow > 0) fails.push(`${t}: horizontal overflow ${r.overflow}px`);
    r.errors.forEach(e => fails.push(`${t}: JS error: ${e}`));
    r.axe.forEach(v => fails.push(`${t}: axe ${v.impact} ${v.id} (${v.help}) at ${v.targets.join(", ")}`));
    r.smallTargets.forEach(s => fails.push(`${t}: touch target "${s.name}" is ${s.w}×${s.h}px (needs 44×44)`));
  }
  if (stories.count !== 2) fails.push(`stories: expected 2 "Read the full story" toggles, found ${stories.count}`);
  if (!stories.shutAtStart) fails.push("stories: the full stories should start folded");
  if (!stories.enterOpens) fails.push('stories: Enter on "Read the full story" should open it');
  if (!stories.focusRing) fails.push('stories: "Read the full story" should show a 2px focus ring from the keyboard');
  if (!stories.clickOpens || !stories.clickShuts) fails.push('stories: a click on "Read the full story" should open it, and another should fold it');
  if (!stories.highlightsLand) fails.push("stories: the Highlights links should land on cumulus-coach and edge-energy-optimizer");
  if (reducedMotion.cardPinned || !reducedMotion.cardAndAboutShown || !reducedMotion.barShown) fails.push("reduced motion: the card should not be pinned; the card, the bar and About should all show as plain sections");
  if (!reducedMotion.arrowHidden) fails.push("reduced motion: the scroll arrow should be hidden (nothing waits for a scroll)");
  for (const r of card) {
    const t = `card @ ${r.width}px`;
    if (!r.frontOnFirstScreen) fails.push(`${t}: the name, email and the scroll arrow should all be on the first screen`);
    if (!r.arrowBobs) fails.push(`${t}: the scroll arrow should bob`);
    if (!r.barHiddenOnCard) fails.push(`${t}: the bar should be hidden while the card is closed`);
    if (!r.buttonOpensPortfolio) fails.push(`${t}: one ArrowDown should bring About into view and fade the arrow out`);
    if (!r.barShownAfter) fails.push(`${t}: the bar and all its links should be shown once the card has opened`);
    if (!(r.landingOffset <= 1)) fails.push(`${t}: the card's name lands ${r.landingOffset?.toFixed(1)}px away from the bar's name (needs 1px or less)`);
    if (!r.buttonPaced) fails.push(`${t}: one ArrowDown should play the transition over about 1.5s (it was not under way at 0.5s)`);
    if (!r.wheelPaced || !r.wheelOpens) fails.push(`${t}: one small wheel step should play the whole transition, at the button's pace`);
    if (!r.scrollsAfterOpen) fails.push(`${t}: once open, the page should scroll normally`);
    if (!r.wheelUpCloses) fails.push(`${t}: scrolling up at the top of the page should play back to the card`);
    if (!r.returningOpensOnCard) fails.push(`${t}: every visit should open on the card, even for a visitor who has seen it before`);
    if (!(r.iconOffset <= 1)) fails.push(`${t}: the card's theme icon lands ${r.iconOffset?.toFixed(1)}px away from the bar's (needs 1px or less)`);
    if (!r.themeSwitch) fails.push(`${t}: the card's theme switch should change the theme, swap sun and moon, and change the bar's text and its label`);
    if (!r.replayShowsCard) fails.push(`${t}: "See my card again" should play back to the card and focus its name`);
    if (!r.tabPastCardVisible) fails.push(`${t}: tabbing past the card should show the focused link, not leave it under the card`);
  }
  if (!tbl.nothingOnCard || !tbl.nothingAtTop) fails.push("table: nothing from assets/table/ may load before the title block is near");
  if (!tbl.prefetchNear) fails.push("table: with the title block in view on a desktop, table.js should be prefetched");
  if (!tbl.doorway) fails.push('table: "Open the table" should be in the title block');
  if (!tbl.grows) fails.push("table: the button should grow a panel out of the title block");
  if (!tbl.noPopups) fails.push("table: playing the timeline should pop up no labels (text only on hover)");
  if (!tbl.hoverLabel) fails.push(`table: the mouse on Marina Bay Sands should show one label just above it (saw: ${JSON.stringify(tbl.hoverSeen)})`);
  if (!tbl.hoverAway) fails.push("table: moving the mouse off the table should hide the label");
  if (!tbl.fades) fails.push("table: the label should fade out, not vanish at once");
  if (!tbl.outlines) fails.push(`table: hovering a prop should outline it, and the outline should go when the mouse leaves (white pixels ${JSON.stringify(tbl.outline)})`);
  if (!tbl.noJump) fails.push("table: the page under the growing panel should not move (scrollbar gutter)");
  if (!tbl.cancelMidGrow) fails.push("table: Esc during the grow should play it back and leave the page as it was");
  if (!tbl.opens) fails.push("table: the button should open the table (#table) and it should become ready");
  if (!(tbl.drawn > 12)) fails.push(`table: the table is not drawn in the centre of the screen (spread ${tbl.drawn?.toFixed(1)})`);
  if (!tbl.focusBack) fails.push('table: once open, focus should be on "Back to the portfolio"');
  if (!tbl.pageInert) fails.push("table: while it is open, the page behind should be inert and locked");
  if (!tbl.escCloses) fails.push("table: Esc should close it, stop rendering, clear #table, unlock the page and focus the button");
  if (!tbl.reopens || !tbl.backCloses) fails.push("table: the browser's Back should close it");
  if (!tbl.deepLink) fails.push("table: arriving on #table should open the table");
  if (!tbl.deepLinkBack) fails.push('table: from #table, "Back to the portfolio" should show the portfolio and clear the hash');
  if (!tbl.flickStays) fails.push("table: a flick that runs into the bottom should not open the table");
  if (!tbl.restedOpens) fails.push("table: after resting at the bottom, one wheel step down should open the table");
  if (!tbl.reducedOpens) fails.push("table: under reduced motion it should open with no grow");
  if (!tbl.phoneNoPrefetch) fails.push("table: a phone should not prefetch the table");
  if (!tbl.phoneOpens) fails.push("table: on a phone the button should open the table");
  (tbl.errors || []).forEach(e => fails.push(`table: JS error: ${e}`));
  for (const [name, a] of [["1280", tbl.audit], ["390", tbl.phoneAudit]]) {
    if (!a) continue;
    if (a.overflow > 0) fails.push(`table @ ${name}px: horizontal overflow ${a.overflow}px`);
    a.axe.forEach(v => fails.push(`table @ ${name}px: axe ${v.impact} ${v.id} (${v.help}) at ${v.targets.join(", ")}`));
    a.smallTargets.forEach(t => fails.push(`table @ ${name}px: touch target "${t.name}" is ${t.w}×${t.h}px (needs 44×44)`));
  }
  if (!darkByDefault) fails.push("theme: a first-time visitor should get the dark theme, whatever their system setting");
  if (reducedMotion.running > 0) fails.push(`reduced motion: ${reducedMotion.running} animations running`);

  const report = { url: "local", when: new Date().toISOString(), pass: fails.length === 0, fails, darkByDefault, reducedMotion, stories, table: tbl, card, results, cfResults };
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));

  console.log(`Design check: ${report.pass ? "PASS" : `FAIL (${fails.length})`}`);
  fails.forEach(f => console.log(`  ✗ ${f}`));
  for (const r of results) console.log(`  ${r.theme} @ ${r.width}px: ${r.screens.length} screens, contact sheet ${r.sheet}`);
  console.log(`  Stories open: ${cfResults.length} passes, screenshots .review${path.sep}<theme>-<width>-cf-{about,projects,contact}.png`);
  console.log(`  Table: screenshots .review${path.sep}table-{1280,390}.png`);
  console.log(`  report: ${path.relative(ROOT, path.join(OUT, "report.json"))}`);
  process.exit(report.pass ? 0 : 1);
})().catch(e => { console.error(e); server.close(); process.exit(2); });
