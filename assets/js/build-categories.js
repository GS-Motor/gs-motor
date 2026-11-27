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
