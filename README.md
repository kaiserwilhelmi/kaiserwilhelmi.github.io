# dawsonwilhelmi.com

Source for my portfolio site of purchasing and supply chain tools, served by GitHub Pages.

- `index.html` (Projects) and `about/index.html` (About): one page with two views, both built from `home/template.html` by `home/build.py` (see the note at the top of that file). Edit the About text in the template, not in `about/index.html`. `space.js`: the Earth graphic both pages share, built from `home/space.src.js` by the same script. `404.html`: the page shown for a wrong address.
- `forecast-compare/`: Forecast Method Comparison (its README covers the build and tests).
- `murky-cube/`: the page for Murky Cube, a Monte Carlo add-in for Excel. `demo.js` runs the add-in's sample workbook in the browser (on this page and the Projects card); `version.json` is the file the add-in reads at start-up to see whether a newer version is out, so update its version and notes with each release. The add-in itself is downloaded from the Releases of the `murky_cube` repository.
- `loot-ledger/`: Loot Ledger, a side project for the game Tibia.
- `theme.css`, `theme.js`: the site theme every page loads (see Theme below).
- `fonts/`: the site's fonts, served from here instead of Google Fonts.
- `tools/check_theme.py`: checks that every page is on the theme.
- `tools/check_home_build.py`: checks that `index.html`, `about/index.html` and `space.js` are exactly what `home/build.py` makes from `home/template.html` (runs on each pull request, `.github/workflows/home-build-check.yml`). Edit the template, never the built pages.
- Industry Market Watch and Supplier Scorecard live in their own repositories and are served at `/market-watch/` and `/supplier-scorecard/`.

## Theme

Every page on the site uses one shared look, set in two files at the root of this repo: `theme.css` (colors, fonts, the site header, the skip link) and `theme.js` (the stars behind the top of the page). Market Watch and the Scorecard live in their own repos but load the same two files by absolute path.

- Each page loads `/fonts/fonts.css`, then `/theme.css` before its own styles, and `/theme.js` at the end.
- Each page uses the shared header markup (`<header class="dw-site">`), footer (`<footer class="dw-foot">`) and skip link (`class="dw-skip"`).
- Each page sizes its outer wrapper with the page frame from `theme.css` (`max-width: var(--dw-frame)`, `padding: 0 var(--dw-gutter)`), so the header and content line up from page to page. Page titles use `--dw-h1`, the paragraph under a title `--dw-lede`, and the space under the header `--dw-top`.
- A page takes every color and font from a theme token with a fallback, for example `--bg: var(--ink, #080c15);`.
- `theme.js` also plays a small effect on some pages as they open (the meteor and cost map on Projects, the coordinates on About, the satellite on the 404 page, the Market Watch cards and sparklines, the M5 rank). Each one picks its page by address or by an element only that page has, is skipped for visitors who ask for reduced motion, and never changes a word or number the page wrote, even for a moment. Their styles sit at the end of `theme.css`.
- To change the look of the whole site, edit `theme.css` only. `404.html` is the smallest page on the theme; start a new page from it.
- `tools/check_theme.py` checks every page against these rules and runs on each pull request (`.github/workflows/theme-check.yml`).

## Rights

© 2026 Dawson Wilhelmi. All rights reserved. The code is public so it can be read; it is not licensed for reuse. Data belongs to its publishers and is used under their terms, credited on each page. The Loot Ledger item data comes from TibiaWiki under CC BY-SA 3.0. The fonts in `fonts/` are under the SIL Open Font License (`fonts/OFL.txt`).
