"""Check that index.html, about/index.html and space.js are exactly what home/build.py makes from home/template.html.

The pages carry a copy of their data, which home/build.py takes from the Market Watch and Scorecard repos. This check
reuses the data already inside the committed index.html, so it needs neither repo: it fails only when the template,
the theme files or space.src.js changed without a rebuild, or when a built page was edited by hand.
Run: python tools/check_home_build.py   (exit code 1 on a mismatch)"""
import difflib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "home"))
from render import render, blob_of  # noqa: E402

blob = blob_of((ROOT / "index.html").read_text())
bad = 0
for rel, want in render(blob).items():
    have = (ROOT / rel).read_text()
    if have != want:
        bad += 1
        print(f"{rel} differs from a fresh build of home/template.html. Run home/build.py and commit the result.")
        for line in list(difflib.unified_diff(have.splitlines(), want.splitlines(), "committed", "fresh build", n=0, lineterm=""))[:20]:
            print("   ", line[:200])
print("home build check:", "FAIL" if bad else "OK")
sys.exit(1 if bad else 0)
