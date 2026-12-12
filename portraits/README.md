# Commander portraits

Every built-in commander's portrait is a public-domain (or CC0) painting, print, mosaic or photograph from Wikimedia Commons, cropped to the face. `CREDITS.md` lists each work, its artist, date, licence and Commons page.

To use your own art instead:

1. Save the image as `portraits/<commander id>.webp` (or .png / .jpg). Square, at least 256×256, face in the upper third.
2. List it in `manifest.json`: `{ "ysolde": "ysolde.webp" }`. Entries there override the built-in ones.
3. Reload. Every list, card, report and the Studio use the picture. Custom commanders from the Creator keep their generated portrait.

Commander ids are the first field of each row in `commanders.js` (and `cmd.id` in `nations.js`).
Use only art you made or have the rights to use.
