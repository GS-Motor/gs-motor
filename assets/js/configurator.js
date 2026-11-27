/* =========================================
   GS MOTORS — WILLYS CONFIGURATOR
   Layered WebP preview. Touches only #configurator.
   Save as assets/js/configurator.js
========================================= */

(() => {
  "use strict";

  /* ---------- SETTINGS ---------- */

  const CONFIG = {
    path: "assets/images/configurator/",   // d/ = desktop set, m/ = phone set
    ext: ".webp",
    parallelDesktop: 6,
    parallelMobile: 4,
    contactUrl: "contact.html"
  };

  /*
    Option groups. Order = stacking order (later groups sit on top).
    mode : "one"  = pick exactly one,  "many" = any combination
    body : true   = this group chooses the BASE image (body-<top>-<doors>.webp)
    file : transparent layer shown when the option is selected (no file = nothing drawn)
    by   : ["top"] = the layer needs one version per choice in those body groups,
           e.g. tyres-offroad-open.webp / tyres-offroad-soft.webp  (["top","doors"] = 4 versions)
  */
  const GROUPS = [
    { id: "top", label: "Soft top", mode: "one", body: true, default: ["open"],
      options: [
        { id: "open", label: "No top" },
        { id: "soft", label: "Soft top" }
      ] },

    { id: "doors", label: "Doors", mode: "one", body: true, default: ["none"],
      options: [
        { id: "none", label: "No doors" },
        { id: "doors", label: "With doors" }
      ] },

    { id: "tyres", label: "Tyres", mode: "one", default: ["stock"],
      options: [
        { id: "stock", label: "Stock slim" },
        { id: "broad", label: "Broad", file: "tyres-broad" },
        { id: "offroad", label: "Off-road", file: "tyres-offroad", by: ["top"] }
      ] },

    { id: "lights", label: "Extra lights", mode: "many", default: [],
      options: [
        { id: "grille", label: "Grille pair", file: "lights-grille" },
        { id: "side", label: "Windshield sides", file: "lights-windshield" },
        { id: "bar", label: "Windshield top bar", file: "lights-bar" }
      ] },

    { id: "extras", label: "Extras", mode: "many", default: [],
      options: [
        { id: "shovel", label: "Shovel & hoe", file: "extra-shovel-hoe" },
        { id: "can", label: "Gas can", file: "extra-gascan" },
        { id: "snorkel", label: "Snorkel", file: "extra-snorkel" }
      ] }
  ];

  // "stock" = back to defaults. Other presets only change the groups they list.
  const PRESETS = {
    stock: null,
    loaded: {
      tyres: ["offroad"],
      lights: ["grille", "side", "bar"],
      extras: ["shovel", "can", "snorkel"]
    }
  };

  /* ---------- ELEMENTS ---------- */

  const root = document.getElementById("configurator");
  const stage = document.getElementById("cfg-stage");
  const panel = document.getElementById("cfg-panel");

  if (!root || !stage || !panel) return;

  const bodiesEl = stage.querySelector(".cfg__bodies");
  const layersEl = stage.querySelector(".cfg__layers");
  const loader = stage.querySelector(".cfg__loader");
  const summaryEl = root.querySelector("#cfg-summary");
  const sendEl = root.querySelector("#cfg-send");

  /* ---------- NETWORK / DEVICE ---------- */

  const conn = navigator.connection || {};
  const SMALL =
    window.matchMedia("(max-width: 900px)").matches ||
    conn.saveData === true ||
    /2g|3g/.test(conn.effectiveType || "");
  const LAZY = conn.saveData === true || /2g/.test(conn.effectiveType || "");   // load only what is chosen
  const DIR = CONFIG.path + (SMALL ? "m/" : "d/");

  /* ---------- STATE ---------- */

  const BODY_GROUPS = GROUPS.filter((g) => g.body);
  const GROUP = {};
  GROUPS.forEach((g) => (GROUP[g.id] = g));

  const state = {};
  const setDefaults = () => GROUPS.forEach((g) => (state[g.id] = g.default.slice()));
  setDefaults();

  const keyFrom = (pick) => BODY_GROUPS.map(pick).join("-");
  const bodyKey = () => keyFrom((g) => state[g.id][0]);

  const bodyKeys = () =>
    BODY_GROUPS
      .reduce((acc, g) => acc.flatMap((a) => g.options.map((o) => a.concat(o.id))), [[]])
      .map((a) => a.join("-"));

  const fileName = (o, key) => {
    if (!o.by) return o.file;
    const parts = key.split("-");
    return o.file + "-" + o.by.map((id) => parts[BODY_GROUPS.findIndex((g) => g.id === id)]).join("-");
  };

  function layerNames(key) {
    const out = [];
    GROUPS.forEach((g) => {
      if (g.body) return;
      g.options.forEach((o) => {
        if (o.file && state[g.id].includes(o.id)) out.push(fileName(o, key));
      });
    });
    return out;
  }

  // Stacking order of every layer file (by group position)
  const Z = {};
  GROUPS.forEach((g, gi) => {
    if (g.body) return;
    g.options.forEach((o) => {
      if (!o.file) return;
      (o.by ? bodyKeys() : [""]).forEach((k) => (Z[fileName(o, k)] = gi + 1));
    });
  });

  // File an option would need if it were chosen now (used to warm the cache on hover)
  function nameFor(g, o) {
    if (g.body) return "body-" + keyFrom((x) => (x === g ? o.id : state[x.id][0]));
    return o.file ? fileName(o, bodyKey()) : null;
  }

  // Download order: current body, other bodies, shared layers, per-body layers
  function allFiles() {
    const names = ["body-" + bodyKey()];
    bodyKeys().forEach((k) => names.push("body-" + k));
    GROUPS.forEach((g) => g.options.forEach((o) => { if (o.file && !o.by) names.push(o.file); }));
    GROUPS.forEach((g) => g.options.forEach((o) => {
      if (o.file && o.by) bodyKeys().forEach((k) => names.push(fileName(o, k)));
    }));
    return names.filter((n, i) => names.indexOf(n) === i);
  }

  /* ---------- LOADING ---------- */

  const cache = new Map();
  let ratioSet = false;

  function load(name) {
    if (cache.has(name)) return cache.get(name);

    const p = new Promise((resolve) => {
      const img = new Image();
      img.className = "cfg__img";
      img.alt = "";
      img.decoding = "async";
      img.draggable = false;
      img.dataset.name = name;

      img.onload = () => {
        if (!ratioSet && img.naturalWidth) {
          ratioSet = true;
          stage.style.setProperty("--cfg-ratio", (img.naturalWidth / img.naturalHeight).toFixed(4));
        }
        const done = () => resolve(img);
        // decode now so showing it later never stalls the page
        if (img.decode) img.decode().then(done, done);
        else done();
      };

      img.onerror = () => {
        console.warn("Configurator: image not found -> " + img.src);
        resolve(null);   // a missing image never breaks the page
      };

      img.src = DIR + name + CONFIG.ext;
    });

    cache.set(name, p);
    return p;
  }

  /* ---------- LOADER TEXT ---------- */

  let loaded = 0;
  let total = 0;
  let preloading = false;
  let pending = 0;
  let slow = false;
  let slowTimer = 0;

  function paintLoader() {
    let text = "";

    if (slow && pending > 0) text = "LOADING…";
    else if (preloading && total) text = "LOADING " + Math.round((loaded / total) * 100) + "%";

    if (text) loader.textContent = text;
    loader.classList.toggle("is-done", !text);
  }

  // Shows "LOADING…" only if a choice takes longer than a moment
  function track(promise) {
    pending++;
    if (!slowTimer) {
      slowTimer = setTimeout(() => { slow = true; paintLoader(); }, 250);
    }
    const finish = () => {
      pending--;
      if (!pending) { clearTimeout(slowTimer); slowTimer = 0; slow = false; }
      paintLoader();
    };
    promise.then(finish, finish);
  }

  /* ---------- RENDER ---------- */

  let renderToken = 0;
  let current = null;
  let bodyZ = 1;
  let bodyToken = 0;

  function render() {
    const token = ++renderToken;
    const key = bodyKey();
    const bodyName = "body-" + key;
    const layers = layerNames(key);

    const job = Promise.all([bodyName].concat(layers).map(load));
    track(job);

    // Apply only when everything needed is ready, and only for the latest choice
    job.then((imgs) => {
      if (token === renderToken) apply(imgs, layers);
    });
  }

  function apply(imgs, layers) {
    const body = imgs[0];

    // New body fades in ON TOP of the old one (no dip), old ones hide afterwards
    if (body && body !== current) {
      body.style.zIndex = ++bodyZ;
      if (!body.parentNode) bodiesEl.appendChild(body);
      void body.offsetWidth;
      body.classList.add("is-on");
      current = body;

      const t = ++bodyToken;
      setTimeout(() => {
        if (t !== bodyToken) return;
        Array.from(bodiesEl.children).forEach((el) => {
          if (el !== current) el.classList.remove("is-on");
        });
      }, 420);
    }

    imgs.slice(1).forEach((img, i) => {
      if (img && !img.parentNode) {
        img.style.zIndex = Z[layers[i]] || 1;
        layersEl.appendChild(img);
      }
    });

    void layersEl.offsetWidth;   // lets freshly added layers fade in

    const on = new Set(layers);
    Array.from(layersEl.children).forEach((el) => {
      el.classList.toggle("is-on", on.has(el.dataset.name));
    });
  }

  /* ---------- OPTION BUTTONS ---------- */

  const buttons = [];

  GROUPS.forEach((g) => {
    const wrap = document.createElement("div");
    wrap.className = "cfg__group";

    const title = document.createElement("h3");
    title.className = "cfg__group-title";
    title.id = "cfg-g-" + g.id;
    title.textContent = g.label;

    const row = document.createElement("div");
    row.className = "cfg__options";
    row.setAttribute("role", "group");
    row.setAttribute("aria-labelledby", title.id);

    g.options.forEach((o) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cfg__opt";
      b.textContent = o.label;
      b.dataset.group = g.id;
      b.dataset.opt = o.id;
      row.appendChild(b);
      buttons.push(b);
    });

    wrap.append(title, row);
    panel.appendChild(wrap);
  });

  function syncUI() {
    const chosen = [];

    buttons.forEach((b) => {
      const on = state[b.dataset.group].includes(b.dataset.opt);
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    GROUPS.forEach((g) => {
      g.options.forEach((o) => { if (state[g.id].includes(o.id)) chosen.push(o.label); });
    });

    const text = chosen.join(", ");
    if (summaryEl) summaryEl.textContent = text;

    if (sendEl) {
      const message = "Classic Willys build: " + text + ".";
      sendEl.href =
        CONFIG.contactUrl + "?service=custom-build&message=" + encodeURIComponent(message);
    }
  }

  function select(groupId, optionId) {
    const g = GROUP[groupId];
    if (!g) return;

    if (g.mode === "one") {
      state[g.id] = [optionId];
    } else {
      const list = state[g.id];
      const at = list.indexOf(optionId);
      if (at < 0) list.push(optionId);
      else list.splice(at, 1);
    }

    syncUI();
    render();
  }

  panel.addEventListener("click", (e) => {
    const b = e.target.closest(".cfg__opt");
    if (b) select(b.dataset.group, b.dataset.opt);
  });

  // Hover / focus starts downloading the image that option needs
  function warm(e) {
    const b = e.target.closest && e.target.closest(".cfg__opt");
    if (!b) return;
    const g = GROUP[b.dataset.group];
    const o = g && g.options.find((x) => x.id === b.dataset.opt);
    const name = o && nameFor(g, o);
    if (name) load(name);
  }

  panel.addEventListener("pointerover", warm);
  panel.addEventListener("focusin", warm);

  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = PRESETS[btn.dataset.preset];
      if (preset === null) setDefaults();
      else if (preset) Object.keys(preset).forEach((k) => (state[k] = preset[k].slice()));
      syncUI();
      render();
    });
  });

  /* ---------- PRELOAD (everything, before the visitor needs it) ---------- */

  function preload() {
    if (LAZY) return;   // data saver / 2G: download only what is chosen

    const names = allFiles();
    total = names.length;
    preloading = true;
    paintLoader();

    let next = 0;
    const worker = async () => {
      while (next < names.length) {
        await load(names[next++]);
        loaded++;
        paintLoader();
      }
    };

    const count = SMALL ? CONFIG.parallelMobile : CONFIG.parallelDesktop;
    Promise.all(Array.from({ length: count }, worker)).then(() => {
      preloading = false;
      paintLoader();
    });
  }

  /* ---------- START ---------- */

  syncUI();
  render();

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          io.disconnect();
          preload();
        }
      },
      { rootMargin: "3000px 0px" }
    );
    io.observe(root);
  } else {
    preload();
  }
})();
