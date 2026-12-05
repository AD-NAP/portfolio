// The prototype's page script, moved over unchanged and wrapped in one function (step 1 of the port).
// React calls it once the page shell (#gallery, #placeholders) is on the page. It has no cleanup yet:
// the pieces get real init/dispose as they move into components (Experience in step 3, About in step 4).
// What is left: the hero (skyline, sun, ring, strips) and its scroll. It leaves empty slots for About,
// which React fills, and reports two moments through `hooks` (see src/legacy/prototype.d.ts).
import { rng } from "../lib/rng";

export function startPrototype(hooks) {

  const W = 1440, H = 900;
  const NAME = "YOUR<br>NAME";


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

  // About lives in src/about. The hero only leaves empty slots for it: one in each strip's tail (a bare
  // copy of the sheet goes there), one in the whole sheet under the cut lines, and the cards on top.
  const SHEET_SLOT = '<div class="sheetSlot" style="display:contents"></div>';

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
        <div style="position:absolute;inset:0;clip-path:polygon(${pts.map(p => `${p[0]}px ${p[1]}px`).join(",")})">${SHEET_SLOT}</div></div>`;
      fronts += `<div class="split" data-dir="${dir}" data-order="${order}">${open}${front}</div></div>${tail}</div>`;
    }
    window.__ringCuts = cuts;
    return `<div class="punch hero12" style="position:absolute;inset:0">
      <div class="heroBase" style="position:absolute;inset:0;background:var(--base)"></div>
      <div class="sunHaze" style="position:absolute;left:${RING.cx - 450}px;top:${RING.cy - 450}px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(255,59,42,.32),rgba(255,59,42,0) 65%)"></div>
      ${strips}
      <canvas class="ringCanvas" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px"></canvas>
      ${fronts}
      <div class="wholeSheet">${SHEET_SLOT}
        <svg viewBox="0 0 ${W} ${H}" class="cutLines">${[...Array(n + 1).keys()].map(j => {
          const x = (j - 1) * bw - slant / 2 + bw - gap / 2; // centre of the gap after strip j-1
          return `<line x1="${x + slant}" y1="0" x2="${x}" y2="${H}"/>`;
        }).join("")}</svg></div>
      <div class="aboutCards"></div>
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
      hooks.onFigure(sn >= .9); // the sheet has closed up: the person can show through the tear
      hooks.onLand(q >= 1); // landed: About's intro plays (and is undone when you scroll back up)
      const pins = document.querySelector(".pinLayer");
      if (pins) pins.style.opacity = 1 - Math.min(1, q * 2.5);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    document.getElementById("placeholders").innerHTML = placeholderSections();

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


  // Temporary sections, in the current portfolio's order. Every one is a placeholder.
  function placeholderSections() {
    const tag = (n, name) => `<div class="ph-tag"><span class="label">${n} / ${name}</span><i>Placeholder</i><i>Scroll technique: TBD</i></div>`;
    const lines = (n = 3) => `<div class="lines">${"<i></i>".repeat(n - 1)}<i class="short"></i></div>`;
    const rot = i => `r${(i % 4) + 1}`;
    return `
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
  return {
    frame: hero12.closest(".frame"), // About's frame, which Experience takes over from
    slots: {
      tails: [...hero12.querySelectorAll(".cream .sheetSlot")],
      whole: hero12.querySelector(".wholeSheet .sheetSlot"),
      cards: hero12.querySelector(".aboutCards"),
    },
  };
}
