// akariwall: an endless, slowly drifting wall of photos.
// Plain JavaScript, no libraries, works straight from a folder (file://).

(() => {
  const config = Object.assign(
    { title: "akariwall", tagline: "", theme: "night", columns: 0, speed: 1, shuffle: true },
    window.AKARI_CONFIG
  );

  const wall = document.getElementById("wall");
  const toast = document.getElementById("toast");
  const body = document.body;

  let photos = (window.AKARI_PHOTOS || []).slice(); // list of image URLs
  let sizes = []; // [{ url, ratio }] where ratio = height / width
  let columns = []; // [{ track, offset, height, direction, speed }]
  let wheelVelocity = 0; // extra px/s from the mouse wheel, fades away
  let hovering = false;
  let slowdown = 1; // eases down to 0.15 while the pointer is over a photo
  let lastTime = 0;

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

  function showToast(message, ms = 4000) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), ms);
  }

  function columnCount() {
    if (config.columns > 0) return config.columns;
    return Math.min(8, Math.max(2, Math.round(window.innerWidth / 340)));
  }

  // ---------- loading photo sizes ----------

  function measure(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ url, ratio: img.naturalHeight / img.naturalWidth });
      img.onerror = () => resolve(null); // skip files that fail to load
      img.src = safeUrl(url);
    });
  }

  async function loadPhotos(list) {
    const results = await Promise.all(list.map(measure));
    sizes = results.filter(Boolean);
  }

  // ---------- building the wall ----------

  function makeLantern(url) {
    const figure = document.createElement("figure");
    figure.className = "lantern";
    figure.style.setProperty("--flicker", `${(5 + Math.random() * 5).toFixed(1)}s`);
    figure.style.setProperty("--delay", `${(Math.random() * 2.5).toFixed(2)}s`);

    const paper = document.createElement("div");
    paper.className = "paper";

    const img = document.createElement("img");
    img.src = safeUrl(url);
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;

    paper.appendChild(img);
    figure.appendChild(paper);
    return figure;
  }

  // Put each photo in whichever column is currently the shortest.
  function distribute(items, count) {
    const lists = Array.from({ length: count }, () => ({ items: [], height: 0 }));
    for (const item of items) {
      const shortest = lists.reduce((a, b) => (b.height < a.height ? b : a));
      shortest.items.push(item);
      shortest.height += item.ratio + 0.1;
    }
    return lists.map((list) => list.items);
  }

  function build() {
    wall.innerHTML = "";
    columns = [];

    if (sizes.length === 0) {
      wall.innerHTML =
        '<p class="empty">No photos yet.<br />Choose a folder above, or drop photos onto this page.</p>';
      return;
    }

    const count = Math.min(columnCount(), sizes.length);
    const ordered = config.shuffle ? shuffled(sizes) : sizes;

    distribute(ordered, count).forEach((items, index) => {
      const col = document.createElement("div");
      col.className = "col";
      const track = document.createElement("div");
      track.className = "track";
      col.appendChild(track);
      wall.appendChild(col);

      // One "set" is every photo in this column. Repeat the photos until a set is
      // taller than the screen, then add a second copy so the loop has no seam.
      const set = document.createElement("div");
      set.className = "set";
      track.appendChild(set);

      let round = 0;
      do {
        items.forEach((item) => set.appendChild(makeLantern(item.url)));
        round++;
      } while (set.getBoundingClientRect().height < window.innerHeight * 1.2 && round < 20);

      track.appendChild(set.cloneNode(true));

      const height = set.getBoundingClientRect().height;
      columns.push({
        track,
        height,
        offset: Math.random() * height,
        direction: index % 2 === 0 ? 1 : -1, // neighbours drift in opposite directions
        speed: (14 + Math.random() * 16) * config.speed, // px per second
      });
    });
  }

  async function rebuild() {
    await loadPhotos(photos);
    build();
    body.classList.remove("loading");
  }

  // ---------- animation ----------

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;

    slowdown += ((hovering ? 0.15 : 1) - slowdown) * Math.min(1, dt * 4);
    wheelVelocity *= Math.pow(0.04, dt); // fades out in about a second

    for (const col of columns) {
      col.offset += (col.direction * col.speed * slowdown + wheelVelocity) * dt;
      col.offset = ((col.offset % col.height) + col.height) % col.height;
      col.track.style.transform = `translate3d(0, ${-col.offset.toFixed(2)}px, 0)`;
    }

    requestAnimationFrame(frame);
  }

  // ---------- input: wheel, touch, hover ----------

  window.addEventListener(
    "wheel",
    (event) => {
      wheelVelocity += event.deltaY * 1.2;
      wheelVelocity = Math.max(-3000, Math.min(3000, wheelVelocity));
    },
    { passive: true }
  );

  let touchY = null;
  window.addEventListener(
    "touchstart",
    (event) => (touchY = event.touches[0].clientY),
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (event) => {
      const y = event.touches[0].clientY;
      for (const col of columns) col.offset += touchY - y;
      touchY = y;
    },
    { passive: true }
  );

  wall.addEventListener("mouseover", (event) => {
    hovering = Boolean(event.target.closest(".lantern"));
  });
  wall.addEventListener("mouseleave", () => (hovering = false));

  // ---------- your own photos: folder picker and drag and drop ----------

  let objectUrls = [];

  function useFiles(files) {
    const images = files
      .filter((file) => file.type.startsWith("image/"))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (images.length === 0) {
      showToast("No images found there");
      return;
    }

    objectUrls.forEach((url) => URL.revokeObjectURL(url));
    objectUrls = images.map((file) => URL.createObjectURL(file));
    photos = objectUrls;
    rebuild().then(() => showToast(`${images.length} photos on the wall`));
  }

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
        reader.readEntries(async (batch) => {
          if (batch.length === 0) {
            resolve(found.flat());
            return;
          }
          for (const child of batch) found.push(await readEntry(child));
          readBatch();
        }, () => resolve(found.flat()));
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
    const entries = items.map((item) => item.webkitGetAsEntry && item.webkitGetAsEntry()).filter(Boolean);

    const files = entries.length
      ? (await Promise.all(entries.map(readEntry))).flat().filter(Boolean)
      : Array.from(event.dataTransfer.files);

    useFiles(files);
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
    setTheme(body.classList.contains("night") ? "day" : "night");
  }

  let wakeLock = null;
  async function keepAwake() {
    try {
      if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    } catch (e) {
      /* not allowed right now; the screen may dim, which is fine */
    }
  }

  function enterParty() {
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
    if (!document.hidden && body.classList.contains("party")) keepAwake();
  });

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "p") toggleParty();
    else if (key === "t") toggleTheme();
    else if (key === "f") {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } else if (key === "escape" && body.classList.contains("party")) exitParty();
  });

  // ---------- start ----------

  document.title = config.title;
  document.querySelector(".name").lastChild.textContent = config.title;
  document.getElementById("tagline").textContent = config.tagline;

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("akariwall-theme");
  } catch (e) {
    /* ignore */
  }
  setTheme(savedTheme || config.theme);

  // ?party hides the controls straight away (fullscreen still needs a key press: F)
  if (new URLSearchParams(window.location.search).has("party")) body.classList.add("party");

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

  rebuild();
  requestAnimationFrame(frame);
})();
