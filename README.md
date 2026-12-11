<p align="center">
  <img src="docs/logo.png" alt="akariwall logo: an amber paper lantern" width="120">
</p>

# akariwall

A slow, endless wall of your photos for any screen.

**[See the live demo](https://akariwall.art/)** · Free and open source (MIT)

<p align="center">
  <img src="docs/akariwall-app.jpg" alt="akariwall in a browser: photos of paper lamps framed like lanterns, drifting over a dark purple wall, with the logo top left and three icons top right" width="900">
</p>

Pick a folder of photos and they drift up the screen on a hand-made grid, each one framed like a paper lamp. Leave it running on a TV, a lobby screen or a gallery wall. Your photos stay on your computer.

**What you need:** a computer or PC stick running Chrome, plugged into the screen. Most smart-TV browsers can't pick a folder, so for those host your own copy (see [For developers](#for-developers)). It shows photos only: no video, prices or promo text.

## Try it with your photos

Open the demo (or `index.html` from this repo), click the folder icon and pick a folder of photos. You can also drop photos or a whole folder onto the page. Nothing is uploaded. The photos are saved in that browser on that computer, so they're still there after a restart, until you click the lamp icon to go back to the demo lamps. On a shared or venue computer, click it when you're done.

**How many photos?** About 250 is ideal: enough that the same photo rarely comes back while people are watching. Fewer than about 60 will repeat quickly.

Photos picked this way stay on that device. To show the same photos on every screen, put them in `images/` (see [For developers](#for-developers)).

## For events and venues

**Fullscreen.** Press `K` (or click the sparkle icon). The wall fills the screen, every control and the cursor hide, and the screen is asked to stay awake (the browser may refuse). Press `K` or `Esc` to come back. Add `?fullscreen` to the address to start with the controls hidden.

**Captions.** Put a `captions.txt` in the folder you pick, one line per photo:

```
# file name | caption
keynote-01.jpg | Opening keynote, Main Hall
keynote-02.jpg | Panel: The Future of Light
```

Hosting the photos yourself? List them in `captions.js` instead. Set `captions` in `config.js` to `"always"` (default), `"hover"` or `"off"`.

**Branding.** Your event name needs no code: add it to the address, for example `https://akariwall.art/?title=Acme%20Summit&brand&fullscreen`. For a logo, host your own copy and set `logo` (a path like `images/logo.svg`) and `showBrand: true` in `config.js`.

**Settings in the address.** `title`, `brand`, `speed` (0.5 is slower), `size` (1.5 makes photos 50% bigger), `captions` (`always`, `hover` or `off`), `captionsize` (1.5 is 50% bigger), `theme` (`night` or `day`) and `bg` (a hex colour), joined with `&`.

## For a screen that runs all day

- **Use a computer you can leave on.** A laptop on mains power or a PC stick. Turn off its sleep and screen saver.
- **Pick the photos once.** The browser remembers them, so they come back after a restart.
- **Start it by itself.** Make a shortcut that opens Chrome full screen on the wall, and put it in the computer's startup folder. On Windows: `chrome.exe --kiosk "https://akariwall.art/?fullscreen"` (press `Win+R`, type `shell:startup`, and put the shortcut there). Chrome's `--kiosk` flag works the same way on Mac and Linux. I haven't tried every setup, so test yours before the day.
- **Several screens.** Each computer keeps its own photos, so repeat the steps on each, or host one copy with the photos in `images/` and open it on all of them.
- **Changing the photos.** Pick the folder again, or edit `images/` and run `node scripts/scan.js` if you host it yourself.

## Keys and colours

| Key | Does |
| --- | --- |
| `K` | fullscreen on or off: hides the controls, shows your logo in the corner |
| `T` | day or night look |
| `+` / `-` | make the photos bigger or smaller, like the photo size buttons in settings (remembered in that browser) |
| `Space` | pause or continue the drift |

The settings icon (three sliders, top right) holds the photo size, the night or day look and the background colour: type a hex colour (`#1a0f2e`) or pick one. Light colours switch to the day look automatically. Link straight to one with `?bg=2a1608`.

## Where it works

These are AI-generated mockups (made with Google Gemini): the rooms, the people and the photos on the walls are not real. The screens show the real app, and names like "Your Company" are placeholders.

**A party or reception.** The wall is background, like a fireplace. Guests talk, and the pictures drift by.

<p align="center">
  <img src="docs/party.jpg" alt="Guests mingling at an evening reception under string lights, a wall screen showing photos of flowers, cake and dinner tables" width="760">
</p>

**A theatre or venue before the show.** Play it while the audience takes their seats.

<p align="center">
  <img src="docs/preshow.jpg" alt="A historic theatre auditorium with a screen above the stage curtain showing stage and lighting photos" width="760">
</p>

**A conference or trade-show booth.** Keep your event or company name in the corner (see Branding below).

<p align="center">
  <img src="docs/booth.jpg" alt="A trade-show booth with visitors at the counter and a wall screen showing conference photos" width="760">
</p>

**A museum or gallery.** A caption on every picture, on a light background. Captions are larger in fullscreen, and `captionSize` makes them bigger still.

<p align="center">
  <img src="docs/museum.jpg" alt="A bright art gallery with a wall screen showing captioned pictures on a cream background, beside framed paintings" width="760">
</p>

**A cafe or shop.** Photos of your food and drinks on a warm background above the counter. Photos only, so no prices or offers.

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

The 60 paper-lamp pictures in `images/` are vector illustrations made for this project, not photos. You're free to use and replace them.

## License

MIT, see [LICENSE](LICENSE).

The MIT license covers the code. The pictures in `docs/` are AI-generated (with Google Gemini) to illustrate the project; please don't use them to train machine learning models.
