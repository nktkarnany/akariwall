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
      captionSize: 1,
      photoSize: 1,
    },
    window.AKARI_CONFIG
  );

  const params = new URLSearchParams(window.location.search);

  // settings in the address win over config.js, so a name needs no code:
  // ?title=Acme%20Summit&brand&speed=0.5&captions=hover&theme=day&captionsize=1.5
  if (params.has("title")) config.title = params.get("title");
  if (params.has("brand")) config.showBrand = true;
  if (Number(params.get("speed")) > 0) config.speed = Number(params.get("speed"));
  if (Number(params.get("size")) > 0) config.photoSize = Number(params.get("size"));
  if (Number(params.get("captionsize")) > 0) config.captionSize = Number(params.get("captionsize"));
  if (["always", "hover", "off"].includes(params.get("captions"))) config.captions = params.get("captions");
  if (["night", "day"].includes(params.get("theme"))) config.theme = params.get("theme");

  // Reasonable defaults (from the original wall)
  const IDLE_SPEED = 0.5; // pixels per frame at 60fps
  const MAX_PHOTO_SIZE = 1600; // chosen photos are scaled down to this many pixels
  const LINE_HEIGHT = 40;
  const PAGE_HEIGHT = 800;

  const wall = document.getElementById("wall");
  const toast = document.getElementById("toast");
  const body = document.body;
  const mobileQuery = window.matchMedia("(max-width: 768px)");
  const canHover = window.matchMedia("(hover: hover)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let photos = (window.AKARI_PHOTOS || []).slice(); // list of image URLs
  let sizes = []; // [{ url, ratio }] where ratio = height / width
  let pool = []; // photos not used yet in this round
  let tiles = []; // [top, bottom], each { el, slots }
  let tileHeight = 0;
  let scroll = 0; // how far the wall has scrolled, from 0 to tileHeight
  let speed = 0; // extra speed from the mouse wheel
  let hovering = false;
  let aboutOpen = false;
  let settingsOpen = false;
  let paused = false; // Space pauses the drift
  let lastTime = 0;
  let observer;
  let buildId = 0; // lets a newer rebuild win over an older one that is still loading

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
    return encodeURI(url).replace(/[?#]/g, encodeURIComponent);
  }

  // ---------- captions ----------

  // text for each photo: from captions.js, plus captions.txt when you choose a folder
  // keys are normalised so a Mac file name (é as two characters) still matches captions.txt
  function cleanKeys(map) {
    const clean = {};
    Object.keys(map || {}).forEach((key) => (clean[key.normalize("NFC")] = map[key]));
    return clean;
  }

  let captions = cleanKeys(window.AKARI_CAPTIONS);
  const fileNames = new Map(); // object URL -> original file name

  function fileName(url) {
    return fileNames.has(url) ? fileNames.get(url) : url.split("/").pop();
  }

  function captionFor(url) {
    return captions[url.normalize("NFC")] || captions[fileName(url).normalize("NFC")] || "";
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
    return results.filter(Boolean);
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

      this.el = document.createElement("figure");
      this.el.className = "lantern";
      this.el.style.gridArea = `${rowStart} / ${colStart} / span ${rowSpan} / span ${colSpan}`;
      this.el.style.zIndex = zIndex;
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
      if (canHover) {
        this.el.addEventListener("mouseenter", () => this.over());
        this.el.addEventListener("mouseleave", () => this.out());
      }
    }

    setPhoto(url) {
      this.img.src = safeUrl(url);
      this.caption.textContent = captionFor(url);
    }

    over() {
      if (body.classList.contains("fullscreen")) return; // the cursor is hidden there, so a hover would never end
      hovering = true;
      wall.classList.add("dim");
    }

    out() {
      hovering = false;
      if (!aboutOpen) wall.classList.remove("dim");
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
      // The box is a grid twice as fine as the big one. A few slots reach past the box's
      // last track, so make enough tracks of the right size instead of letting the grid
      // invent extra ones (which would change the slot's shape).
      const needCols = Math.max(colSpan * 2, ...section.slots.map((s) => s[0] + s[1] - 1));
      const needRows = Math.max(rowSpan * 2, ...section.slots.map((s) => s[2] + s[3] - 1));
      inner.style.gridTemplateColumns = `repeat(${needCols}, calc(100% / ${colSpan * 2}))`;
      inner.style.gridTemplateRows = `repeat(${needRows}, calc(100% / ${rowSpan * 2}))`;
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
            // "mostly on screen", or filling most of the screen (tall slots on a short screen)
            const fillsScreen =
              entry.rootBounds && entry.intersectionRect.height > entry.rootBounds.height * 0.7;
            if (entry.intersectionRatio > 0.7 || fillsScreen) entry.target.classList.add("visible");
          } else {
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

    // the photo under the pointer is gone, so its mouseleave will never come
    hovering = false;
    if (!aboutOpen) wall.classList.remove("dim");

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
    const id = ++buildId;
    const measured = await loadSizes(photos);
    if (id !== buildId) return; // a newer rebuild started while this one was loading
    sizes = measured;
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

    if (tiles.length) {
      const idle = hovering || aboutOpen || settingsOpen || paused || reduceMotion ? 0 : IDLE_SPEED * config.speed;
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
    }

    requestAnimationFrame(frame);
  }

  // ---------- input: wheel and touch ----------

  let wheelTimer;
  window.addEventListener(
    "wheel",
    (event) => {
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
      touchY = event.touches[0].clientY;
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (event) => {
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
    connection: null,
    open() {
      if (!this.connection) {
        this.connection = new Promise((resolve, reject) => {
          const request = indexedDB.open("akariwall", 1);
          request.onupgradeneeded = () => request.result.createObjectStore("photos", { autoIncrement: true });
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      }
      return this.connection;
    },
    // resolves true if everything was stored
    async save(files) {
      try {
        const db = await this.open();
        return await new Promise((resolve) => {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").clear();
          files.forEach((file) => tx.objectStore("photos").add(file));
          tx.oncomplete = () => resolve(true);
          tx.onerror = tx.onabort = () => resolve(false); // storage full, for example
        });
      } catch (e) {
        return false; // storage can be blocked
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
    // resolves true once the photos are really gone from the browser
    async clear() {
      try {
        const db = await this.open();
        return await new Promise((resolve) => {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").clear();
          tx.oncomplete = () => resolve(true);
          tx.onerror = tx.onabort = () => resolve(false);
        });
      } catch (e) {
        return true; // storage is blocked, so nothing was saved
      }
    },
  };

  const isImage = (file) => file.type && file.type.startsWith("image/");

  // Full-size camera photos use a lot of memory (a 24 megapixel photo is about 100 MB
  // once decoded). Scale big ones down once, so a big folder stays light on a TV.
  async function shrink(file) {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_PHOTO_SIZE / Math.max(bitmap.width, bitmap.height));
      if (scale === 1) {
        bitmap.close();
        return file;
      }
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
      return blob ? new File([blob], file.name, { type: "image/jpeg" }) : file;
    } catch (e) {
      return file; // formats the browser can't decode here are used as they are
    }
  }

  async function shrinkAll(files) {
    const result = [];
    let next = 0;
    async function worker() {
      while (next < files.length) {
        const index = next++;
        result[index] = await shrink(files[index]);
      }
    }
    await Promise.all(Array.from({ length: 3 }, worker));
    return result;
  }
  const isCaptionFile = (file) => (file.name || "").toLowerCase() === "captions.txt";

  // files = the photos plus an optional captions.txt
  async function showFiles(files, save) {
    let images = files.filter(isImage).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    const captionFile = files.find(isCaptionFile);
    if (save) images = await shrinkAll(images); // saved photos were already scaled

    const newCaptions = cleanKeys(window.AKARI_CAPTIONS);
    if (captionFile) Object.assign(newCaptions, cleanKeys(parseCaptions(await captionFile.text())));

    // swap everything in one go, and only throw the old URLs away once the new wall is up
    const oldUrls = objectUrls;
    const newNames = new Map();
    objectUrls = images.map((file) => {
      const url = URL.createObjectURL(file);
      newNames.set(url, file.name);
      return url;
    });
    captions = newCaptions;
    fileNames.clear();
    newNames.forEach((name, url) => fileNames.set(url, name));
    photos = objectUrls;
    resetButton.hidden = false;

    const stored = save ? savedPhotos.save(captionFile ? [...images, captionFile] : images) : null;
    await rebuild();
    oldUrls.forEach((url) => URL.revokeObjectURL(url));
    return stored;
  }

  async function useFiles(files) {
    const count = files.filter(isImage).length;

    if (count === 0) {
      showToast("No images found there");
      return;
    }

    showToast(`Loading ${count} photos...`, 8000);
    const stored = await showFiles(files, true);
    if (sizes.length === 0) showToast("None of those photos could be shown");
    else if ((await stored) === false) showToast(`${sizes.length} photos on the wall (too big to remember after a reload)`, 7000);
    else showToast(`${sizes.length} photos on the wall. Saved in this browser; the lamp icon clears them`, 6000);
  }

  // go back to the demo lamps
  resetButton.addEventListener("click", () => {
    const removed = savedPhotos.clear();
    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls = [];
    fileNames.clear();
    captions = cleanKeys(window.AKARI_CAPTIONS);
    photos = (window.AKARI_PHOTOS || []).slice();
    resetButton.hidden = true;
    Promise.all([rebuild(), removed]).then(([, gone]) =>
      showToast(gone ? "Back to the lamps. Your photos are removed from this browser" : "Back to the lamps, but your photos could not be removed", 5000)
    );
  });

  document.getElementById("folder").addEventListener("change", (event) => {
    useFiles(Array.from(event.target.files));
    event.target.value = ""; // so choosing the same folder again still counts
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
    if (open && settingsOpen) toggleSettings(false); // one panel at a time
    aboutOpen = open;
    about.classList.toggle("show", open);
    wall.classList.toggle("dim", open);
    logo.setAttribute("aria-expanded", String(open));
  }

  logo.addEventListener("click", () => setAbout(!aboutOpen));
  about.addEventListener("click", (event) => {
    if (event.target === about) setAbout(false); // clicking the empty space closes it
  });

  // ---------- photo size: + and - make every photo bigger or smaller around its centre ----------

  let photoSize = 1;
  function setPhotoSize(value) {
    photoSize = Math.min(2.2, Math.max(0.5, Math.round(value * 100) / 100));
    document.documentElement.style.setProperty("--photo-scale", photoSize);
    document.getElementById("sizevalue").textContent = `${Math.round(photoSize * 100)}%`;
    try {
      localStorage.setItem("akariwall-size", String(photoSize));
    } catch (e) {
      /* ignore */
    }
  }

  // direction is 1 (bigger, the + key or button) or -1 (smaller); the message shows which
  function changePhotoSize(direction) {
    const before = photoSize;
    setPhotoSize(direction > 0 ? photoSize * 1.15 : photoSize / 1.15);
    const sign = direction > 0 ? "+" : "\u2212";
    const limit = photoSize === before ? (direction > 0 ? " (biggest)" : " (smallest)") : "";
    showToast(`${sign} Photo size ${Math.round(photoSize * 100)}%${limit}`, 1500);
  }

  document.getElementById("bigger").addEventListener("click", () => changePhotoSize(1));
  document.getElementById("smaller").addEventListener("click", () => changePhotoSize(-1));

  // ---------- theme and fullscreen mode ----------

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

  const settingsPanel = document.getElementById("settings");
  const settingsButton = document.getElementById("settingsbtn");
  const bgPicker = document.getElementById("bgpicker");
  const bgHex = document.getElementById("bghex");

  // "1a0f2e", "#1a0f2e" and "#fa3" all work; returns "#rrggbb" or null
  function parseHex(text) {
    let hex = text.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.replace(/./g, "$&$&");
    return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
  }

  function setBackground(hex, typed = false) {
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
    if (!typed) bgHex.value = hex; // never rewrite the text while someone is typing it
    bgHex.classList.remove("invalid");
    try {
      localStorage.setItem("akariwall-bg", hex);
    } catch (e) {
      /* the colour just won't be remembered */
    }
  }

  // opens like the about panel and pauses the drift, but keeps the photos sharp so you can see what you change
  function toggleSettings(open = !settingsOpen) {
    if (open) setAbout(false);
    settingsOpen = open;
    settingsPanel.classList.toggle("show", open);
    settingsButton.setAttribute("aria-expanded", String(open));
    if (open) document.getElementById("smaller").focus();
  }

  settingsPanel.addEventListener("click", (event) => {
    if (event.target === settingsPanel) toggleSettings(false); // clicking the empty space closes it
  });

  settingsButton.addEventListener("click", () => toggleSettings());
  bgPicker.addEventListener("input", () => setBackground(bgPicker.value));
  bgHex.addEventListener("input", () => {
    const hex = parseHex(bgHex.value);
    if (hex) setBackground(hex, true);
    else bgHex.classList.toggle("invalid", bgHex.value.trim() !== "");
  });
  document.getElementById("bgreset").addEventListener("click", () => {
    setBackground(null);
    setTheme(config.theme);
  });

  let wakeLock = null;
  async function keepAwake() {
    try {
      if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch (e) {
      /* not allowed right now; the screen may dim, which is fine */
    }
  }

  function enterFullscreen() {
    setAbout(false);
    toggleSettings(false);
    hovering = false;
    body.classList.add("fullscreen");
    keepAwake();
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    showToast("Fullscreen: press K or Esc to leave");
  }

  function exitFullscreen() {
    body.classList.remove("fullscreen");
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function toggleFullscreen() {
    body.classList.contains("fullscreen") ? exitFullscreen() : enterFullscreen();
  }

  document.getElementById("look-night").addEventListener("click", () => {
    setBackground(null);
    setTheme("night");
  });
  document.getElementById("look-day").addEventListener("click", () => {
    setBackground(null);
    setTheme("day");
  });
  document.getElementById("fullscreen").addEventListener("click", toggleFullscreen);

  document.addEventListener("fullscreenchange", () => {
    // leaving fullscreen with Esc also shows the controls again
    if (!document.fullscreenElement && body.classList.contains("fullscreen")) exitFullscreen();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && body.classList.contains("fullscreen")) keepAwake();
  });

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.matches && event.target.matches("input, textarea")) {
      if (event.key === "Escape") {
        toggleSettings(false);
        event.target.blur(); // so the shortcut keys work again
      }
      return; // typing a hex colour, not a shortcut
    }
    const key = event.key.toLowerCase();
    if (key === "+" || key === "=") changePhotoSize(1);
    else if (key === "-" || key === "_") changePhotoSize(-1);
    else if (key === "k") toggleFullscreen();
    else if (key === "t") toggleTheme();
    else if (key === " ") {
      paused = !paused;
      showToast(paused ? "Paused: press Space to continue" : "Moving again", 1500);
      event.preventDefault();
    } else if (key === "escape") {
      if (settingsOpen) toggleSettings(false);
      else if (aboutOpen) setAbout(false);
      else if (body.classList.contains("fullscreen")) exitFullscreen();
    }
  });

  // ---------- start ----------

  document.title = config.title;
  document.getElementById("title").textContent = config.title;
  document.getElementById("tagline").textContent = config.tagline;
  document.getElementById("about-text").textContent = config.about;
  body.dataset.captions = config.captions;
  document.documentElement.style.setProperty("--caption-scale", config.captionSize);

  // your logo replaces the little lamp dot, and can stay in the corner in fullscreen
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

  let savedSize = null;
  try {
    savedSize = Number(localStorage.getItem("akariwall-size"));
  } catch (e) {
    /* ignore */
  }
  // ?size=1.5 in the address, else the last size you chose, else config.js
  setPhotoSize(params.has("size") ? config.photoSize : savedSize || config.photoSize);

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("akariwall-theme");
  } catch (e) {
    /* ignore */
  }
  const themeInAddress = ["night", "day"].includes(params.get("theme"));
  setTheme(themeInAddress ? config.theme : savedTheme || config.theme);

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

  // ?fullscreen hides the controls straight away (the browser only goes fullscreen on a key press: K)
  if (params.has("fullscreen")) {
    body.classList.add("fullscreen");
    keepAwake();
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
  const gaveUp = new Promise((resolve) => setTimeout(() => resolve([]), 3000));
  Promise.race([savedPhotos.load(), gaveUp]).then((saved) => {
    if (saved.length > 0) showFiles(saved, false);
    else rebuild();
  });
  requestAnimationFrame(frame);
})();
