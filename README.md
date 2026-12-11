# akariwall

An endless wall of glowing photos for events, venues and screens.

Your photos drift slowly upward on a hand-composed grid, each one glued on washi paper and lit from behind like an akari paper lamp. It runs happily unattended on a lobby screen, a museum wall, a conference stage or a TV at a party.

No build step, no libraries, no account. It's plain HTML, CSS and JavaScript.

**Live demo:** https://nktkarnany.github.io/akariwall/

<p align="center">
  <img src="docs/hero.jpg" alt="akariwall running full screen on a TV: photos of paper lamps drifting on a dark purple background" width="900">
</p>

## Where it works

These pictures are screenshots of akariwall running, placed in device frames. The photos are the demo lamps, and the event and venue names are placeholders.

**A lobby or conference screen.** Put your event name and logo in the corner (see [Your event's branding](#your-events-branding)).

<p align="center">
  <img src="docs/lobby.jpg" alt="A wall of lamp photos on a TV with an event name and logo in the bottom-left corner" width="760">
</p>

**A museum or gallery wall.** Captions along the bottom of each photo, on a light background.

<p align="center">
  <img src="docs/museum.jpg" alt="A wall of lamp photos on a cream background, each with a caption such as Ball lamp, amber" width="760">
</p>

**An unattended screen.** Kiosk mode hides every control and looks after itself, in landscape or portrait.

<p align="center">
  <img src="docs/kiosk.jpg" alt="A portrait screen showing the wall in kiosk mode with a venue name in the corner" width="360">
  &nbsp;&nbsp;
  <img src="docs/phone.jpg" alt="The wall on a phone, using the mobile layout" width="300">
</p>

**Any screen, any colour.** It adapts to phones, and you can match your brand with a hex colour or the day look.

<p align="center">
  <img src="docs/colours.jpg" alt="Four versions of the wall: night, day, a dark brown background and a dark teal background" width="760">
</p>

## Try it with your own photos

**Quickest:** open `index.html`, click the folder icon at the top right and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded anywhere; the photos stay on your computer. They are remembered in your browser, so they are still there after a reload. Click the lamp icon (it appears while your photos are showing) to return to the demo lamps.

**Make it permanent:** put your photos in the `images/` folder, then run:

```bash
node scripts/scan.js
```

That writes the list of photos to `photos.js`. To scan another folder:

```bash
node scripts/scan.js ~/Pictures/event
```

Then open `index.html` again. (If your photos live outside this project, the page only finds them when opened straight from disk, not when hosted.)

## How photos fit the layout

The layout (`js/layouts.js`) is a fixed set of photo slots of different shapes: tall, wide and square. Each photo goes into the slot closest to its own shape, and is cropped a little to fit. With plenty of photos the crops are small; with just a few, the same photos come round again. When a screen's worth of layout scrolls away, its slots are refilled with the next photos, so a big folder keeps showing new ones.

Phone-sized screens (768px wide and under) use a separate layout.

## For events and venues

### Kiosk mode

For a screen nobody should be fiddling with, open the page with `?kiosk` on the end (or set `kiosk: true` in `config.js`):

```
index.html?kiosk
```

It hides every control, ignores touch, mouse wheel and hover, hides the cursor, asks the screen to stay awake, and looks after itself: it reloads if the animation ever freezes or the page hits an error, and reloads every few hours (`kioskReloadHours`) to stay fresh. Keyboard shortcuts still work for staff (`F` for fullscreen). To get the controls back, open the page without `?kiosk`.

Browsers only allow fullscreen after a key press or click, so press `F` once, or start the browser in its kiosk mode (for Chrome: `--kiosk`).

### Captions

Add a line of text to each photo (a title, photographer, session or artwork label). Two ways:

- **In a folder:** put a `captions.txt` in the folder you choose in the page, one line per photo:

  ```
  # file name | caption
  keynote-01.jpg | Opening keynote, Main Hall
  keynote-02.jpg | Panel: The Future of Light
  ```

- **In the project:** list them in `captions.js`, by file name or by the path in `photos.js`.

Captions show along the bottom of each photo. Set `captions` in `config.js` to `"always"` (default), `"hover"` or `"off"`. Kiosk mode always shows them.

### Your event's branding

In `config.js`, set `title` to your event name and `logo` to the path of your logo (for example `"images/logo.svg"`). The logo replaces the little lamp at the top left. Set `showBrand: true` to keep the logo and name in the bottom-left corner in party and kiosk mode, when the top bar is hidden. Change the colours with the background picker, or set `background` in `config.js`.

## Party mode

Click the sparkle icon or press `P`. It goes fullscreen, hides the controls and the cursor, and asks the screen to stay awake. Press `P` or `Esc` to leave.

| Key | Does |
| --- | --- |
| `P` | party mode on or off |
| `F` | fullscreen on or off |
| `T` | day or night look (also clears a custom background) |

Open `index.html?party` to start with the controls already hidden.

## Background colour

Click the palette icon and type a hex colour (`#1a0f2e`, `1a0f2e` or `#fa3` all work), or pick one. Light colours switch the text and glow to the day look automatically. Your colour is remembered; **Reset** goes back to the standard look.

You can also link straight to a colour: `index.html?bg=2a1608`. To set it for everyone, use `background` in `config.js`.

## About overlay

Click the logo at the top left. The wall pauses and blurs, and an overlay shows the tagline, a short description and the credit. Click an empty part of the screen, the logo again, or press `Esc` to close it. Edit the tagline and description in `config.js`, and the credit in `index.html` (look for `class="about"`).

## Make it yours

Everything is in `config.js`: title, tagline, description, logo, theme (`night` or `day`), background colour, captions, drift speed, shuffle and kiosk settings.

## Change the layout

Open `js/layouts.js`. Each section is a box on the grid, and each slot inside it is a spot for one photo. The numbers are `[column start, column span, row start, row span]`. Move things around, add slots, and reload.

## Put it online

It's a static site, so any static host works (GitHub Pages, Netlify, Vercel). Publish the folder as it is.

## Demo images

The wall starts with 60 paper-lamp illustrations (round lanterns, ball lamps, tall lanterns and clusters, in seven colours) in `images/`. They were generated for this project, and you are free to use and replace them.

## License

MIT, see [LICENSE](LICENSE).
