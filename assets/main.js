// Shafik Adam: theme toggle, section highlight, the card that opens into the portfolio.
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Light and dark ---------- */
  // Two switches, the bar's and the card's. Each shows the theme it switches to (CSS swaps sun and moon).
  const switches = document.querySelectorAll(".theme-switch");
  const toggleText = document.querySelector(".theme-toggle__text");
  const cardSwitch = document.querySelector(".card-theme");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const isDark = () => root.dataset.theme === "dark";
  const sync = () => {
    const other = isDark() ? "Light" : "Dark";
    if (toggleText) toggleText.textContent = `${other} mode`;
    cardSwitch?.setAttribute("aria-label", `Switch to ${other.toLowerCase()} mode`);
    if (themeMeta) themeMeta.content = getComputedStyle(root).getPropertyValue("--paper").trim();
  };
  sync();

  let switchTimer;
  switches.forEach(button => button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    if (!reduceMotion) {
      root.classList.add("is-switching");
      clearTimeout(switchTimer);
      switchTimer = setTimeout(() => root.classList.remove("is-switching"), 350);
    }
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    sync();
  }));

  /* ---------- The bar: mark the section you are reading ---------- */
  const navLinks = [...document.querySelectorAll(".bar__nav a")];
  const byId = new Map(navLinks.map(a => [a.hash.slice(1), a]));
  const watched = [...byId.keys()].map(id => document.getElementById(id)).filter(Boolean);
  const setCurrent = id => navLinks.forEach(a => {
    if (a.hash === `#${id}`) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
  const visible = new Set();
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id));
    const first = watched.find(s => visible.has(s.id));
    setCurrent(first ? first.id : "");
  }, { rootMargin: "-30% 0px -60% 0px" });
  watched.forEach(s => spy.observe(s));
  // Phones: fade the links at the edge only when they actually run past it.
  const barNav = document.querySelector(".bar__nav");
  const markClipped = () => barNav?.classList.toggle("is-clipped", barNav.scrollWidth > barNav.clientWidth + 1);
  window.addEventListener("resize", markClipped);
  document.fonts?.ready.then(markClipped);
  markClipped();

  // The riddle and its Bonus were retired in v1.6.0: forget what returning visitors had saved.
  try { ["bonus", "centrefold", "b1"].forEach(k => localStorage.removeItem(k)); } catch (e) {}

  /* ---------- Singapore on Paper: the table behind the title block ----------
     The table never leaves the page (decision 0007). Intent loads it: the title block in view on a desktop prefetches
     the files; hovering or focusing "Open the table" runs them and builds the table, unseen, with one frame drawn.
     Opening grows a panel in the table's ground colour out of the title block, then the table fades in on that colour.
     #table in the URL is the open table, so links can point at it and Back closes it. */
  const tableView = document.getElementById("table-view");
  const tableBtn = document.querySelector(".table-open");
  const titleblock = document.querySelector(".titleblock");
  const tableIsOpen = () => root.classList.contains("is-table-open");
  const isPhone = window.matchMedia("(max-width: 820px), (hover: none) and (pointer: coarse)").matches;
  const saveData = !!navigator.connection?.saveData;
  const hasGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
  const whenIdle = fn => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
  let tableFiles = null, table = null, tableState = "closed", pushed = false;

  // The two files, once. Prefetch first (lowest priority), so running them later costs no download.
  const prefetchTable = () => {
    if (tableFiles || document.querySelector('link[href^="assets/table/"]')) return;
    for (const href of ["assets/table/table.css", "assets/table/table.js"]) {
      const l = document.createElement("link"); l.rel = "prefetch"; l.href = href; document.head.appendChild(l);
    }
  };
  const loadTable = () => tableFiles ||= new Promise((resolve, reject) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "assets/table/table.css";
    const js = document.createElement("script"); js.src = "assets/table/table.js";
    js.onload = () => window.SgTable ? resolve(window.SgTable) : reject(new Error("table did not load"));
    js.onerror = () => { tableFiles = null; reject(new Error("table did not load")); };
    document.head.append(css, js);
  });
  // Build the table and draw its first frame while it is still hidden; stop again unless it opened meanwhile.
  const warmTable = () => loadTable().then(api => {
    if (!table) {
      tableView.querySelector(".table-wait")?.remove();   // the table brings its own "Cutting the paper…"
      table = api.mount(tableView); table.start();
      table.ready.then(() => { if (tableState === "closed") table.stop(); });
    }
    return table;
  });

  // Everything but the table leaves the keyboard and screen readers while it is open.
  const setPageInert = on => [...document.body.children].forEach(el => { if (el !== tableView && el.tagName !== "SCRIPT") el.inert = on; });
  const growFrom = () => {
    const r = titleblock.getBoundingClientRect();
    const g = document.createElement("div");
    g.className = "table-grow";
    Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.appendChild(g);
    const full = `translate(${-r.left}px, ${-r.top}px) scale(${window.innerWidth / r.width}, ${window.innerHeight / r.height})`;
    return { g, full };
  };
  const GROW = { duration: 900, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "forwards" };
  // An animation in a background tab may never finish: never let the page wait on one for long.
  const settle = anim => Promise.race([anim.finished.catch(() => {}), new Promise(r => setTimeout(r, GROW.duration + 250))]);

  // One open at a time: a close (Esc or Back mid-grow) makes every step of an earlier open a no-op.
  let openSeq = 0, growing = null;   // growing: the panel and its animation while the table opens
  const openTable = ({ instant = false, push = true } = {}) => {
    if (tableState !== "closed" || !tableView || !hasGL) return;
    const seq = ++openSeq, current = () => seq === openSeq && (tableState === "opening" || tableState === "open");
    tableState = "opening";
    if (push && location.hash !== "#table") { history.pushState({ table: true }, "", "#table"); pushed = true; }
    root.classList.add("is-table-open");
    setPageInert(true);
    const built = warmTable().then(t => { if (current()) t.start(); return t; });
    // Show the layer (ground colour, "Cutting the paper…" until the table is drawn); the page under it is covered.
    const show = () => {
      if (!current()) return;
      tableView.classList.add("is-open");
      root.classList.add("is-table-covered");
      tableState = "open";
      tableView.focus({ preventScroll: true });
      built.then(() => { if (current() && (document.activeElement === tableView || !tableView.contains(document.activeElement))) tableView.querySelector("[data-table-close]")?.focus({ preventScroll: true }); }, () => {});
    };
    built.catch(() => { if (current()) closeTable({ instant: true }); });
    if (instant || reduceMotion || !titleblock) { show(); return; }
    const { g, full } = growFrom();
    const anim = g.animate([{ transform: "none", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: full, opacity: 1 }], GROW);
    growing = { g, anim };
    settle(anim).then(() => {
      if (!current()) return;
      show();
      setTimeout(() => { g.remove(); if (growing?.g === g) growing = null; }, 320);   // under the layer by then
    });
  };

  const closeTable = ({ instant = false } = {}) => {
    if (tableState !== "open" && tableState !== "opening") return;
    const midGrow = tableState === "opening" && growing;
    tableState = "closing";
    openSeq++;
    table?.stop();   // at once: the fading layer keeps its last frame, and the shrink gets the whole frame budget
    root.classList.remove("is-table-covered");   // the page under is still covered by the layer or the panel
    const done = () => {
      root.classList.remove("is-table-open");
      setPageInert(false);
      tableState = "closed";
      tableBtn?.focus({ preventScroll: true });
    };
    tableView.classList.remove("is-open");
    // Still growing: play that same panel back into the title block.
    if (midGrow) {
      const { g, anim } = growing; growing = null;
      if (instant || reduceMotion) { anim.cancel(); g.remove(); done(); return; }
      anim.reverse();
      settle(anim).then(() => { g.remove(); done(); });
      return;
    }
    // Arrived on #table (or no motion): just fade back to the page. Otherwise shrink into the title block.
    const r = titleblock?.getBoundingClientRect();
    const inView = r && r.top < window.innerHeight && r.bottom > 0;
    if (instant || reduceMotion || !inView) { done(); return; }
    const { g, full } = growFrom();
    g.style.transform = full;
    settle(g.animate([{ transform: full, opacity: 1 }, { opacity: 1, offset: .7 }, { transform: "none", opacity: 0 }], GROW)).then(() => { g.remove(); done(); });
  };

  // Closing from the table goes through history, so Back and "Back to the portfolio" agree.
  const leaveTable = () => {
    if (pushed) { pushed = false; history.back(); }
    else { history.replaceState(null, "", location.pathname + location.search); closeTable(); }
  };
  window.addEventListener("popstate", () => {
    if (location.hash === "#table") openTable({ push: false });
    else { pushed = false; closeTable(); }
  });

  if (tableView && tableBtn) {
    if (!hasGL) {
      tableBtn.hidden = true;
      document.querySelector(".next__nogl").hidden = false;
    } else {
      tableBtn.addEventListener("click", () => openTable());
      // Intent: pointing at or focusing the button builds the table, unseen, when the browser is idle.
      const intent = () => whenIdle(() => warmTable().catch(() => {}));
      tableBtn.addEventListener("pointerenter", intent, { once: true });
      tableBtn.addEventListener("focus", intent, { once: true });
      // The title block in view, on a desktop that isn't saving data: fetch the files, but run nothing yet.
      if (!isPhone && !saveData && !reduceMotion && "IntersectionObserver" in window) {
        const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); prefetchTable(); } }, { rootMargin: "300px 0px" });
        near.observe(titleblock);
      }
      tableView.addEventListener("click", e => { if (e.target.closest("[data-table-close]")) leaveTable(); });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && tableIsOpen()) { e.preventDefault(); leaveTable(); } });

      // Scrolling on past the end opens it, but only as a fresh move after resting at the bottom for 400ms,
      // so the tail of a flick (a trackpad keeps sending wheel events) never does. Not on phones.
      if (!isPhone) {
        let bottomSince = 0, lastWheel = 0;
        const atBottom = () => window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
        const mark = () => { bottomSince = atBottom() ? (bottomSince || performance.now()) : 0; };
        window.addEventListener("scroll", mark, { passive: true });
        window.addEventListener("load", mark, { once: true });
        const rested = () => bottomSince && performance.now() - bottomSince > 400;
        window.addEventListener("wheel", e => {
          const now = performance.now(), fresh = now - lastWheel > 250;
          lastWheel = now;
          if (tableState === "closed" && e.deltaY > 0 && fresh && atBottom() && rested()) openTable();
        }, { passive: true });
        document.addEventListener("keydown", e => {
          if (tableState !== "closed" || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;   // a held key is not a fresh move
          if (e.target.closest?.("input, textarea, select, button, a, [contenteditable]") && e.key === " ") return;
          const down = ["PageDown", "ArrowDown", "End"].includes(e.key) || (e.key === " " && !e.shiftKey);
          if (down && atBottom() && rested()) { e.preventDefault(); openTable(); }
        });
      }
      // Arriving on #table: the table at once, no grow.
      if (location.hash === "#table") openTable({ instant: true, push: false });
    }
  }

  /* ---------- The card opens into the portfolio ----------
     Two states: the card (1) and the portfolio (2). Any scroll, swipe or key that moves down,
     or "Open the portfolio", plays one 1.5s transition from 1 to 2; at the very top of the page,
     moving up plays it back. One number, p (0 to 1), drives render(p), which turns it into CSS
     variables: the card's paper grows into the sheet, its name walks to the bar, the nav arrives,
     and About, already laid out underneath, fades in. Only transforms and opacity move, so no
     text is ever scaled up or repainted. The page does not scroll while the card is closed or moving. */
  const stage = document.getElementById("card");
  const about = document.getElementById("about");
  const aboutTitle = document.getElementById("about-title");
  const bar = document.querySelector(".bar");
  const name = document.getElementById("card-name");
  const card = document.querySelector(".card");
  const lift = document.querySelector(".card-lift");
  const openButton = document.querySelector(".card-open");
  const DURATION = 1.5;   // seconds, the same for every way of opening or closing
  let ctl = null;         // the two-state controller, while motion is on
  // Every visit opens on the card. Before v1.2.2 the page remembered a visit ("card" = "seen"): forget it.
  try { localStorage.removeItem("card"); } catch (e) {}
  const afterScroll = fn => {
    let done = false;
    const go = () => { if (!done) { done = true; fn(); } };
    window.addEventListener("scrollend", go, { once: true });
    setTimeout(go, 1400);   // no scroll needed, or no scrollend support
  };

  openButton?.addEventListener("click", e => {
    e.preventDefault();
    if (ctl) return ctl.open(true);
    about.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    aboutTitle?.focus({ preventScroll: true });
  });
  document.querySelector(".card-replay")?.addEventListener("click", e => {
    e.preventDefault();
    const back = () => ctl ? ctl.close(true) : openButton?.focus({ preventScroll: true });
    if (window.scrollY <= 0) return back();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    afterScroll(back);
  });
  // Keyboard: if focus moves past the card while it is still closed, open it at once,
  // so the focused link is never hidden under the card.
  document.addEventListener("focusin", e => {
    if (!ctl || ctl.isOpen() || stage.contains(e.target) || e.target.matches?.(".skip")) return;
    ctl.finish();
  });
  document.querySelector(".skip")?.addEventListener("click", () => ctl?.finish());

  if (window.gsap && window.ScrollTrigger && stage && card && name && about && bar) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      root.classList.add("has-card-motion");
      // The nav arrives from the right in uneven steps. The theme button comes early, so its frame
      // is in place before the card's sun or moon lands in it.
      const links = [...bar.querySelectorAll(".bar__nav li")];
      const barSwitch = bar.querySelector(".theme-toggle");
      const steps = [0, .09, .16, .21, .25, .28, .30, .31];
      links.forEach((el, i) => el.style.setProperty("--d", steps[Math.min(i, steps.length - 1)]));
      barSwitch.style.setProperty("--d", .12);
      const arrivals = [...links, barSwitch];
      const cardIcon = cardSwitch?.querySelector(".theme-icon");
      const barIcon = barSwitch.querySelector(".theme-icon");

      // Layout position within the stage, ignoring transforms (the card's lift may still be running).
      const offsetIn = (el, ancestor) => {
        let x = 0, y = 0;
        for (let n = el; n && n !== ancestor; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        return { x, y };
      };
      let m = null;   // measurements, refreshed on resize, font load and the end of the lift
      const measure = () => {
        const W = stage.clientWidth, H = stage.clientHeight;
        const c = offsetIn(card, stage), w = card.offsetWidth, h = card.offsetHeight;
        const n = offsetIn(name, stage);
        const brand = bar.querySelector(".bar__name");
        const b = brand.getBoundingClientRect();
        // Line height is 1 on both, so the boxes' heights are the type sizes.
        const bText = { x: b.left + parseFloat(getComputedStyle(brand).paddingLeft), y: b.top + (b.height - parseFloat(getComputedStyle(brand).fontSize)) / 2 };
        m = {
          sx: W / w * 1.02, sy: H / h * 1.02,
          tx: W / 2 - (c.x + w / 2), ty: H / 2 - (c.y + h / 2),
          nx: bText.x - n.x, ny: bText.y - n.y,
          ns: parseFloat(getComputedStyle(brand).fontSize) / parseFloat(getComputedStyle(name).fontSize),
        };
        // Correct for rounding: put the name at its landing spot, compare the two lines of text, nudge.
        const textBox = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
        const keep = ["--name-x", "--name-y", "--name-s"].map(k => [k, stage.style.getPropertyValue(k)]);
        stage.style.setProperty("--name-x", `${m.nx}px`); stage.style.setProperty("--name-y", `${m.ny}px`); stage.style.setProperty("--name-s", m.ns);
        const landed = textBox(name), target = textBox(brand), s = stage.getBoundingClientRect();
        // The card may still be lifting into place on load: take its current offset out.
        const t = getComputedStyle(lift).transform, liftY = t && t !== "none" ? new DOMMatrixReadOnly(t).m42 : 0;
        m.nx += target.left - (landed.left - s.left); m.ny += target.top - (landed.top - s.top - liftY);
        keep.forEach(([k, v]) => stage.style.setProperty(k, v));
        // The theme icon walks the same way, from the card's corner into the bar's button.
        // Measure both at rest: the card's icon untranslated, the bar's button fully arrived.
        m.ix = m.iy = 0;
        if (cardIcon) {
          const keepIcon = ["--icon-x", "--icon-y"].map(k => [k, stage.style.getPropertyValue(k)]);
          const keepNav = bar.style.getPropertyValue("--nav-p");
          stage.style.setProperty("--icon-x", "0px"); stage.style.setProperty("--icon-y", "0px"); bar.style.setProperty("--nav-p", 1);
          const from = cardIcon.getBoundingClientRect(), to = barIcon.getBoundingClientRect();
          m.ix = to.left - from.left; m.iy = to.top - (from.top - liftY);
          keepIcon.forEach(([k, v]) => stage.style.setProperty(k, v));
          bar.style.setProperty("--nav-p", keepNav);
        }
      };

      const span = (p, a, b) => gsap.utils.clamp(0, 1, (p - a) / (b - a));
      const growEase = gsap.parseEase("power2.inOut"), walkEase = gsap.parseEase("power3.inOut"), inEase = gsap.parseEase("power2.out");
      const set = (el, vars) => { for (const k in vars) el.style.setProperty(k, vars[k]); };
      const px = v => `${v.toFixed(2)}px`;
      const render = p => {
        if (!m) measure();
        const front = 1 - span(p, 0, .16);            // card lines, dimensions and the links under it step aside
        const grow = growEase(span(p, .05, .6));      // the paper grows into the sheet
        const walk = walkEase(span(p, .1, .64));      // the name walks to the bar
        const landed = p >= .64;                      // the bar's name takes over in the same frame
        const fade = inEase(span(p, .58, .86));       // About, already in place, fades in as the name lands
        set(stage, {
          "--front-alpha": front, "--after-alpha": front, "--after-vis": front > 0 ? "visible" : "hidden",
          "--shadow-alpha": 1 - span(p, .05, .4),
          "--paper-sx": 1 + (m.sx - 1) * grow, "--paper-sy": 1 + (m.sy - 1) * grow,
          "--paper-x": px(m.tx * grow), "--paper-y": px(m.ty * grow),
          "--paper-alpha": 1 - span(p, .6, .8),      // the sheet's grid shows through as it lands
          "--desk-alpha": p < .6 ? 1 : 0,            // hidden under the grown paper by then
          "--name-x": px(m.nx * walk), "--name-y": px(m.ny * walk), "--name-s": 1 + (m.ns - 1) * walk,
          "--name-alpha": landed ? 0 : 1,
          "--icon-x": px(m.ix * walk), "--icon-y": px(m.iy * walk), "--icon-alpha": landed ? 0 : 1,
          "--stage-vis": p >= .9 ? "hidden" : "visible", "--stage-events": front > .5 ? "auto" : "none",
        });
        set(about, { "--about-alpha": fade, "--about-y": px(10 * (1 - fade)), "--about-events": fade > .5 ? "auto" : "none" });
        set(bar, {
          "--nav-p": span(p, .44, .7), "--bar-vis": p > .4 ? "visible" : "hidden",
          "--bar-bg": landed ? 1 : 0, "--brand-alpha": landed ? 1 : 0,
        });
      };

      /* The two states. "card" and "open" rest; "opening" and "closing" move. */
      let state = "card", focusAfter = null, topSince = 0;
      const lock = on => root.classList.toggle("is-card-locked", on);
      const progress = { p: 0 };
      const opened = () => {
        state = "open"; lock(false); topSince = performance.now();
        focusAfter?.focus({ preventScroll: true }); focusAfter = null;
      };
      const closed = () => {
        state = "card";
        focusAfter?.focus({ preventScroll: true }); focusAfter = null;
      };
      const tween = gsap.to(progress, {
        p: 1, duration: DURATION, ease: "sine.inOut", paused: true,
        onUpdate: () => render(progress.p), onComplete: opened, onReverseComplete: closed,
      });
      const open = focus => {
        if (state === "open" || state === "opening") return;
        window.scrollTo({ top: 0, behavior: "instant" });
        lock(true); state = "opening"; focusAfter = focus ? aboutTitle : null;
        tween.play();
      };
      const close = focus => {
        if (state === "card" || state === "closing") return;
        window.scrollTo({ top: 0, behavior: "instant" });
        lock(true); state = "closing"; focusAfter = focus ? openButton : null;
        tween.reverse().paused(false);   // reverse() alone leaves a paused tween paused (after finish())
      };
      // Jump straight to the open state. Let the tween set p itself: setting it by hand before the tween
      // first runs would make GSAP record 1 as the start value, and closing would then animate 1 to 1.
      const finish = () => { tween.pause(); tween.progress(1, true); render(progress.p); opened(); };
      ctl = { open, close, finish, isOpen: () => state === "open" };

      // At the top, an upward move closes the card again. Not straight after arriving there by
      // scrolling, though: the tail of a flick up the page should stop at About, not keep going.
      const atTop = () => window.scrollY <= 0 && performance.now() - topSince > 400;
      const onScroll = () => { if (window.scrollY > 0) topSince = 0; else if (!topSince) topSince = performance.now(); };
      window.addEventListener("scroll", onScroll, { passive: true });

      // Wheel, trackpad and touch. With wheelSpeed -1, scrolling down and swiping up both call onUp.
      const watcher = ScrollTrigger.observe({
        target: window, type: "wheel,touch", wheelSpeed: -1, tolerance: 10,
        onUp: () => { if (!tableIsOpen() && (state === "card" || state === "closing")) open(false); },
        onDown: () => { if (!tableIsOpen() && (state === "opening" || (state === "open" && atTop()))) close(false); },
      });
      // Keys that scroll the page do the same. Typing in a field, or Space on a button, is left alone.
      const onKey = e => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || tableIsOpen()) return;
        if (e.target.closest?.("input, textarea, select, button, a, [contenteditable]") && e.key === " ") return;
        if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
        const down = ["PageDown", "ArrowDown", "End"].includes(e.key) || (e.key === " " && !e.shiftKey);
        const up = ["PageUp", "ArrowUp", "Home"].includes(e.key) || (e.key === " " && e.shiftKey);
        if (down && (state === "card" || state === "closing")) { e.preventDefault(); open(false); }
        else if (up && (state === "opening" || (state === "open" && window.scrollY <= 0))) { e.preventDefault(); close(false); }
      };
      document.addEventListener("keydown", onKey);

      const remeasure = () => { measure(); render(progress.p); };
      window.addEventListener("resize", remeasure);
      document.fonts?.ready.then(remeasure);                     // Archivo changes the name's size
      lift.addEventListener("animationend", remeasure, { once: true });

      // Visitors following a #link start on the portfolio; everyone else on the card.
      if (location.hash) finish();
      else { lock(true); measure(); render(0); }

      return () => {
        watcher.kill();
        document.removeEventListener("keydown", onKey);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", remeasure);
        tween.kill(); lock(false);
        root.classList.remove("has-card-motion");
        [stage, about, bar].forEach(el => el.removeAttribute("style"));
        arrivals.forEach(el => el.style.removeProperty("--d"));
        ctl = null;
      };
    });
  }
})();
