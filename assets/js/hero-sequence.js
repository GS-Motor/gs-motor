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
    path: "assets/images/hero-frames/",
    prefix: "ezgif-frame-",
    ext: "jpg",
    digits: 3,
    count: 180,

    // On phones, use every 2nd frame (90 images instead of 180) to stay light
    mobileStep: 2,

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
    `(max-width: ${CONFIG.mobileBreakpoint}px)`
  ).matches;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const badge = hero.querySelector("#hero-badge");
  const ring = hero.querySelector(".hero-badge__progress");
  const fadeEls = Array.from(hero.querySelectorAll("[data-hero-fade]"));

  const step = isMobile ? CONFIG.mobileStep : 1;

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
    return `${CONFIG.path}${CONFIG.prefix}${pad(fileIndex)}.${CONFIG.ext}`;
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
      img.onload = resolve;
      img.onerror = resolve; // a missing frame will not break the page
      img.src = frameSrc(i);

      frames[i] = img;
    });
  }

  async function loadRemaining() {
    let next = 1;

    const worker = async () => {
      while (next < total) {
        const i = next++;
        await loadFrame(i);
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
