# akariwall

A slow, endless wall of your photos for any screen.

**[See the live demo](https://nktkarnany.github.io/akariwall/)** · Free and open source (MIT)

<p align="center">
  <img src="docs/party.jpg" alt="An evening reception in a brick loft with string lights, guests chatting, and a wall screen showing akariwall's photo wall" width="900">
</p>

Pick a folder of photos and they drift up the screen on a hand-made grid, each one framed like a paper lamp. Leave it running on a TV, a lobby screen or a gallery wall. Your photos stay on your computer.

## Where it works

The screens show the real app. Everything else in these pictures, the rooms, the people and the photos on the wall, is AI-generated (with Google Gemini), and names like "Your Company" are placeholders.

**A party or reception.** The wall is background, like a fireplace. Guests talk, and the pictures drift by.

<p align="center">
  <img src="docs/party.jpg" alt="Guests mingling at an evening reception under string lights, a wall screen showing photos of flowers, cake and dinner tables" width="760">
</p>

**A theatre or venue before the show.** Play it while the audience takes their seats.

<p align="center">
  <img src="docs/preshow.jpg" alt="A historic theatre auditorium with a screen above the stage curtain showing stage and lighting photos" width="760">
</p>

**A conference or trade-show booth.** Put your company name in the corner.

<p align="center">
  <img src="docs/booth.jpg" alt="A trade-show booth with visitors at the counter and a wall screen showing conference photos" width="760">
</p>

**A museum or gallery.** A caption on every picture, on a light background.

<p align="center">
  <img src="docs/museum.jpg" alt="A bright art gallery with a wall screen showing captioned pictures on a cream background, beside framed paintings" width="760">
</p>

**A cafe or shop.** Your menu favourites on a warm background above the counter.

<p align="center">
  <img src="docs/cafe.jpg" alt="A cafe with a wall screen above the counter showing food and drink photos, a barista and two customers" width="760">
</p>

**And on a phone,** in any colour you like (here with the demo lamps):

<p align="center">
  <img src="docs/phone.jpg" alt="The wall on a phone, showing the top bar and a few larger photos" width="300">
</p>

<p align="center">
  <img src="docs/colours.jpg" alt="Four versions of the wall: night, day, a dark brown background and a dark teal background" width="760">
</p>

## Try it with your photos

Open the demo (or `index.html` from this repo), click the folder icon and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded, and they're remembered in that browser. Click the lamp icon to go back to the demo lamps.

Photos picked this way stay on that device. To show the same photos on every screen, put them in `images/` (see [For developers](#for-developers)).

## For events and venues

**Fullscreen.** Press `K` (or click the sparkle icon). The wall fills the screen, every control and the cursor hide, and the screen is kept awake where the browser allows. Press `K` or `Esc` to come back. Add `?fullscreen` to the address to start with the controls hidden.

**Captions.** Put a `captions.txt` in the folder you pick, one line per photo:

```
# file name | caption
keynote-01.jpg | Opening keynote, Main Hall
keynote-02.jpg | Panel: The Future of Light
```

Hosting the photos yourself? List them in `captions.js` instead. Set `captions` in `config.js` to `"always"` (default), `"hover"` or `"off"`.

**Branding.** In `config.js`, set `title` to your event name and `logo` to your logo's path. Set `showBrand: true` to keep them in the corner in fullscreen.

## Keys and colours

| Key | Does |
| --- | --- |
| `K` | fullscreen on or off: hides the controls, shows your logo in the corner |
| `T` | day or night look |
| `Space` | pause or continue the drift |

The palette icon sets the background: type a hex colour (`#1a0f2e`) or pick one. Light colours switch to the day look automatically. Link straight to one with `?bg=2a1608`.

## Make it yours

Everything is in `config.js`: title, tagline, about text, logo, theme, background, captions, speed and shuffle. Click the logo in the app to show the tagline and about text.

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

The MIT license covers the code. The pictures in `docs/` are AI-generated (with Google Gemini) to illustrate the project; please don't use them to train machine learning models.
