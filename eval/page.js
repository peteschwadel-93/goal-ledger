/* Turns eval.json into the static page served at /eval.html, in the dashboard's own colours and type. */
module.exports = function page(E) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sg = (x, d = 2) => x == null ? "–" : (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(d);
  const pc = (x, d = 1) => x == null ? "–" : sg(x * 100, d) + "%";
  const cls = x => x == null ? "" : x > 0 ? "up" : x < 0 ? "dn" : "";
  const recRow = (lab, r) => `<tr><td>${esc(lab)}</td><td class="n">${r.n}</td><td class="n">${r.won} <span class="o">of ${r.expected}</span></td>` +
    `<td class="n ${cls(r.units)}">${sg(r.units)}u</td><td class="n">${pc(r.roi)} <span class="o">±${r.noise == null ? "–" : (r.noise * 100).toFixed(0)}</span></td></tr>`;
  const recTable = rows => `<div class="tw"><table><thead><tr><th></th><th class="n">Bets</th><th class="n">Won</th><th class="n">Units</th><th class="n">Return</th></tr></thead><tbody>${rows.map(r => recRow(r[0], r[1])).join("")}</tbody></table></div>`;
  const L = E.lists, R = E.rules, M = E.model;
  const clvRow = (lab, c) => `<tr><td>${esc(lab)}</td><td class="n">${c.moved}</td><td class="n ${cls(c.priceMove)}">${pc(c.priceMove)} <span class="o">±${c.priceMoveNoise == null ? "–" : (c.priceMoveNoise * 100).toFixed(1)}</span></td><td class="n">${c.better} <span class="o">/ ${c.worse} / ${c.same}</span></td><td class="n">${pc(c.marketAlone)}</td><td class="n ${cls(c.marketMove)}">${c.marketMoved ? sg(c.marketMove * 100, 1) + " pts <span class=\"o\">±" + (c.marketMoveNoise == null ? "–" : (c.marketMoveNoise * 100).toFixed(1)) + " · " + c.marketMoved + "</span>" : "<span class=\"o\">from Dec 27</span>"}</td></tr>`;
  const ws = Object.keys(M.all.byModelWeight);
  const wRow = (lab, s) => `<tr><td>${esc(lab)} <span class="o">${s.n} lines</span></td>${ws.map(w => `<td class="n${+w === s.bestWeight ? " best" : ""}">${s.byModelWeight[w] == null ? "–" : s.byModelWeight[w].toFixed(4)}</td>`).join("")}</tr>`;
  const rg = E.ladderRungs, vk = Object.keys(E.volume).sort();
  const ruleNames = { current: "Current rule", modelWeight04: "Model weight 0.4", modelWeight06: "Model weight 0.6", bar1: "Edge bar 1 point", bar3: "Edge bar 3 points", gap08: "Agreement gap 8 points", cap2: "At most 2 a night", lines15only: "1.5 lines only", favouritesOnly: "Favourites only" };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Goal Ledger · Model check</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>
:root{--bg:#0e1216;--surface:#151b21;--line:#25303a;--ink:#e4ebf1;--soft:#bcc8d3;--muted:#8494a3;--accent:#6cc4f5;--up:#63d2b4;--dn:#ff6a5e;
--display:"Barlow Condensed","Arial Narrow",Arial,sans-serif;--body:"IBM Plex Sans",system-ui,sans-serif;--mono:"IBM Plex Mono",ui-monospace,Menlo,monospace}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 var(--body)}
main{max-width:1080px;margin:0 auto;padding:28px 16px 60px}
h1{font:700 34px/1.1 var(--display);letter-spacing:.02em;text-transform:uppercase;color:var(--accent);margin:0 0 6px}
h2{font:700 21px/1.2 var(--display);letter-spacing:.04em;text-transform:uppercase;color:var(--accent);margin:0 0 8px}
.sub{color:var(--muted);margin:0 0 22px}.sub a{color:var(--accent)}
section{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:20px 22px;margin:0 0 16px}
.note{color:var(--soft);font-size:14px;margin:0 0 12px;max-width:78ch}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14px}
th{font:500 11px/1.2 var(--body);text-transform:uppercase;letter-spacing:.1em;color:var(--muted);text-align:left;padding:10px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:9px 10px;border-bottom:1px solid var(--line)}tr:last-child td{border-bottom:0}
.n{text-align:right;font-family:var(--mono);white-space:nowrap}.o{color:var(--muted)}.up{color:var(--up)}.dn{color:var(--dn)}
td.best{color:var(--up);font-weight:500}
.flags li{margin:0 0 8px}.ok{color:var(--up)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.k{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px 14px}.k small{display:block;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.08em}.k b{font:600 22px/1.2 var(--mono)}
</style></head><body><main>
<h1>Model check</h1>
<p class="sub">Through ${esc(E.through)} · worked out ${esc(E.at.slice(0, 16).replace("T", " "))} UTC, once a day · <a href="./">back to the dashboard</a></p>

<section><h2>Flags</h2>
<p class="note">The decision rules, written down before the numbers: change a pick rule only if it leads the current one by more than twice the noise at two reviews in a row; look at the model if a list wins well short of its chances, if prices start moving against the picks over 30 days, or if shot volume is off the same way three weeks running.</p>
${E.flags.length ? `<ul class="flags">${E.flags.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : `<p class="ok">Nothing flagged.</p>`}</section>

<section><h2>Closing-line value</h2>
<p class="note">The quickest honest signal there is, and it needs far fewer bets than units won. For every pick ever listed, its first price against the same book's price on the same line at the last check before puck drop. Positive means the price moved away from the pick after it was listed: the market came round to the model's side. The last column is what the market alone thought of the first price at that check; picks are bets the model likes more than the market does, so it runs a little negative by design. A single book's move is flattered a little, because picks are taken wherever the price is out of line and such prices drift back; the last column is the honest test, the middle book's no-vig chance from first listing to the last check, and it fills in from the price history from Dec 27.</p>
<div class="tw"><table><thead><tr><th></th><th class="n">Picks</th><th class="n">Price move</th><th class="n">Better / worse / same</th><th class="n">Market alone</th><th class="n">Whole market's move</th></tr></thead><tbody>
${clvRow("Shot Picks · season", E.clv.shotPicks.season)}${clvRow("Shot Picks · last 30 days", E.clv.shotPicks.last30)}${clvRow("Likely Scorers · season", E.clv.likelyScorers.season)}${clvRow("Likely Scorers · last 30 days", E.clv.likelyScorers.last30)}
</tbody></table></div></section>

<section><h2>The lists</h2>
<p class="note">Won shows wins against how many the saved chances said should win. The ± is the noise in the return: a gap smaller than it is not yet a difference.</p>
${recTable([["Shot Picks · season", L.shotPicks.season], ["Shot Picks · last 30 days", L.shotPicks.last30], ["Shot Picks · overs", L.shotPicks.overs], ["Shot Picks · unders", L.shotPicks.unders], ["Shot Picks · 1.5 lines", L.shotPicks.line15], ["Shot Picks · 2.5 and up", L.shotPicks.line25up], ["Likely Scorers · season", L.likelyScorers.season], ["Likely Scorers · last 30 days", L.likelyScorers.last30]])}</section>

<section><h2>Pick rules, replayed</h2>
<p class="note">Every clean night this season run through the current Shot Picks rule and its alternatives, one per team under the nightly cap, at the prices saved for the night.</p>
<div class="tw"><table><thead><tr><th></th><th class="n">Season</th><th class="n">Won</th><th class="n">Return</th><th class="n">Last 30 days</th><th class="n">Return</th></tr></thead><tbody>
${Object.entries(R).map(([k, v]) => `<tr><td>${esc(ruleNames[k] || k)}</td><td class="n">${v.season.n}</td><td class="n">${v.season.won} <span class="o">of ${v.season.expected}</span></td><td class="n ${cls(v.season.roi)}">${pc(v.season.roi)} <span class="o">±${(v.season.noise * 100 || 0).toFixed(0)}</span></td><td class="n">${v.last30.n}</td><td class="n ${cls(v.last30.roi)}">${pc(v.last30.roi)}</td></tr>`).join("")}
</tbody></table></div></section>

<section><h2>Model, market and blend</h2>
<p class="note">How well each mix of model and market predicts whether every player with a line goes over it (average log score: closer to zero is better; the best in each row is highlighted). The market is the middle book, checked against the best-price book's own line, as picks use it.</p>
<div class="tw"><table><thead><tr><th>Model weight</th>${ws.map(w => `<th class="n">${w}</th>`).join("")}</tr></thead><tbody>
${wRow("All lines", M.all)}${wRow("Last 30 days", M.last30)}${Object.entries(M.byLine).map(([l, s]) => wRow(l + " lines", s)).join("")}${wRow("Model and market within 4 points", M.byGap.small)}${wRow("4 to 8 points apart", M.byGap.medium)}${wRow("8+ points apart", M.byGap.large)}
</tbody></table></div></section>

<section><h2>Ladder rungs</h2>
<p class="note">Every Ladder Watch rung staked this season: how many hit, against what the model alone and the market (worked back from his main line) expected.</p>
<div class="grid"><div class="k"><small>Rungs</small><b>${rg.n}</b></div><div class="k"><small>Hit</small><b>${rg.hits}</b></div><div class="k"><small>Model said</small><b>${rg.model}</b></div><div class="k"><small>Market said</small><b>${rg.market}</b></div><div class="k"><small>Break-even</small><b>${rg.breakEven}</b></div><div class="k"><small>Units</small><b class="${cls(rg.units)}">${sg(rg.units)}</b></div></div></section>

<section><h2>Shot volume</h2>
<p class="note">Expected against actual shots for every player with a line, by week.</p>
<div class="tw"><table><thead><tr><th>Week of</th><th class="n">Players</th><th class="n">Expected</th><th class="n">Actual</th><th class="n">Gap</th></tr></thead><tbody>
${vk.slice().reverse().map(k => { const z = E.volume[k]; return `<tr><td>${esc(k)}</td><td class="n">${z.n}</td><td class="n">${z.expected.toFixed(2)}</td><td class="n">${z.actual.toFixed(2)}</td><td class="n ${Math.abs(z.gap) > .04 ? cls(z.gap) : ""}">${pc(z.gap)}</td></tr>`; }).join("")}
</tbody></table></div></section>
</main></body></html>
`;
};
