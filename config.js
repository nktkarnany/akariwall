// Edit this file to make the wall yours.
window.AKARI_CONFIG = {
  // ---- words ----
  title: "akariwall", // your event or venue name
  tagline: "A Slow, Endless Wall of Photos",
  about: "Photos drift slowly up the screen, each one framed like a glowing paper lamp. Scroll to speed it up, hover over a photo to pause, press + or - to change the photo size.",

  // ---- branding ----
  logo: "", // path to your logo, e.g. "images/logo.svg" (replaces the little lamp dot)
  showBrand: false, // true = keep the logo and title in the corner in fullscreen

  // ---- look ----
  theme: "night", // "night" or "day"
  background: "", // a hex colour like "#1a0f2e", or "" for the standard look
  captions: "always", // "always", "hover" or "off" (see captions.js)

  // ---- behaviour ----
  photoSize: 1, // 1.5 = photos 50% bigger (the + and - keys change it too)
  captionSize: 1, // 1.5 = captions 50% bigger (they are larger in fullscreen already)
  speed: 1, // 1 = default drift, 0.5 = slower, 2 = faster
  shuffle: true, // mix the photo order every time the page loads

};
