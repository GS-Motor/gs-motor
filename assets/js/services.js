
/* =========================================
   GS MOTORS — SERVICES PAGE JAVASCRIPT
========================================= */

(() => {
  const overviewLinks = document.querySelectorAll(
    '.overview-item[href^="#"]'
  );

  if (!overviewLinks.length) return;

  overviewLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");
      const target = document.querySelector(targetId);

      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches ? "auto" : "smooth",
        block: "start"
      });

      history.replaceState(null, "", targetId);
    });
  });
})();



/* Sticky service panels: store each panel's real height for the CSS */
(() => {
  const panels = Array.from(document.querySelectorAll(".service-panel"));
  if (!panels.length) return;

  let raf = 0;

  function measure() {
    let changed = false;

    panels.forEach((panel) => {
      const stage = panel.closest(".service-stage");
      if (!stage) return;

      const h = Math.ceil(panel.getBoundingClientRect().height);

      if (stage.dataset.panelH !== String(h)) {
        stage.dataset.panelH = String(h);
        stage.style.setProperty("--panel-h", h + "px");
        changed = true;
      }
    });

    if (changed && window.ScrollTrigger) ScrollTrigger.refresh();
  }

  function schedule() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(measure);
  }

  measure();
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(schedule);
    panels.forEach((panel) => ro.observe(panel));
  }
})();