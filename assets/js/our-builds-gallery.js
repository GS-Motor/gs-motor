
/* =========================================
   GS MOTORS — OUR BUILDS GALLERY
   Cards are built from content/builds.json
   ========================================= */

(() => {
  "use strict";

  // =========================================
  // ELEMENTS
  // =========================================

  const grid = document.getElementById("builds-grid");
  const loadToggle = document.getElementById("builds-load-toggle");
  const modal = document.getElementById("build-modal");

  if (!grid || !loadToggle || !modal) return;

  const dialog = modal.querySelector(".build-modal__dialog");
  const modalImage = document.getElementById("build-modal-image");
  const modalStatus = document.getElementById("build-modal-status");
  const modalModel = document.getElementById("build-modal-model");
  const modalTitle = document.getElementById("build-modal-title");
  const modalDescription = document.getElementById("build-modal-description");
  const modalYear = document.getElementById("build-modal-year");
  const modalWork = document.getElementById("build-modal-work");

  const initialVisibleCount = 9;
  const loadStep = 3;
  const fallbackImage = "assets/images/offroad-4x4-top-view.png";
  const dataUrl = "content/builds.json";

  let cards = [];
  let visibleCount = initialVisibleCount;
  let lastFocusedElement = null;

  function refreshScrollTriggers() {
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  // =========================================
  // BUILD THE CARDS FROM content/builds.json
  // =========================================

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function arrow(className) {
    const node = el("span", className, "↗");
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function createCard(build) {
    const title = build.title || "Untitled Build";
    const model = build.model || "";
    const isOngoing = build.status === "ongoing";
    const work = Array.isArray(build.work) ? build.work : [];

    const card = el("button", "build-card");
    card.type = "button";
    card.dataset.buildTitle = title;
    card.dataset.buildModel = model;
    card.dataset.buildStatus = isOngoing ? "ongoing" : "completed";
    card.dataset.buildYear = build.year || "";
    card.dataset.buildDescription = build.description || "";
    card.dataset.buildWork = work
      .map((item) => String(item).replace(/\|/g, "/"))
      .join("|");

    const media = el("span", "build-card__media");
    const img = document.createElement("img");
    img.src = build.image || fallbackImage;
    img.alt = `${title} custom Jeep build${isOngoing ? " in progress" : ""}`;
    img.loading = "lazy";
    media.append(
      img,
      el("span", "build-card__status", isOngoing ? "Ongoing" : "Completed"),
      arrow("build-card__open")
    );

    const info = el("span", "build-card__info");
    const text = el("span");
    text.append(
      el("span", "build-card__name", title),
      el("span", "build-card__model", model)
    );
    info.append(text, arrow("build-card__arrow"));

    card.append(media, info);
    return card;
  }

  async function loadBuilds() {
    try {
      const response = await fetch(dataUrl, { cache: "no-cache" });
      if (!response.ok) return;

      const data = await response.json();
      if (!data || !Array.isArray(data.builds)) return;

      grid.replaceChildren(...data.builds.map(createCard));
    } catch (error) {
      // If anything fails, the cards already in the HTML stay on the page.
    }
  }

  // =========================================
  // IMAGE FALLBACK
  // =========================================

  function setupImageFallback() {
    grid.querySelectorAll("img").forEach((image) => {
      image.addEventListener("error", function handleMissingImage() {
        if (this.dataset.fallbackApplied === "true") return;

        this.dataset.fallbackApplied = "true";
        this.src = fallbackImage;
      });
    });
  }

  // =========================================
  // LOAD MORE / SEE LESS
  // =========================================

  function renderGallery() {
    cards.forEach((card, index) => {
      card.hidden = index >= visibleCount;
    });

    const allVisible = visibleCount >= cards.length;

    loadToggle.hidden = cards.length <= initialVisibleCount;

    loadToggle.setAttribute(
      "aria-expanded",
      String(visibleCount > initialVisibleCount)
    );

    const buttonText = loadToggle.querySelector("span:first-child");

    if (buttonText) {
      buttonText.textContent = allVisible ? "See Less" : "Load More Builds";
    }
  }

  loadToggle.addEventListener("click", () => {
    if (visibleCount >= cards.length) {
      visibleCount = initialVisibleCount;
    } else {
      visibleCount = Math.min(visibleCount + loadStep, cards.length);
    }

    renderGallery();
    refreshScrollTriggers();
  });

  // =========================================
  // BUILD DETAILS POPUP
  // =========================================

  function openModal(card) {
    lastFocusedElement = document.activeElement;

    const image = card.querySelector("img");

    const status =
      card.dataset.buildStatus === "ongoing"
        ? "Ongoing Build"
        : "Completed Build";

    modalImage.src = image ? image.src : fallbackImage;
    modalImage.alt = image
      ? image.alt
      : card.dataset.buildTitle || "Custom Jeep build";

    modalStatus.textContent = status;
    modalModel.textContent = card.dataset.buildModel || "Custom Jeep Build";
    modalTitle.textContent = card.dataset.buildTitle || "Untitled Build";
    modalDescription.textContent =
      card.dataset.buildDescription || "Build details will be added soon.";
    modalYear.textContent = card.dataset.buildYear || "—";

    modalWork.replaceChildren();

    const workItems = (card.dataset.buildWork || "Details to be added")
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean);

    workItems.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      modalWork.appendChild(li);
    });

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("build-modal-open");

    dialog.focus();
  }

  function closeModal() {
    if (!modal.classList.contains("is-open")) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("build-modal-open");

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  // One listener on the grid works for every card, old or new.
  grid.addEventListener("click", (event) => {
    const card = event.target.closest(".build-card");
    if (card) openModal(card);
  });

  modal.querySelectorAll("[data-modal-close]").forEach((control) => {
    control.addEventListener("click", closeModal);
  });

  const modalCta = modal.querySelector(".build-modal__cta");

  if (modalCta) {
    modalCta.addEventListener("click", closeModal);
  }

  // =========================================
  // KEYBOARD CONTROLS
  // =========================================

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }

    if (event.key === "Tab" && modal.classList.contains("is-open")) {
      const focusable = Array.from(
        modal.querySelectorAll(
          "button, a[href], [tabindex]:not([tabindex='-1'])"
        )
      ).filter(
        (element) => !element.disabled && element.offsetParent !== null
      );

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // =========================================
  // SCROLL REVEAL — REPLAY ON EVERY SCROLL
  // =========================================

  function setupReveal() {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!("IntersectionObserver" in window) || prefersReducedMotion) return;

    const revealTargets = [
      document.querySelector(".our-builds__header"),
      ...cards,
      document.querySelector(".our-builds__load-wrap")
    ].filter(Boolean);

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
          } else {
            entry.target.classList.remove("is-revealed");
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );

    revealTargets.forEach((element, index) => {
      element.classList.add("scroll-reveal");

      if (element.classList.contains("build-card")) {
        element.style.setProperty("--reveal-delay", `${(index % 3) * 110}ms`);
      }

      revealObserver.observe(element);
    });
  }

  // =========================================
  // START: load the builds, then set everything up
  // =========================================

  loadBuilds().then(() => {
    cards = Array.from(grid.querySelectorAll(".build-card"));

    setupImageFallback();
    renderGallery();
    setupReveal();
    refreshScrollTriggers();
  });
})();




/* ===== GS MOTORS: BUILD CATEGORIES =====
   Append to the END of assets/js/script.js. Self-contained IIFE; touches only #build-categories. */
(function () {
  'use strict';

  var root = document.getElementById('build-categories');
  if (!root) return;

  var showcase = root.querySelector('#bc-showcase');
  var list     = root.querySelector('#bc-list');
  var buttons  = Array.prototype.slice.call(root.querySelectorAll('.bc-cat'));
  var descEl   = root.querySelector('#bc-desc');
  var hudEl    = root.querySelector('#bc-hud');
  var linesEl  = root.querySelector('#bc-lines');
  var cursor   = root.querySelector('#bc-cursor');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------
     CONFIG — all coordinates are PERCENT of the showcase (0-100).
     spot  : spotlight centre (x, y) and radius r (% of showcase width)
     hue   : hue-rotate degrees applied to the revealed layer
     labels: pt = component anchor point, at = where the label line ends,
             side = 'r' (text extends right of `at`) or 'l' (extends left)
     TUNE these once your final Jeep images are in place. Label text is
     placeholder copy — replace it with details confirmed for the build.
  ------------------------------------------------------------------- */
  var CATS = {
    'off-road': {
      desc: 'Lifted suspension, aggressive tires and armored protection for serious trail work.',
      spot: { x: 70, y: 72, r: 17 }, hue: 0,
      labels: [
        { t: '40-Inch Tires',      pt: [73, 77], at: [88, 90], side: 'l' },
        { t: 'Custom Suspension',  pt: [66, 66], at: [60, 92], side: 'l' },
        { t: 'Heavy-Duty Bumper',  pt: [90, 68], at: [93, 52], side: 'l' }
      ]
    },
    'overland': {
      desc: 'Roof racks, storage and camp-ready equipment built for long-range exploration.',
      spot: { x: 46, y: 22, r: 17 }, hue: 0,
      labels: [
        { t: 'Roof Rack System',   pt: [44, 20], at: [26, 9],  side: 'r' },
        { t: 'Rooftop Accessories',pt: [54, 18], at: [64, 8],  side: 'r' },
        { t: 'Camp Storage Setup', pt: [38, 24], at: [14, 32], side: 'r' }
      ]
    },
    'performance': {
      desc: 'Engine bay and drivetrain upgrades for stronger response on and off the pavement.',
      spot: { x: 74, y: 43, r: 15 }, hue: -14,
      labels: [
        { t: 'Engine Upgrades',    pt: [75, 41], at: [86, 26], side: 'l' },
        { t: 'Custom Hood',        pt: [70, 36], at: [60, 20], side: 'r' }
      ]
    },
    'street-style': {
      desc: 'Wheels, paintwork and body styling tuned for a sharper road presence.',
      spot: { x: 30, y: 68, r: 18 }, hue: 0,
      labels: [
        { t: 'Custom Wheels',      pt: [27, 74], at: [12, 90], side: 'r' },
        { t: 'Body Styling',       pt: [40, 55], at: [20, 40], side: 'r' },
        { t: 'Custom Paintwork',   pt: [50, 48], at: [56, 30], side: 'r' }
      ]
    },
    'full-custom': {
      desc: 'A complete ground-up build, shaped around the way you drive.',
      spot: { x: 50, y: 52, r: 40 }, hue: 0,
      labels: [
        { t: 'Roof Rack System',   pt: [46, 22], at: [24, 10], side: 'r' },
        { t: 'Custom Suspension',  pt: [60, 66], at: [48, 94], side: 'r' },
        { t: 'Heavy-Duty Bumper',  pt: [90, 68], at: [94, 50], side: 'l' }
      ]
    }
  };

  var order = Object.keys(CATS);

  /* ------------------------------------------------------------------
     Build HUD once (no DOM work at interaction time besides class toggles)
  ------------------------------------------------------------------- */
  var NS = 'http://www.w3.org/2000/svg';
  order.forEach(function (key) {
    var group = document.createElement('div');
    group.className = 'bc-hud-group';
    group.dataset.cat = key;

    var g = document.createElementNS(NS, 'g');
    g.dataset.cat = key;

    CATS[key].labels.forEach(function (l) {
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', l.pt[0]); line.setAttribute('y1', l.pt[1]);
      line.setAttribute('x2', l.at[0]); line.setAttribute('y2', l.at[1]);
      g.appendChild(line);

      var dot = document.createElement('span');
      dot.className = 'bc-dot';
      dot.style.left = l.pt[0] + '%'; dot.style.top = l.pt[1] + '%';
      group.appendChild(dot);

      var label = document.createElement('span');
      label.className = 'bc-label' + (l.side === 'l' ? ' is-left' : '');
      label.textContent = l.t;
      label.style.left = l.at[0] + '%'; label.style.top = l.at[1] + '%';
      group.appendChild(label);
    });

    linesEl.appendChild(g);
    hudEl.appendChild(group);
  });
  var hudGroups  = Array.prototype.slice.call(hudEl.querySelectorAll('.bc-hud-group'));
  var lineGroups = Array.prototype.slice.call(linesEl.querySelectorAll('g'));

  /* ------------------------------------------------------------------
     State
  ------------------------------------------------------------------- */
  var active = 'off-road';
  var menuHover = false;       // pointer/focus inside the category menu
  var pointerIn = false;       // pointer inside the showcase
  var pointer = { x: 50, y: 50 };
  var FREE_R = 15;             // spotlight radius while following the mouse (% of width)

  var cur = { x: 50, y: 50, r: 15, hue: 0 };
  var tgt = { x: 50, y: 50, r: 15, hue: 0 };
  var rafId = 0, lastT = 0;
  var width = showcase.clientWidth;

  /* ------------------------------------------------------------------
     Target resolution: ONE place decides who controls the spotlight.
       menu hover  -> active category target
       showcase    -> mouse
       otherwise   -> active category target (resting state)
  ------------------------------------------------------------------- */
  function resolveTarget() {
    var c = CATS[active];
    if (!menuHover && pointerIn) {
      tgt.x = pointer.x; tgt.y = pointer.y; tgt.r = FREE_R; tgt.hue = 0;
    } else {
      tgt.x = c.spot.x; tgt.y = c.spot.y; tgt.r = c.spot.r; tgt.hue = c.hue;
    }
    kick();
  }

  /* ------------------------------------------------------------------
     Render loop: runs only while the spotlight is still travelling.
  ------------------------------------------------------------------- */
  function kick() { if (!rafId) { lastT = 0; rafId = requestAnimationFrame(tick); } }

  function tick(t) {
    var dt = lastT ? Math.min(t - lastT, 64) : 16;
    lastT = t;

    var follow = (!menuHover && pointerIn);
    var tau = follow ? 45 : 130;                         // ms: crisp when tracking, softer when snapping
    var k = reduceMotion.matches ? 1 : 1 - Math.exp(-dt / tau);

    cur.x   += (tgt.x   - cur.x)   * k;
    cur.y   += (tgt.y   - cur.y)   * k;
    cur.r   += (tgt.r   - cur.r)   * k;
    cur.hue += (tgt.hue - cur.hue) * k;

    showcase.style.setProperty('--bc-x', cur.x + '%');
    showcase.style.setProperty('--bc-y', cur.y + '%');
    showcase.style.setProperty('--bc-r', (cur.r / 100 * width) + 'px');
    showcase.style.setProperty('--bc-hue', cur.hue + 'deg');

    var settled = Math.abs(tgt.x - cur.x) < 0.02 && Math.abs(tgt.y - cur.y) < 0.02 &&
                  Math.abs(tgt.r - cur.r) < 0.02 && Math.abs(tgt.hue - cur.hue) < 0.05;
    if (settled) { rafId = 0; return; }                  // idle: zero rendering cost
    rafId = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------
     Category selection
  ------------------------------------------------------------------- */
  var descTimer = 0;
  function setActive(key) {
    if (!CATS[key] || key === active) { resolveTarget(); return; }
    active = key;

    buttons.forEach(function (b) {
      var on = b.dataset.cat === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    hudGroups.forEach(function (g) { g.classList.toggle('is-active', g.dataset.cat === key); });
    lineGroups.forEach(function (g) { g.classList.toggle('is-active', g.dataset.cat === key); });

    clearTimeout(descTimer);                              // rapid switching: only the last write wins
    descEl.classList.add('is-swapping');
    descTimer = setTimeout(function () {
      descEl.textContent = CATS[key].desc;
      descEl.classList.remove('is-swapping');
    }, reduceMotion.matches ? 0 : 160);

    resolveTarget();
  }

  /* ------------------------------------------------------------------
     Events (each attached exactly once)
  ------------------------------------------------------------------- */
  buttons.forEach(function (b) {
    b.addEventListener('pointerenter', function () { menuHover = true; setActive(b.dataset.cat); });
    b.addEventListener('focus',        function () { menuHover = true; setActive(b.dataset.cat); });
    b.addEventListener('click',        function () { setActive(b.dataset.cat); });
  });
  list.addEventListener('pointerleave', function () { menuHover = false; resolveTarget(); });
  list.addEventListener('focusout', function (e) {
    if (!list.contains(e.relatedTarget)) { menuHover = false; resolveTarget(); }
  });

  function updatePointer(e) {
    var r = showcase.getBoundingClientRect();
    pointer.x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width  * 100));
    pointer.y = Math.max(0, Math.min(100, (e.clientY - r.top)  / r.height * 100));
    cursor.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)';
  }
  showcase.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'touch') return;
    pointerIn = true; menuHover = false;
    showcase.classList.add('is-hovering');
    updatePointer(e);
    cur.x = cur.x; resolveTarget();
  });
  showcase.addEventListener('pointermove', function (e) {
    if (!pointerIn) return;
    updatePointer(e);
    if (!menuHover) { tgt.x = pointer.x; tgt.y = pointer.y; kick(); }
  });
  showcase.addEventListener('pointerleave', function () {
    pointerIn = false;
    showcase.classList.remove('is-hovering');
    resolveTarget();
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { width = showcase.clientWidth; kick(); }).observe(showcase);
  } else {
    window.addEventListener('resize', function () { width = showcase.clientWidth; kick(); });
  }

  /* ------------------------------------------------------------------
     Reveal on scroll (once)
  ------------------------------------------------------------------- */
  function reveal() { root.classList.add('is-visible'); }
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { reveal(); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(root);
  } else {
    reveal();
  }

  /* ------------------------------------------------------------------
     Initial state: Off-Road selected, spotlight resting on its target
  ------------------------------------------------------------------- */
  (function init() {
    var c = CATS[active];
    cur.x = tgt.x = c.spot.x; cur.y = tgt.y = c.spot.y; cur.r = tgt.r = c.spot.r; cur.hue = tgt.hue = c.hue;
    descEl.textContent = c.desc;
    hudGroups.forEach(function (g) { g.classList.toggle('is-active', g.dataset.cat === active); });
    lineGroups.forEach(function (g) { g.classList.toggle('is-active', g.dataset.cat === active); });
    showcase.style.setProperty('--bc-x', cur.x + '%');
    showcase.style.setProperty('--bc-y', cur.y + '%');
    showcase.style.setProperty('--bc-r', (cur.r / 100 * width) + 'px');
  })();
})();







/* =========================================
   GS MOTORS — HERO FRAME SEQUENCE
   Scroll-driven unveil. Touches only .hero.
   ========================================= */

(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const canvas = document.getElementById("hero-seq");

  if (!hero || !canvas || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  // =========================================
  // SETTINGS
  // =========================================

  const CONFIG = {
    // Folder and file names: ezgif-frame-001.jpg ... ezgif-frame-180.jpg
    pathDesktop: "assets/images/hero-frames/",
    pathMobile: "assets/images/hero-frames-m/",
    prefix: "ezgif-frame-",
    ext: "webp",
    digits: 3,
    count: 180,

    // On phones, use every 2nd frame (90 images instead of 180) to stay light
    desktopStep: 2,
    mobileStep: 3,

    // Scroll distance of the unveil itself, in % of the screen height
    // (bigger = slower unveil)
    scrollDesktop: 350,
    scrollMobile: 200,

    // Extra time the hero stays pinned AFTER the jeep is revealed.
    // 0.4 = 40% of the unveil length. Use 0 for no pause.
    holdAfter: 0.4,

    // Text opacity while the cloth is coming off (1 = no fade)
    textFadeTo: 0.6,

    // Phones: the whole scene is fitted to the screen width (so the jeep is
    // not cropped). 1 = exact fit, bigger = zoom in slightly.
    mobileZoom: 1.15,
    letterboxColor: "#0b0b0a",

    // Where the video watermark sits, measured on a screenshot.
    // If the round badge is slightly off, adjust x / y (screenshot pixels).
    // size = badge diameter at that screenshot size.
    watermark: { refWidth: 1904, refHeight: 913, x: 1725, y: 808, size: 112 },

    mobileBreakpoint: 768,
    maxParallelLoads: 6
  };

  // =========================================
  // SETUP
  // =========================================

  const isMobile = window.matchMedia(
    `(max-width: ${CONFIG.mobileBreakpoint}px), (max-aspect-ratio: 1/1)`
  ).matches;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const badge = hero.querySelector("#hero-badge");
  const ring = hero.querySelector(".hero-badge__progress");
  const fadeEls = Array.from(hero.querySelectorAll("[data-hero-fade]"));

  const step = isMobile ? CONFIG.mobileStep : CONFIG.desktopStep;
  const frameDir = isMobile ? CONFIG.pathMobile : CONFIG.pathDesktop;

  // Number of frames actually used (the final frame is always included)
  const total = Math.ceil((CONFIG.count - 1) / step) + 1;

  const ctx = canvas.getContext("2d");
  const frames = new Array(total);
  let current = 0;

  // Image size and watermark position (filled in when the first frame loads)
  let imgW = 0;
  let imgH = 0;
  let wmFx = 0;
  let wmFy = 0;
  let wmScale0 = 1;

  const pad = (n) => String(n).padStart(CONFIG.digits, "0");

  const frameSrc = (i) => {
    const fileIndex = Math.min(i * step, CONFIG.count - 1) + 1;
    return `${frameDir}${CONFIG.prefix}${pad(fileIndex)}.${CONFIG.ext}`;
  };

  // =========================================
  // LAYOUT (desktop: fills the screen like object-fit: cover,
  //         phones: fits the width so the jeep is not cropped)
  // =========================================

  function layout(vw, vh) {
    let scale = Math.max(vw / imgW, vh / imgH);

    if (isMobile && vw / vh < imgW / imgH) {
      scale = (vw / imgW) * CONFIG.mobileZoom;
    }

    return {
      scale,
      x: (vw - imgW * scale) / 2,
      y: (vh - imgH * scale) / 2
    };
  }

  // =========================================
  // WATERMARK COVER (round scroll badge)
  // =========================================

  function calibrateWatermark() {
    const w = CONFIG.watermark;
    const s = Math.max(w.refWidth / imgW, w.refHeight / imgH);

    wmScale0 = s;
    wmFx = (w.x - (w.refWidth - imgW * s) / 2) / (imgW * s);
    wmFy = (w.y - (w.refHeight - imgH * s) / 2) / (imgH * s);
  }

  function placeBadge() {
    if (!badge || !imgW) return;

    const vw = canvas.clientWidth;
    const vh = canvas.clientHeight;

    if (!vw || !vh) return;

    const { scale, x, y } = layout(vw, vh);
    const px = x + wmFx * imgW * scale;
    const py = y + wmFy * imgH * scale;

    const minSize = isMobile ? 44 : 64;
    const size = Math.max(
      minSize,
      Math.min(160, CONFIG.watermark.size * (scale / wmScale0))
    );

    const anchor = badge.parentElement.getBoundingClientRect();
    const box = canvas.getBoundingClientRect();

    badge.style.left = `${box.left - anchor.left + px}px`;
    badge.style.top = `${box.top - anchor.top + py}px`;
    badge.style.setProperty("--hb-size", `${size}px`);

    badge.classList.toggle("is-compact", size < 84);
    badge.classList.toggle(
      "is-hidden",
      px < -size / 2 || px > vw + size / 2 || py < -size / 2 || py > vh + size / 2
    );
    badge.classList.add("is-ready");
  }

  // =========================================
  // DRAWING
  // =========================================

  function draw(index) {
    let img = null;

    // Use the requested frame, or the closest earlier one that has loaded.
    for (let i = index; i >= 0; i--) {
      const candidate = frames[i];

      if (candidate && candidate.complete && candidate.naturalWidth) {
        img = candidate;
        break;
      }
    }

    if (!img) return;

    if (!imgW) {
      imgW = img.naturalWidth;
      imgH = img.naturalHeight;
      calibrateWatermark();
      placeBadge();
    }

    const { scale, x, y } = layout(canvas.width, canvas.height);

    ctx.drawImage(img, x, y, imgW * scale, imgH * scale);
  }

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);

    if (isMobile) {
      // Phones show the whole scene, so the space around it stays dark.
      ctx.fillStyle = CONFIG.letterboxColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    draw(current);
    placeBadge();
  }

  // =========================================
  // LOADING (first frame first, then the rest in order)
  // =========================================

    function loadFrame(i) {
    return new Promise((resolve) => {
      const img = new Image();

      img.decoding = "async";
      img.onload = () => {
        // Decode ahead of time so drawing never stalls the scroll
        (img.decode ? img.decode() : Promise.resolve())
          .catch(() => {})
          .then(resolve);
      };
      img.onerror = resolve; // a missing frame will not break the page
      img.src = frameSrc(i);

      frames[i] = img;
    });
  }

  function buildLoadOrder() {
    const order = [total - 1];
    const seen = new Set([0, total - 1]);

    [8, 4, 2, 1].forEach((gap) => {
      for (let i = 0; i < total; i += gap) {
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
      }
    });

    return order;
  }

  async function loadRemaining() {
    const order = buildLoadOrder();
    let next = 0;

    const worker = async () => {
      while (next < order.length) {
        await loadFrame(order[next++]);
      }
    };

    await Promise.all(
      Array.from({ length: CONFIG.maxParallelLoads }, worker)
    );

    draw(current);
  }

  // =========================================
  // SCROLL ANIMATION
  // =========================================

  function setupScroll() {
    const state = { frame: 0 };
    const hold = Math.max(0, CONFIG.holdAfter);
    const unveilPercent = isMobile ? CONFIG.scrollMobile : CONFIG.scrollDesktop;

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: `+=${Math.round(unveilPercent * (1 + hold))}%`,
        pin: true,
        scrub: 0.5,
        anticipatePin: 1,
        refreshPriority: 1,
        invalidateOnRefresh: true
      }
    });

    // Frame playback (timeline time 0 -> 1)
    timeline.to(
      state,
      {
        frame: total - 1,
        duration: 1,
        snap: { frame: 1 },
        onUpdate: () => {
          const index = Math.round(state.frame);

          if (index !== current) {
            current = index;
            draw(index);
          }
        }
      },
      0
    );

    // Progress ring on the badge fills as the cloth comes off
    if (ring) {
      timeline.fromTo(
        ring,
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1 },
        0
      );
    }

    // Text fades a little during the unveil, then returns to full strength
    if (fadeEls.length) {
      timeline.to(fadeEls, { opacity: CONFIG.textFadeTo, duration: 0.4 }, 0);
      timeline.to(fadeEls, { opacity: 1, duration: 0.2 }, 1);
    }

    // Pause on the revealed jeep before the page scrolls on
    if (hold > 0) {
      timeline.to({}, { duration: hold }, 1);
    }
  }

  // =========================================
  // INITIALISE
  // =========================================

  sizeCanvas();

  if (reduceMotion) {
    // No animation: show the final, revealed frame.
    const last = total - 1;

    if (ring) ring.style.strokeDashoffset = "0";

    loadFrame(last).then(() => {
      current = last;
      draw(last);
    });

    return;
  }

  loadFrame(0).then(() => {
    draw(0);
    loadRemaining();
  });

  setupScroll();

  let resizeTimer = 0;

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(sizeCanvas, 150);
  });

  ScrollTrigger.addEventListener("refresh", placeBadge);

  // Recalculate positions once everything on the page has loaded.
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
