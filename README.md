# akariwall

A slow, endless wall of your photos for any screen.

**[See the live demo](https://nktkarnany.github.io/akariwall/)** · Free and open source (MIT)

<p align="center">
  <img src="docs/hero.jpg" alt="akariwall on a TV: illustrated paper lamps drifting upward on a dark purple background, each in a glowing paper frame" width="900">
</p>

Pick a folder of photos and they drift up the screen on a hand-made grid, each one framed like a paper lamp. Leave it running on a TV, a lobby screen or a gallery wall. Your photos stay on your computer.

## Where it works

Screenshots of the real app in device frames, using the demo lamps. Venue names are placeholders.

- **Lobby or stage screen:** add your event name and logo in the corner.
- **Gallery or museum wall:** a caption on each photo, on a light background.
- **Unattended screen:** kiosk mode hides the controls and keeps itself running, in landscape or portrait.
- **Any brand colour, and phones too.**

<p align="center">
  <img src="docs/museum.jpg" alt="A wall of lamp photos on a cream background, each with a caption such as Ball lamp, amber" width="760">
</p>

<p align="center">
  <img src="docs/kiosk.jpg" alt="A portrait screen showing the wall in kiosk mode with a placeholder venue name in the corner" width="360">
  &nbsp;&nbsp;
  <img src="docs/phone.jpg" alt="The wall on a phone, showing the top bar and a few larger photos" width="300">
</p>

<p align="center">
  <img src="docs/colours.jpg" alt="Four versions of the wall: night, day, a dark brown background and a dark teal background" width="760">
</p>

## Try it with your photos

Open the demo (or `index.html` from this repo), click the folder icon and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded, and they're remembered in that browser. Click the lamp icon to go back to the demo lamps.

Photos picked this way stay on that device. To show the same photos on every screen, put them in `images/` (see [For developers](#for-developers)).

## For events and venues

**Kiosk mode.** Add `?kiosk` to the address (or set `kiosk: true` in `config.js`). It hides all controls and the cursor, ignores touch, and reloads itself if anything goes wrong. Press `F` once for fullscreen, or start Chrome with `--kiosk`. To get the controls back, open the page without `?kiosk`.

**Captions.** Put a `captions.txt` in the folder you pick, one line per photo:

```
# file name | caption
keynote-01.jpg | Opening keynote, Main Hall
keynote-02.jpg | Panel: The Future of Light
```

Hosting the photos yourself? List them in `captions.js` instead. Set `captions` in `config.js` to `"always"` (default), `"hover"` or `"off"`.

**Branding.** In `config.js`, set `title` to your event name and `logo` to your logo's path. Set `showBrand: true` to keep them in the corner when the top bar is hidden.

## Party mode and colours

| Key | Does |
| --- | --- |
| `P` | party mode: fullscreen, no controls, screen kept awake where the browser allows |
| `F` | fullscreen on or off |
| `T` | day or night look |
| `Space` | pause or continue the drift |

The sparkle icon also starts party mode, and `?party` in the address starts with the controls hidden.

The palette icon sets the background: type a hex colour (`#1a0f2e`) or pick one. Light colours switch to the day look automatically. Link straight to one with `?bg=2a1608`.

## Make it yours

Everything is in `config.js`: title, tagline, about text, logo, theme, background, captions, speed, shuffle and kiosk settings. Click the logo in the app to show the tagline and about text.

## Put it online

Plain HTML, CSS and JavaScript. No build step, no libraries, no account. Any static host works (GitHub Pages, Netlify, Vercel): publish the folder as it is.

## For developers

**Permanent photos.** Put your photos in `images/`, then run:

```bash
node scripts/scan.js
```

That writes the list to `photos.js`. To scan another folder: `node scripts/scan.js ~/Pictures/event`. (Photos outside this project only load when the page is opened straight from disk, not when hosted.)

**How photos fit the layout.** `js/layouts.js` is a fixed set of photo slots of different shapes. Each photo goes into the slot closest to its own shape and is cropped a little to fit. When a screen's worth of layout scrolls away, its slots are refilled with the next photos, so a big folder keeps showing new ones. Phones (768px wide and under) use a separate layout.

**Change the layout.** Each section in `js/layouts.js` is a box on the grid, and each slot inside it is a spot for one photo, as `[column start, column span, row start, row span]`. Move things around and reload.

## Demo images

The 60 paper-lamp illustrations in `images/` were generated for this project. You're free to use and replace them.

## License

MIT, see [LICENSE](LICENSE).
