// akariwall: an endless, slowly drifting wall of photos on a hand-made grid.
// Plain JavaScript, no libraries, works straight from a folder (file://).
//
// The layout (js/layouts.js) is a fixed set of photo slots. Photos are matched to
// slots by shape. The wall is two copies of the layout stacked on top of each other;
// when one scrolls out of sight it jumps to the other end with a fresh set of photos.

(() => {
  const config = Object.assign(
    {
      title: "akariwall",
      tagline: "",
      about: "",
      logo: "",
      showBrand: false,
      theme: "night",
      background: "",
      captions: "always",
      speed: 1,
      shuffle: true,
      kiosk: false,
      kioskReloadHours: 6,
    },
    window.AKARI_CONFIG
  );

  const params = new URLSearchParams(window.location.search);
  const isKiosk = config.kiosk || params.has("kiosk");

  // Reasonable defaults (from the original wall)
  const IDLE_SPEED = 0.5; // pixels per frame at 60fps
  const POSITION_BUFFER = 30; // photos slide in from this many pixels lower
  const LINE_HEIGHT = 40;
  const PAGE_HEIGHT = 800;

  const wall = document.getElementById("wall");
  const toast = document.getElementById("toast");
  const body = document.body;
  const mobileQuery = window.matchMedia("(max-width: 768px)");
  const canHover = window.matchMedia("(hover: hover)").matches;

  let photos = (window.AKARI_PHOTOS || []).slice(); // list of image URLs
  let sizes = []; // [{ url, ratio }] where ratio = height / width
  let pool = []; // photos not used yet in this round
  let tiles = []; // [top, bottom], each { el, slots }
  let tileHeight = 0;
  let scroll = 0; // how far the wall has scrolled, from 0 to tileHeight
  let speed = 0; // extra speed from the mouse wheel
  let hovering = false;
  let aboutOpen = false;
  let lastTime = 0;
  let lastFrameAt = performance.now();
  let observer;

  // ---------- small helpers ----------

  function shuffled(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function safeUrl(url) {
    if (url.startsWith("blob:") || url.startsWith("data:")) return url;
    return encodeURI(url).replace(/#/g, "%23");
  }

  // ---------- captions ----------

  // text for each photo: from captions.js, plus captions.txt when you choose a folder
  let captions = Object.assign({}, window.AKARI_CAPTIONS);
  const fileNames = new Map(); // object URL -> original file name

  function fileName(url) {
    if (fileNames.has(url)) return fileNames.get(url);
    try {
      return decodeURIComponent(url.split("/").pop().split("?")[0]);
    } catch (e) {
      return url;
    }
  }

  function captionFor(url) {
    return captions[url] || captions[fileName(url)] || "";
  }

  // one photo per line:  file name | caption   (lines starting with # are ignored)
  function parseCaptions(text) {
    const found = {};
    text.split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) return;
      const split = line.includes("|") ? line.indexOf("|") : line.indexOf(":");
      if (split > 0) found[line.slice(0, split).trim()] = line.slice(split + 1).trim();
    });
    return found;
  }

  function showToast(message, ms = 4000) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), ms);
  }

  // Easing function for acceleration until halfway, then deceleration
  function easing(progress) {
    return progress < 0.5
      ? 4 * progress * progress * progress
      : (progress - 1) * (2 * progress - 2) * (2 * progress - 2) + 1;
  }

  // ---------- loading photo shapes ----------

  function measure(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ url, ratio: img.naturalHeight / img.naturalWidth });
      img.onerror = () => resolve(null); // skip files that fail to load
      img.src = safeUrl(url);
    });
  }

  // Measure a few photos at a time so a big folder doesn't freeze the page.
  async function loadSizes(list) {
    const results = [];
    let next = 0;
    async function worker() {
      while (next < list.length) {
        const index = next++;
        results[index] = await measure(list[index]);
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    sizes = results.filter(Boolean);
  }

  // Take the photo whose shape is closest to the slot, so little gets cropped.
  function takePhoto(slotRatio) {
    if (pool.length === 0) pool = config.shuffle ? shuffled(sizes) : sizes.slice();

    let best = 0;
    let bestScore = Infinity;
    pool.forEach((photo, index) => {
      const score = Math.abs(Math.log(photo.ratio / slotRatio));
      if (score < bestScore) {
        bestScore = score;
        best = index;
      }
    });
    return pool.splice(best, 1)[0].url;
  }

  // ---------- the wall: boxes and photo slots ----------

  class Slot {
    constructor([colStart, colSpan, rowStart, rowSpan, zIndex], rowRatio) {
      this.ratio = (rowSpan * rowRatio) / colSpan; // the height / width this slot wants
      this.buffer = POSITION_BUFFER;
      this.shownBuffer = null;

      this.el = document.createElement("figure");
      this.el.className = "lantern";
      this.el.style.gridArea = `${rowStart} / ${colStart} / span ${rowSpan} / span ${colSpan}`;
      this.el.style.zIndex = zIndex;
      this.el.style.setProperty("--flicker", `${(5 + Math.random() * 5).toFixed(1)}s`);
      this.el.style.setProperty("--delay", `${(Math.random() * 2.5).toFixed(2)}s`);

      const paper = document.createElement("div");
      paper.className = "paper";
      this.img = document.createElement("img");
      this.img.alt = "";
      this.img.decoding = "async";
      this.img.draggable = false;
      this.caption = document.createElement("figcaption");
      this.caption.className = "caption";
      paper.appendChild(this.img);
      paper.appendChild(this.caption);
      this.el.appendChild(paper);

      // Pointing at a photo stops the drift and blurs the others
      if (canHover && !isKiosk) {
        this.el.addEventListener("mouseenter", () => this.over());
        this.el.addEventListener("mouseleave", () => this.out());
      }
    }

    setPhoto(url) {
      this.img.src = safeUrl(url);
      this.caption.textContent = captionFor(url);
    }

    isVisible() {
      return this.el.dataset.visible === "1";
    }

    over() {
      hovering = true;
      wall.classList.add("dim");
    }

    out() {
      hovering = false;
      if (!aboutOpen) wall.classList.remove("dim");
    }

    // Called every frame: photos ease in from a little lower as they enter the screen
    animate() {
      if (speed !== 0) this.buffer = 0;
      else if (!this.isVisible()) this.buffer = POSITION_BUFFER;
      else if (this.buffer > 0) {
        this.buffer -= 4 * easing(this.buffer / POSITION_BUFFER);
        if (this.buffer < 0.05) this.buffer = 0;
      }

      const shown = Math.round(this.buffer * 10) / 10;
      if (shown !== this.shownBuffer) {
        this.el.style.transform = `translate3d(0, ${shown}px, 0)`;
        this.shownBuffer = shown;
      }
    }
  }

  function createTile(layout) {
    const el = document.createElement("div");
    el.className = "tile";
    const slots = [];

    layout.sections.forEach((section) => {
      const [colStart, colSpan, rowStart, rowSpan] = section.box;

      const box = document.createElement("div");
      box.className = "box";
      box.style.gridArea = `${rowStart} / ${colStart} / span ${rowSpan} / span ${colSpan}`;

      const inner = document.createElement("div");
      inner.className = "box-inner";
      inner.style.gridTemplateColumns = `repeat(${colSpan * 2}, 1fr)`;
      inner.style.gridTemplateRows = `repeat(${rowSpan * 2}, 1fr)`;
      box.appendChild(inner);

      section.slots.forEach((definition) => {
        const slot = new Slot(definition, layout.rowRatio);
        inner.appendChild(slot.el);
        observer.observe(slot.el);
        slots.push(slot);
      });

      el.appendChild(box);
    });

    wall.appendChild(el);
    return { el, slots };
  }

  function fillTile(tile) {
    shuffled(tile.slots).forEach((slot) => slot.setPhoto(takePhoto(slot.ratio)));
  }

  // Tells each slot when it is on screen (and fades it in or out)
  function createObserver() {
    return new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (entry.intersectionRatio > 0.7) {
              entry.target.dataset.visible = 1;
              entry.target.classList.add("visible");
            }
          } else {
            entry.target.dataset.visible = 0;
            entry.target.classList.remove("visible");
          }
        });
      },
      { threshold: [0, 0.7] }
    );
  }

  // ---------- building ----------

  function build() {
    if (observer) observer.disconnect();
    wall.innerHTML = "";
    tiles = [];

    if (sizes.length === 0) {
      wall.innerHTML =
        '<p class="empty">No photos yet.<br />Click the folder icon above, or drop photos onto this page.</p>';
      return;
    }

    const layout = mobileQuery.matches ? AKARI_LAYOUTS.mobile : AKARI_LAYOUTS.desktop;

    // the grid has fixed row heights, so every slot keeps its shape on any screen
    const rowHeight = (wall.clientWidth / layout.columns) * layout.rowRatio;
    wall.style.setProperty("--columns", layout.columns);
    wall.style.setProperty("--rows", layout.rows);
    wall.style.setProperty("--row-height", `${rowHeight}px`);
    tileHeight = rowHeight * layout.rows;

    observer = createObserver();
    pool = [];
    tiles = [createTile(layout), createTile(layout)];
    tiles.forEach(fillTile);

    // start somewhere random in the first copy
    scroll = Math.random() * Math.max(0, tileHeight - window.innerHeight);
    place();
  }

  async function rebuild() {
    await loadSizes(photos);
    build();

    // the intro: the first photos light up one by one, then settle
    wall.classList.add("intro");
    setTimeout(() => {
      body.classList.remove("loading");
      setTimeout(() => wall.classList.remove("intro"), 4000);
    }, 600);
  }

  // ---------- animation ----------

  function place() {
    tiles[0].el.style.transform = `translate3d(0, ${-scroll}px, 0)`;
    tiles[1].el.style.transform = `translate3d(0, ${tileHeight - scroll}px, 0)`;
  }

  function frame(now) {
    const frames = Math.min(3, (now - lastTime) / 16.667 || 1); // 1 = one frame at 60fps
    lastTime = now;
    lastFrameAt = performance.now();

    if (tiles.length) {
      const idle = hovering || aboutOpen ? 0 : IDLE_SPEED * config.speed;
      scroll += (idle + speed) * frames;

      // the top copy has scrolled away: send it to the bottom with new photos
      if (scroll >= tileHeight) {
        scroll -= tileHeight;
        tiles.push(tiles.shift());
        fillTile(tiles[1]);
      } else if (scroll < 0) {
        scroll += tileHeight;
        tiles.unshift(tiles.pop());
        fillTile(tiles[0]);
      }

      place();
      tiles.forEach((tile) => tile.slots.forEach((slot) => slot.animate()));
    }

    requestAnimationFrame(frame);
  }

  // ---------- input: wheel and touch ----------

  let wheelTimer;
  window.addEventListener(
    "wheel",
    (event) => {
      if (isKiosk) return;
      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= LINE_HEIGHT;
      else if (event.deltaMode === 2) delta *= PAGE_HEIGHT;

      speed = Math.max(-150, Math.min(150, delta));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => (speed = 0), 60);
    },
    { passive: true }
  );

  let touchY = null;
  window.addEventListener(
    "touchstart",
    (event) => {
      if (!isKiosk) touchY = event.touches[0].clientY;
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (event) => {
      if (isKiosk) return;
      const y = event.touches[0].clientY;
      scroll += touchY - y;
      touchY = y;
    },
    { passive: true }
  );

  // ---------- your own photos: folder picker and drag and drop ----------

  let objectUrls = [];
  const resetButton = document.getElementById("reset");

  // Your photos are kept in the browser's own storage (IndexedDB), so they are still
  // there after a reload. Nothing leaves your computer.
  const savedPhotos = {
    open() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open("akariwall", 1);
        request.onupgradeneeded = () => request.result.createObjectStore("photos", { autoIncrement: true });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },
    async save(files) {
      try {
        const db = await this.open();
        const tx = db.transaction("photos", "readwrite");
        tx.objectStore("photos").clear();
        files.forEach((file) => tx.objectStore("photos").add(file));
      } catch (e) {
        /* storage can be blocked or full; the photos just won't be remembered */
      }
    },
    async load() {
      try {
        const db = await this.open();
        return await new Promise((resolve) => {
          const request = db.transaction("photos").objectStore("photos").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve([]);
        });
      } catch (e) {
        return [];
      }
    },
    async clear() {
      try {
        const db = await this.open();
        db.transaction("photos", "readwrite").objectStore("photos").clear();
      } catch (e) {
        /* nothing to clear */
      }
    },
  };

  const isImage = (file) => file.type && file.type.startsWith("image/");
  const isCaptionFile = (file) => (file.name || "").toLowerCase() === "captions.txt";

  // files = the photos plus an optional captions.txt
  async function showFiles(files, save) {
    const images = files.filter(isImage).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    const captionFile = files.find(isCaptionFile);

    captions = Object.assign({}, window.AKARI_CAPTIONS);
    if (captionFile) Object.assign(captions, parseCaptions(await captionFile.text()));

    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    fileNames.clear();
    objectUrls = images.map((file) => {
      const url = URL.createObjectURL(file);
      fileNames.set(url, file.name);
      return url;
    });
    photos = objectUrls;
    resetButton.hidden = false;
    if (save) savedPhotos.save(captionFile ? [...images, captionFile] : images);
    return rebuild();
  }

  function useFiles(files) {
    const count = files.filter(isImage).length;

    if (count === 0) {
      showToast("No images found there");
      return;
    }

    showToast(`Loading ${count} photos...`, 8000);
    showFiles(files, true).then(() => showToast(`${count} photos on the wall`));
  }

  // go back to the demo lamps
  resetButton.addEventListener("click", () => {
    savedPhotos.clear();
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls = [];
    fileNames.clear();
    captions = Object.assign({}, window.AKARI_CAPTIONS);
    photos = (window.AKARI_PHOTOS || []).slice();
    resetButton.hidden = true;
    rebuild().then(() => showToast("Back to the lamps"));
  });

  document.getElementById("folder").addEventListener("change", (event) => {
    useFiles(Array.from(event.target.files));
  });

  // Dropped folders come as "entries" that have to be read one level at a time.
  function readEntry(entry) {
    if (entry.isFile) {
      return new Promise((resolve) => entry.file(resolve, () => resolve(null))).then((f) => [f]);
    }
    return new Promise((resolve) => {
      const reader = entry.createReader();
      const found = [];
      const readBatch = () =>
        reader.readEntries(
          async (batch) => {
            if (batch.length === 0) {
              resolve(found.flat());
              return;
            }
            for (const child of batch) found.push(await readEntry(child));
            readBatch();
          },
          () => resolve(found.flat())
        );
      readBatch();
    });
  }

  window.addEventListener("dragover", (event) => {
    event.preventDefault();
    body.classList.add("dragging");
  });
  window.addEventListener("dragleave", (event) => {
    if (event.relatedTarget === null) body.classList.remove("dragging");
  });
  window.addEventListener("drop", async (event) => {
    event.preventDefault();
    body.classList.remove("dragging");

    const items = Array.from(event.dataTransfer.items || []);
    const entries = items
      .map((item) => item.webkitGetAsEntry && item.webkitGetAsEntry())
      .filter(Boolean);

    const files = entries.length
      ? (await Promise.all(entries.map(readEntry))).flat().filter(Boolean)
      : Array.from(event.dataTransfer.files);

    useFiles(files);
  });

  // ---------- about overlay: click the logo ----------

  const about = document.getElementById("about");
  const logo = document.getElementById("logo");

  // opening it pauses the wall and blurs the photos, like pointing at one does
  function setAbout(open) {
    aboutOpen = open;
    about.classList.toggle("show", open);
    wall.classList.toggle("dim", open);
    logo.setAttribute("aria-expanded", String(open));
  }

  logo.addEventListener("click", () => setAbout(!aboutOpen));
  about.addEventListener("click", (event) => {
    if (event.target === about) setAbout(false); // clicking the empty space closes it
  });

  // ---------- theme and party mode ----------

  function setTheme(name) {
    body.classList.toggle("night", name === "night");
    body.classList.toggle("day", name === "day");
    try {
      localStorage.setItem("akariwall-theme", name);
    } catch (e) {
      /* storage can be blocked; the theme just won't be remembered */
    }
  }

  function toggleTheme() {
    setBackground(null); // switching the look goes back to the standard background
    setTheme(body.classList.contains("night") ? "day" : "night");
  }

  // ---------- background colour (type a hex like #1a0f2e) ----------

  const bgPanel = document.getElementById("bgpanel");
  const bgButton = document.getElementById("bgbtn");
  const bgPicker = document.getElementById("bgpicker");
  const bgHex = document.getElementById("bghex");

  // "1a0f2e", "#1a0f2e" and "#fa3" all work; returns "#rrggbb" or null
  function parseHex(text) {
    let hex = text.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.replace(/./g, "$&$&");
    return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
  }

  function setBackground(hex) {
    if (!hex) {
      body.classList.remove("custom-bg");
      body.style.removeProperty("--bg");
      body.style.removeProperty("--bg-edge");
      bgHex.value = "";
      bgHex.classList.remove("invalid");
      try {
        localStorage.removeItem("akariwall-bg");
      } catch (e) {
        /* ignore */
      }
      return;
    }

    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    body.style.setProperty("--bg", hex);
    body.style.setProperty("--bg-edge", `rgba(${r}, ${g}, ${b}, 0.92)`);
    body.classList.add("custom-bg");

    // light colours get the day look (dark text), dark colours the night look
    const isLight = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
    body.classList.toggle("day", isLight);
    body.classList.toggle("night", !isLight);

    bgPicker.value = hex;
    bgHex.value = hex;
    bgHex.classList.remove("invalid");
    try {
      localStorage.setItem("akariwall-bg", hex);
    } catch (e) {
      /* the colour just won't be remembered */
    }
  }

  function toggleBgPanel(open = bgPanel.hidden) {
    bgPanel.hidden = !open;
    bgButton.setAttribute("aria-expanded", String(open));
    if (open) bgHex.focus();
  }

  bgButton.addEventListener("click", () => toggleBgPanel());
  bgPicker.addEventListener("input", () => setBackground(bgPicker.value));
  bgHex.addEventListener("input", () => {
    const hex = parseHex(bgHex.value);
    if (hex) setBackground(hex);
    else bgHex.classList.toggle("invalid", bgHex.value.trim() !== "");
  });
  document.getElementById("bgreset").addEventListener("click", () => {
    setBackground(null);
    setTheme(config.theme);
  });
  document.addEventListener("click", (event) => {
    if (!bgPanel.hidden && !event.target.closest("#bgpanel, #bgbtn")) toggleBgPanel(false);
  });

  let wakeLock = null;
  async function keepAwake() {
    try {
      if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch (e) {
      /* not allowed right now; the screen may dim, which is fine */
    }
  }

  function enterParty() {
    setAbout(false);
    body.classList.add("party");
    keepAwake();
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    showToast("Party mode: press P or Esc to leave");
  }

  function exitParty() {
    body.classList.remove("party");
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function toggleParty() {
    body.classList.contains("party") ? exitParty() : enterParty();
  }

  document.getElementById("theme").addEventListener("click", toggleTheme);
  document.getElementById("party").addEventListener("click", toggleParty);

  document.addEventListener("fullscreenchange", () => {
    // leaving fullscreen with Esc also leaves party mode
    if (!document.fullscreenElement && body.classList.contains("party")) exitParty();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && (isKiosk || body.classList.contains("party"))) keepAwake();
  });

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.matches && event.target.matches("input, textarea")) return; // typing a hex colour, not a shortcut
    const key = event.key.toLowerCase();
    if (key === "p") toggleParty();
    else if (key === "t") toggleTheme();
    else if (key === "f") {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } else if (key === "escape") {
      if (aboutOpen) setAbout(false);
      else if (body.classList.contains("party")) exitParty();
    }
  });

  // ---------- start ----------

  document.title = config.title;
  document.getElementById("title").textContent = config.title;
  document.getElementById("tagline").textContent = config.tagline;
  document.getElementById("about-text").textContent = config.about;
  body.dataset.captions = config.captions;

  // your logo replaces the little lamp dot, and can stay in the corner in party and kiosk mode
  if (config.logo) {
    const logoImage = document.getElementById("logo-img");
    logoImage.src = config.logo;
    logoImage.hidden = false;
    document.querySelector(".dot").hidden = true;
    const brandLogo = document.getElementById("brand-logo");
    brandLogo.src = config.logo;
    brandLogo.hidden = false;
  }
  document.getElementById("brand-title").textContent = config.title;
  body.classList.toggle("show-brand", Boolean(config.showBrand));

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("akariwall-theme");
  } catch (e) {
    /* ignore */
  }
  setTheme(savedTheme || config.theme);

  // background: ?bg=1a0f2e in the address, else the last colour you chose, else config.js
  let savedBg = null;
  try {
    savedBg = localStorage.getItem("akariwall-bg");
  } catch (e) {
    /* ignore */
  }
  const startBg = parseHex(params.get("bg") || "") ||
    parseHex(savedBg || "") ||
    parseHex(config.background || "");
  if (startBg) setBackground(startBg);

  // ?party hides the controls straight away (fullscreen still needs a key press: F)
  if (params.has("party")) body.classList.add("party");

  // kiosk mode: for an unattended screen. No controls, no touching, and it looks after itself.
  if (isKiosk) {
    body.classList.add("kiosk");
    keepAwake();

    // if the animation freezes while the page is visible, reload
    setInterval(() => {
      if (!document.hidden && performance.now() - lastFrameAt > 60000) window.location.reload();
    }, 30000);

    // after an unexpected error, try again from scratch
    window.addEventListener("error", () => setTimeout(() => window.location.reload(), 60000), {
      once: true,
    });

    // reload now and then so a screen that runs for days stays fresh
    if (config.kioskReloadHours > 0) {
      setTimeout(() => window.location.reload(), config.kioskReloadHours * 3600 * 1000);
    }
  }

  // rebuild when the width changes (the grid is sized from the width)
  let resizeTimer;
  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        build();
      }
    }, 300);
  });

  // show the photos from last time if there are any, otherwise the lamps
  savedPhotos.load().then((saved) => {
    if (saved.length > 0) showFiles(saved, false);
    else rebuild();
  });
  requestAnimationFrame(frame);
})();
