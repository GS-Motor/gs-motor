/* =====================================================================
   GS MOTORS — ABOUT US PAGE
   Vanilla JS only. Three jobs:
   1. Reveal elements as they enter the viewport.
   2. Float / overlap the images with eased, scroll-driven movement
      (the layered "drifting" feel of the Bugatti Tourbillon page).
   3. Smooth-scroll the in-page buttons.

   Markup contract
     data-reveal                      fade + rise when visible
     .au-clip                         image mask reveal when visible
     data-float-root                  the stage that is measured
     data-float="0.18"                vertical drift strength (+ = moves up
                                      as you scroll, - = lags behind)
     data-x="30"                      horizontal drift in px
     data-rotate="2"                  rotation in degrees across the pass
     data-scale="0.04"                scale change across the pass
   ===================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- 1. Hero entrance + reveals ---------- */

var hero = document.querySelector(".au-hero");

if (hero) {
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      hero.classList.add("is-ready");
    });
  });
}

var revealTargets = document.querySelectorAll(
  "[data-reveal], .au-clip, .au-value"
);

console.log("Reveal elements found:", revealTargets.length);

if (reduceMotion || !("IntersectionObserver" in window)) {

  revealTargets.forEach(function (el) {
    el.classList.add("is-in");
  });

} else {

  var revealObserver = new IntersectionObserver(function (entries) {

    entries.forEach(function (entry) {

      if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      }

    });

  }, {
    threshold: 0,
    rootMargin: "0px 0px 0px 0px"
  });

  revealTargets.forEach(function (el) {
    revealObserver.observe(el);
  });

}

  /* ---------- 2. Floating / overlapping image movement ---------- */

  var items = [];
  var running = false;
  var vh = window.innerHeight;

  function collect() {
    items = Array.prototype.map.call(document.querySelectorAll("[data-float]"), function (el) {
      var root = el.closest("[data-float-root]") || el.parentElement;
      return {
        el: el,
        root: root,
        speed: parseFloat(el.getAttribute("data-float")) || 0,
        x: parseFloat(el.getAttribute("data-x")) || 0,
        rot: parseFloat(el.getAttribute("data-rotate")) || 0,
        scale: parseFloat(el.getAttribute("data-scale")) || 0,
        cur: { y: 0, x: 0, r: 0, s: 0 },
        tgt: { y: 0, x: 0, r: 0, s: 0 },
        visible: false
      };
    });
  }

  // Only animate stages that are near the viewport.
  var vis = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          items.forEach(function (it) { if (it.root === e.target) it.visible = e.isIntersecting; });
        });
        kick();
      }, { rootMargin: "30% 0px 30% 0px" })
    : null;

  function observeRoots() {
    if (!vis) { items.forEach(function (it) { it.visible = true; }); return; }
    var seen = [];
    items.forEach(function (it) {
      if (seen.indexOf(it.root) === -1) { seen.push(it.root); vis.observe(it.root); }
    });
  }

  function computeTargets() {
    // Softer movement on small screens so nothing leaves its column.
    var k = window.innerWidth < 768 ? 0.45 : 1;
    items.forEach(function (it) {
      if (!it.visible) return;
      var r = it.root.getBoundingClientRect();
      // -1 when the stage is just entering from below, +1 when it has left above
      var p = clamp((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1.2, 1.2);
      it.tgt.y = -p * it.speed * 260 * k;
      it.tgt.x = p * it.x * k;
      it.tgt.r = p * it.rot * k;
      it.tgt.s = -Math.abs(p) * it.scale;
    });
  }

  function frame() {
    computeTargets();
    var moving = false;
    items.forEach(function (it) {
      if (!it.visible) return;
      var ease = 0.075; // lower = floatier, heavier drift
      ["y", "x", "r", "s"].forEach(function (k) {
        var d = it.tgt[k] - it.cur[k];
        if (Math.abs(d) > 0.01) { it.cur[k] += d * ease; moving = true; }
      });
      it.el.style.transform =
        "translate3d(" + it.cur.x.toFixed(2) + "px," + it.cur.y.toFixed(2) + "px,0)" +
        " rotate(" + it.cur.r.toFixed(3) + "deg)" +
        " scale(" + (1 + it.cur.s).toFixed(4) + ")";
    });
    if (moving) {
      requestAnimationFrame(frame);
    } else {
      running = false;
    }
  }

  function kick() {
    if (reduceMotion || running) return;
    running = true;
    requestAnimationFrame(frame);
  }

  if (!reduceMotion) {
    collect();
    observeRoots();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", function () { vh = window.innerHeight; kick(); });
    window.addEventListener("load", kick);
    kick();
  }

  /* ---------- 3. Smooth scroll for in-page buttons ---------- */

  document.querySelectorAll("[data-scroll]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href");
      if (!id || id.charAt(0) !== "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  });
})();
