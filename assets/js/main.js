(() => {
  "use strict";
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- language ---------- */
  const titles = {
    fi: "Jani · Pelit ja sovellukset",
    en: "Jani · Games & Apps",
  };
  function setLang(lang) {
    root.dataset.lang = lang;
    root.lang = lang;
    document.title = titles[lang];
    try { localStorage.setItem("lang", lang); } catch (_) {}
  }
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (_) {}
  const browserLang = (navigator.language || "fi").toLowerCase().startsWith("fi") ? "fi" : "en";
  setLang(saved === "fi" || saved === "en" ? saved : browserLang);
  document.getElementById("langToggle").addEventListener("click", () => {
    setLang(root.dataset.lang === "fi" ? "en" : "fi");
  });

  /* ---------- nav ---------- */
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && spy.observe(s));

  /* ---------- reveal on scroll ---------- */
  document.querySelectorAll(".grid .reveal").forEach((el, i) => el.style.setProperty("--i", i % 3));
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      e.target.querySelectorAll(".langbar").forEach((x) => x.classList.add("is-in"));
      revealer.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => revealer.observe(el));

  /* ---------- counters ---------- */
  const counters = document.querySelectorAll(".count");
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const to = +el.dataset.to;
      countObs.unobserve(el);
      if (reduceMotion) { el.textContent = to; return; }
      const dur = 1400;
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => countObs.observe(c));

  /* ---------- hero parallax ---------- */
  const stack = document.getElementById("heroStack");
  if (stack && !reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      stack.style.setProperty("--mx", x.toFixed(3));
      stack.style.setProperty("--my", y.toFixed(3));
    }, { passive: true });
  }

  /* ---------- filters ---------- */
  const grid = document.querySelector(".grid");
  document.querySelectorAll(".filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      document.querySelectorAll(".filter").forEach((b) => b.classList.toggle("is-active", b === btn));
      grid.classList.toggle("filter-game", f === "game");
      grid.querySelectorAll(".card").forEach((card) => {
        const show = f === "all" || card.dataset.cat === f;
        card.classList.toggle("is-hidden", !show);
        if (show) card.classList.add("is-in");
      });
    });
  });

  /* ---------- lightbox ---------- */
  const galleries = {};
  document.querySelectorAll("[data-gallery]").forEach((btn) => {
    const g = btn.dataset.gallery;
    const img = btn.querySelector("img");
    (galleries[g] ||= [])[+btn.dataset.index] = { src: img.getAttribute("src"), alt: img.alt };
  });
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lbImg");
  const lbCap = document.getElementById("lbCap");
  let cur = null, idx = 0, lastFocus = null;
  const show = () => {
    const item = galleries[cur][idx];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCap.textContent = `${item.alt}  ·  ${idx + 1} / ${galleries[cur].length}`;
  };
  const open = (g, i) => {
    cur = g; idx = i; lastFocus = document.activeElement;
    show();
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  };
  const close = () => {
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };
  const step = (d) => { const n = galleries[cur].length; idx = (idx + d + n) % n; show(); };
  document.querySelectorAll("[data-gallery]").forEach((btn) =>
    btn.addEventListener("click", () => open(btn.dataset.gallery, +btn.dataset.index)));
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", () => step(-1));
  lb.querySelector(".lb-next").addEventListener("click", () => step(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  /* ---------- year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- pixel background ---------- */
  const cvs = document.getElementById("pixels");
  if (!cvs || reduceMotion) return;
  const ctx = cvs.getContext("2d");
  const palette = ["236,230,216", "255,90,54", "242,193,78", "91,140,255"];
  let w, h, dpr, pixels = [];
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = cvs.width = innerWidth * dpr;
    h = cvs.height = innerHeight * dpr;
    const n = Math.round((innerWidth * innerHeight) / 26000);
    pixels = Array.from({ length: n }, () => spawn(true));
  };
  const spawn = (anyY) => {
    const weighted = Math.random();
    return {
      x: Math.random() * w,
      y: anyY ? Math.random() * h : h + 10,
      s: (Math.random() < 0.15 ? 5 : 3) * dpr,
      v: (0.08 + Math.random() * 0.25) * dpr,
      a: 0, t: Math.random() * Math.PI * 2,
      c: palette[weighted < 0.7 ? 0 : weighted < 0.85 ? 1 : weighted < 0.95 ? 2 : 3],
    };
  };
  let running = true;
  const frame = () => {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of pixels) {
      p.y -= p.v;
      p.t += 0.02;
      const alpha = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(p.t));
      if (p.y < -10) Object.assign(p, spawn(false));
      ctx.fillStyle = `rgba(${p.c},${alpha})`;
      // snap to a pixel grid for a crisp retro feel
      const g = 4 * dpr;
      ctx.fillRect(Math.round(p.x / g) * g, Math.round(p.y / g) * g, p.s, p.s);
    }
    requestAnimationFrame(frame);
  };
  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(frame);
  });
  requestAnimationFrame(frame);
})();
