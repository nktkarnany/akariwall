# akariwall

An endless wall of glowing photos for your TV, party or desk.

Your photos drift slowly past, each one glued on washi paper and lit from behind like an akari paper lamp. Neighbouring columns move in opposite directions. Leave it running on a TV, or scroll to speed it up.

No build step, no libraries, no account. It's plain HTML, CSS and JavaScript.

## Try it with your own photos

**Quickest:** open `index.html`, click **Choose folder** and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded anywhere; the photos stay on your computer.

**Make it permanent:** put your photos in the `images/` folder, then run:

```bash
node scripts/scan.js
```

That writes the list of photos to `photos.js`. To scan another folder:

```bash
node scripts/scan.js ~/Pictures/party
```

Then open `index.html` again. (If your photos live outside this project, the page only finds them when opened straight from disk, not when hosted.)

## Party mode

Click **Party mode** or press `P`. It goes fullscreen, hides the controls and the cursor, and asks the screen to stay awake. Press `P` or `Esc` to leave.

| Key | Does |
| --- | --- |
| `P` | party mode on or off |
| `F` | fullscreen on or off |
| `T` | day or night look |

Open `index.html?party` to start with the controls already hidden.

## Make it yours

Edit `config.js`: title, tagline, theme (`night` or `day`), number of columns, drift speed, and whether to shuffle.

## Put it online

It's a static site, so any static host works (Netlify, GitHub Pages, Vercel). Publish the folder as it is.

## Demo images

The pictures in `images/` are generated lantern illustrations made for this project, free for you to use and replace.

## License

MIT, see [LICENSE](LICENSE).
