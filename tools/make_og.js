/* Draws the link preview images: the 1200 x 630 pictures that LinkedIn, text messages and chat apps show for a link.

   og/home.png is for the home and About pages, and og/<tool>.png is one per tool. Each has the page's name and one line
   about it on the left and a real view of the page on the right, on the Night sky backdrop from /theme.css and /theme.js.
   og.png at the root is a copy of og/home.png, for Loot Ledger and for links shared before the pictures had their own names.

   Run:  node tools/make_og.js [base]
     base is where the site is being served. The default is https://dawsonwilhelmi.com, so run it after a change is live,
     or pass a local copy such as http://127.0.0.1:8090.
   Needs Playwright (npm i playwright, then npx playwright install chromium). */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = (process.argv[2] || "https://dawsonwilhelmi.com").replace(/\/$/, "");
const ROOT = path.resolve(__dirname, "..");
const SITE = "dawsonwilhelmi.com";

/* page: the page to picture.  at: the part of it that goes at the top of the picture.  up: how far above that part to start.
   wait: something that is only on the page once it has started drawing.  done: true once it has finished (optional). */
const CARDS = [
  { out: "og/home.png", title: "Dawson Wilhelmi", line: "Purchasing and supply chain tools",
    sub: "Controller · B.S. in Business Administration with a focus in Global Supply Chain Management", url: SITE,
    page: "/", at: "#stage", up: 14, wait: "#stage svg" },
  { out: "og/market-watch.png", title: "Industry Market Watch", line: "80 monthly costs for 17 industries, each with a 6-month forecast and a rating",
    url: SITE + "/market-watch", page: "/market-watch/", at: "#ind", up: 64, wait: "#ind tbody tr" },
  { out: "og/supplier-scorecard.png", title: "Supplier Scorecard", line: "A made-up distributor's 12 suppliers, scored on delivery, fill rate, quality, invoicing and price",
    url: SITE + "/supplier-scorecard", page: "/supplier-scorecard/", at: ".sc-table", up: 70, wait: ".sc-table tbody tr" },
  { out: "og/forecast-compare.png", title: "Forecast Method Comparison", line: "Up to 14 forecasting methods tested on one series, with a forecast and a tested range",
    url: SITE + "/forecast-compare", page: "/forecast-compare/", at: "#answer", up: 18, wait: "#ch1 svg",
    done: () => !document.querySelector("main.pre") && !document.querySelector("#kpis .rb") },
  { out: "og/electricity-forecast.png", title: "Electricity Demand Forecast", line: "13 U.S. grid regions, 31 days ahead, a new forecast every day",
    url: SITE + "/electricity_forecast", page: "/electricity_forecast/", at: ".board", up: 14, wait: "#chart svg" },
  { out: "og/m5-forecast.png", title: "M5 Forecasting", line: "Daily sales for 3,049 Walmart products in 10 stores",
    url: SITE + "/m5-forecast", page: "/m5-forecast/", at: "#chart", up: 84, wait: "#chart svg" },
  { out: "og/seer.png", title: "Seer", line: "A free Monte Carlo simulation add\u2011in for Excel on Windows",   // \u2011 is a hyphen that does not break the line
    url: SITE + "/seer", page: "/seer/", at: "figure img", up: 18, wait: "figure img" },
];

const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* The picture's own page. It is served from the site's address so that /theme.css, /theme.js and the fonts load as they do on the site. */
const cardHtml = (c, shot) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/theme.css">
<style>
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: var(--ink); }
.txt { position: absolute; left: 64px; top: 0; width: 448px; height: 630px; box-sizing: border-box; padding: 60px 0 56px; display: flex; flex-direction: column; }
.who { font: 600 26px/1.2 var(--f-head); color: var(--paper); }
h1 { font: 600 ${c.sub ? 76 : 62}px/1.06 var(--f-head); letter-spacing: -0.02em; color: var(--paper); margin: auto 0 20px; }
.line { font: 400 28px/1.36 var(--f-body); color: var(--pencil); margin: 0; }
.sub { font: 400 22px/1.4 var(--f-body); color: var(--faint); margin: 14px 0 0; text-wrap: pretty; }
.url { margin-top: auto; font: 400 18px/1 var(--f-num); color: var(--steel); white-space: nowrap; }
.view { position: absolute; left: 556px; top: 78px; width: 740px; height: 640px; border: 1px solid var(--rule); border-radius: 14px; overflow: hidden; background: var(--ink); box-shadow: 0 24px 70px rgba(0, 0, 0, .55); }
.view img { display: block; width: 100%; }
</style></head><body>
<div class="txt">${c.sub ? "" : '<div class="who">Dawson Wilhelmi</div>'}<h1>${esc(c.title)}</h1><p class="line">${esc(c.line)}</p>${c.sub ? `<p class="sub">${esc(c.sub)}</p>` : ""}<div class="url">${esc(c.url)}</div></div>
<div class="view"><img alt="" src="data:image/png;base64,${shot.toString("base64")}"></div>
<script src="/theme.js"></script></body></html>`;

(async () => {
  const browser = await chromium.launch();
  fs.mkdirSync(path.join(ROOT, "og"), { recursive: true });
  for (const c of CARDS) {
    // 1. the view of the real page: an 880 x 760 window, starting just above the part named in "at"
    const page = await browser.newPage({ viewport: { width: 880, height: 760 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await page.goto(BASE + c.page, { waitUntil: "load" });
    await page.waitForSelector(c.wait, { state: "attached", timeout: 60000 });
    if (c.done) await page.waitForFunction(c.done, null, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    await page.evaluate(({ at, up }) => { const y = document.querySelector(at).getBoundingClientRect().top + scrollY - up; scrollTo(0, Math.max(0, y)); }, { at: c.at, up: c.up });
    await page.waitForTimeout(500);
    const shot = await page.screenshot({ type: "png" });
    await page.close();

    // 2. the picture: name and line on the left, the view on the right
    const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await card.route("**/og-card.html", r => r.fulfill({ contentType: "text/html; charset=utf-8", body: cardHtml(c, shot) }));
    await card.goto(BASE + "/og-card.html", { waitUntil: "load" });
    await card.evaluate(() => document.fonts.ready);
    await card.waitForTimeout(400);
    await card.screenshot({ path: path.join(ROOT, c.out), type: "png" });
    await card.close();
    console.log(c.out, fs.statSync(path.join(ROOT, c.out)).size, "bytes");
  }
  fs.copyFileSync(path.join(ROOT, "og", "home.png"), path.join(ROOT, "og.png"));
  await browser.close();
})().catch(e => { console.error(String(e)); process.exit(1); });
