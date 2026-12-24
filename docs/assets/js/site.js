/* Buksh Landscapes — site.js (no dependencies) */
(() => {
  "use strict";
  // Quote requests go to server/form.php on the HostGator account, which emails them to EMAIL.
  // Other hosts (the GitHub preview) post to the live domain.
  // If sending fails, the form falls back to the visitor's own email app, so a request is never lost.
  const FORM_ENDPOINT = /(^|\.)bukshlandscapes\.com$/.test(location.hostname) ? "/form.php" : "https://bukshlandscapes.com/form.php";
  const PHONE = "780-940-8283";
  const EMAIL = "info@bukshlandscapes.com";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------------- Season awareness ---------------- */
  const now = new Date();
  let m = now.getMonth(), y = now.getFullYear();
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", year: "numeric", month: "numeric" }).formatToParts(now);
    m = +parts.find((p) => p.type === "month").value - 1; y = +parts.find((p) => p.type === "year").value;
  } catch (e) { /* device time */ }
  const springYear = m >= 9 ? y + 1 : y;
  const season = m >= 4 && m <= 8 ? "build" : m === 3 || m === 9 ? "shoulder" : "snow";
  const MSG = {
    bar: {
      snow: m <= 1 || m >= 10 ? `Snow season: our crews are clearing lots. Spring ${springYear} design visits are booking now.` : `Spring is close. Book your design visit before the ${springYear} calendar fills.`,
      shoulder: m === 3 ? "The ground is thawing. Spring cleanups and first installs are starting." : "Last weeks before freeze-up: final installs and fall cleanups.",
      build: "Build season: our crews are out installing across Edmonton.",
    },
    dial: {
      snow: m <= 1 || m >= 10
        ? `Snow season. Crews are clearing commercial lots while we plan spring ${springYear} builds. Design visits now mean you're first in line when the ground thaws.`
        : `Thaw is weeks away. Yards designed now are the first ones built in ${springYear}.`,
      shoulder: m === 3 ? "The ground is thawing. Booking now gets you an early-season start date." : "Freeze-up is coming. Book now for a fall install or a spring design visit.",
      build: "Peak build season. Book a site visit and we'll give you a written estimate and a start date.",
    },
    short: { snow: m <= 1 || m >= 10 ? `Booking spring ${springYear} design visits.` : `Spring ${springYear} is filling up.`, shoulder: m === 3 ? "Spring installs starting." : "Last weeks before freeze-up.", build: "Build season is on." },
    link: { snow: "Book a design visit", shoulder: "Book a visit", build: "Get a quote" },
  };
  const bar = $("[data-season-bar]");
  if (bar) {
    bar.dataset.season = season;
    $("[data-season-msg]", bar).textContent = innerWidth < 700 ? MSG.short[season] : MSG.bar[season];
    const l = $("[data-season-link]", bar);
    if (l) l.firstChild.textContent = (innerWidth < 700 ? "Book" : MSG.link[season]) + " ";
  }
  /* Hero season card: a year timeline with a "today" needle */
  const day = (() => { try { return +new Intl.DateTimeFormat("en-CA", { timeZone: "America/Edmonton", day: "numeric" }).format(now); } catch (e) { return now.getDate(); } })();
  const dim = new Date(y, m + 1, 0).getDate();
  const yearPos = (m + (day - 0.5) / dim) / 12;            // 0..1 across Jan..Dec
  const monthNames = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  $$("[data-months]").forEach((el) => {
    el.innerHTML =
      `<div class="st-bar"><i class="st-shoulder" style="left:${3 / 12 * 100}%;width:${100 / 12}%"></i><i class="st-build" style="left:${4 / 12 * 100}%;width:${5 / 12 * 100}%"><span>Build season</span></i><i class="st-shoulder" style="left:${9 / 12 * 100}%;width:${100 / 12}%"></i>` +
      `<b class="st-now" style="left:${(yearPos * 100).toFixed(2)}%"><em>Today</em></b></div>` +
      `<div class="st-months">${monthNames.map((n, i) => `<span${i === m ? ' class="is-now"' : ""}>${n}</span>`).join("")}</div>`;
  });
  const HEAD = {
    snow: m <= 1 || m >= 10 ? `Spring ${springYear} is booking now.` : "Thaw is weeks away.",
    shoulder: m === 3 ? "The ground is opening up." : "Last weeks before freeze-up.",
    build: "Peak build season.",
  };
  const BODY = {
    snow: m <= 1 || m >= 10
      ? "Crews are clearing commercial lots while we design spring builds. A visit this winter puts you first in line when the ground thaws."
      : `Yards designed now are the first ones built in ${springYear}. Lock in an early start date.`,
    shoulder: m === 3 ? "Spring cleanups are underway and the first installs are starting. Book now for an early-season start." : "Final installs and fall cleanups are wrapping up. Book a fall install or a spring design visit.",
    build: "Crews are installing across Edmonton. Book a site visit for a written estimate and a start date.",
  };
  const countText = (() => {
    const today = new Date(y, m, day);
    const weeks = (to) => Math.max(1, Math.round((to - today) / 6048e5));
    if (season === "build") return `<b>${weeks(new Date(y, 9, 1))} weeks</b> of build season left`;
    if (m === 9) return `<b>${weeks(new Date(y, 10, 1))} weeks</b> until freeze-up`;
    return `Build season opens in <b>${weeks(new Date(m >= 4 ? y + 1 : y, 4, 1))} weeks</b>`;
  })();
  $$("[data-dial-h]").forEach((el) => (el.textContent = HEAD[season]));
  $$("[data-dial-msg]").forEach((el) => (el.textContent = BODY[season]));
  $$("[data-dial-count]").forEach((el) => (el.innerHTML = countText));
  $$("[data-dial-now]").forEach((el) => {
    el.textContent = new Date(y, m, 1).toLocaleDateString("en-CA", { month: "long" }) + " · " + { snow: "Snow season", shoulder: "Shoulder season", build: "Build season" }[season];
    el.dataset.season = season;
  });

  /* Phone hours (Edmonton time) */
  try {
    const h = +new Intl.DateTimeFormat("en-CA", { hour: "numeric", hour12: false, timeZone: "America/Edmonton" }).format(now);
    const open = h >= 8 && h < 17;
    $$("[data-hours-label]").forEach((el) => (el.textContent = open ? "Answered now · till 5 pm" : "Answered 8 am – 5 pm"));
  } catch (e) { /* keep default */ }

  /* ---------------- Header ---------------- */
  const header = $("[data-header]");
  const hasHero = document.body.classList.contains("has-hero");
  const setSb = () => document.documentElement.style.setProperty("--sb-h", (bar ? bar.offsetHeight : 0) + "px");
  setSb();
  addEventListener("resize", setSb, { passive: true });

  /* ---------------- Modal helpers (inert background) ---------------- */
  const bg = () => [$("main"), $("[data-header]"), $(".site-footer"), bar, $("[data-callbar]"), $(".skip")].filter(Boolean);
  const setInert = (on) => bg().forEach((el) => { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); });

  /* ---------------- Mobile menu ---------------- */
  const menu = $("[data-menu]");
  const menuBtn = $("[data-menu-btn]");
  const openMenu = (open) => {
    if (!menu) return;
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add("is-open"));
      document.body.style.overflow = "hidden";
      setInert(true);
      menuBtn.setAttribute("aria-expanded", "true");
      $("[data-menu-close]").focus();
    } else {
      menu.classList.remove("is-open");
      menu.hidden = true;
      document.body.style.overflow = "";
      setInert(false);
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.focus();
    }
  };
  menuBtn && menuBtn.addEventListener("click", () => openMenu(true));
  $("[data-menu-close]") && $("[data-menu-close]").addEventListener("click", () => openMenu(false));
  menu && menu.addEventListener("click", (e) => { if (e.target.closest("a")) openMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && menu && !menu.hidden) openMenu(false); });

  /* ---------------- Call bar ---------------- */
  const callbar = $("[data-callbar]");
  let formInView = false;
  const qSection = $("#quote");
  if (qSection && "IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => { formInView = en.isIntersecting; tick(); }, { threshold: 0.15 }).observe(qSection);
  }

  /* ==========================================================
     Scroll engine: one passive listener, one rAF, batched reads
     --p  : progress of element through viewport (0..1)
     --e  : enter progress (0 = just below fold, 1 = settled)
     scenes: pinned sticky sections with their own progress
     ========================================================== */
  const pEls = $$("[data-p]");
  const eEls = $$("[data-e]");
  const scenes = $$("[data-scene]");
  const active = new Set();
  const all = [...new Set([...pEls, ...eEls, ...scenes])];

  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => (en.isIntersecting ? active.add(en.target) : active.delete(en.target)));
      tick();
    }, { rootMargin: "25% 0px 25% 0px" });
    all.forEach((el) => io.observe(el));
  }

  const sceneHandlers = {};
  let ticking = false;
  let vh = innerHeight;
  addEventListener("resize", () => { vh = innerHeight; tick(); }, { passive: true });

  function frame() {
    ticking = false;
    const sy = scrollY;
    if (header && hasHero) header.classList.toggle("is-solid", sy > 40);
    if (callbar) callbar.classList.toggle("show", sy > 420 && !formInView);
    if (reduce) return;
    // read
    const reads = [];
    active.forEach((el) => reads.push([el, el.getBoundingClientRect()]));
    // write
    for (const [el, r] of reads) {
      if (el.hasAttribute("data-p")) {
        const mode = el.dataset.p;
        const p = mode === "exit" ? clamp(-r.top / r.height) : clamp((vh - r.top) / (vh + r.height));
        el.style.setProperty("--p", p.toFixed(4));
      }
      if (el.hasAttribute("data-e")) {
        const off = parseFloat(el.dataset.e) || 0;
        const e = clamp((vh - r.top - off) / (vh * 0.42));
        const eased = 1 - Math.pow(1 - e, 3);
        el.style.setProperty("--e", eased.toFixed(4));
      }
      if (el.hasAttribute("data-scene")) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        // scenes drive their own elements; an inherited CSS var on the scene root would
        // restyle its whole subtree every frame, so none is written here
        const fn = sceneHandlers[el.dataset.scene];
        fn && fn(el, p);
      }
    }
  }
  function tick() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener("scroll", tick, { passive: true });

  /* ---------------- Anatomy (exploded patio) ----------------
     Each layer is its own pre-rendered image, moved only with transform + opacity, so the
     GPU composites it and nothing repaints while you scroll (smooth on iPhone).
     Scroll sets a target; the drawn position glides toward it (critically damped), which
     smooths out uneven touch-scroll events the way Apple's product pages feel.
       steps 0-4  a layer drops in, its shadow sharpening on the layer below; placed
                  layers hover a little apart, like an exploded product view
       step 5     "The result": the gaps close, the stack locks, a light sweeps the pavers */
  const anatomy = $("[data-scene='anatomy']");
  if (anatomy) {
    const sec = anatomy.closest(".anatomy");
    const layers = $$(".iso-l", anatomy);           // soil, fabric, gravel, sand, pavers
    const hovers = $$(".iso-h", anatomy);           // drop shadows for layers 1..4
    const slope = $(".iso-slope", anatomy);
    const sheen = $(".iso-sheen", anatomy);
    const steps = $$(".a-step", anatomy);
    const rows = $$(".spec li", anatomy);
    const N = steps.length;                         // 6 steps
    const DROP = 22, GAP = 2;                       // % of the drawing's height
    // smootherstep: speed AND acceleration are zero at both ends, so each layer eases
    // into motion and settles without a thump, at any scroll speed
    const ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
    const easeOut = ease;
    let last = -1, cur = 0, vel = 0, target = 0, raf = 0, prevT = 0, primed = false;
    const lastF = [];
    const draw = (s) => {
      const gapf = s < N - 1 ? 1 : 1 - easeOut(clamp((s - (N - 1)) / 0.6));
      layers.forEach((el, i) => {
        // each drop starts a little before its step and overlaps the next one, so the
        // stack is always moving while you scroll instead of start-stop per step
        const t = i ? clamp((s - i + 0.2) / 1.0) : 1;
        const off = 1 - ease(t);
        el.style.transform = `translate3d(0,${(-(off * DROP + gapf * i * GAP)).toFixed(3)}%,0)`;
        el.style.opacity = i ? clamp(t / 0.32).toFixed(3) : "1";
        const h = hovers[i - 1];
        if (h) {
          const near = clamp(off * 3) * (1 - off) * 0.9, hang = gapf * 0.32 * (1 - off);
          h.style.transform = `translate3d(0,${(-(gapf * (i - 1) * GAP)).toFixed(3)}%,0)`;
          h.style.opacity = Math.max(near, hang).toFixed(3);
        }
      });
      if (slope) slope.style.opacity = (1 - clamp((s - 0.7) / 0.35)).toFixed(3);
      const idx = Math.min(N - 1, Math.floor(s + 0.08));
      if (idx !== last) {
        steps.forEach((st, i) => st.classList.toggle("is-on", i === idx));
        rows.forEach((r) => {
          const k = +r.dataset.layer;
          r.classList.toggle("is-on", k === idx);
          r.classList.toggle("is-done", k < idx);
        });
        sec.classList.toggle("is-final", idx === N - 1);
        last = idx;
      }
      rows.forEach((r, j) => {
        const f = clamp(s - +r.dataset.layer).toFixed(3);
        if (lastF[j] !== f) { r.style.setProperty("--f", f); lastF[j] = f; }
      });
    };
    // Critically damped spring toward the scroll target. Unlike a plain lerp, velocity
    // never jumps, so chunky mouse-wheel ticks and uneven touch events come out as one
    // continuous glide (the feel of Apple's product pages).
    const W = 11;                                   // stiffness (rad/s): ~0.35 s to settle
    const loop = (t) => {
      let dt = prevT ? Math.min(0.064, (t - prevT) / 1000) : 1 / 60;
      prevT = t;
      while (dt > 0) {                              // small fixed substeps: stable at any fps
        const h = Math.min(dt, 1 / 120);
        const acc = -W * W * (cur - target) - 2 * W * vel;
        vel += acc * h; cur += vel * h; dt -= h;
      }
      if (Math.abs(target - cur) < 0.0005 && Math.abs(vel) < 0.002) { cur = target; vel = 0; }
      draw(cur);
      raf = cur === target && !vel ? 0 : requestAnimationFrame(loop);
      if (!raf) prevT = 0;
    };
    sceneHandlers.anatomy = (el, p) => {
      target = clamp(p * 1.06, 0, 1) * (N - 0.001);
      if (!primed) { primed = true; cur = target; vel = 0; draw(cur); return; }   // arriving mid-scene: no fly-in
      if (!raf) raf = requestAnimationFrame(loop);
    };
    draw(reduce ? N - 0.001 : 0);
  }

  /* ---------------- Work: cylinder carousel ---------------- */
  const work = $("[data-scene='work']");
  if (work) {
    const cards = $$(".cyl-card", work);
    const n = cards.length;
    const desktop = matchMedia("(min-width: 900px)");
    const setX = (card, x) => {
      card.style.setProperty("--x", x.toFixed(4));
      card.style.setProperty("--ax", Math.abs(x).toFixed(4));
      card.style.zIndex = String(100 - Math.round(Math.abs(x) * 10));
    };
    sceneHandlers.work = (el, p) => {
      if (!desktop.matches) return;
      const c = clamp(p * 1.1 - 0.05) * (n - 1);
      cards.forEach((card, i) => setX(card, clamp((i - c) * 0.62, -1.8, 1.8)));
    };
    // mobile: native horizontal swipe, tilt by position in scroller
    const track = $(".cyl-track", work);
    const mobileTilt = () => {
      if (desktop.matches || reduce) return;
      const tr = track.getBoundingClientRect();
      const mid = tr.left + tr.width / 2;
      cards.forEach((card) => {
        const r = card.getBoundingClientRect();
        setX(card, clamp((r.left + r.width / 2 - mid) / tr.width, -1, 1));
      });
    };
    track.addEventListener("scroll", () => requestAnimationFrame(mobileTilt), { passive: true });
    mobileTilt();
    if (reduce) cards.forEach((c) => setX(c, 0));
    const onMq = () => { mobileTilt(); tick(); };
    desktop.addEventListener ? desktop.addEventListener("change", onMq) : desktop.addListener(onMq);
  }

  /* ---------------- Pointer tilt on service cards ---------------- */
  if (finePointer && !reduce) {
    $$("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--tilt-y", (px * 10).toFixed(2) + "deg");
        card.style.setProperty("--tilt-x", (py * -10).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-y", "0deg");
        card.style.setProperty("--tilt-x", "0deg");
      });
    });
  }

  /* ---------------- Snow flakes ---------------- */
  if (!reduce) {
    $$("[data-flakes]").forEach((box) => {
      const count = innerWidth < 700 ? 18 : 36;
      let html = "";
      for (let i = 0; i < count; i++) {
        const s = (Math.random() * 4 + 2).toFixed(1);
        html += `<i style="--l:${(Math.random() * 100).toFixed(1)}%;--s:${s}px;--d:${(Math.random() * 8 + 7).toFixed(1)}s;--dl:-${(Math.random() * 15).toFixed(1)}s;--dx:${(Math.random() * 80 - 40).toFixed(0)}px;--b:${s > 4.5 ? 1.5 : 0}px"></i>`;
      }
      box.innerHTML = html;
    });
  }

  /* ---------------- Sub-nav active state ---------------- */
  const subLinks = $$(".subnav a");
  if (subLinks.length && "IntersectionObserver" in window) {
    const map = new Map(subLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        subLinks.forEach((a) => a.classList.remove("is-on"));
        const a = map.get(en.target.id);
        if (a) { a.classList.add("is-on"); const ul = a.closest("ul"); ul.scrollTo({ left: a.offsetLeft - ul.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? "auto" : "smooth" }); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); s && io.observe(s); });
  }

  /* ---------------- Gallery + lightbox ---------------- */
  const gItems = $$(".g-item");
  $$(".g-filters button").forEach((b) => b.addEventListener("click", () => {
    $$(".g-filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const c = b.dataset.filter;
    gItems.forEach((it) => (it.hidden = c !== "all" && it.dataset.cat !== c));
  }));
  const lb = $("[data-lightbox]");
  if (lb) {
    const img = $("[data-lb-img]", lb), cap = $("[data-lb-cap]", lb);
    let list = [], idx = 0, opener = null;
    const show = (i) => {
      idx = (i + list.length) % list.length;
      const b = list[idx];
      img.src = b.dataset.full; img.alt = b.dataset.caption; cap.textContent = b.dataset.caption;
    };
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; setInert(false); opener && opener.focus(); };
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-full]");
      if (!b) return;
      list = $$("[data-full]").filter((x) => !x.closest("[hidden]"));
      opener = b; lb.hidden = false; document.body.style.overflow = "hidden"; setInert(true); show(list.indexOf(b));
      $("[data-lb-close]", lb).focus();
    });
    $("[data-lb-close]", lb).addEventListener("click", close);
    $("[data-lb-prev]", lb).addEventListener("click", () => show(idx - 1));
    $("[data-lb-next]", lb).addEventListener("click", () => show(idx + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    let sx = 0;
    lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });
  }

  /* ---------------- Home hero: cross-fading project slideshow ----------------
     The first photo is the real <img> (fast first paint). The others load only after the
     page has finished loading, and each joins the cycle once fully decoded, so a fade never
     shows a half-loaded image. Pauses off-screen / in a background tab; off for reduced motion. */
  const slideWrap = $("[data-hero-slides]");
  if (slideWrap && !reduce) {
    const slides = $$("[data-hero-slide]", slideWrap);
    const ready = new Set([slides[0]]);   // slides fully decoded; always shown in page order
    let cur = 0, timer = 0, visible = true;
    const HOLD = 6500;
    const show = (next) => {
      const a = slides[cur], b = slides[next];
      if (a === b) return;
      slides.forEach((s) => { if (s !== a && s !== b) s.classList.remove("is-on", "is-out"); });
      b.classList.remove("is-out", "is-on"); void b.offsetWidth;   // restart its push-in
      b.classList.add("is-on");
      a.classList.remove("is-on"); a.classList.add("is-out");
      cur = next;
    };
    const tick = () => {
      if (!visible || document.hidden) return;
      for (let k = 1; k < slides.length; k++) { const n = (cur + k) % slides.length; if (ready.has(slides[n])) return show(n); }
    };
    const load = () => {
      slideWrap.classList.add("hero-slides-on");
      slides.slice(1).forEach((s) => {
        const img = $("img", s);
        $$("[data-srcset]", s).forEach((el) => { el.srcset = el.dataset.srcset; el.removeAttribute("data-srcset"); });
        const add = () => ready.add(s);
        (img.decode ? img.decode() : Promise.resolve()).then(add, () => { if (img.complete && img.naturalWidth) add(); });
      });
      timer = setInterval(tick, HOLD);
    };
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(slideWrap);
    const conn = navigator.connection;
    if (!(conn && conn.saveData)) {
      const go = () => setTimeout(load, 1800);
      if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
    }
  }

  /* ---------------- Drone films ----------------
     Homepage stage: one short silent clip per project, played in turn. A clip is only
     downloaded shortly before it is needed, and nothing plays off-screen, in a background
     tab, with reduced motion or with data saver on (the still photo shows instead). */
  const stage = $("[data-films]");
  if (stage) {
    const layers = $$("[data-film-layer]", stage), infos = $$("[data-film-info]", stage), tabs = $$("[data-film-tab]", stage);
    const bars = tabs.map((t) => $(".film-bar b", t)), vids = layers.map((l) => $("video", l));
    const toggle = $("[data-film-toggle]", stage);
    const phone = matchMedia("(max-width: 699px)").matches;
    const saver = !!(navigator.connection && navigator.connection.saveData);
    let cur = 0, wanted = !reduce && !saver, inView = false, raf = 0;
    const load = (i) => { const v = vids[i]; if (!v.src) { v.src = phone ? layers[i].dataset.srcM : layers[i].dataset.src; v.preload = "auto"; v.load(); } return v; };
    const paint = () => {
      const v = vids[cur], p = v.duration ? v.currentTime / v.duration : 0;
      bars[cur].style.transform = `scaleX(${p.toFixed(4)})`;
      if (p > 0.45 && wanted) load((cur + 1) % vids.length);
      raf = v.paused ? 0 : requestAnimationFrame(paint);
    };
    const ui = () => { toggle.classList.toggle("is-paused", !wanted); toggle.setAttribute("aria-label", wanted ? "Pause clips" : "Play clips"); };
    const sync = () => {
      const v = vids[cur];
      if (wanted && inView && !document.hidden && !document.querySelector("dialog[open]")) {
        load(cur);
        const pr = v.play();
        // autoplay refused (e.g. iPhone Low Power Mode): keep the still and offer the play button
        if (pr) pr.catch((e) => { if (e.name === "NotAllowedError") { wanted = false; ui(); } });
      } else v.pause();
    };
    const show = (i) => {
      const old = cur;
      cur = i;
      if (vids[i].src) vids[i].currentTime = 0;
      layers.forEach((l, k) => l.classList.toggle("is-on", k === i));
      infos.forEach((f, k) => { f.classList.toggle("is-on", k === i); f.toggleAttribute("inert", k !== i); });
      tabs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === i)));
      bars.forEach((b, k) => { if (k !== i || !wanted) b.style.transform = "scaleX(0)"; });
      if (old !== i) setTimeout(() => { if (cur !== old) vids[old].pause(); }, 700);   // let it run through the dissolve
      sync();
    };
    vids.forEach((v, i) => {
      v.addEventListener("playing", () => { layers[i].classList.add("has-video"); if (i === cur && !raf) raf = requestAnimationFrame(paint); });
      v.addEventListener("ended", () => { if (i === cur) show((i + 1) % vids.length); });
    });
    tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
    toggle.hidden = false; ui();
    toggle.addEventListener("click", () => { wanted = !wanted; ui(); sync(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe($(".films-screen", stage));
    document.addEventListener("visibilitychange", sync);
    addEventListener("film-box", sync);
  }
  // full film in a native dialog (focus trap + Esc for free); the link itself works without JS
  const box = $("[data-film-box]");
  if (box && box.showModal) {
    const v = $("video", box), cap = $("figcaption", box);
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-film]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      cap.textContent = a.dataset.film; v.src = a.href;
      box.showModal(); document.body.style.overflow = "hidden"; dispatchEvent(new Event("film-box"));
      const pr = v.play(); if (pr) pr.catch(() => {});
    });
    box.addEventListener("close", () => { v.pause(); v.removeAttribute("src"); v.load(); document.body.style.overflow = ""; dispatchEvent(new Event("film-box")); });
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest("[data-film-close]")) box.close(); });
  }

  /* ---------------- Colour-scheme preview (owner review only) ----------------
     Opening any page with ?palette=… shows a small switcher so the owner can compare
     colour schemes on the real site. Regular visitors never see it. */
  if (document.documentElement.hasAttribute("data-palette")) {
    const opts = [["", "Spruce & gold (current)"], ["charcoal", "Charcoal & gold"], ["copper", "Spruce & copper"], ["slate", "Slate & lime"]];
    const box = document.createElement("div");
    box.className = "pal-pick"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Colour scheme preview");
    box.innerHTML = `<span>Colour preview</span>` + opts.map(([k, n]) => `<button type="button" data-k="${k}" title="${n}" aria-label="${n}"><i class="pal-sw pal-${k || "spruce"}"></i></button>`).join("") + `<b></b>`;
    const label = box.querySelector("b");
    const set = (k) => {
      document.documentElement.dataset.palette = k;
      try { sessionStorage.setItem("bk-palette", k); } catch (e) {}
      box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
      label.textContent = opts.find((o) => o[0] === k)[1];
    };
    box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) set(b.dataset.k); });
    document.body.appendChild(box);
    set(document.documentElement.dataset.palette || "");
  }

  /* ---------------- Quote form (3 steps) ---------------- */
  const form = $("[data-qform]");
  if (form) {
    const panels = $$(".q-panel", form);
    const dots = $$(".q-steps span", form);
    const back = $("[data-q-back]", form), next = $("[data-q-next]", form), meta = $("[data-q-meta]", form);
    let step = 0;
    // prefill from ?service=
    const preEl = $("[data-preselect]");
    const pre = new URLSearchParams(location.search).get("service") || (preEl && preEl.dataset.preselect);
    if (pre) $$(`input[name="services"]`, form).forEach((i) => { if (i.value.toLowerCase().includes(pre.toLowerCase())) i.checked = true; });
    const go = (s, focus) => {
      step = s;
      panels.forEach((p, i) => { p.hidden = i !== s; p.classList.toggle("in", i === s); });
      dots.forEach((d, i) => d.classList.toggle("done", i <= s));
      back.hidden = s === 0;
      next.innerHTML = s === panels.length - 1 ? 'Send my request <svg class="i"><use href="#i-arrow"/></svg>' : 'Continue <svg class="i"><use href="#i-arrow"/></svg>';
      meta.textContent = `Step ${s + 1} of ${panels.length}`;
      if (focus) { const lg = $("legend", panels[s]); lg.tabIndex = -1; lg.focus({ preventScroll: true }); }
    };
    // yard photos: preview thumbnails, max 5 images, 10 MB each
    const photoIn = $("[data-q-photos]", form), thumbs = $("[data-q-thumbs]", form);
    let photos = [];
    const drawThumbs = () => {
      thumbs.innerHTML = "";
      photos.forEach((f, i) => {
        const li = document.createElement("li");
        const im = document.createElement("img"); im.alt = ""; im.src = URL.createObjectURL(f); im.onload = () => URL.revokeObjectURL(im.src);
        const rm = document.createElement("button"); rm.type = "button"; rm.className = "q-thumb-x"; rm.setAttribute("aria-label", `Remove photo ${i + 1}`); rm.innerHTML = '<svg class="i"><use href="#i-x"/></svg>';
        rm.onclick = () => { photos.splice(i, 1); drawThumbs(); };
        li.append(im, rm); thumbs.append(li);
      });
    };
    if (photoIn) photoIn.addEventListener("change", () => {
      [...photoIn.files].forEach((f) => { if (f.type.startsWith("image/") && f.size < 10e6 && photos.length < 5) photos.push(f); });
      photoIn.value = ""; drawThumbs();
    });
    // phone photos are 3-8 MB each: scale to 1800px JPEG so they upload fast and fit in an email
    const shrink = async (f) => {
      try {
        const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
        const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
        c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
        return b && b.size < f.size ? b : f;
      } catch { return f; }
    };
    const validate = () => {
      if (step === 0) {
        const any = $$(`input[name="services"]:checked`, form).length > 0;
        const err = $("[data-err-services]", form);
        err.hidden = any;
        return any;
      }
      if (step === 1) {
        let ok = true;
        $$("[data-req-group]", form).forEach((g) => {
          const any = !!$("input:checked", g);
          $(".q-gerr", g).hidden = any;
          if (!any && ok) { $("input", g).focus({ preventScroll: true }); g.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }); ok = false; }
        });
        return ok;
      }
      if (step === 2) {
        let ok = true;
        $$("[data-req]", form).forEach((inp) => {
          const f = inp.closest(".field");
          const v = inp.value.trim();
          let valid = v.length > 1;
          if (inp.type === "tel") valid = v.replace(/\D/g, "").length >= 10;
          if (inp.type === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
          f.classList.toggle("invalid", !valid);
          if (valid) inp.removeAttribute("aria-invalid"); else inp.setAttribute("aria-invalid", "true");
          if (!valid && ok) { inp.focus(); ok = false; }
        });
        return ok;
      }
      return true;
    };
    // clear each error as soon as it's fixed
    form.addEventListener("input", (e) => { const f = e.target.closest(".field.invalid"); if (f && e.target.value.trim().length > 1) { f.classList.remove("invalid"); e.target.removeAttribute("aria-invalid"); } });
    form.addEventListener("change", (e) => {
      const g = e.target.closest("[data-req-group]"); if (g) $(".q-gerr", g).hidden = true;
      if (e.target.name === "services" && e.target.checked) $("[data-err-services]", form).hidden = true;
    });
    back.addEventListener("click", () => go(step - 1, true));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validate()) return;
      if (step < panels.length - 1) { go(step + 1, true); form.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); return; }
      const done = $("[data-q-done]", form.parentElement);
      const doneMsg = $("[data-q-done-msg]", done);
      if ($(".hp input", form).value) { form.hidden = true; done.hidden = false; return; } // bot: pretend success
      const fd = new FormData(form);
      const data = {
        services: fd.getAll("services").join(", "),
        property: fd.get("property") || "", timeline: fd.get("timeline") || "", budget: fd.get("budget") || "Not sure",
        name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email") || "", address: fd.get("address") || "", notes: fd.get("notes") || "",
      };
      const body = `New quote request from the website\n\nServices: ${data.services}\nProperty: ${data.property}\nTimeline: ${data.timeline}\nBudget: ${data.budget}\n\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email}\nAddress / neighbourhood: ${data.address}\n\nProject description:\n${data.notes}${photos.length ? `\n\nYard photos: ${photos.length}` : ""}`;
      next.disabled = true;
      const summary = $("[data-q-summary]", done), copyBtn = $("[data-q-copy]", done), mailBtn = $("[data-q-mail]", done);
      const first = data.name.trim().split(" ")[0], title = $("h3", done);
      const label = next.innerHTML;
      next.textContent = "Sending…";
      let sent = false;
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 45000);
      try {
        const out = new FormData();
        Object.entries(data).forEach(([k, v]) => out.append(k, v));
        (await Promise.all(photos.map(shrink))).forEach((f, i) => out.append(`photo_${i + 1}`, f, `photo-${i + 1}.jpg`));
        const res = await fetch(FORM_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body: out, signal: ctl.signal });
        sent = res.ok && (await res.json()).ok === true;
      } catch (err) { /* offline, blocked or timed out: use the email fallback below */ }
      clearTimeout(timer);
      next.innerHTML = label;
      if (sent) {
        title.textContent = "Request sent";
        doneMsg.textContent = `Thanks ${first}. We have your request and we'll call you at ${data.phone} to set up a site visit.`;
        summary.hidden = true; copyBtn.hidden = true; editBtn.hidden = true;
        photos = []; drawThumbs(); form.reset(); go(0);
      } else {
        title.textContent = "One more step";
        doneMsg.textContent = `Sorry ${first}, we couldn't send that from here. Call ${PHONE}, or email the request below to ${EMAIL}${photos.length ? " with your photos attached" : ""}.`;
        summary.textContent = `To: ${EMAIL}\n\n${body}`; summary.hidden = false;
        mailBtn.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Quote request: " + data.name)}&body=${encodeURIComponent(body)}`;
        copyBtn.textContent = "Copy my request";
        if (navigator.clipboard) { copyBtn.hidden = false; copyBtn.onclick = () => navigator.clipboard.writeText(body).then(() => (copyBtn.textContent = "Copied")); }
        editBtn.hidden = false;
      }
      mailBtn.hidden = sent; done.classList.toggle("is-unsent", !sent);
      form.hidden = true; done.hidden = false; done.focus();
      next.disabled = false;
    });
    const editBtn = $("[data-q-edit]", form.parentElement);
    editBtn && editBtn.addEventListener("click", () => { $("[data-q-done]", form.parentElement).hidden = true; form.hidden = false; go(panels.length - 1, true); });
    go(0);
  }

  /* ---------------- Initial paint ---------------- */
  if (reduce) {
    eEls.forEach((el) => el.style.setProperty("--e", 1));
  } else {
    // everything visible at load gets measured immediately
    all.forEach((el) => active.add(el));
    frame();
    // after first measure, rely on IO
    requestAnimationFrame(() => { active.clear(); all.forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > -vh * 0.25 && r.top < vh * 1.25) active.add(el); }); });
  }
  tick();
})();
