#!/usr/bin/env node
// Lists the images in a folder and writes them to photos.js.
//
//   node scripts/scan.js              -> scans ./images
//   node scripts/scan.js ~/Pictures/party

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const folder = path.resolve(process.argv[2] || path.join(root, "images"));
const extensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"]);

if (!fs.existsSync(folder)) {
  console.error(`Folder not found: ${folder}`);
  process.exit(1);
}

const files = fs
  .readdirSync(folder, { recursive: true })
  .filter((file) => extensions.has(path.extname(file).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.error(`No images found in ${folder}`);
  process.exit(1);
}

const paths = files.map((file) =>
  path.relative(root, path.join(folder, file)).split(path.sep).join("/")
);

fs.writeFileSync(
  path.join(root, "photos.js"),
  `window.AKARI_PHOTOS = ${JSON.stringify(paths, null, 2)};\n`
);

console.log(`Wrote ${paths.length} photos to photos.js`);
