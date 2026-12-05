// The prototype's page script, moved over unchanged and wrapped in one function (step 1 of the port).
// React calls it once the page shell (#gallery, #after) is on the page. It has no cleanup yet:
// the pieces get real init/dispose as they move into components.
import { startPlanet } from "./kurz-about.js";
import { startStars } from "./kurz-stars.js";

export function startPrototype() {

  const W = 1440, H = 900;
  const NAME = "YOUR<br>NAME";

  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // One HDB-style block, drawn with its bottom-centre at (0,0). Windows are "cuts":
  // dark when unlit, red-orange and glowing when the light behind leaks through.
  // Which of 24 steps a window lights up at, from its position (no random calls).
  const WIN_STEPS = 24;
  function winBucket(x, y, w, h) {
    const v = Math.sin(x * 12.9898 + y * 78.233 + w * 3.7 + h * 1.3) * 43758.5453;
    return Math.floor((v - Math.floor(v)) * WIN_STEPS);
  }

  function block(r, o) {
    const { w, h, fill, lit = .08, ww = 10, wh = 8, gx = 8, gy = 11, edge = "rgba(255,255,255,.06)", band = true, night = false } = o;
    const x0 = -w / 2, y0 = -h;
    let body = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${fill}" stroke="${edge}" stroke-width="1"/>`;
    body += `<rect x="${x0 + w * .3}" y="${y0 - 14}" width="${w * .22}" height="14" fill="${fill}"/>`; // water tank
    let dark = "", glow = "";
    const cols = Math.floor((w - 24 + gx) / (ww + gx));
    const rows = Math.floor((h - 40 + gy) / (wh + gy));
    const offX = x0 + (w - (cols * (ww + gx) - gx)) / 2;
    for (let j = 0; j < rows; j++) {
      const y = y0 + 18 + j * (wh + gy);
      if (band) body += `<rect x="${x0}" y="${y + wh + 2}" width="${w}" height="1.2" fill="rgba(255,255,255,.035)"/>`;
      for (let i = 0; i < cols; i++) {
        const x = offX + i * (ww + gx);
        if (r() < lit) {
          const warm = r() < .7 ? "#ff4a2e" : "#ff9a4a";
          const flk = r() < .15 ? "flk" : "";
          if (night) { // a dark window underneath; the lit one turns on at its own point in the sunset
            dark += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="#04060a"/>`;
            glow += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="${warm}" class="${flk} wb${winBucket(x, y, w, h)}"/>`;
          } else glow += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="${warm}" ${flk ? 'class="flk"' : ""}/>`;
        } else dark += `<rect x="${x}" y="${y}" width="${ww}" height="${wh}" fill="#04060a"/>`;
      }
    }
    return `${body}${dark}<g filter="url(#glow)">${glow}</g>`;
  }

  // A row of blocks across the width. Each one is rotated a hair, like paper placed by hand.
  function skyline(seed, o) {
    const r = rng(seed);
    const { y = H, hMin, hMax, wMin = 90, wMax = 170, x0 = -60, x1 = W + 60, scale = 1, ...rest } = o;
    let s = "", x = x0;
    while (x < x1) {
      const w = (wMin + r() * (wMax - wMin)) * scale;
      const h = (hMin + r() * (hMax - hMin)) * scale;
      const rot = (r() - .5) * 1.6;
      s += `<g transform="translate(${x + w / 2},${y + 4}) rotate(${rot.toFixed(2)})">${block(r, { w, h, ...rest })}</g>`;
      x += w + (4 + r() * 26) * scale;
    }
    return s;
  }


  const grain = `<rect width="${W}" height="${H}" filter="url(#grain)"/>`;

  /* ---------- 1. Classic skyline ---------- */

  /* ---------- 2. Looking up ---------- */

  /* ---------- 3. Shadow box ---------- */

  /* ---------- 4. One block, viewfinder ---------- */

  /* ---------- 5. Sliced strips ---------- */

  /* ---------- Round 2: 01 x 05 ---------- */
  const bgR2 = `<linearGradient id="bgR2" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#070b15"/><stop offset=".75" stop-color="#16203a"/><stop offset="1" stop-color="#1d1a2c"/></linearGradient>`;


  const bigName = (top = 140, size = 150) => `
    <div class="t label" style="left:96px;top:${top - 56}px">Portfolio / 2026</div>
    <div class="hair" style="left:96px;top:${top - 30}px;width:220px;height:1px"></div>
    <div class="t name" style="left:90px;top:${top}px;font-size:${size}px">${NAME}</div>`;

  /* 06: horizontal strips, like paper torn into bands and laid back down */

  /* 07: the name is part of the paper, so it gets sliced too */

  /* 08: calm on the left, cut on the right. Act 1 and Act 2 in one frame */

  /* 09: the sky in panels, the front row of blocks breaks out of the grid */

  /* 10: thin vertical strips of different widths, like a hand-stacked card fan */

  /* 11: 05 with the name orbiting the sun. The orbit sits inside the paper,
     so the slices cut it and the front blocks hide it as it passes behind. */

  /* 12: 05 with a 3D ring around the sun.
     The sky and skyline are flat, so each paper strip gets its own DOM copy. The sun and ring are
     drawn ONCE per frame onto an offscreen canvas (3D maths done by hand), then stamped into
     one visible canvas 8 times, each clipped to a strip with that strip's own offset. So the
     ring still breaks across the cuts, but the GPU only does one ring's worth of work. */
  // The cuts lean 260px sideways over the 900px height: moving 1px down along a cut is this far left.
  const CUT_SLOPE = 260 / 900;
  const SUNSET_DROP = 680; // sun centre ends at y 1080, below the skyline
  const RING = { cx: 720, cy: 400, R: 290, BAND: 112, tiltX: 14, tiltZ: -26, persp: 1900, turn: 40, slices: 180 };

  // About, built into the hero (concept 04g from vault/ideas/about-concepts, joined to the strips).
  // Everything in aboutSheet() is printed on the paper, so it is cut with the strips and reassembled.
  // The person, the two stickers and the links sit on top (ABOUT_CARDS) and play on their own once
  // the page lands.
  const barcode = (text, w = 150, h = 26) => {
    let bars = [1, 0, 1];
    for (const c of text) for (let b = 7; b >= 0; b--) bars.push((c.charCodeAt(0) >> b) & 1 ? 1 : 0, 0);
    bars.push(1, 0, 1);
    const unit = w / bars.length;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="currentColor" style="position:static">${bars.map((on, i) => on ? `<rect x="${(i * unit).toFixed(2)}" width="${(unit * (i % 3 ? 1 : 1.6)).toFixed(2)}" height="${h}"/>` : "").join("")}</svg>`;
  };
  // The torn hole, in a 520 x 400 box shared by the tear (on the sheet) and the person (above it).
  const TEAR = (() => {
    const r = rng(41), cx = 260, cy = 190, RX = 205, RY = 148, pts = [];
    for (let i = 0; i < 100; i++) {
      const a = i / 100 * Math.PI * 2;
      const k = 1 + .07 * Math.sin(a * 3 + 1) + .045 * Math.sin(a * 7) + (r() - .5) * .06;
      pts.push([cx + Math.cos(a) * RX * k, cy + Math.sin(a) * RY * k]);
    }
    const P = i => pts[i].map(v => v.toFixed(1)).join(",");
    const hole = "M" + pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" L") + " Z";
    // behind the paper: the night and the lit skyline, as in the hero
    let stars = "", city = "";
    for (let i = 0; i < 46; i++) stars += `<circle cx="${(r() * 520).toFixed(1)}" cy="${(40 + r() * 200).toFixed(1)}" r="${(.5 + r()).toFixed(2)}" fill="#f1ece4" opacity="${(.3 + r() * .6).toFixed(2)}"/>`;
    for (let x = 0; x < 520;) {
      const w = 40 + r() * 50, h = 80 + r() * 130;
      city += `<rect x="${x.toFixed(1)}" y="${(400 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${r() < .5 ? "#141b2b" : "#0b0f18"}"/>`;
      for (let wy = 400 - h + 14; wy < 390; wy += 15) for (let wx = x + 7; wx < x + w - 10; wx += 13)
        if (r() < .12) city += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="6" height="5" fill="${r() < .7 ? "#ff3b2a" : "#ff9a4a"}"/>`;
      x += w + 4;
    }
    const flap = (a, b, c1, c2) => `<path d="M${P(a)} C ${c1} ${c2} ${P(b)} Z" fill="url(#__curl)" filter="url(#__lift)"/>`;
    const svg = `<defs>
        <clipPath id="__hole"><path d="${hole}"/></clipPath>
        <linearGradient id="__sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f1a"/><stop offset="1" stop-color="#1c1f30"/></linearGradient>
        <filter id="__lift" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="3" dy="8" stdDeviation="6" flood-opacity=".35"/></filter>
        <linearGradient id="__curl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--curl0)"/><stop offset=".55" style="stop-color:var(--curl1)"/><stop offset="1" style="stop-color:var(--curl2)"/></linearGradient>
      </defs>
      <g clip-path="url(#__hole)"><rect width="520" height="400" fill="url(#__sky)"/>${stars}${city}</g>
      <path d="${hole}" fill="none" style="stroke:var(--tearEdge)" stroke-width="5" stroke-linejoin="round"/>
      <path d="${hole}" fill="none" style="stroke:var(--tearEdge2)" stroke-width="1.2" transform="translate(1.5 2)"/>
      ${flap(58, 70, "40,90", "70,40")}
      ${flap(8, 20, "500,300", "430,370")}`;
    return { hole, svg };
  })();
  // Light / dark paper for About. Starts from the system setting; a click flips it and remembers it.
  {
    const root = document.documentElement, saved = localStorage.getItem("theme");
    root.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const sun = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.4" stroke-linecap="round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="8" y1="1.2" x2="8" y2="3" transform="rotate(${a} 8 8)"/>`).join("") + "</g></svg>";
    const moon = '<svg viewBox="0 0 16 16"><path d="M10.5 1.5a6.5 6.5 0 1 0 4 11.2A5.5 5.5 0 0 1 10.5 1.5z" fill="currentColor"/></svg>';
    const btn = document.createElement("div");
    btn.className = "themeToggle";
    btn.setAttribute("role", "group"); btn.setAttribute("aria-label", "Colour theme");
    btn.innerHTML = `<span class="thumb"></span><button data-v="light">${sun}Light</button><button data-v="dark">${moon}Dark</button>`;
    const thumb = btn.querySelector(".thumb");
    const label = () => btn.querySelectorAll("button").forEach(b => {
      const on = b.dataset.v === root.dataset.theme;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
      if (on) { thumb.style.width = b.offsetWidth + "px"; thumb.style.transform = `translateX(${b.offsetLeft}px)`; }
    });
    btn.onclick = e => {
      const v = e.target.closest("button")?.dataset.v;
      if (!v || v === root.dataset.theme) return;
      root.dataset.theme = v; localStorage.setItem("theme", v); label(); dispatchEvent(new Event("themechange"));
    };
    {
      document.body.appendChild(btn);
      btn.classList.add("instant"); label(); // place the pill without sliding on load
      requestAnimationFrame(() => requestAnimationFrame(() => btn.classList.remove("instant")));
      document.fonts?.ready.then(label); // re-measure once the font has loaded
    }
  }
  // Red and black duotone: grey levels map ink (#10131c) -> red (#ff3b2a) -> paper (#f1ece4), so the bolt stays the brightest thing.
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="redInk" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncR type="table" tableValues="0.063 0.28 0.85 1 0.97"/><feFuncG type="table" tableValues="0.075 0.08 0.2 0.3 0.94"/><feFuncB type="table" tableValues="0.11 0.1 0.15 0.2 0.9"/></feComponentTransfer>
  </filter>
  <filter id="liftInk" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncR type="linear" slope="1.7" intercept="-.3"/><feFuncG type="linear" slope="1.7" intercept="-.3"/><feFuncB type="linear" slope="1.7" intercept="-.3"/></feComponentTransfer>
    <feComponentTransfer><feFuncR type="table" tableValues="0.25 0.55 0.97"/><feFuncG type="table" tableValues="0.26 0.54 0.95"/><feFuncB type="table" tableValues="0.3 0.53 0.91"/></feComponentTransfer>
  </filter>
  <filter id="redInkDark" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncR type="linear" slope="1.9" intercept="-.45"/><feFuncG type="linear" slope="1.9" intercept="-.45"/><feFuncB type="linear" slope="1.9" intercept="-.45"/></feComponentTransfer>
    <feComponentTransfer><feFuncR type="table" tableValues="0.3 0.8 1 1 0.95"/><feFuncG type="table" tableValues="0.05 0.12 0.23 0.55 0.92"/><feFuncB type="table" tableValues="0.05 0.09 0.16 0.47 0.88"/></feComponentTransfer>
  </filter></svg>`);
  let sheetCopies = 0;
  const aboutSheet = (full = false) => `<div class="sheet12"><div class="sheetContent">
    <div class="slab" style="left:380px;top:60px;width:130px;height:340px"></div>
    <div class="slab" style="left:1260px;top:330px;width:100px;height:420px"></div>
    <span class="cross" style="left:40px;top:40px"></span>
    <span class="cross" style="left:40px;top:860px"></span><span class="cross" style="left:1400px;top:860px"></span>
    <svg class="tear" viewBox="0 0 520 400">${TEAR.svg.replace(/__/g, `a${sheetCopies++}_`)}</svg>
    ${full ? `
    <div class="word w1"><div class="lead reveal">From</div><div class="hw"><div class="huge eyes reveal">VISION</div><div class="huge knock" aria-hidden="true">VISION</div></div></div>
    <div class="word w2"><div class="lead reveal">To</div><div class="hw"><div class="huge bolt reveal">RESULTS</div><div class="huge knock" aria-hidden="true">RESULTS</div></div></div>
    <div class="mono corner reveal" style="left:80px">No. 01 / About</div>
    <div class="mono corner reveal" style="left:1080px">SG / 2026</div>
    <div class="aboutNote reveal"><b>About me</b>Shafik Adam.<br>Software engineer<br>at Azbil, Singapore.<br>I build cloud backends<br>and AI tools.</div>
    <div class="stack"><b class="reveal">Stack</b>${["Python", "TypeScript", "AWS", "Svelte", "GraphQL"].map(t => `<span class="reveal">${t}</span>`).join("")}</div>
    <div class="plates"><span class="sunStamp reveal"></span><b class="reveal">Plates</b>
      <p class="reveal"><i>I.</i> The eye. The light-bringer.</p>
      <p class="reveal"><i>II.</i> The bolt, out of the clouds.</p>
      <p class="reveal"><i>III.</i> The fall. And the climb back up.</p></div>
    <div class="year reveal">MMXXVI</div>
    <div class="bc reveal">${barcode("ABOUT-01")}</div>
    ` : ""}
  </div></div>`;
  // The person: behind the sheet, pushing out through the tear. The clip is the hole plus everything
  // above the chin line, so the head rises over the paper while the shoulders stay inside the hole.
  const CHIN = 180;
  const ABOUT_CARDS = `<div class="aboutCards">
    <svg class="figure" viewBox="0 0 520 400">
      <defs>
        <clipPath id="figClip"><path d="${TEAR.hole}"/><rect x="-200" y="-500" width="920" height="${500 + CHIN}"/></clipPath>
        <clipPath id="holeOnly"><path d="${TEAR.hole}"/></clipPath>
        <clipPath id="belowChin"><rect x="-200" y="${CHIN}" width="920" height="600"/></clipPath>
        <filter id="figShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dy="12" stdDeviation="10" flood-color="#10131c" flood-opacity=".45"/></filter>
        <filter id="figSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
      </defs>
      <g clip-path="url(#figClip)"><g class="climb" filter="url(#figShadow)"><image href="img/thinker.webp" x="112" y="12" width="323" height="905"/></g></g>
      <g clip-path="url(#belowChin)"><g clip-path="url(#holeOnly)"><path d="${TEAR.hole}" fill="none" stroke="#000" stroke-width="38" opacity=".7" filter="url(#figSoft)"/></g></g>
    </svg>
    <div class="sticker angel kurz"><canvas aria-label="A small paper planet with a lighthouse, a ring and a red moon"></canvas></div>
    <nav class="aboutLinks"><a>Email</a><a>GitHub</a><a>LinkedIn</a><a>Resume</a></nav>
  </div>`;

  function v12() {
    const sky = `<svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0">
        ${skyline(51, { hMin: 200, hMax: 320, fill: "#1a2236", lit: .04, scale: .85, night: true }).replaceAll('fill="#1a2236"', 'style="fill:var(--bld1)"')}
        ${skyline(52, { hMin: 110, hMax: 220, fill: "#080b12", lit: .12, wMin: 130, wMax: 210, night: true }).replaceAll('fill="#080b12"', 'style="fill:var(--bld2)"')}</svg>`;
    // Two strip layers with the same cuts: the sky behind the sun, the skyline in front of it,
    // so the sun can set behind the buildings.
    const back = `<div class="scene12"></div>`, front = `<div class="scene12 front">${sky}</div>`;
    const n = 8, slant = 260, gap = 12, bw = (W + slant) / n, r = rng(9);
    let strips = "", fronts = "";
    const cuts = [];
    // Strip -1 runs past the left edge so the top-left corner is paper too. It comes last, so the
    // other strips keep the offsets they already had.
    for (const i of [...Array(n).keys(), -1]) {
      const x = i * bw - slant / 2;
      const dy = (r() - .5) * 30, rot = (r() - .5) * .8;
      const pts = [[x + slant, 0], [x + slant + bw - gap, 0], [x + bw - gap, H], [x, H]];
      const dir = -1; // every strip slides up (along its slant). Alternating was i % 2 === 0 ? 1 : -1
      const order = i + 1; // left to right: strip -1 is 0, the rightmost is 8
      cuts.push({ dy, rot, pts, dir, order });
      const open = `<div class="strip" style="transform:translate(0,${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)">
        <div style="position:absolute;inset:0;clip-path:polygon(${pts.map(p => `${p[0]}px ${p[1]}px`).join(",")})">`;
      strips += `<div class="split" data-dir="${dir}" data-order="${order}">${open}${back}</div></div></div>`;
      // The cream tail: same column, one screen lower along the slant. When the strip slides up
      // by one screen, the tail lands exactly in the strip's place, still with its offset.
      const tail = `<div class="cream" data-dy="${dy}" data-rot="${rot}" style="transform:translate(${-H * CUT_SLOPE}px,${H}px) translate(0,${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)">
        <div style="position:absolute;inset:0;clip-path:polygon(${pts.map(p => `${p[0]}px ${p[1]}px`).join(",")})">${aboutSheet()}</div></div>`;
      fronts += `<div class="split" data-dir="${dir}" data-order="${order}">${open}${front}</div></div>${tail}</div>`;
    }
    window.__ringCuts = cuts;
    return `<div class="punch hero12" style="position:absolute;inset:0">
      <div class="heroBase" style="position:absolute;inset:0;background:var(--base)"></div>
      <div class="sunHaze" style="position:absolute;left:${RING.cx - 450}px;top:${RING.cy - 450}px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,59,42,.32),rgba(255,59,42,0) 65%)"></div>
      ${strips}
      <canvas class="ringCanvas" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"></canvas>
      ${fronts}
      <div class="wholeSheet">${aboutSheet(true)}
        <svg viewBox="0 0 ${W} ${H}" class="cutLines">${[...Array(n + 1).keys()].map(j => {
          const x = (j - 1) * bw - slant / 2 + bw - gap / 2; // centre of the gap after strip j-1
          return `<line x1="${x + slant}" y1="0" x2="${x}" y2="${H}"/>`;
        }).join("")}</svg></div>
      ${ABOUT_CARDS}
      <svg viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;pointer-events:none">${grain}</svg>
      <div class="t pin tag" style="left:80px;top:70px;padding:6px 14px;font-weight:800;letter-spacing:.2em;font-size:15px">PORTFOLIO</div>
      <div class="hair pin" style="left:80px;top:120px;width:1px;height:240px"></div>
      <div class="t label pin" style="left:96px;top:130px;line-height:2">Developer<br>Singapore<br>2026</div>
      <div class="t label pin" style="right:70px;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;letter-spacing:.5em">Cut by hand</div>
      <div class="hair pin" style="right:80px;bottom:70px;width:260px;height:1px"></div>
      <div class="t label pin" style="right:80px;bottom:40px">Scroll</div></div>`;
  }

  // The band, laid flat: two copies of [name, ticks, small text, dot] around the full circumference.
  function ringTexture(TS) {
    const { R, BAND } = RING, L = 2 * Math.PI * R, unit = L / 2;
    const c = document.createElement("canvas");
    c.width = Math.ceil(L * TS); c.height = BAND * TS;
    const g = c.getContext("2d");
    g.scale(TS, TS);
    const light = document.documentElement.dataset.theme === "light";
    const ink = light ? "#10131c" : "#f1ece4", nameFont = '900 84px Inter, "Segoe UI", system-ui, sans-serif', mono = '13px Consolas, monospace';
    g.font = nameFont; g.letterSpacing = "-1px";
    const nameW = g.measureText("SHAFIK ADAM").width;
    g.font = mono; g.letterSpacing = "2.6px";
    const monoLines = ["PORTFOLIO", "MMXXVI", "1.3521\u00b0 N"];
    const monoW = Math.max(...monoLines.map(t => g.measureText(t).width));
    const ticksW = 110, dotW = 15, pad = 22;
    const gapW = (unit - 2 * pad - nameW - ticksW - monoW - dotW) / 3;
    for (let k = 0; k < 2; k++) {
      let x = k * unit + pad;
      const mid = BAND / 2;
      g.fillStyle = ink; g.font = nameFont; g.letterSpacing = "-1px"; g.textBaseline = "middle";
      g.fillText("SHAFIK ADAM", x, mid + 4); x += nameW + gapW;
      for (let t = 0; t < ticksW; t += 7) g.fillRect(x + t, mid - 26, 2, 52);
      x += ticksW + gapW;
      g.font = mono; g.letterSpacing = "2.6px"; g.fillStyle = light ? "#4a4f5c" : "#c9ced8";
      monoLines.forEach((t, j) => g.fillText(t, x, mid - 19 + j * 19));
      x += monoW + gapW;
      g.fillStyle = "#ff3b2a"; g.beginPath(); g.arc(x + dotW / 2, mid, dotW / 2, 0, 7); g.fill();
    }
    g.fillStyle = light ? "rgba(16,19,28,.3)" : "rgba(241,236,228,.3)"; // hairlines along both edges of the band
    g.fillRect(0, 0, L, 1); g.fillRect(0, BAND - 1, L, 1);
    return c;
  }

  function startRing(canvas) {
    const { cx, cy, R, BAND, persp, slices } = RING;
    const L = 2 * Math.PI * R, ax = RING.tiltX * Math.PI / 180, az = RING.tiltZ * Math.PI / 180;
    const sa = Math.sin(ax), ca = Math.cos(ax), sz = Math.sin(az), cz = Math.cos(az);
    const TS = 2;
    let tex = ringTexture(TS);
    addEventListener("themechange", () => { tex = ringTexture(TS); });
    const off = document.createElement("canvas");
    const ctx = canvas.getContext("2d"), o = off.getContext("2d");
    let k = 0;
    function size() {
      const hero = canvas.closest(".hero");
      const m = new DOMMatrix(getComputedStyle(hero).transform);
      k = Math.min(2, (m.a || 1) * devicePixelRatio); // at most 2x: at 3x a phone made this canvas 25 MB
      for (const c of [canvas, off]) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    }
    // Same transform the CSS version used: rotateZ(tiltZ) rotateX(tiltX), then perspective.
    function project(th, y) {
      let x = R * Math.sin(th), z = R * Math.cos(th);
      const y1 = y * ca - z * sa, z1 = y * sa + z * ca;
      const x2 = x * cz - y1 * sz, y2 = x * sz + y1 * cz;
      const s = persp / (persp - z1);
      return [cx + x2 * s, cy + sink + y2 * s, z1];
    }
    function drawSlices(t, front) {
      const sw = L / slices;
      for (let i = 0; i < slices; i++) {
        const s0 = i * sw, th0 = s0 / R - phase, th1 = (s0 + sw) / R - phase;
        const facing = Math.cos((th0 + th1) / 2);
        if ((facing >= 0) !== front) continue;
        const p00 = project(th0, -BAND / 2), p10 = project(th1, -BAND / 2), p01 = project(th0, BAND / 2);
        const a = (p10[0] - p00[0]) / sw, b = (p10[1] - p00[1]) / sw;
        const c = (p01[0] - p00[0]) / BAND, d = (p01[1] - p00[1]) / BAND;
        o.globalAlpha = .28 + .72 * (facing + 1) / 2;
        o.setTransform(a * k, b * k, c * k, d * k, (p00[0] - a * s0) * k, (p00[1] - b * s0) * k);
        o.drawImage(tex, s0 * TS, 0, (sw + .6) * TS, BAND * TS, s0, 0, sw + .6, BAND);
      }
      o.globalAlpha = 1;
    }
    let sink = 0; // how far the sun and ring have dropped, in scene pixels
    // Spin: the angle adds up frame by frame at a speed that clicks can raise (up to SPIN_MAX times the
    // normal speed) and that eases back to normal when the clicks stop.
    const SPIN_KICK = 5, SPIN_MAX = 40, SPIN_SETTLE = 1.6; // seconds for the extra speed to fall to about a third
    let phase = 0, speed = 1, lastT = null;
    function advance(t) {
      if (window.__ringFrozen != null) { phase = (t / RING.turn) * 2 * Math.PI; lastT = t; return; } // the recorder wants exact times
      const dt = lastT == null ? 0 : Math.min(.1, t - lastT);
      lastT = t;
      speed = 1 + (speed - 1) * Math.exp(-dt / SPIN_SETTLE);
      phase += dt * speed * 2 * Math.PI / RING.turn;
    }
    // Hit test in scene pixels: inside the sun, or inside any slice of the projected band.
    function hitRing(x, y) {
      if (Math.hypot(x - cx, y - (cy + sink)) < 200) return true;
      const inQuad = q => { let inside = false; for (let i = 0, j = 3; i < 4; j = i++) {
        const [xi, yi] = q[i], [xj, yj] = q[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; };
      for (let i = 0; i < 90; i++) {
        const a0 = i / 90 * 2 * Math.PI, a1 = (i + 1) / 90 * 2 * Math.PI;
        if (inQuad([project(a0, -BAND / 2), project(a1, -BAND / 2), project(a1, BAND / 2), project(a0, BAND / 2)])) return true;
      }
      return false;
    }
    const hero = canvas.closest(".hero"), frame = hero.parentElement;
    const toScene = e => {
      const r = frame.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(hero).transform).inverse();
      return m.transformPoint({ x: e.clientX - r.left, y: e.clientY - r.top });
    };
    const ringLive = () => !(window.__splits || []).some(v => v > 1); // only while the hero is whole
    addEventListener("pointerdown", e => {
      if (!ringLive() || e.target.closest(".themeToggle, a, button")) return;
      const pt = toScene(e);
      if (hitRing(pt.x, pt.y)) speed = Math.min(SPIN_MAX, speed + SPIN_KICK);
    });
    addEventListener("pointermove", e => {
      if (e.target.closest(".themeToggle")) return;
      const pt = toScene(e);
      document.body.style.cursor = ringLive() && hitRing(pt.x, pt.y) ? "pointer" : "";
    }, { passive: true });
    const sr = rng(77);
    const stars = [...Array(170)].map(() => ({
      x: sr() * W, y: sr() * H * .7, r: .5 + sr() * sr() * 1.5, a: .35 + sr() * .65,
      tw: sr() < .3 ? sr() * 6.28 : null, // about a third of them twinkle
    }));
    function draw(t) {
      const p = window.__heroP || 0;
      sink = SUNSET_DROP * (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2); // ease in and out
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, off.width, off.height);
      o.setTransform(k, 0, 0, k, 0, 0);
      const night = Math.min(1, Math.max(0, (p - .3) / .55)); // stars come out after the sun dips
      if (night > 0 && document.documentElement.dataset.theme !== "light") {
        o.fillStyle = "#f1ece4";
        for (const st of stars) {
          const tw = st.tw == null ? 1 : .55 + .45 * Math.sin(t * 1.6 + st.tw);
          o.globalAlpha = night * st.a * tw;
          o.beginPath(); o.arc(st.x, st.y, st.r, 0, 7); o.fill();
        }
        o.globalAlpha = 1;
      }
      const warmth = 1 - p; // the sky's warm glow fades as the sun goes down
      if (warmth > 0) {
        const g = o.createRadialGradient(cx, cy + sink, 0, cx, cy + sink, 700);
        g.addColorStop(0, `rgba(255,70,40,${.22 * warmth})`); g.addColorStop(1, "rgba(255,70,40,0)");
        o.fillStyle = g; o.fillRect(0, 0, W, H);
      }
      advance(t);
      drawSlices(t, false);
      o.setTransform(k, 0, 0, k, 0, 0);
      o.save(); o.shadowColor = "rgba(255,86,48,.55)"; o.shadowBlur = 40 * k;
      o.fillStyle = "#ff3b2a"; o.beginPath(); o.arc(cx, cy + sink, 200, 0, 7); o.fill(); o.restore();
      drawSlices(t, true);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      const splits = window.__splits || [];
      for (const { dy, rot, pts, dir, order } of window.__ringCuts) {
        const split = splits[order] || 0;
        ctx.save();
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.translate(-split * dir * CUT_SLOPE, dy + split * dir); ctx.translate(720, 450); ctx.rotate(rot * Math.PI / 180); ctx.translate(-720, -450);
        ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
        ctx.drawImage(off, 0, 0, W, H);
        ctx.restore();
      }
    }
    size(); addEventListener("resize", size);
    window.__ringDraw = draw; // the recorder calls this with exact times
    window.__ringSpeed = () => speed; // for checking the spin from tests
    const t0 = performance.now();
    (function loop() { if (window.__ringFrozen == null) draw((performance.now() - t0) / 1000); requestAnimationFrame(loop); })();
  }

  const concepts = [["12 / Sliced ring", "", v12]];

  const params = new URLSearchParams(location.search);
  const solo = "12"; // the only concept left
  if (params.has("still")) document.body.classList.add("still");
  if (solo) document.body.classList.add("solo");

  const gallery = document.getElementById("gallery");
  concepts.forEach(([title, note, fn], i) => {
    const wrap = document.createElement("section");
    wrap.innerHTML = `<div class="frame"><div class="hero">${fn()}</div></div>
      <div class="caption"><b>${title}</b><span>${note}</span></div>`;
    gallery.appendChild(wrap);
  });

  function fit() {
    document.querySelectorAll(".frame").forEach(f => {
      const hero = f.querySelector(".hero");
      const s = solo ? Math.max(f.clientWidth / W, f.clientHeight / H) : f.clientWidth / W;
      if (solo) { // fill the window like a real hero: cover, centered
        hero.style.transform = `translate(${(f.clientWidth - W * s) / 2}px, ${(f.clientHeight - H * s) / 2}px) scale(${s})`;
        hero.style.setProperty("--fitK", Math.min(f.clientWidth / s / W, f.clientHeight / s / H));
      } else hero.style.transform = `scale(${s})`;
      // Labels marked .pin sit on the window edges, not the scene edges, so cropping never cuts them.
      // They grow with the screen, but less than the scene does (between 0.85x and 1.6x).
      let pins = f.querySelector(".pinLayer");
      if (!pins && hero.querySelector(".pin")) {
        pins = document.createElement("div");
        pins.className = "pinLayer punch";
        hero.querySelectorAll(".pin").forEach(el => pins.appendChild(el));
        f.appendChild(pins);
      }
      if (pins) pins.style.setProperty("--z", solo ? Math.min(1.6, Math.max(.85, s)) : s);
    });
  }
  addEventListener("resize", fit);
  fit();

  // Experience: Urania's star chart. One constellation per role, rising left to right with the years.
  // Star: [x, y, label, size, labelDx, labelDy, anchor]. Everything is in the 1440x900 frame.
  const EXP = [
    { name: "The Window", meta: "2022 / Ground Labs / Intern", at: [470, 836],
      stars: [[500, 700, "Data discovery", 5, 0, -18, "middle"], [620, 630, "Four panes", 7, 0, -26, "middle"], [740, 700, "Resizable", 5, 14, 4, "start"], [620, 770, "Match highlighting", 5, 14, 22, "start"]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0]] },
    { name: "The Shortcut", meta: "2025 / Azbil / Intern", at: [1070, 560],
      stars: [[800, 470, "Brick TTL in", 5, 0, -18, "middle"], [915, 400, "SPARQL", 5, 0, -18, "middle"], [1030, 470, "Config files out", 5, 14, 4, "start"], [920, 550, "3 days to 5 min", 9, 0, 56, "middle"]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 3]] },
    { name: "The Platform", meta: "2026 / Azbil / Engineer", at: [960, 150],
      stars: [[1080, 260, "Cloud BMS MVP, 9 months", 7, -22, 4, "end"], [1170, 180, "GraphQL on AppSync", 5, 0, 26, "middle"], [1290, 130, "Cursor pages", 5, 0, -18, "middle"], [1370, 230, "Svelte infinite scroll", 5, 10, 26, "end"],
              [1250, 300, "Brick metadata app", 5, 0, 26, "middle"], [1150, 350, "Onboarding guide", 4, -14, 4, "end"], [1360, 380, "Now", 8, 0, 50, "middle"]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [4, 6]] },
  ];
  // Spread across the whole frame now the left column is free: x is stretched from the old 500..1370 span to 170..1370.
  for (const c of EXP) { const sx = (x) => Math.round(170 + (x - 500) * 1.38); c.stars.forEach((st) => (st[0] = sx(st[0]))); c.at[0] = sx(c.at[0]); }
  const EXP_LEN = 4; // screens of scroll: 1 for About to lift off, 2.6 to draw, the rest holds

  // Pinned, scrubbed hero: the frame sticks to the top while you scroll SUNSET_SCROLL pixels.
  // Progress p goes 0 to 1 and drives the sun, the haze and the windows. Scrolling up reverses it.
  // (Later, GSAP ScrollTrigger with pin + scrub replaces this block one to one.)
  const hero12 = solo === "12" && document.querySelector(".hero12");
  if (hero12) {
    const SUNSET_SCROLL = 1600;
    document.body.classList.add("scrub");
    // Pin length: the sunset, then one more screen in which the strips slide apart and About
    // rises behind them (About is pulled up under the hero by one screen).
    // ...then ABOUT_SCROLL more, still pinned, so About holds for a moment before Experience.
    // (The person, the stickers and the links play on their own when the page lands.)
    const ABOUT_SCROLL = 500;
    document.getElementById("gallery").style.height = `calc(200vh + ${SUNSET_SCROLL + ABOUT_SCROLL}px)`;
    const creams = [...hero12.querySelectorAll(".cream")];
    const whole = hero12.querySelector(".wholeSheet");
    const cards = hero12.querySelector(".aboutCards");
    const figure = cards.querySelector(".figure");
    // Auto-play, started by the landing and undone when you scroll back up. Time based, not scroll based.
    const sine = "cubic-bezier(.39,.575,.565,1)";
    const intro = [
      [cards.querySelector(".climb"), [{ transform: "translateY(330px)" }, { transform: "translateY(0)" }], 1500, 150],
      [cards.querySelector(".angel"), [{ transform: "translate(620px,-160px) rotate(14deg)", visibility: "visible" }, { transform: "translate(0,0) rotate(-6deg)", visibility: "visible" }], 1400, 550],
      [cards.querySelector(".aboutLinks"), [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], 700, 1900],
    ];
    // The printed extras on the joined sheet: corners first, then the stack word by word, the note,
    // the sun stamp (the one sharp beat) and its captions, and the barcode last.
    const whole12 = hero12.querySelector(".wholeSheet"), up = (y = 26) => [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }];
    const add = (sel, kf, dur, delay, step = 0, easing, fill) => whole12.querySelectorAll(sel).forEach((el, i) => intro.push([el, kf, dur, delay + i * step, easing, fill]));
    // the words print in first: FROM, VISION wiping left to right, then TO and RESULTS slamming down with a flash
    add(".w1 .lead", up(-14), 500, 0);
    // Stencil pass: the ink block wipes on, holds, wipes off left to right; the painted letters are already under it.
    const IN = "inset(-30px calc(100% + 30px) -30px -30px)", FULL = "inset(-30px -30px -30px -30px)", OUT = "inset(-30px -30px -30px calc(100% + 30px))";
    const wipe = { easing: "cubic-bezier(.65,0,.35,1)" };
    const stencil = [{ clipPath: IN, ...wipe }, { clipPath: FULL, offset: .35, ...wipe }, { clipPath: FULL, offset: .6, ...wipe }, { clipPath: OUT }];
    const show = [{ opacity: 0 }, { opacity: 1 }];
    add(".w1 .knock", stencil, 1150, 100, 0, "linear", "none");
    add(".w1 .huge.eyes", show, 1, 500);
    add(".w2 .lead", up(-14), 500, 700);
    add(".w2 .knock", stencil, 1150, 800, 0, "linear", "none");
    add(".w2 .huge.bolt", show, 1, 1200);
    add(".w2", [{ filter: "brightness(1)" }, { filter: "brightness(2.4)", offset: .12 }, { filter: "brightness(1)" }], 700, 1680);
    add(".corner", up(-12), 600, 100, 120);
    add(".stack .reveal", up(), 650, 300, 70);
    add(".aboutNote", up(), 800, 650);
    add(".sunStamp", [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1)" }], 600, 1000, 0, "cubic-bezier(.34,1.6,.64,1)");
    add(".plates b, .plates p", up(16), 600, 1150, 110);
    add(".year, .bc", up(12), 600, 1500, 100);
    let played = null;
    const playIntro = on => {
      if (on && !played) played = intro.map(([el, kf, duration, delay, easing = sine, fill = "both"]) => el.animate(kf, { duration, delay, easing, fill }));
      if (!on && played) { played.forEach(a => a.cancel()); played = null; }
    };
    const splits = [...hero12.querySelectorAll(".split")];
    const rules = [...Array(WIN_STEPS).keys()].map(b => `.hero12.on${b} .wb${b}{visibility:visible}`).join("");
    document.head.insertAdjacentHTML("beforeend", `<style>${rules}</style>`);
    const haze = hero12.querySelector(".sunHaze");
    const onScroll = () => {
      const p = Math.min(1, Math.max(0, scrollY / SUNSET_SCROLL));
      window.__heroP = p;
      haze.style.opacity = 1 - p;
      // windows switch on in the second half of the sunset, one step at a time
      const lights = Math.max(0, (p - .3) / .7);
      for (let b = 0; b < WIN_STEPS; b++) hero12.classList.toggle(`on${b}`, lights > (b + .5) / WIN_STEPS);
      // Split: after the sunset, strips slide up and away, all together.
      // They move along their own slant (parallel to the black cut lines), so they separate
      // exactly at the cuts instead of drifting into each other. RIPPLE > 0 staggers them
      // left to right (tried, the user preferred all together).
      const q = Math.min(1, Math.max(0, (scrollY - SUNSET_SCROLL) / innerHeight));
      const LAND = .85; // every strip has landed by here; the gaps snap shut between LAND and 1
      const qs = Math.min(1, q / LAND);
      const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const RIPPLE = 0, span = 1 - 8 * RIPPLE;
      // Every other strip leaves a little later (LAG), so neighbours pull apart at the cuts
      // even though they all move the same way.
      const LAG = .15;
      window.__splits = [...Array(9).keys()].map(o => {
        const d = o * RIPPLE + (o % 2 ? 0 : LAG);
        return ease(Math.min(1, Math.max(0, (qs - d) / (span - LAG)))) * H; // one screen: tails land in place
      });
      for (const el of splits) {
        const v = window.__splits[el.dataset.order] * el.dataset.dir;
        el.style.transform = `translate(${-v * CUT_SLOPE}px, ${v}px)`;
      }
      const e = ease(q);

      // About phase. r goes 0 to 1 over ABOUT_SCROLL after the landing.
      const clamp01 = x => Math.min(1, Math.max(0, x));
      // The beat, at the very end of the glide: every tail drops its offset and the gaps close,
      // so the page lands on one sheet with no extra scroll.
      const sn = clamp01((q - LAND) / (1 - LAND)), back = sn === 1 ? 1 : 1 + 2.7 * Math.pow(sn - 1, 3) + 1.7 * Math.pow(sn - 1, 2); // overshoots a little, then settles
      for (const c of creams) {
        const k = 1 - back;
        c.style.transform = `translate(${-H * CUT_SLOPE}px,${H}px) translate(0,${c.dataset.dy * k}px) rotate(${c.dataset.rot * k}deg)`;
        c.style.filter = sn >= 1 ? "none" : "";
      }
      whole.style.opacity = sn >= .9 ? 1 : 0;
      figure.style.opacity = sn >= .9 ? 1 : 0;
      playIntro(q >= 1);
      const pins = document.querySelector(".pinLayer");
      if (pins) pins.style.opacity = 1 - Math.min(1, q * 2.5);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    document.getElementById("after").innerHTML = placeholderSections();
    initExperience(hero12.closest(".frame"));

    // Snap: a small scroll past the sunset glides the rest of the way to About; a small scroll up
    // from About glides back to the night skyline. Wheel input is held while it glides.
    const aboutTop = () => SUNSET_SCROLL + innerHeight;
    let snapping = false, lastY = scrollY;
    const glide = (to) => {
      snapping = true;
      const from = scrollY, t0 = performance.now(), dur = 1100;
      (function step(now) {
        const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        scrollTo(0, from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step); else { snapping = false; lastY = scrollY; }
      })(t0);
    };
    addEventListener("wheel", ev => { if (snapping) ev.preventDefault(); }, { passive: false });
    addEventListener("scroll", () => {
      if (snapping) return;
      const y = scrollY, down = y > lastY;
      lastY = y;
      if (down && y > SUNSET_SCROLL + 30 && y < aboutTop() - 2) glide(aboutTop());
      else if (!down && y < aboutTop() - 30 && y > SUNSET_SCROLL + 2) glide(SUNSET_SCROLL);
    }, { passive: true });
  }


  function expSection() {
    return `<section class="expSec" id="experience" style="--expLen:${EXP_LEN * 100}vh"><div class="expStage"><div class="expFrame">
      <span class="cross" style="left:40px;top:40px"></span><span class="cross" style="left:1400px;top:40px"></span>
      <span class="cross" style="left:40px;top:860px"></span><span class="cross" style="left:1400px;top:860px"></span>
      <div class="mono corner abs" style="left:80px">No. 02 / Experience</div>
      <div class="mono corner abs" style="left:1180px;top:842px">Chart of 2022 to now</div>
      <div class="expHead abs"><div class="lead">Experience</div><div class="huge">CHARTED</div></div>
      <svg class="chart" viewBox="0 0 1440 900">${expChart()}</svg>
      <canvas class="starCanvas abs" aria-hidden="true"></canvas>
      <div class="expKey abs">
        <div class="lead">Key</div>
        <p><svg viewBox="0 0 36 20"><circle cx="18" cy="10" r="4.5" class="kInk k3d"/></svg>A star is one thing I shipped.</p>
        <p><svg viewBox="0 0 36 20"><line x1="3" y1="15" x2="33" y2="5" class="kLine"/><circle cx="3" cy="15" r="2.5" class="kInk"/><circle cx="33" cy="5" r="2.5" class="kInk"/></svg>Lines join the work of one role.</p>
        <p><svg viewBox="0 0 36 20"><text x="2" y="15" class="kName">Aa</text></svg>Each role is a constellation.</p>
        <p><svg viewBox="0 0 36 20"><line x1="2" y1="10" x2="34" y2="10" class="kCourse"/></svg>The course, from the first role on.</p>
        <p><svg viewBox="0 0 36 20"><circle cx="18" cy="10" r="10" class="kHalo"/><circle cx="18" cy="10" r="4.5" class="kRed k3d"/></svg>Now. Where I am.</p>
      </div>
    </div></div></section>`;
  }

  function expChart() {
    // printed chart: arcs and hour lines from a pole off the top right, the ecliptic, and faint field
    // stars. Drawn past the frame so wide windows never see its edge.
    let g = "";
    const P = [1500, -260];
    for (let r = 300; r <= 2100; r += 140) g += `<circle class="grid${r % 280 ? " fine" : ""}" cx="${P[0]}" cy="${P[1]}" r="${r}"/>`;
    for (let a = 95; a <= 175; a += 10) { const t = a * Math.PI / 180; g += `<line class="grid fine" x1="${P[0]}" y1="${P[1]}" x2="${P[0] + Math.cos(t) * 2400}" y2="${P[1] + Math.sin(t) * 2400}"/>`; }
    g += `<path class="eclip" d="M-200 1200 C 300 1000, 760 640, 1000 420 S 1500 60, 1900 -120"/>`;
    let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) { const x = -500 + rnd() * 2440, y = 60 + rnd() * 800; if (x < 430 && x > 60) continue; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.6 + rnd() * 1.2).toFixed(2)}" fill="var(--mute)" opacity="${(.25 + rnd() * .5).toFixed(2)}"/>`; }
    let h = `<g class="field">${g}</g>`;
    // the course: one red line through the brightest star of each role, ending on Now
    const course = [EXP[0].stars[1], EXP[1].stars[3], EXP[2].stars[6]];
    h += `<path class="path" d="M${course.map(s => s[0] + " " + s[1]).join(" L")}" pathLength="1"/>`;
    EXP.forEach((c, k) => {
      h += `<g class="con">`;
      c.edges.forEach(([a, b]) => { const A = c.stars[a], B = c.stars[b]; h += `<line class="lines" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" pathLength="1"/>`; });
      c.stars.forEach(([x, y, l, s, dx, dy, ta]) => {
        const now = l === "Now", cls = `star${now ? " now nowCore" : ""}`;
        h += `<g class="st">`;
        if (now) h += `<circle class="halo" cx="${x}" cy="${y}" r="18"/><circle class="halo" cx="${x}" cy="${y}" r="28" opacity=".5"/>`;
        h += `<circle class="${cls}" cx="${x}" cy="${y}" r="${s}"/>`;
        if (s >= 7) { // the sparkle: a + and an x that take turns, each growing in and shrinking away
          const spark = `<path class="${cls}" d="M${x} ${y - s * 3.6} L${x + 1.2} ${y} L${x} ${y + s * 3.6} L${x - 1.2} ${y} Z M${x - s * 3.6} ${y} L${x} ${y - 1.2} L${x + s * 3.6} ${y} L${x} ${y + 1.2} Z"/>`, d = -x / 300;
          h += `<g class="glint" style="animation-delay:${d.toFixed(2)}s">${spark}</g><g transform="rotate(45 ${x} ${y})"><g class="glint" style="animation-delay:${(d - 2.4).toFixed(2)}s">${spark}</g></g>`;
        }
        h += `<text class="lbl${s >= 8 && !now ? " big" : ""}${now ? " metaR" : ""}" x="${x + dx}" y="${y + dy}" text-anchor="${ta}">${l}</text></g>`;
      });
      h += `<text class="name" x="${c.at[0]}" y="${c.at[1]}">${c.name}</text><text class="meta${k === 2 ? " metaR" : ""}" x="${c.at[0]}" y="${c.at[1] + 22}">${c.meta}</text></g>`;
    });
    return h;
  }

  // Scroll: About's frame lifts off (it is sticky; the page carries it up, we add the tilt and a
  // shadow), then the stars come out one by one, the lines join them, and the red course runs last.
  function initExperience(aboutFrame) {
    const sec = document.getElementById("experience");
    if (!sec) return;
    document.getElementById("after").classList.add("withExp");
    const stage = sec.querySelector(".expStage"), chart = sec.querySelector(".chart");
    const field = chart.querySelector(".field"), path = chart.querySelector(".path");
    const head = sec.querySelector(".expHead"), key = sec.querySelector(".expKey");
    const cons = [...chart.querySelectorAll(".con")].map(c => ({
      st: [...c.querySelectorAll(".st")], ln: [...c.querySelectorAll(".lines")], nm: [...c.querySelectorAll(".name, .meta")],
    }));
    cons.forEach(c => c.st.forEach(el => { el.style.transformBox = "fill-box"; el.style.transformOrigin = "center"; }));
    const clamp = (v) => Math.min(1, Math.max(0, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
    const out = (t) => 1 - Math.pow(1 - t, 3), inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const back = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
    const WIN = [[0, .28], [.3, .58], [.6, .88]];
    const fitExp = () => stage.style.setProperty("--ek", Math.min(innerWidth / 1440, innerHeight / 900));

    // The hand-over: About stays put while a sheet of blank paper fades over its print, and its ten
    // cut lines bend, point by point, into ten of the chart's arcs. Then the chart's own arcs take over
    // in the same place and About goes, so the swap can't be seen. Drawn in screen pixels on one
    // fixed layer, because About is cover-scaled and the chart is fit-scaled.
    const cutLines = [...aboutFrame.querySelectorAll(".wholeSheet .cutLines line")];
    const ARC_R = cutLines.map((_, j) => 440 + (cutLines.length - 1 - j) * 140); // rightmost cut to the smallest arc
    const POLE = [1500, -260], N = 48;
    const veil = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    veil.setAttribute("class", "expVeil");
    veil.innerHTML = '<rect class="paper" width="100%" height="100%"/>' + cutLines.map(() => '<path class="bend"/>').join("");
    document.body.appendChild(veil);
    const vPaper = veil.querySelector(".paper"), bends = [...veil.querySelectorAll(".bend")];
    const pt = (m, x, y) => new DOMPoint(x, y).matrixTransform(m);
    // the visible stretch of an arc, in chart units: from where it enters the window (top or left edge)
    // round to where it leaves (right edge or bottom). Window edges come from the chart's own scale.
    const acos = (v) => Math.acos(Math.max(-1, Math.min(1, v))), asin = (v) => Math.asin(Math.max(-1, Math.min(1, v)));
    const arcEnds = (r, box) => {
      const [xl, yt, xr, yb] = box, cx = POLE[0], cy = POLE[1];
      const tTop = Math.PI - asin((yt - cy) / r), tLeft = acos((xl - cx) / r);
      const tRight = acos((xr - cx) / r), tBottom = (yb - cy) / r < 1 ? Math.PI - asin((yb - cy) / r) : 0;
      return [Math.min(tTop, tLeft), Math.max(tRight, tBottom)];
    };
    const shape = (j, e, mCut, mChart, box) => {
      const L = cutLines[j], x1 = +L.getAttribute("x1"), y1 = +L.getAttribute("y1"), x2 = +L.getAttribute("x2"), y2 = +L.getAttribute("y2");
      const [t0, t1] = arcEnds(ARC_R[j], box);
      let d = "";
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const p = pt(mCut, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u);
        const th = t0 + (t1 - t0) * u, q = pt(mChart, POLE[0] + Math.cos(th) * ARC_R[j], POLE[1] + Math.sin(th) * ARC_R[j]);
        d += (i ? " L" : "M") + (p.x + (q.x - p.x) * e).toFixed(1) + " " + (p.y + (q.y - p.y) * e).toFixed(1);
      }
      return d;
    };

    const draw = () => {
      const y = -sec.getBoundingClientRect().top, vh = innerHeight;
      const a = clamp(y / vh), d = clamp((y - vh) / (2.6 * vh));
      window.__expP = { lift: a, draw: d }; // test helper
      // About is sticky and the page would carry it up: hold it in place until the paper has covered it
      const live = a > 0 && a < 1;
      aboutFrame.style.transform = a > 0 ? `translateY(${Math.min(y, vh)}px)` : "";
      // hide About with opacity: a child that sets visibility: visible (the planet's fly-in does) would show through visibility: hidden
      aboutFrame.style.opacity = a >= .34 ? "0" : "";
      veil.style.display = live ? "block" : "none";
      if (live) {
        // the paper is the chart's own colour, so once About is gone it can lift without a trace
        vPaper.style.opacity = a < .34 ? seg(a, 0, .3) : 1 - seg(a, .34, .4);
        const mCut = cutLines[0].getScreenCTM(), mChart = chart.getScreenCTM();
        const inv = mChart.inverse(), tl = pt(inv, 0, 0), br = pt(inv, innerWidth, innerHeight), box = [tl.x, tl.y, br.x, br.y];
        bends.forEach((b, j) => b.setAttribute("d", shape(j, inOut(seg(a, .04 + j * .018, .5 + j * .018)), mCut, mChart, box)));
        veil.style.setProperty("--bendOp", 1 - seg(a, .66, .8));
      }
      head.style.opacity = seg(a, .7, .95);
      field.style.opacity = seg(a, .64, .8);
      key.style.opacity = seg(a, .78, 1);
      key.style.transform = `translateY(${(1 - out(seg(a, .72, 1))) * 24}px)`;
      cons.forEach((c, k) => {
        const t = seg(d, WIN[k][0], WIN[k][1]), n = c.st.length;
        c.st.forEach((el, i) => { const v = back(seg(t, i / n * .5, i / n * .5 + .14)); el.style.opacity = Math.min(1, v); el.style.transform = `scale(${v})`; });
        c.ln.forEach((ln, i) => { ln.style.strokeDasharray = `${seg(t, .45 + i / c.ln.length * .4, .45 + (i + 1) / c.ln.length * .4)} 1`; });
        c.nm.forEach(el => (el.style.opacity = seg(t, .8, 1)));
      });
      const cr = seg(d, .88, .97);
      path.style.strokeDasharray = cr < 1 ? `${cr} 1` : ".004 .008";
      path.style.opacity = cr > 0 ? 1 : 0;
    };
    addEventListener("scroll", draw, { passive: true });
    addEventListener("resize", () => { fitExp(); draw(); });
    fitExp(); draw();
  }

  // Temporary sections, in the current portfolio's order. Every one is a placeholder.
  function placeholderSections() {
    const tag = (n, name) => `<div class="ph-tag"><span class="label">${n} / ${name}</span><i>Placeholder</i><i>Scroll technique: TBD</i></div>`;
    const lines = (n = 3) => `<div class="lines">${"<i></i>".repeat(n - 1)}<i class="short"></i></div>`;
    const rot = i => `r${(i % 4) + 1}`;
    return `
    ${expSection()}
    <section class="ph-sec" id="projects">${tag("03", "Projects")}
      <h2>Projects</h2>
      <div class="grid4">${[1, 2, 3, 4].map(i => `<div class="paper ${rot(i)}"><span class="mini">Project 0${i}</span><div class="img" style="margin-top:12px">IMAGE</div><h3>Project ${["One", "Two", "Three", "Four"][i - 1]}</h3>${lines(2)}</div>`).join("")}</div>
    </section>
    <section class="ph-sec" id="notes">${tag("04", "Lessons learned")}
      <h2>Lessons learned</h2>
      <div class="grid3">${[1, 2, 3].map(i => `<div class="paper ${rot(i)}"><span class="mini">Note 0${i}</span><h3>A lesson title</h3>${lines(3)}</div>`).join("")}</div>
    </section>
    <section class="ph-sec" id="skills">${tag("05", "Skills")}
      <h2>Skills</h2>
      <div class="grid3">${["Languages", "Frontend", "Cloud and tools"].map((g, i) => `<div class="paper ${rot(i)}"><span class="mini">${g}</span><div class="chips">${"<b>Skill</b>".repeat(5)}</div></div>`).join("")}</div>
    </section>
    <section class="ph-sec" id="contact">${tag("06", "Contact")}
      <h2>Say hello.</h2>
      <div class="paper r2" style="max-width:640px">${lines(2)}<div class="contact-row"><b>Email</b><b>GitHub</b><b>LinkedIn</b></div></div>
      <div class="end-sun"></div>
    </section>`;
  }
  document.querySelectorAll(".ringCanvas").forEach(startRing);
  startPlanet();
  startStars();
}
