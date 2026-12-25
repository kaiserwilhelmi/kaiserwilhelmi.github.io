"""Turn template.html and the data blob into the two pages and space.js. No network and no other repos needed, so
tools/check_home_build.py can rebuild the committed pages from their own data and check nothing was edited by hand."""
import hashlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PLACEHOLDER = "/*__DATA__*/null"

ABOUT_DESC = "About Dawson Wilhelmi: controller and supply chain graduate focused on procurement analytics."
HOME_DESC = ("Procurement and supply chain analytics projects by Dawson Wilhelmi: industry input-cost tracking, supplier "
             "scorecard, forecast method comparison, electricity demand forecast, M5 sales forecast and a Monte Carlo add-in for Excel.")


def render(blob):
    """blob: the page data as JSON text (already escaped for a <script>). Returns {path relative to the repo: text}."""
    page = (HERE / "template.html").read_text()
    assert page.count(PLACEHOLDER) == 1
    page = page.replace(PLACEHOLDER, blob)
    assert page.count(f'content="{HOME_DESC}"') == 2, "HOME_DESC must match the template's description and og:description"

    # Browsers keep each file for a few minutes. Stamp the shared scripts, the theme and the font list with a short hash
    # of their contents, so a page never runs with an older copy of either one after an update.
    space = (HERE / "space.src.js").read_text()
    assert space.count("/*__LAND__*/null") == 1
    space = space.replace("/*__LAND__*/null", (HERE / "land.json").read_text().strip())
    for ref, text in (("/space.js", space), ("/fonts/fonts.css", (ROOT / "fonts" / "fonts.css").read_text()),
                      ("/theme.css", (ROOT / "theme.css").read_text()), ("/theme.js", (ROOT / "theme.js").read_text())):
        assert page.count(f'"{ref}"') == 1, ref
        page = page.replace(f'"{ref}"', f'"{ref}?v={hashlib.sha256(text.encode()).hexdigest()[:10]}"')

    # the same page, opened on the About view
    swaps = [('<html lang="en" data-view="hero">', '<html lang="en" data-view="about">', 1),
             ("<title>Dawson Wilhelmi · Projects</title>", "<title>Dawson Wilhelmi · About</title>", 1),
             ('<meta property="og:title" content="Dawson Wilhelmi · Projects">', '<meta property="og:title" content="Dawson Wilhelmi · About">', 1),
             (f'content="{HOME_DESC}"', f'content="{ABOUT_DESC}"', 2),
             ('<meta property="og:url" content="https://dawsonwilhelmi.com/">', '<meta property="og:url" content="https://dawsonwilhelmi.com/about/">', 1),
             ('<link rel="canonical" href="https://dawsonwilhelmi.com/">', '<link rel="canonical" href="https://dawsonwilhelmi.com/about/">', 1)]
    about = page
    for old, new, n in swaps:
        assert about.count(old) == n, old
        about = about.replace(old, new)
    return {"index.html": page, "about/index.html": about, "space.js": space}


def blob_of(page):
    """The data blob inside a built page: the text that stands where the template has its placeholder."""
    t = (HERE / "template.html").read_text()
    i = t.index(PLACEHOLDER)
    pre, post = t[t.rindex("\n", 0, i):i], t[i + len(PLACEHOLDER):t.index("\n", i)]
    assert page.count(pre) == 1, pre
    a = page.index(pre) + len(pre)
    b = page.index(post, a)
    return page[a:b]
