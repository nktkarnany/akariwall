// Edit this file to make the wall yours.
window.AKARI_CONFIG = {
  // ---- words ----
  title: "akariwall", // your event or venue name
  tagline: "A Slow, Endless Wall of Photos",
  about: "Photos drift slowly up the screen, each one framed like a glowing paper lamp. Scroll to speed it up, hover over a photo to pause.",

  // ---- branding ----
  logo: "", // path to your logo, e.g. "images/logo.svg" (replaces the little lamp dot)
  showBrand: false, // true = keep the logo and title in the corner in party and kiosk mode

  // ---- look ----
  theme: "night", // "night" or "day"
  background: "", // a hex colour like "#1a0f2e", or "" for the standard look
  captions: "always", // "always", "hover" or "off" (see captions.js)

  // ---- behaviour ----
  speed: 1, // 1 = default drift, 0.5 = slower, 2 = faster
  shuffle: true, // mix the photo order every time the page loads

  // ---- kiosk mode (for unattended screens) ----
  // Add ?kiosk to the address, or set kiosk: true to always run this way.
  kiosk: false,
  kioskReloadHours: 6, // reload the page this often to keep a long-running screen fresh (0 = never)
};
