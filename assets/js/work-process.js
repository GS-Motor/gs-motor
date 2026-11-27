/* =========================================
   GS MOTORS — WORK PROCESS: JEEP EXPLODE
   Scroll-controlled frame sequence on canvas
========================================= */

(() => {
  "use strict";

  /* ---------- SETTINGS ---------- */

  const CONFIG = {
    pathDesktop: "assets/images/jeep-explode/ezgif-frame-",
    pathMobile: "assets/images/jeep-explode-m/ezgif-frame-",
    ext: ".webp",
    total: 300,
    digits: 3,
    zoom: 1.08,          // 1 = whole frame; higher = bigger Jeep (1.15 max, or edges clip)
    scrollLength: 400,   // animation length, in % of screen height
    holdEnd: 0.12,       // pause on the last frame before the page scrolls on
    debug: false,        // or add ?jxdebug to the page URL
    desktopStep: 3,      // ~100 frames
    mobileStep: 5,       // ~60 frames
    maxParallelLoads: 6,

    // Watermark cover. Values are fractions of the frame (0 to 1).
    // x / y = centre of the sparkle, radius = size of the patch,
    // sourceShift = how far below to copy clean background from.
    watermark: { x: 0.894, y: 0.82, radius: 0.04, sourceShift: 0.09 }
  };

  /*
    Labels appear when the animation reaches the frame number in "at".
    x / y = anchor point on the part, as a % of the frame image
    dir   = "up", "down", "left" or "right" (where the label text goes)
    len   = length of the leader line, as a % of the frame height
            (for left/right: % of the frame width)
  */
  const LABELS = [
    { text: "HOOD",        at: 95,  x: 85.5, y: 40.3, dir: "up",   len: 11 },
    { text: "BODY",        at: 150, x: 37.4, y: 31.6, dir: "up",   len: 13 },
    { text: "ENGINE",      at: 195, x: 69.0, y: 30.1, dir: "up",   len: 13 },
    { text: "REAR WHEEL",  at: 255, x: 36.3, y: 87.2, dir: "down", len: 7  },
    { text: "FRONT WHEEL", at: 255, x: 70.2, y: 87.2, dir: "down", len: 7  },
    { text: "CHASSIS",     at: 285, x: 53.2, y: 71.2, dir: "down", len: 23 }
  ];

  /* ---------- ELEMENTS ---------- */

  const section = document.querySelector(".work-process");
  const stage = document.getElementById("jx-stage");

  if (!section || !stage || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const canvas = stage.querySelector(".jx-canvas");
  const labelsWrap = stage.querySelector(".jx-labels");
  const loader = stage.querySelector(".jx-loader");
  const layout = section.querySelector(".work-process__layout");
  const animBlock = section.querySelector(".work-process__animation");
  const ctx = canvas.getContext("2d");
  const patch = document.createElement("canvas");
  const pctx = patch.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const showDebug = CONFIG.debug || /[?&]jxdebug/.test(window.location.search);

  /* ---------- LABELS ---------- */

  const labelEls = LABELS.map((item) => {
    const el = document.createElement("div");
    el.className = "jx-label jx-label--" + item.dir;
    el.style.left = item.x + "%";
    el.style.top = item.y + "%";

    const dot = document.createElement("i");
    const line = document.createElement("b");
    const text = document.createElement("span");
    text.textContent = item.text;

    el.append(dot, line, text);
    labelsWrap.appendChild(el);
    return el;
  });

  let debugEl = null;
  if (showDebug) {
    debugEl = document.createElement("div");
    debugEl.className = "jx-debug";
    stage.appendChild(debugEl);
  }

  /* ---------- FRAMES ---------- */

  const images = new Array(CONFIG.total);
  const ready = new Array(CONFIG.total).fill(false);
    const conn = navigator.connection || {};
  const SMALL =
    window.matchMedia("(max-width: 900px)").matches ||
    conn.saveData === true ||
    /2g|3g/.test(conn.effectiveType || "");
  const STEP = SMALL ? CONFIG.mobileStep : CONFIG.desktopStep;
  const FRAME_PATH = SMALL ? CONFIG.pathMobile : CONFIG.pathDesktop;

  let current = 0;
  let loadedCount = 0;
  let expectedCount = 0;
  let naturalW = 0;
  let naturalH = 0;

    const frameSrc = (i) =>
    FRAME_PATH + String(i + 1).padStart(CONFIG.digits, "0") + CONFIG.ext;

    function loadFrame(i) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";

      img.onload = () => {
        const finish = () => {
          images[i] = img;
          ready[i] = true;
          loadedCount++;

          if (!naturalW) {
            naturalW = img.naturalWidth;
            naturalH = img.naturalHeight;
            stage.style.aspectRatio = naturalW + " / " + naturalH;
            requestAnimationFrame(() => {
              resizeCanvas();
              ScrollTrigger.refresh();
            });
          }
          resolve();
        };

        // Decode before use so drawing never blocks scrolling
        if (img.decode) img.decode().then(finish, finish);
        else finish();
      };

      img.onerror = resolve;
      img.src = frameSrc(i);
    });
  }

  async function loadAll() {
    const indices = [];
    for (let i = 0; i < CONFIG.total; i += STEP) indices.push(i);
    if (indices[indices.length - 1] !== CONFIG.total - 1) indices.push(CONFIG.total - 1);
    expectedCount = indices.length;

    // Download order: first frame, last frame, then coarse to fine,
    // so fast scrolling always finds a nearby frame ready.
    const order = [];
    const seen = new Set();
    const add = (i) => {
      if (!seen.has(i)) { seen.add(i); order.push(i); }
    };

    add(indices[0]);
    add(indices[indices.length - 1]);
    [8, 4, 2, 1].forEach((gap) => {
      for (let n = 0; n < indices.length; n += gap) add(indices[n]);
    });

    await loadFrame(order[0]);
    draw(current);

    let next = 1;
    const worker = async () => {
      while (next < order.length) {
        await loadFrame(order[next++]);
        if (loader) {
          loader.textContent =
            "LOADING " + Math.round((loadedCount / expectedCount) * 100) + "%";
        }
        draw(current);
      }
    };

        await Promise.all(Array.from({ length: CONFIG.maxParallelLoads }, worker));

    if (loader) loader.classList.add("is-done");
  }

  /* ---------- LAYOUT / DRAWING ---------- */

  let stageW = 0;
  let stageH = 0;
  let dpr = 1;
  let view = null;
  let lastDrawn = -1;

  // Where the frame image sits inside the stage (CSS px)
  function computeView() {
    if (!naturalW || !stageW || !stageH) return;

    const s = Math.min(stageW / naturalW, stageH / naturalH) * CONFIG.zoom;
    const w = naturalW * s;
    const h = naturalH * s;
    view = { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };

    // size the label layer to match the image exactly
    labelsWrap.style.left = view.x + "px";
    labelsWrap.style.top = view.y + "px";
    labelsWrap.style.width = view.w + "px";
    labelsWrap.style.height = view.h + "px";

    labelEls.forEach((el, n) => {
      const it = LABELS[n];
      const vertical = it.dir === "up" || it.dir === "down";
      el.style.setProperty("--len", (it.len / 100) * (vertical ? view.h : view.w) + "px");
    });
  }

  function resizeCanvas() {
    stageW = stage.clientWidth;
    stageH = stage.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, SMALL ? 1.5 : 2);

    canvas.width = Math.max(1, Math.round(stageW * dpr));
    canvas.height = Math.max(1, Math.round(stageH * dpr));

    computeView();
    lastDrawn = -1;
    draw(current);
  }

  // Paints over the AI watermark by copying clean background onto it
  function coverWatermark(img) {
    const wm = CONFIG.watermark;
    if (!wm) return;

    const R = Math.max(2, Math.round(wm.radius * view.w * dpr));
    const size = R * 2;

    if (patch.width !== size) {
      patch.width = size;
      patch.height = size;
    } else {
      pctx.clearRect(0, 0, size, size);
    }

    const scale = (view.w * dpr) / img.naturalWidth;
    const srcSize = size / scale;
    const sx = wm.x * img.naturalWidth - srcSize / 2;
    const sy = (wm.y + wm.sourceShift) * img.naturalHeight - srcSize / 2;

    pctx.globalCompositeOperation = "source-over";
    pctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, size, size);

    // feather the edge of the patch
    pctx.globalCompositeOperation = "destination-in";
    const g = pctx.createRadialGradient(R, R, R * 0.5, R, R, R);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    pctx.fillStyle = g;
    pctx.fillRect(0, 0, size, size);

    ctx.drawImage(
      patch,
      (view.x + wm.x * view.w) * dpr - R,
      (view.y + wm.y * view.h) * dpr - R
    );
  }

  function draw(index) {
    if (!view) return;

    let k = index;
    while (k >= 0 && !ready[k]) k--;     // nearest earlier frame that has loaded
    if (k < 0 || k === lastDrawn) return;

    const img = images[k];
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, view.x * dpr, view.y * dpr, view.w * dpr, view.h * dpr);
    coverWatermark(img);
    lastDrawn = k;
  }

  function updateLabels(frameNumber) {
    labelEls.forEach((el, n) => {
      el.classList.toggle("is-on", frameNumber >= LABELS[n].at);
    });
  }

  function render(frame) {
    const i = Math.min(CONFIG.total - 1, Math.max(0, Math.round(frame)));
    if (i !== current) {
      current = i;
      draw(i);
    }
    updateLabels(i + 1);
    if (debugEl) debugEl.textContent = "frame " + (i + 1) + " / " + CONFIG.total;
  }

  /* ---------- REDUCED MOTION: show the finished view, no pinning ---------- */

  const ro = new ResizeObserver(resizeCanvas);
  ro.observe(stage);

  if (reduceMotion) {
    loadFrame(CONFIG.total - 1).then(() => {
      current = CONFIG.total - 1;
      resizeCanvas();
      updateLabels(CONFIG.total);
      if (loader) loader.classList.add("is-done");
    });
    return;
  }

  /* ---------- SCROLL ANIMATION ---------- */

  const state = { frame: 0 };
  const mm = gsap.matchMedia();

  mm.add(
    { desktop: "(min-width: 901px)", mobile: "(max-width: 900px)" },
    (context) => {
      const { desktop } = context.conditions;

      // Desktop pins steps + animation together; mobile pins only the animation.
      const pinTarget = desktop ? layout : animBlock;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: pinTarget,
          start: () => {
            const free = window.innerHeight - pinTarget.offsetHeight;
            return "top " + Math.max(24, Math.round(free / 2)) + "px";
          },
          end: () => "+=" + (desktop ? CONFIG.scrollLength : 300) + "%",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true
        }
      });

      tl.to(state, {
        frame: CONFIG.total - 1,
        duration: 1,
        onUpdate: () => render(state.frame)
      });

      tl.to({}, { duration: CONFIG.holdEnd });

      return () => {
        state.frame = 0;
        render(0);
      };
    }
  );

  /* ---------- START ---------- */

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          io.disconnect();
          loadAll();
        }
      },
      { rootMargin: "3000px 0px" }
    );
    io.observe(section);
  } else {
    loadAll();
  }

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();