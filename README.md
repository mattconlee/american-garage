# American Garage Doors

A concept site by Big Blue Web Services for a garage door company. The company, its people, prices and reviews are made up. Live since December 28, 2026 at https://americangarage.bigblueweb.com. Every page says `noindex`, so search engines leave it alone.

## What's in it

- `site/` is the finished website. It is plain HTML, CSS and JavaScript and needs no build step to host.
- `source/build.js` and `source/lib.js` hold all the words and page layouts. Run `node source/build.js` to rewrite the pages in `site/`.
- `source/render/garage.py` draws the garage interior and the close-ups of parts with Blender (`pip install bpy`), for example `python garage.py inside out.png 1 56`.

## How the main pieces work

- `site/assets/js/door.js` draws every door from a short description: style, windows, color and hardware.
- `site/assets/js/scene.js` sets the doors into the house photos and opens and closes them. The corner positions of each garage opening are at the top of the file.
- `site/assets/js/designer.js` runs the design page. A homeowner's photo stays in their browser and is never uploaded.
- `site/assets/js/site.js` runs the menu, the home page door, the repair helper and the forms. The forms check what's typed but send nothing.

## Publish a change

1. Run `node source/build.js`. It rewrites the pages and stamps the styles and scripts, so returning visitors get the new ones.
2. Upload everything in `site/`, including the hidden `.htaccess`, with the Hostinger CLI: `hostinger up site --domain americangarage.bigblueweb.com --yes`
3. Clear the site's cache in Hostinger. Pictures are cached for 30 days, so skipping this leaves old ones showing.

## To turn it into a real client's site

1. Change the name, phone and hours in `source/lib.js`, and the towns and prices in `source/build.js`.
2. The price sums for the designer are in `price()` at the bottom of `door.js`.
3. Connect the forms to email. Look for `data-demo` in `site.js`.
4. Replace the sample reviews with real ones, and change the address at `LIVE` and remove `noindex` in `source/lib.js` and the `X-Robots-Tag` line in `site/.htaccess`.

## Credits

- Photographs from Pexels: 36777845 (farmhouse), 3631733 (brick house), 7578862 (ranch), 106399 (house at dusk), 19962152, 9794375, 28453365 and 37907538 (commercial doors).
- Fonts: Jost and Public Sans, both under the SIL Open Font License, hosted with the site.
- The county map is reused from the American Buildings and Barns concept site.
- Garage interiors, parts and the doors themselves were made for this site.
