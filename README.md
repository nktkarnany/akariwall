# akariwall

An endless wall of glowing photos for your TV, party or desk.

Your photos drift slowly upward on a hand-composed grid, each one glued on washi paper and lit from behind like an akari paper lamp. Leave it running on a TV, scroll to speed it up, or point at a photo to pause the wall and blur the rest.

No build step, no libraries, no account. It's plain HTML, CSS and JavaScript.

## Try it with your own photos

**Quickest:** open `index.html`, click the folder icon at the top right and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded anywhere; the photos stay on your computer. They are remembered in your browser, so they are still there after a reload. Click the lamp icon (it appears while your photos are showing) to return to the demo lamps.

**Make it permanent:** put your photos in the `images/` folder, then run:

```bash
node scripts/scan.js
```

That writes the list of photos to `photos.js`. To scan another folder:

```bash
node scripts/scan.js ~/Pictures/party
```

Then open `index.html` again. (If your photos live outside this project, the page only finds them when opened straight from disk, not when hosted.)

## How photos fit the layout

The layout (`js/layouts.js`) is a fixed set of photo slots of different shapes: tall, wide and square. Each photo goes into the slot closest to its own shape, and is cropped a little to fit. With plenty of photos the crops are small; with just a few, the same photos come round again. When a screen's worth of layout scrolls away, its slots are refilled with the next photos, so a big folder keeps showing new ones.

Phone-sized screens (768px wide and under) use a separate layout.

## About overlay

Click the akariwall logo at the top left. The wall pauses and blurs, and an overlay shows the tagline, a short description and the credit. Click an empty part of the screen, the logo again, or press `Esc` to close it. Edit the description, links and credit in `index.html` (look for `class="about"`), and the tagline in `config.js`.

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

## Make it yours

Edit `config.js`: title, tagline, theme (`night` or `day`), background colour, drift speed, and whether to shuffle.

## Change the layout

Open `js/layouts.js`. Each section is a box on the grid, and each slot inside it is a spot for one photo. The numbers are `[column start, column span, row start, row span]`. Move things around, add slots, and reload.

## Put it online

It's a static site, so any static host works (Netlify, GitHub Pages, Vercel). Publish the folder as it is.

## Demo images

The wall starts with 60 paper-lamp illustrations (round lanterns, ball lamps, tall lanterns and clusters, in seven colours) in `images/`. They were generated for this project, and you are free to use and replace them.

## License

MIT, see [LICENSE](LICENSE).
