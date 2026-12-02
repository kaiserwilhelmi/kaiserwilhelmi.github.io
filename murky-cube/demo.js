/* A small Monte Carlo run in the browser, to show what Murky Cube does in Excel.
   The model is the add-in's sample workbook (LandedCost-sample.xlsx): the landed cost per usable unit of 2,400 imported
   office chairs, bought in US dollars and booked in Canadian dollars. Every input is SAMPLE DATA, made up for practice.
   The workbook also rank-correlates ocean freight and damage rate with lead time. This preview leaves those two
   correlations out, so its numbers come close to the add-in's but are not equal to them.
   Used by /murky-cube/ (full panel) and the Projects page card (compact). Checked against check_demo.py (numpy). */
(function () {
  "use strict";
  // mulberry32: small seeded generator, fine for a picture (the add-in itself uses MRG32k3a)
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function normal(u) { var a = u(), b = u(); return Math.sqrt(-2 * Math.log(1 - a)) * Math.cos(2 * Math.PI * b); }
  function gamma(u, k) { // Marsaglia and Tsang (2000)
    if (k < 1) return gamma(u, k + 1) * Math.pow(u(), 1 / k);
    var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) { var x = normal(u), v = 1 + c * x; if (v <= 0) continue; v = v * v * v; var w = u();
      if (Math.log(1 - w) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; }
  }
  function pert(u, a, m, b) { var al = 1 + 4 * (m - a) / (b - a), be = 1 + 4 * (b - m) / (b - a), x = gamma(u, al), y = gamma(u, be); return a + (b - a) * x / (x + y); }
  function tri(u, a, m, b) { var p = u(), f = (m - a) / (b - a); return p < f ? a + Math.sqrt(p * (b - a) * (m - a)) : b - Math.sqrt((1 - p) * (b - a) * (b - m)); }
  var LN_S2 = Math.log(1 + (900 * 900) / (4200 * 4200)), LN_M = Math.log(4200) - LN_S2 / 2;

  // One trial of the sample model. Cell references are the workbook's.
  function trial(u) {
    var units = 2400;                                                   // B5, decision held at 2,400
    var price = tri(u, 170, 185, 215);                                  // B6 USD/unit
    var ocean = Math.exp(LN_M + Math.sqrt(LN_S2) * normal(u));          // B7 USD/container
    var p = u(), perBox = p < 0.2 ? 112 : p < 0.7 ? 120 : 128;          // B8 custom table
    var duty = pert(u, 0.04, 0.056, 0.09);                              // B9
    var fx = 1.38 + 0.03 * normal(u);                                   // B10 CAD per USD
    var inland; do { inland = 1100 + 150 * normal(u); } while (inland < 600); // B11, truncated below 600
    var damage = pert(u, 0.005, 0.015, 0.05);                           // B12
    var lead = 25 + gamma(u, 4) * 3 + 3;                                // B13 + B15 (customs 3 days)
    var boxes = Math.ceil(units / perBox), goods = units * price * fx;
    var total = goods + goods * duty + boxes * ocean * fx + boxes * inland + units * lead * 0.08;
    return total / (units * (1 - damage));                              // B28 CAD per usable unit
  }

  function pct(sorted, q) { var h = (sorted.length - 1) * q, i = Math.floor(h); return sorted[i] + (h - i) * ((sorted[i + 1] === undefined ? sorted[i] : sorted[i + 1]) - sorted[i]); } // Hyndman-Fan 7
  function sim(n, seed) { var u = rng(seed), out = new Float64Array(n); for (var i = 0; i < n; i++) out[i] = trial(u); return out; }

  var LO = 290, HI = 420, BINS = 52;
  function money(v) { return "$" + v.toFixed(2); }

  function mount(root) {
    var compact = root.hasAttribute("data-compact"), N = compact ? 5000 : 10000;
    var W = 560, H = compact ? 200 : 240, L = 8, R = 8, T = 10, B = 26;
    root.innerHTML =
      '<div class="mc-bar"><button type="button" class="mc-run">Run ' + N.toLocaleString("en-US") + ' trials</button>' +
      '<label class="mc-tgt">Chance the cost stays under <span class="mc-in">$<input type="number" inputmode="decimal" step="1" min="' + LO + '" max="' + HI + '" value="350" aria-label="Target landed cost per unit, Canadian dollars"></span></label></div>' +
      '<div class="mc-chart"></div><p class="mc-cap">Landed cost per usable chair, Canadian dollars. Sample data, made up for practice.</p><dl class="mc-stats" aria-live="polite"></dl>';
    var btn = root.querySelector(".mc-run"), inp = root.querySelector("input"), chart = root.querySelector(".mc-chart"), stats = root.querySelector(".mc-stats");
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var data = null, shown = 0, seed = 12345, timer = null;
    var x = function (v) { return L + (v - LO) / (HI - LO) * (W - L - R); };

    function draw() {
      var vals = data.subarray(0, shown), counts = new Array(BINS).fill(0), bw = (HI - LO) / BINS, tgt = +inp.value;
      for (var i = 0; i < vals.length; i++) { var k = Math.floor((vals[i] - LO) / bw); if (k >= 0 && k < BINS) counts[k]++; }
      var mx = Math.max(1, Math.max.apply(null, counts)) , s = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Frequency chart of landed cost per usable unit across ' + shown + ' trials">';
      for (var g = 300; g <= 400; g += 20) s += '<line x1="' + x(g) + '" x2="' + x(g) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--rule, #25324a)"/><text x="' + x(g) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="var(--faint, #7d89a1)">$' + g + "</text>";
      for (var j = 0; j < BINS; j++) { if (!counts[j]) continue; var v0 = LO + j * bw, hh = counts[j] / mx * (H - T - B), under = v0 + bw <= tgt;
        s += '<rect x="' + (x(v0) + 0.5).toFixed(1) + '" y="' + (H - B - hh).toFixed(1) + '" width="' + (x(v0 + bw) - x(v0) - 1).toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="var(--steel, #7cc7f2)" fill-opacity="' + (under ? 0.85 : 0.3) + '"/>'; }
      if (tgt > LO && tgt < HI) s += '<line x1="' + x(tgt) + '" x2="' + x(tgt) + '" y1="' + (T - 4) + '" y2="' + (H - B) + '" stroke="var(--paper, #eef2f8)" stroke-width="1.5" stroke-dasharray="4 3"/>';
      chart.innerHTML = s + "</svg>";
      var sorted = Array.prototype.slice.call(vals).sort(function (a, b) { return a - b; }), sum = 0, below = 0;
      for (var m = 0; m < vals.length; m++) { sum += vals[m]; if (vals[m] < tgt) below++; }
      stats.innerHTML = '<div><dt>Trials</dt><dd class="num">' + shown.toLocaleString("en-US") + "</dd></div>" +
        '<div><dt>Mean</dt><dd class="num">' + money(sum / vals.length) + "</dd></div>" +
        '<div><dt>P10</dt><dd class="num">' + money(pct(sorted, 0.1)) + "</dd></div>" +
        '<div><dt>P50</dt><dd class="num">' + money(pct(sorted, 0.5)) + "</dd></div>" +
        '<div><dt>P90</dt><dd class="num">' + money(pct(sorted, 0.9)) + "</dd></div>" +
        '<div><dt>Under $' + (isFinite(tgt) ? tgt : "") + '</dt><dd class="num">' + (100 * below / vals.length).toFixed(1) + "%</dd></div>";
    }
    function run() {
      clearInterval(timer); data = sim(N, seed); seed = (seed * 48271) % 2147483647;
      if (reduce) { shown = N; draw(); return; }
      shown = 0; var step = Math.ceil(N / 60);
      timer = setInterval(function () { shown = Math.min(N, shown + step); draw(); if (shown === N) clearInterval(timer); }, 30);
    }
    btn.addEventListener("click", function () { run(); btn.textContent = "Run again with a new seed"; });
    inp.addEventListener("input", function () { if (data && shown) draw(); });
    data = sim(N, seed); shown = N; draw(); seed = (seed * 48271) % 2147483647;
  }
  window.MurkyDemo = { trial: trial, sim: sim, pct: pct };
  // The panel's styles live here so the Projects card and /murky-cube/ share one copy. Theme names only, with fallbacks.
  var CSS = ".mc-bar { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; }\n" +
    ".mc-run { font: 600 15px var(--f-body, sans-serif); color: var(--paper, #eef2f8); background: transparent; border: 1px solid var(--steel, #7cc7f2); border-radius: 4px; min-height: 40px; padding: 0 14px; cursor: pointer; }\n" +
    ".mc-run:hover { background: rgba(124, 199, 242, .12); }\n" +
    ".mc-tgt { font-size: 14px; color: var(--pencil, #aab5c7); display: inline-flex; align-items: center; gap: 8px; }\n" +
    ".mc-in { display: inline-flex; align-items: center; gap: 2px; color: var(--paper, #eef2f8); }\n" +
    ".mc-in input { width: 5.5em; font: 15px var(--f-num, monospace); color: var(--paper, #eef2f8); background: var(--ink, #080c15); border: 1px solid var(--rule, #25324a); border-radius: 4px; padding: 6px 8px; }\n" +
    ".mc-chart svg { display: block; width: 100%; height: auto; }\n" +
    ".mc-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; margin: 0; }\n" +
    "@media (max-width: 600px) { .mc-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } }\n" +
    ".mc-stats div { border-top: 1px solid var(--rule, #25324a); padding-top: 6px; }\n" +
    ".mc-stats dt { font-size: 12px; color: var(--faint, #7d89a1); } .mc-stats dd { margin: 0; font-size: 15px; color: var(--paper, #eef2f8); }\n" +
    ".mc-cap { font-size: 13px; color: var(--faint, #7d89a1); margin: 0; }";
  function boot() {
    if (!document.getElementById("mc-css")) { var st = document.createElement("style"); st.id = "mc-css"; st.textContent = CSS; document.head.appendChild(st); } var els = document.querySelectorAll("[data-murky-demo]"); for (var i = 0; i < els.length; i++) mount(els[i]); }
  if (typeof document !== "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot(); }
})();
