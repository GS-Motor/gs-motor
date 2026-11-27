
/* =========================================
   GS MOTORS — COMPLETE SITE JAVASCRIPT
========================================= */


/* =========================================
   1. STICKY HEADER
========================================= */

if (window.jQuery) {
  jQuery(window).on("scroll", function () {
    jQuery("#myHeader").toggleClass(
      "sticky",
      jQuery(window).scrollTop() >= 100
    );
  });
}


/* =========================================
   2. AOS TEXT ANIMATIONS
========================================= */

if (typeof AOS !== "undefined") {
  AOS.init();

  window.addEventListener("load", () => {
    AOS.refresh();
  });
}


/* =========================================
   3. MOBILE NAVIGATION DRAWER
========================================= */

const menuToggle = document.querySelector("#nav-toggle");
const menuClose = document.querySelector("#nav-close");
const mobileDrawer = document.querySelector("#mobile-drawer");
const drawerOverlay = document.querySelector("#drawer-overlay");

if (menuToggle && menuClose && mobileDrawer && drawerOverlay) {
  const mobileLinks = mobileDrawer.querySelectorAll("a");

  function openMenu() {
    mobileDrawer.classList.add("is-open");
    drawerOverlay.classList.add("is-visible");
    menuToggle.classList.add("is-active");

    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation");

    mobileDrawer.setAttribute("aria-hidden", "false");
    mobileDrawer.removeAttribute("inert");

    document.body.classList.add("drawer-open");
    menuClose.focus();
  }

  function closeMenu() {
    mobileDrawer.classList.remove("is-open");
    drawerOverlay.classList.remove("is-visible");
    menuToggle.classList.remove("is-active");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");

    mobileDrawer.setAttribute("aria-hidden", "true");
    mobileDrawer.setAttribute("inert", "");

    document.body.classList.remove("drawer-open");
    menuToggle.focus();
  }

  menuToggle.addEventListener("click", () => {
    const isOpen =
      menuToggle.getAttribute("aria-expanded") === "true";

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  menuClose.addEventListener("click", closeMenu);
  drawerOverlay.addEventListener("click", closeMenu);

  mobileLinks.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menuToggle.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
    }
  });
}


/* =========================================
   4. SITE HEADER SCROLL STATE
========================================= */

const siteHeader = document.querySelector(".site-header");

function updateSiteHeader() {
  if (!siteHeader) return;

  siteHeader.classList.toggle(
    "is-scrolled",
    window.scrollY > 30
  );
}


/* =========================================
   5. EXPERTISE — TYRE TRACK REVEAL
========================================= */

const tyreTrackSections = document.querySelectorAll(".tyre-tracks");

function updateTyreTracks() {
  const viewportHeight = window.innerHeight;

  tyreTrackSections.forEach((section) => {
    const rect = section.getBoundingClientRect();

    const start = viewportHeight * 1.3;
    const end = viewportHeight * 0.15;
    const distance = rect.height + start - end;

    const progress = Math.max(
      0,
      Math.min(1, (start - rect.top) / distance)
    );

    section.style.setProperty(
      "--track-progress",
      progress.toFixed(3)
    );
  });
}


/* =========================================
   6. FEATURED BUILDS — SETTINGS + PATH SETUP
========================================= */

const buildTimelines = document.querySelectorAll(".build-timeline");
const buildState = new WeakMap();
const buildReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const BUILD_PATH = {
  anchor: 0.6,      // where the car sits on screen (0.6 = 60% down the viewport)
  smoothTime: 0.16, // seconds. Lower = snappier, higher = floatier (try 0.12 - 0.25)
  imageSwing: 0.3,  // how far the path bulges toward each image (fraction of the gap)
  rowPad: 70,       // px from a row's top/bottom where the curves start
  lookAhead: 30,    // px each side used to work out which way the car faces

  /* Driving off to the right */
  exitRadius: 60,   // turn radius when the car turns toward the exit
  exitSpeed: 2.8,   // how fast the car drives out (higher = needs less scroll)
  exitRamp: 0.3,    // how gradually it speeds up (fraction of the exit distance)
  /* Intro: jeep comes out of the previous section */
  intro: true,
  introScale: 2.4, 
  introShift: 0, 
  introTrail: false  
};

let buildLoopPending = false;
let buildLastRun = 0;
let buildRefreshPending = false;

const clampBuild = (value, min, max) => Math.min(max, Math.max(min, value));

/*
  Reads the real layout, builds the path in real pixels (1 SVG unit = 1 px),
  and precomputes x / y / rotation tables so the per-frame work is just lookups.
*/
function measureBuildTimeline(timeline) {
  const svg = timeline.querySelector(".build-timeline__svg");
  const rail = timeline.querySelector(".build-timeline__rail");
  const vehicle = timeline.querySelector(".build-timeline__vehicle");
  const trail = timeline.querySelector(".build-timeline__trail");
  const reveal = timeline.querySelector(".build-timeline__reveal");
  const mask = timeline.querySelector(".build-timeline__mask");

  if (!svg || !rail || !vehicle || !trail || !reveal) return null;

  const box = timeline.getBoundingClientRect();
  const W = Math.round(box.width);
  const H = Math.round(box.height);

  if (!W || !H) return null;

  /* Distance from the section's top edge down to the top of the timeline */
  const section = timeline.closest(".featured-builds");
  const introLen = section
    ? Math.max(0, box.top - section.getBoundingClientRect().top)
    : 0;

  const halfCar =
    Math.max(vehicle.offsetWidth, vehicle.offsetHeight) / 2 || 60;

  /* Measure every row: where the image is, where the text is, where the gutter is */
  const rows = [];
  let stacked = false;

  timeline.querySelectorAll(".build-item").forEach((item) => {
    const wrap = item.querySelector(".build-item__image-wrap");
    const image = item.querySelector(".build-item__image");
    const content = item.querySelector(".build-item__content");

    if (!wrap || !image || !content) return;

    const imgRect = wrap.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    let textLeft = Infinity;
    let textRight = -Infinity;

    Array.from(content.children).forEach((child) => {
      const r = child.getBoundingClientRect();
      textLeft = Math.min(textLeft, r.left);
      textRight = Math.max(textRight, r.right);
    });

    const imageOnLeft = imgRect.left < textLeft;
    const gapStart = imageOnLeft ? imgRect.right : textRight;
    const gapEnd = imageOnLeft ? textLeft : imgRect.left;
    const gap = gapEnd - gapStart;

    if (gap < 40) stacked = true;

    rows.push({
      wrap,
      image,
      x: (gapStart + gapEnd) / 2 - box.left,
      dir: imageOnLeft ? -1 : 1,
      gap,
      leftEdge: imgRect.left - box.left,
      top: itemRect.top - box.top,
      bottom: itemRect.bottom - box.top,
      imgTop: imgRect.top - box.top,
      imgH: imgRect.height,
      lastClip: null
    });
  });

  if (!rows.length) return null;
  /* Narrow screens: no gutter between image and text, so the car
     drives down a lane along the left edge instead */
  const hideRail = stacked && rows[0].leftEdge < 36;

  if (stacked && !hideRail) {
    rows.forEach((row) => {
      row.x = row.leftEdge / 2;
      row.gap = 0;
    });
  }

  const prev = buildState.get(timeline);

  const state = {
    W,
    H,
    mMin: 0,
    mMax: H,
    rows,
    vehicle,
    reveal,
    hasPath: !hideRail,
    L: 0,
    steps: 0,
    xs: null,
    ys: null,
    ms: null,
    angs: null,
    scales: null,
    y: prev ? prev.y : null,
    vel: prev ? prev.vel : 0,
    last: prev ? prev.last : 0,
    lastOffset: -1
  };

  if (hideRail) {
    rail.style.display = "none";
    buildState.set(timeline, state);
    return state;
  }

  rail.style.display = "";

  /* ---- Intro: start above the section, fully hidden ---- */
  const introScale = stacked ? 1.7 : BUILD_PATH.introScale;
  const useIntro = BUILD_PATH.intro && introLen > 40;
  const startY = useIntro
    ? -introLen - halfCar * introScale - 10
    : 0;

  const pad = BUILD_PATH.rowPad;
  const f = (n) => n.toFixed(1);
  const x0 = rows[0].x;

  let d;

  if (useIntro) {
    const sx = x0 + BUILD_PATH.introShift;
    const mid = startY / 2;

    d =
      `M ${f(sx)} ${f(startY)}` +
      ` C ${f(sx)} ${f(mid)}, ${f(x0)} ${f(mid)}, ${f(x0)} 0`;
  } else {
    d = `M ${f(x0)} 0`;
  }

  d += ` L ${f(x0)} ${f(rows[0].top + pad)}`;

  rows.forEach((row, i) => {
    const yIn = row.top + pad;
    const yOut = row.bottom - pad;
    const h = yOut - yIn;

    const bulge = (row.dir * row.gap * BUILD_PATH.imageSwing) / 0.75;

    d +=
      ` C ${f(row.x + bulge)} ${f(yIn + h * 0.33)},` +
      ` ${f(row.x + bulge)} ${f(yOut - h * 0.33)},` +
      ` ${f(row.x)} ${f(yOut)}`;

    const next = rows[i + 1];

    if (next) {
      const yNext = next.top + pad;
      const mid = (yOut + yNext) / 2;

      d +=
        ` C ${f(row.x)} ${f(mid)},` +
        ` ${f(next.x)} ${f(mid)},` +
        ` ${f(next.x)} ${f(yNext)}`;
    }
  });

  /* Exit: drive down, turn right above the footer, leave the screen */
  const last = rows[rows.length - 1];
  const yApproach = last.bottom - pad;

  const footer = section
    ? section.querySelector(".featured-builds__footer")
    : null;

  const footerGap = footer
    ? footer.getBoundingClientRect().top - box.bottom
    : 120;

  const roadY = H + clampBuild(footerGap, 60, 200) / 2;

  const R = stacked ? Math.min(BUILD_PATH.exitRadius, 34) : BUILD_PATH.exitRadius;
  const k = 0.5523;
  const yTurn = roadY - R;

  const endX = document.documentElement.clientWidth - box.left + halfCar + 40;

  d +=
    ` L ${f(last.x)} ${f(yTurn)}` +
    ` C ${f(last.x)} ${f(yTurn + k * R)},` +
    ` ${f(last.x + R * (1 - k))} ${f(roadY)},` +
    ` ${f(last.x + R)} ${f(roadY)}` +
    ` L ${f(endX)} ${f(roadY)}`;

  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", W);
  svg.setAttribute("height", H);

  if (mask) {
    const maskTop = Math.min(0, startY) - 50;
    const maskWidth = Math.max(W, endX) + 150;

    mask.setAttribute("x", -50);
    mask.setAttribute("y", maskTop);
    mask.setAttribute("width", maskWidth);
    mask.setAttribute("height", roadY + 100 - maskTop);

    /* Black strip that keeps the dotted trail out of the heading area */
    let hide = mask.querySelector(".build-timeline__intro-hide");

    if (!hide) {
      hide = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      hide.setAttribute("class", "build-timeline__intro-hide");
      hide.setAttribute("fill", "#000");
      mask.appendChild(hide);
    }

    if (useIntro && !BUILD_PATH.introTrail) {
      hide.setAttribute("x", -50);
      hide.setAttribute("y", maskTop);
      hide.setAttribute("width", maskWidth);
      hide.setAttribute("height", -maskTop);
      hide.style.display = "";
    } else {
      hide.style.display = "none";
    }
  }

  trail.setAttribute("d", d);
  reveal.setAttribute("d", d);

  const L = trail.getTotalLength();

  if (!L) return null;

  const steps = Math.max(300, Math.ceil(L / 2));
  const stepLen = L / steps;
  const xs = new Float32Array(steps + 1);
  const ys = new Float32Array(steps + 1);
  const angs = new Float32Array(steps + 1);
  const ms = new Float32Array(steps + 1);
  const scales = new Float32Array(steps + 1);

  for (let i = 0; i <= steps; i++) {
    const point = trail.getPointAtLength(L * (i / steps));
    xs[i] = point.x;
    ys[i] = point.y;
  }

  const windowSize = Math.max(1, Math.round(BUILD_PATH.lookAhead / stepLen));

  for (let i = 0; i <= steps; i++) {
    const a = Math.max(0, i - windowSize);
    const b = Math.min(steps, i + windowSize);

    let angle =
      Math.atan2(ys[b] - ys[a], xs[b] - xs[a]) * (180 / Math.PI) + 90;

    if (i > 0) {
      while (angle - angs[i - 1] > 180) angle -= 360;
      while (angle - angs[i - 1] < -180) angle += 360;
    }

    angs[i] = angle;
  }

  /* Size: biggest at the section's top edge, normal size once it reaches the timeline */
  for (let i = 0; i <= steps; i++) {
    let s = 1;

    if (useIntro) {
      const u = clampBuild((ys[i] + introLen) / introLen, 0, 1);
      const eased = u * u * (3 - 2 * u);

      s = introScale + (1 - introScale) * eased;
    }

    scales[i] = s;
  }

  let iA = 0;

  while (iA < steps && ys[iA] < yApproach - 0.5) iA++;

  const remaining = Math.max(1, steps - iA);
  const ramp = Math.max(0.05, BUILD_PATH.exitRamp);

  for (let i = 0; i <= iA; i++) ms[i] = ys[i];

  for (let i = iA + 1; i <= steps; i++) {
    const u = clampBuild((i - iA) / remaining / ramp, 0, 1);
    const speed = 1 + (BUILD_PATH.exitSpeed - 1) * (u * u * (3 - 2 * u));

    ms[i] = ms[i - 1] + stepLen / speed;
  }

  reveal.style.strokeDasharray = `${L} ${L}`;
  reveal.style.strokeDashoffset = `${L}`;

  state.L = L;
  state.steps = steps;
  state.xs = xs;
  state.ys = ys;
  state.ms = ms;
  state.angs = angs;
  state.scales = scales;
  state.mMin = ms[0];
  state.mMax = ms[steps];

  buildState.set(timeline, state);

  return state;
}

/* Finds the (fractional) sample index on the path for a given scroll progress */
function buildIndexAtY(state, y) {
  const { ms, steps } = state;

  if (y <= ms[0]) return 0;
  if (y >= ms[steps]) return steps;

  let lo = 0;
  let hi = steps;

  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ms[mid] <= y) lo = mid;
    else hi = mid;
  }

  const span = ms[hi] - ms[lo] || 1;

  return lo + (y - ms[lo]) / span;
}

/*
  Critically damped spring. Unlike a simple ease, speed changes gradually,
  so wheel steps and scroll jumps never feel jerky.
  Works on any object that has { value, vel }.
*/
function springStep(motion, target, dt, smoothTime) {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  const change = motion.value - target;
  const temp = (motion.vel + omega * change) * dt;

  motion.vel = (motion.vel - omega * temp) * e;
  motion.value = target + (change + temp) * e;
}

function refreshBuildTimelines() {
  buildTimelines.forEach((timeline) => {
    measureBuildTimeline(timeline);
  });

  updateBuildTimelines(true);
  updateBuiltWildJeep(true);
  layoutBuiltWildDust();
}

/* Several resize events in one frame only cause one re-measure */
function scheduleBuildRefresh() {
  if (buildRefreshPending) return;

  buildRefreshPending = true;

  requestAnimationFrame(() => {
    buildRefreshPending = false;
    refreshBuildTimelines();
  });
}


/* =========================================
   7. UPDATE FEATURED BUILDS
========================================= */

function updateBuildTimelines(force) {
  const now = performance.now();

  /* Only one update per frame, even if two schedulers call us */
  if (!force && now - buildLastRun < 3) return;

  buildLastRun = now;

  const viewportHeight = window.innerHeight;
  const reduced = buildReduceMotion.matches;

  let animating = false;

  buildTimelines.forEach((timeline) => {
    const state = buildState.get(timeline) || measureBuildTimeline(timeline);

    if (!state) return;

    /* READ first */
    const box = timeline.getBoundingClientRect();

    const target = reduced
      ? state.mMax
      : clampBuild(
          viewportHeight * BUILD_PATH.anchor - box.top,
          state.mMin,
          state.mMax
        );

    /* Spring toward the target */
    const dt = Math.min(0.05, state.last ? (now - state.last) / 1000 : 0.016);
    state.last = now;

    if (state.y === null || reduced) {
      state.y = target;
      state.vel = 0;
    } else {
      const motion = { value: state.y, vel: state.vel };

      springStep(motion, target, dt, BUILD_PATH.smoothTime);

      state.y = clampBuild(motion.value, state.mMin, state.mMax);
      state.vel = motion.vel;

      if (Math.abs(target - state.y) < 0.15 && Math.abs(state.vel) < 2) {
        state.y = target;
        state.vel = 0;
      } else {
        animating = true;
      }
    }

    /* WRITE: car + dotted trail, straight from the lookup tables */
    if (state.hasPath) {
      const pos = buildIndexAtY(state, state.y);
      const i = Math.min(state.steps - 1, Math.floor(pos));
      const t = pos - i;

      const x = state.xs[i] + (state.xs[i + 1] - state.xs[i]) * t;
      const y = state.ys[i] + (state.ys[i + 1] - state.ys[i]) * t;
      const angle = state.angs[i] + (state.angs[i + 1] - state.angs[i]) * t;
      const scale = state.scales[i] + (state.scales[i + 1] - state.scales[i]) * t;

      state.vehicle.style.transform =
        `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) ` +
        `translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) ` +
        `scale(${scale.toFixed(3)})`;

      /* Trail reveal: only touch the DOM when it actually moved */
      const offset = state.L - (pos / state.steps) * state.L;

      if (Math.abs(offset - state.lastOffset) > 0.1) {
        state.reveal.style.strokeDashoffset = offset.toFixed(2);
        state.lastOffset = offset;
      }
    }

    /* Reveal each image as the car reaches it (only if it changed) */
    state.rows.forEach((row) => {
      const p = clampBuild((state.y - row.imgTop) / (row.imgH * 0.7), 0, 1);
      const eased = p * p * (3 - 2 * p);
      const clip = Math.round((1 - eased) * 1000) / 10;

      if (clip === row.lastClip) return;

      row.lastClip = clip;
      row.wrap.style.clipPath = `inset(0 ${clip}% 0 0)`;
      row.image.style.transform = `scale(${(1.08 - eased * 0.08).toFixed(4)})`;
    });
  });

  /* Keep animating until the car has settled */
  if (animating && !buildLoopPending) {
    buildLoopPending = true;

    requestAnimationFrame(() => {
      buildLoopPending = false;
      updateBuildTimelines();
    });
  }
}

/* Re-measure when the layout changes (resize, fonts, images) */
if ("ResizeObserver" in window) {
  const buildResizeObserver = new ResizeObserver(scheduleBuildRefresh);

  buildTimelines.forEach((timeline) => buildResizeObserver.observe(timeline));
  const buildHeader = document.querySelector(".featured-builds__header");
  if (buildHeader) buildResizeObserver.observe(buildHeader);
}

/* The car's exit point depends on the screen width, so watch that too */
window.addEventListener("resize", scheduleBuildRefresh);
window.addEventListener("load", refreshBuildTimelines);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(refreshBuildTimelines);
}



/* =========================================
   BUILT FOR THE WILD — JEEP COMES IN FROM THE RIGHT
========================================= */

const builtWildSection = document.querySelector(".built-wild");
const builtWildJeep = document.querySelector(".built-wild__jeep");
const builtWildReduceMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
);

const BUILT_WILD = {
  maxOpacity: 0.65, // opacity once the jeep has fully arrived
  startOffset: 110, // % off to the right where the jeep waits
  overlap: 60,      // px of scroll BEFORE the car has fully left that the jeep starts coming in
  distance: 0.4,    // scroll distance the jeep takes to arrive (fraction of viewport height)
  smoothTime: 0.22  // seconds. Higher = softer, floatier arrival
};

const BUILT_WILD_DUST = {
  enabled: true,
  color: "200, 174, 138", // dust colour as "r, g, b"
  wheels: [0.22, 0.77],   // where the tyres touch the ground (fraction of the jeep image width, from the left)
  nose: 0.05,             // where the front bumper is (fraction of the image width, from the left)
  ground: 0.9,            // ground line (fraction of the jeep image height, from the top)
  tyreRate: 70,           // dust puffs per second from each tyre at full speed
  frontRate: 45,          // dust puffs per second from the front while the jeep brakes
  maxParticles: 160,      // safety limit, keeps it light
  debug: false            // true = shows dots where dust comes from (for lining it up)
};

const builtWildMotion = { value: null, vel: 0, last: 0 };
let builtWildLoopPending = false;
let builtWildLastRun = 0;
let builtWildLastStyle = "";

/*
  0 = jeep waiting off to the right, 1 = jeep in place.
  It starts the moment the car drives off the right side of the screen,
  so it looks like the same vehicle coming out the other side.
*/
function getBuiltWildTarget() {
  const timeline = buildTimelines[0];
  const state = timeline ? buildState.get(timeline) : null;

  if (state && state.hasPath) {
    const raw =
      window.innerHeight * BUILD_PATH.anchor -
      timeline.getBoundingClientRect().top;

    const start = state.mMax - BUILT_WILD.overlap;

    return clampBuild(
      (raw - start) / (window.innerHeight * BUILT_WILD.distance),
      0,
      1
    );
  }

  /* Fallback (e.g. mobile, where the car is hidden): follow the section itself */
  if (!builtWildSection) return 0;

  const rect = builtWildSection.getBoundingClientRect();
  const distance = window.innerHeight + rect.height;
  const progress = clampBuild((window.innerHeight - rect.top) / distance, 0, 1);

  return clampBuild(progress / 0.55, 0, 1);
}

function updateBuiltWildJeep(force) {
  if (!builtWildSection || !builtWildJeep) return;

  const now = performance.now();

  /* Only one update per frame, even if two schedulers call us */
  if (!force && now - builtWildLastRun < 3) return;

  builtWildLastRun = now;

  if (builtWildReduceMotion.matches) {
    // No motion: just show it in its final spot.
    builtWildJeep.style.transform = "translate3d(0, 0, 0)";
    builtWildJeep.style.opacity = BUILT_WILD.maxOpacity;
    return;
  }

  const target = getBuiltWildTarget();
  const motion = builtWildMotion;

  const dt = Math.min(0.05, motion.last ? (now - motion.last) / 1000 : 0.016);
  motion.last = now;

  let animating = false;

  if (motion.value === null) {
    motion.value = target;
    motion.vel = 0;
  } else {
    springStep(motion, target, dt, BUILT_WILD.smoothTime);

    motion.value = clampBuild(motion.value, 0, 1);

    if (Math.abs(target - motion.value) < 0.0005 && Math.abs(motion.vel) < 0.002) {
      motion.value = target;
      motion.vel = 0;
    } else {
      animating = true;
    }
  }

  /* Drives in fast, then rolls to a stop. Fades in as it appears. */
  const p = motion.value;
  const eased = 1 - Math.pow(1 - p, 3);
  const fade = clampBuild(p / 0.4, 0, 1);
  const fadeSmooth = fade * fade * (3 - 2 * fade);

  const movement = ((1 - eased) * BUILT_WILD.startOffset).toFixed(2);
  const opacity = (fadeSmooth * BUILT_WILD.maxOpacity).toFixed(3);

  /* Only touch the DOM when something actually changed */
  const style = `${movement}|${opacity}`;

  if (style !== builtWildLastStyle) {
    builtWildLastStyle = style;
    builtWildJeep.style.transform = `translate3d(${movement}%, 0, 0)`;
    builtWildJeep.style.opacity = opacity;
  }

  /* Dust follows how visible the jeep is */
  builtWildDust.fade = fadeSmooth;
  ensureBuiltWildDust();

  if (animating && !builtWildLoopPending) {
    builtWildLoopPending = true;

    requestAnimationFrame(() => {
      builtWildLoopPending = false;
      updateBuiltWildJeep();
    });
  }
}


/* =========================================
   BUILT FOR THE WILD — DUST
========================================= */

const builtWildDust = {
  canvas: null,
  ctx: null,
  img: null,
  sprite: null,
  particles: [],
  acc: [],
  fade: 0,
  speed: 0,
  last: 0,
  lastLeft: null
};

let builtWildDustPending = false;

/* One soft round puff. Every dust particle is this image, scaled and faded. */
function makeBuiltWildDustSprite() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;

  const g = c.getContext("2d");
  const rgb = BUILT_WILD_DUST.color;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);

  grad.addColorStop(0, `rgba(${rgb}, 0.9)`);
  grad.addColorStop(0.45, `rgba(${rgb}, 0.4)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);

  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);

  return c;
}

function setupBuiltWildDust() {
  const d = builtWildDust;

  if (
    !BUILT_WILD_DUST.enabled ||
    !builtWildSection ||
    !builtWildJeep ||
    builtWildReduceMotion.matches
  ) {
    return;
  }

  const img = builtWildJeep.querySelector("img");

  if (!img) return;

  /* The canvas is positioned inside the section, so the section must be a positioned parent */
  if (getComputedStyle(builtWildSection).position === "static") {
    builtWildSection.style.position = "relative";
  }

  const canvas = document.createElement("canvas");

  canvas.className = "built-wild__dust";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "absolute";
  canvas.style.left = "0";
  canvas.style.pointerEvents = "none";

  /* Same layer as the jeep, drawn just after it, so dust sits on top of it */
  const jeepZ = getComputedStyle(builtWildJeep).zIndex;

  if (jeepZ && jeepZ !== "auto") canvas.style.zIndex = jeepZ;

  builtWildJeep.insertAdjacentElement("afterend", canvas);

  d.canvas = canvas;
  d.ctx = canvas.getContext("2d");
  d.img = img;
  d.sprite = makeBuiltWildDustSprite();
  d.acc = new Array(BUILT_WILD_DUST.wheels.length + 1).fill(0);

  layoutBuiltWildDust();
}

/* The canvas covers a band around the jeep (not the whole section), so drawing stays cheap */
function layoutBuiltWildDust() {
  const d = builtWildDust;

  if (!d.canvas) return;

  const secRect = builtWildSection.getBoundingClientRect();
  const imgRect = d.img.getBoundingClientRect();

  if (!imgRect.height || !secRect.width) return;

  const top = imgRect.top - secRect.top - imgRect.height * 0.5;
  const height = imgRect.height * 1.9;
  const width = Math.round(secRect.width);
  const heightPx = Math.round(height);

  d.canvas.style.top = `${top.toFixed(1)}px`;
  d.canvas.style.width = `${width}px`;
  d.canvas.style.height = `${heightPx}px`;

  if (d.canvas.width !== width) d.canvas.width = width;
  if (d.canvas.height !== heightPx) d.canvas.height = heightPx;
}

function ensureBuiltWildDust() {
  if (builtWildDustPending || !builtWildDust.canvas) return;

  builtWildDustPending = true;
  requestAnimationFrame(tickBuiltWildDust);
}

function emitBuiltWildDust(kind, x, y, dir, speedAbs, h) {
  const d = builtWildDust;

  if (d.particles.length >= BUILT_WILD_DUST.maxParticles) return;

  const r = Math.random;

  if (kind === "tyre") {
    /* Kicked up by the tyre, drifts back and up as the jeep drives away from it */
    d.particles.push({
      x: x + (r() - 0.5) * h * 0.08,
      y: y + (r() - 0.5) * h * 0.04,
      vx: -dir * (speedAbs * 0.05 + r() * h * 0.25),
      vy: -(h * 0.08 + r() * h * 0.22),
      s0: h * (0.07 + r() * 0.06),
      s1: h * (0.22 + r() * 0.2),
      life: 0.8 + r() * 0.9,
      a: 0.28 + r() * 0.22,
      age: 0
    });
  } else {
    /* Braking cloud: rolls forward past the front of the jeep */
    d.particles.push({
      x: x + (r() - 0.5) * h * 0.1,
      y: y + (r() - 0.5) * h * 0.06,
      vx: dir * (speedAbs * 0.18 + r() * h * 0.35),
      vy: -(h * 0.03 + r() * h * 0.12),
      s0: h * (0.1 + r() * 0.08),
      s1: h * (0.3 + r() * 0.24),
      life: 1.0 + r() * 1.0,
      a: 0.22 + r() * 0.2,
      age: 0
    });
  }
}

function tickBuiltWildDust(now) {
  builtWildDustPending = false;

  const d = builtWildDust;
  const cfg = BUILT_WILD_DUST;

  if (!d.canvas || !d.ctx) return;

  const dt = Math.min(0.05, d.last ? (now - d.last) / 1000 : 0);
  d.last = now;

  /* First frame of a run: just remember the time, then carry on next frame */
  if (dt <= 0) {
    ensureBuiltWildDust();
    return;
  }

  /* READ */
  const imgRect = d.img.getBoundingClientRect();
  const canvasRect = d.canvas.getBoundingClientRect();
  const w = imgRect.width;
  const h = imgRect.height;

  if (!w || !h) {
    d.last = 0;
    return;
  }

  /* How fast (and which way) the jeep is moving, smoothed */
  const rawSpeed = d.lastLeft === null ? 0 : (imgRect.left - d.lastLeft) / dt;

  d.lastLeft = imgRect.left;
  d.speed += (rawSpeed - d.speed) * Math.min(1, dt * 12);

  const speedAbs = Math.abs(d.speed);
  const dir = d.speed < 0 ? -1 : 1;
  const norm = clampBuild(speedAbs / (w * 1.2), 0, 1);

  const visible =
    canvasRect.bottom > 0 && canvasRect.top < window.innerHeight;

  /* EMIT */
  if (visible && d.fade > 0.05 && norm > 0.03) {
    const groundY = imgRect.top + h * cfg.ground - canvasRect.top;

    cfg.wheels.forEach((frac, i) => {
      d.acc[i] += cfg.tyreRate * Math.pow(norm, 0.7) * dt;

      const x = imgRect.left + frac * w - canvasRect.left;

      while (d.acc[i] >= 1) {
        d.acc[i] -= 1;
        emitBuiltWildDust("tyre", x, groundY, dir, speedAbs, h);
      }
    });

    /* Front cloud: only while the jeep is arriving and slowing down */
    const braking =
      builtWildMotion.vel > 0.002
        ? clampBuild((builtWildMotion.value - 0.45) / 0.5, 0, 1)
        : 0;

    const fi = cfg.wheels.length;

    d.acc[fi] += cfg.frontRate * braking * Math.pow(norm, 0.4) * dt;

    const noseX = imgRect.left + cfg.nose * w - canvasRect.left;

    while (d.acc[fi] >= 1) {
      d.acc[fi] -= 1;
      emitBuiltWildDust("front", noseX, groundY, dir, speedAbs, h);
    }
  }

  /* SIMULATE (dust slows down quickly, like real dust) */
  const drag = Math.pow(0.25, dt);
  const list = d.particles;

  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];

    p.age += dt;

    if (p.age >= p.life) {
      list[i] = list[list.length - 1];
      list.pop();
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= drag;
    p.vy *= drag;
  }

  /* DRAW */
  const ctx = d.ctx;

  ctx.clearRect(0, 0, d.canvas.width, d.canvas.height);

  if (visible) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const t = p.age / p.life;
      const grow = 1 - (1 - t) * (1 - t);
      const size = p.s0 + (p.s1 - p.s0) * grow;
      const alpha =
        p.a * Math.pow(1 - t, 1.4) * Math.min(1, p.age / 0.06) * d.fade;

      ctx.globalAlpha = alpha;
      ctx.drawImage(d.sprite, p.x - size / 2, p.y - size / 2, size, size);
    }

    ctx.globalAlpha = 1;

    /* Debug dots: red = tyres, green = front, blue = ground line */
    if (cfg.debug) {
      const gy = imgRect.top + h * cfg.ground - canvasRect.top;

      cfg.wheels.forEach((frac) => {
        ctx.fillStyle = "red";
        ctx.fillRect(imgRect.left + frac * w - canvasRect.left - 4, gy - 4, 8, 8);
      });

      ctx.fillStyle = "lime";
      ctx.fillRect(imgRect.left + cfg.nose * w - canvasRect.left - 4, gy - 4, 8, 8);

      ctx.fillStyle = "rgba(80, 160, 255, 0.6)";
      ctx.fillRect(0, gy, d.canvas.width, 1);
    }
  }

  /* Keep going while there is dust or movement, then stop completely */
  const active =
    list.length > 0 || speedAbs > 4 || cfg.debug || builtWildLoopPending;

  if (active) {
    ensureBuiltWildDust();
  } else {
    d.last = 0;
    d.lastLeft = null;
    d.speed = 0;
    d.acc.fill(0);
  }
}

setupBuiltWildDust();



/* =========================================
   8. ANIMATION FRAME SCHEDULER
========================================= */

let animationFramePending = false;

function requestAllScrollAnimations() {
  if (animationFramePending) return;

  animationFramePending = true;

  requestAnimationFrame(() => {
    updateSiteHeader();
    updateTyreTracks();
    updateBuildTimelines();
    updateBuiltWildJeep();
    updateTyreTrack();

    animationFramePending = false;
  });
}


/* =========================================
   9. EVENT LISTENERS
========================================= */

window.addEventListener(
  "scroll",
  requestAllScrollAnimations,
  { passive: true }
);

window.addEventListener(
  "resize",
  requestAllScrollAnimations
);


/* =========================================
   10. INITIALISE
========================================= */

requestAllScrollAnimations();




/* BUILT FOR THE WILD — HOVER VIDEOS */

document.querySelectorAll(".built-wild__item").forEach((item) => {
  const video = item.querySelector(".built-wild__video");

  if (!video) return;

  item.addEventListener("mouseenter", () => {
    video.play().catch(() => {});
  });

  item.addEventListener("mouseleave", () => {
    video.pause();
    video.currentTime = 0;
  });
});





/* =========================================
   11. OUR HERITAGE — HORIZONTAL SCROLL
========================================= */

(() => {
  const section = document.querySelector(".heritage-scroll");
  const stage = document.querySelector(".heritage-scroll__stage");
  const viewport = document.querySelector(".heritage-scroll__viewport");
  const track = document.querySelector(".heritage-scroll__track");

  if (!section || !stage || !viewport || !track) return;

  const mobileQuery = window.matchMedia("(max-width: 767px)");
  const reducedMotionQuery = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  let maxScroll = 0;
  let framePending = false;

  function measureHeritageSlider() {
    if (mobileQuery.matches || reducedMotionQuery.matches) {
      section.style.height = "auto";
      track.style.transform = "";
      maxScroll = 0;
      return;
    }

    track.style.transform = "translate3d(0, 0, 0)";

    maxScroll = Math.max(
      0,
      track.scrollWidth - viewport.clientWidth
    );

    section.style.height =
      `${stage.offsetHeight + maxScroll}px`;

    updateHeritageSlider();
  }

  function updateHeritageSlider() {
    if (mobileQuery.matches || reducedMotionQuery.matches) return;

    const sectionTop = section.getBoundingClientRect().top;
    const progress = maxScroll > 0
      ? Math.max(0, Math.min(1, -sectionTop / maxScroll))
      : 0;

    track.style.transform =
      `translate3d(${-progress * maxScroll}px, 0, 0)`;
  }

  function requestHeritageUpdate() {
    if (framePending) return;

    framePending = true;

    requestAnimationFrame(() => {
      updateHeritageSlider();
      framePending = false;
    });
  }

  window.addEventListener("scroll", requestHeritageUpdate, {
    passive: true
  });

  window.addEventListener("resize", measureHeritageSlider);

  mobileQuery.addEventListener("change", measureHeritageSlider);
  reducedMotionQuery.addEventListener("change", measureHeritageSlider);

  window.addEventListener("load", measureHeritageSlider);

  if ("ResizeObserver" in window) {
    const heritageResizeObserver = new ResizeObserver(
      measureHeritageSlider
    );

    heritageResizeObserver.observe(stage);
    heritageResizeObserver.observe(track);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureHeritageSlider);
  }

  measureHeritageSlider();
})();





// BUILT INQUIRY — SCROLL-DRIVEN DIAGONAL TYRE TRACK

const inquirySection = document.querySelector(".build-inquiry");
const tyreTrack = document.querySelector(".build-inquiry__tyre-track");

function updateTyreTrack() {
  if (!inquirySection || !tyreTrack) return;

  const rect = inquirySection.getBoundingClientRect();
  const viewportHeight = window.innerHeight;

  // Remain hidden until the section enters the viewport.
  const progress = Math.max(
    0,
    Math.min(
      1,
      (viewportHeight - rect.top) / (viewportHeight * 0.8)
    )
  );

  // Reveal diagonally from top to bottom.
  if (progress <= 0) {
    tyreTrack.style.clipPath =
      "polygon(0 0, 100% 0, 100% 0, 0 0)";
  } else if (progress >= 1) {
    tyreTrack.style.clipPath = "inset(0)";
  } else {
    const rightEdge = progress * 100;
    const leftEdge = Math.max(0, rightEdge - 15);

    tyreTrack.style.clipPath =
      `polygon(0 0, 100% 0, 100% ${rightEdge}%, 0 ${leftEdge}%)`;
  }
}





// SITE FOOTER ANIMATION
(() => {
  const footer = document.getElementById('site-footer');
  const track = footer?.querySelector('.site-footer__jeep-track');
  const jeep = footer?.querySelector('.site-footer__jeep');
  const dust = footer?.querySelector('.site-footer__dust');

  if (!track || !jeep || !dust) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let timer = null;

  function puff(x, y, opts = {}) {
    const p = document.createElement('span');
    p.className = 'dust-puff';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--size', `${opts.size}px`);
    p.style.setProperty('--dx', `${opts.dx}px`);
    p.style.setProperty('--dy', `${opts.dy}px`);
    p.style.setProperty('--grow', opts.grow);
    p.style.setProperty('--life', `${opts.life}s`);
    p.addEventListener('animationend', () => p.remove());
    dust.appendChild(p);
  }

  const rand = (min, max) => min + Math.random() * (max - min);

  function emit() {
    const t = track.getBoundingClientRect();
    const j = jeep.getBoundingClientRect();

    // Skip while the jeep is off-screen
    if (j.right < t.left || j.left > t.right) return;

    const groundY = j.bottom - t.top - j.height * 0.06;

    // Tune these two to match the wheel positions in your image
    const rearX  = j.left - t.left + j.width * 0.80;  // rear wheel (jeep faces left)
    const frontX = j.left - t.left + j.width * 0.22;  // front wheel

    // Big trailing dust behind the rear wheel
    puff(rearX + rand(0, 14), groundY + rand(-4, 4), {
      size: rand(26, 44),
      dx: rand(70, 130),   // drifts backwards (to the right)
      dy: rand(-40, -14),
      grow: rand(2.4, 3.4),
      life: rand(1.2, 1.9),
    });

    // Smaller kick-up from the front wheel
    if (Math.random() > 0.45) {
      puff(frontX + rand(-6, 6), groundY + rand(-4, 4), {
        size: rand(14, 24),
        dx: rand(30, 70),
        dy: rand(-30, -10),
        grow: rand(1.8, 2.6),
        life: rand(0.9, 1.4),
      });
    }
  }

  function start() {
    if (!timer) timer = setInterval(emit, 80);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  // Only run while the footer is on screen
  new IntersectionObserver(([entry]) => {
    entry.isIntersecting ? start() : stop();
  }).observe(footer);

  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : start();
  });
})();