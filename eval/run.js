#!/usr/bin/env node
/* The model and pick check, run once a day by .github/workflows/eval.yml (or by hand):
     node eval/run.js data.json picks.json [outDir]          (outDir defaults to eval/)
   Writes eval.json (every number) and eval.html (the page served at /eval.html). Nothing here changes picks.
   Sections: the lists' records against their chances, closing-line value, ladder rungs against model and market,
   how well model, market and blend predict every line, shot volume, a replay of alternative pick rules, and the
   decision rules those numbers are judged by. */
const fs = require("fs"), path = require("path");
const { loadApp } = require("../tests/harness");
const [dataPath = "data.json", picksPath = "picks.json", outDir = path.join(__dirname), histDir = path.join(__dirname, "..", "history")] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(dataPath, "utf8")), P = JSON.parse(fs.readFileSync(picksPath, "utf8"));
const now = new Date().toISOString();
const A = loadApp({ data, now }), D = A.data(), pay = A.payout, today = A.todayET();
const season = Math.max(...D.games.map(g => g.s));
const G = {};
D.games.forEach(g => [g.h, g.a].forEach(t => g.p[t].forEach(r => { G[g.d + "|" + r[0]] = r; })));
const nights = [...new Set(D.games.filter(g => g.s === season).map(g => g.d))].sort();
const d30 = (() => { const t = new Date(today + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - 30); return t.toISOString().slice(0, 10); })();
const slim = d => Object.keys(D.odds).some(k => k.startsWith(d) && D.odds[k] && D.odds[k].slim);
const r1 = x => Math.round(x * 10) / 10, r3 = x => Math.round(x * 1000) / 1000;

/* ---------- records: wins against the chances, units, return and its noise ---------- */
function rec(bets) {           // bets: {w (0/1), q (chance), price, stake}
  const n = bets.length, st = bets.reduce((a, b) => a + (b.stake || 1), 0);
  const u = bets.reduce((a, b) => a + (b.stake || 1) * (b.w ? pay(b.price) - 1 : -1), 0);
  const sd = Math.sqrt(bets.reduce((a, b) => { const be = 1 / pay(b.price), s = b.stake || 1; return a + s * s * pay(b.price) ** 2 * be * (1 - be); }, 0));
  return { n, won: bets.reduce((a, b) => a + b.w, 0), expected: r1(bets.reduce((a, b) => a + (b.q || 0), 0)), staked: r1(st),
           units: Math.round(u * 100) / 100, roi: st ? r3(u / st) : null, noise: st ? r3(sd / st) : null };
}
const shots = [], likely = [], rungs = [];
for (const d of Object.keys(P).sort()) {
  if (d >= today) continue;
  const L = P[d];
  (L.shots || []).forEach(s => { const r = G[d + "|" + s.p]; if (!r) return;
    shots.push({ d, side: s.side, line: s.line, price: s.price, q: s.ps, w: (s.side === "o" ? r[2] > s.line : r[2] < s.line) ? 1 : 0 }); });
  (L.ls || []).forEach(s => { const r = G[d + "|" + s.p]; if (!r) return; likely.push({ d, price: s.price, q: s.ps, w: r[1] > 0 ? 1 : 0 }); });
  (L.lw || []).forEach(l => { const r = G[d + "|" + l.p]; if (!r) return;
    Object.entries(l.c).forEach(([k, v]) => { if (!v[2]) return; rungs.push({ d, p: l.p, k: +k, price: v[0], stake: v[2], xs: l.xs, w: r[2] >= +k ? 1 : 0 }); }); });
}
const since = (a, d) => a.filter(x => x.d >= d);
const lists = {
  shotPicks: { season: rec(shots), last30: rec(since(shots, d30)), overs: rec(shots.filter(x => x.side === "o")), unders: rec(shots.filter(x => x.side === "u")),
               line15: rec(shots.filter(x => x.line === 1.5)), line25up: rec(shots.filter(x => x.line >= 2.5)) },
  likelyScorers: { season: rec(likely), last30: rec(since(likely, d30)) }
};

/* ---------- one pass over every finished night: lines, closing prices, ladder markets ---------- */
const lines = [], clvS = [], clvL = [];
const byNight = {};
/* the books' prices at each game's last check before puck drop, by night and player name */
const norm = s => s.normalize("NFD").replace(/[^\w]/g, "").toLowerCase();
const CLOSE_S = {}, CLOSE_G = {};
Object.entries(D.odds).forEach(([k, v]) => { if (!v || typeof v !== "object") return; const d = k.slice(0, 10);
  (v.s || []).forEach(([n, b]) => { CLOSE_S[d + "|" + norm(n)] = b; });
  (v.p || []).forEach(x => { if (x[5]) CLOSE_G[d + "|" + norm(x[0])] = x[5]; }); });
const move = (p0, pc) => pc == null ? null : pay(p0) / pay(pc) - 1;
/* the whole market's move, from the price history (history/odds-*.jsonl, written from Dec 27, 2026): the middle book's
   no-vig over chance on the player's line at the first check after a pick was listed and at the last check before puck
   drop. Unlike a single book's price, this is not flattered by picks being taken at whichever book was out of line. */
const HIST = {};
try { fs.readdirSync(histDir).filter(f => /^odds-\d{4}-\d{2}\.jsonl$/.test(f)).sort().forEach(f => {
  fs.readFileSync(path.join(histDir, f), "utf8").split("\n").forEach(l => { if (!l) return; const r = JSON.parse(l);
    if (r.kind !== "props" || !(r.hrs > 0) || !r.s) return; (HIST[r.k] || (HIST[r.k] = [])).push(r); }); }); } catch (_) {}
function medianOver(books, line) {
  const v = Object.values(books || {}).filter(q => q && q[0] === line && q[1] != null && q[2] != null).map(q => { const a = 1 / pay(q[1]), b = 1 / pay(q[2]); return a / (a + b); }).sort((x, y) => x - y);
  return v.length < 3 ? null : (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
}
function consensusMove(d, s) {
  const rows = Object.keys(HIST).filter(k => k.startsWith(d + "|")).flatMap(k => HIST[k]).filter(r => r.s.some(x => norm(x[0]) === norm(s.n)));
  if (!rows.length) return null;
  rows.sort((a, b) => a.at < b.at ? -1 : 1);
  const at0 = s.at0 || "", first = rows.find(r => r.at >= at0.slice(0, 19)) || rows[0], last = rows[rows.length - 1];
  if (first === last) return null;
  const f = x => medianOver((x.s.find(y => norm(y[0]) === norm(s.n)) || [])[1], s.line), a = f(first), b = f(last);
  if (a == null || b == null) return null;
  return s.side === "o" ? b - a : a - b;                     // positive: the market moved towards the pick's side
}
for (const d of nights) {
  if (d >= today) continue;
  const rows = A.slate(d), by = {};
  rows.forEach(r => { by[r.p] = r; });
  byNight[d] = by;
  if (!slim(d)) rows.forEach(r => { const h = r.sh, g = G[d + "|" + r.p];
    if (!h || h.fairO == null || r.xs == null || !g) return;
    lines.push({ d, line: h.line, xs: r.xs, act: g[2], m: A.nbOver(r.xs, h.line), k: h.fairO, k2: A.mkSide(h, "o"), y: g[2] > h.line ? 1 : 0, gp: r.gp }); });
  const L = P[d] || {};
  /* closing-line value, two ways, for every pick ever listed (picks that later dropped off included):
     mv: the first price against the same book's price on the same line at the last check before puck drop. Positive
         means the price moved away from the pick after it was listed, the market coming round to the model's side.
     ev: the first price against the middle book's no-vig chance at that check: what the market alone thinks of it.
         Picks are bets the model likes more than the market does, so this runs a little negative by design. */
  Object.values(L.seenS || {}).forEach(s => { const r = by[s.p], h = r && r.sh, b = CLOSE_S[d + "|" + norm(s.n)];
    const q = b && b[s.book0], pc = q && q[0] === s.line ? (s.side === "o" ? q[1] : q[2]) : null;
    const med = h && h.fairO != null && h.line === s.line ? (s.side === "o" ? h.fairO : 1 - h.fairO) : null;
    if (pc == null && med == null) return;
    clvS.push({ d, mv: move(s.price0, pc), ev: med == null ? null : med * pay(s.price0) - 1, cm: consensusMove(d, s) }); });
  Object.values(L.seenLS || {}).forEach(s => { const r = by[s.p], b = CLOSE_G[d + "|" + norm(s.n)], pc = b && b[s.book0] != null ? b[s.book0] : null;
    if (pc == null && (!r || r.mk == null)) return;
    clvL.push({ d, mv: move(s.price0, pc), ev: r && r.mk != null ? r.mk * pay(s.price0) - 1 : null }); });
}
function mean(a) { return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null; }
function se(a) { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1) / a.length); }
function clvSum(a) {
  const mv = a.map(x => x.mv).filter(x => x != null), ev = a.map(x => x.ev).filter(x => x != null), cm = a.map(x => x.cm).filter(x => x != null);
  return { n: a.length, marketMoved: cm.length, marketMove: cm.length ? r3(mean(cm)) : null, marketMoveNoise: cm.length > 1 ? r3(se(cm)) : null, moved: mv.length, priceMove: mv.length ? r3(mean(mv)) : null, priceMoveNoise: mv.length > 1 ? r3(se(mv)) : null,
           better: mv.filter(x => x > 0).length, worse: mv.filter(x => x < 0).length, same: mv.filter(x => x === 0).length,
           marketAlone: ev.length ? r3(mean(ev)) : null };
}
const clv = { shotPicks: { season: clvSum(clvS), last30: clvSum(since(clvS, d30)) }, likelyScorers: { season: clvSum(clvL), last30: clvSum(since(clvL, d30)) } };

/* ---------- ladder rungs: hits against what the model and the market expected ---------- */
function xsFor(t, line) { let lo = .02, hi = 15; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (A.nbOver(m, line) < t) lo = m; else hi = m; } return (lo + hi) / 2; }
const rg = { n: 0, hits: 0, model: 0, market: 0, breakEven: 0, staked: 0, units: 0 };
rungs.forEach(x => { const r = (byNight[x.d] || {})[x.p], h = r && r.sh; if (!h || h.fairO == null || slim(x.d)) return;
  const xm = xsFor(A.mkSide(h, "o"), h.line);
  rg.n++; rg.hits += x.w; rg.model += A.nbOver(x.xs, x.k - .5); rg.market += A.nbOver(xm, x.k - .5); rg.breakEven += 1 / pay(x.price);
  rg.staked += x.stake; rg.units += x.stake * (x.w ? pay(x.price) - 1 : -1); });
["model", "market", "breakEven", "staked"].forEach(k => { rg[k] = r1(rg[k]); }); rg.units = Math.round(rg.units * 100) / 100;

/* ---------- every line: how well model, market and blends predict, by line level and games played ---------- */
const LL = (q, y) => Math.log(Math.min(.999, Math.max(.001, y ? q : 1 - q)));
function scores(a) {
  const out = {};
  for (const w of [0, .2, .3, .4, .5, .6, .8, 1]) out[w] = a.length ? Math.round(1e5 * a.reduce((s, x) => s + LL(w * x.m + (1 - w) * x.k2, x.y), 0) / a.length) / 1e5 : null;
  const best = Object.keys(out).reduce((b, w) => out[w] > out[b] ? w : b, "0.5");
  return { n: a.length, byModelWeight: out, bestWeight: +best };
}
const model = {
  all: scores(lines), last30: scores(since(lines, d30)),
  byLine: Object.fromEntries([1.5, 2.5, 3.5].map(l => [l, scores(lines.filter(x => x.line === l))])),
  byGap: { small: scores(lines.filter(x => Math.abs(x.m - x.k) < .04)), medium: scores(lines.filter(x => Math.abs(x.m - x.k) >= .04 && Math.abs(x.m - x.k) < .08)), large: scores(lines.filter(x => Math.abs(x.m - x.k) >= .08)) }
};
/* shot volume by week: expected shots against actual for every player with a line */
const vol = {};
lines.forEach(x => { const t = new Date(x.d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); const k = t.toISOString().slice(0, 10);
  const z = vol[k] || (vol[k] = { n: 0, expected: 0, actual: 0 }); z.n++; z.expected += x.xs; z.actual += x.act; });
Object.values(vol).forEach(z => { z.gap = r3(z.actual / z.expected - 1); z.expected = r3(z.expected / z.n); z.actual = r3(z.actual / z.n); });

/* ---------- pick rules replayed on every clean night ---------- */
const C = [];
for (const d of nights) { if (d >= today || slim(d) || !byNight[d]) continue; const ng = A.matchups(d).length;
  Object.values(byNight[d]).forEach(r => { const h = r.sh, g = G[d + "|" + r.p]; if (!h || h.fairO == null || h.nl < 3 || r.xs == null || !g) return;
    const pm = A.nbOver(r.xs, h.line);
    [["o", pm, h.o], ["u", 1 - pm, h.u]].forEach(([s, m, x]) => { if (!x) return; const y = s === "o" ? g[2] > h.line : g[2] < h.line;
      C.push({ d, ng, t: r.t, side: s, line: h.line, price: x.price, pm: m, mk: A.mkSide(h, s), gap: Math.abs(pm - h.fairO), w: y ? 1 : 0 }); }); }); }
function rule(o) {
  const w = o.w ?? A.SP.w, min = o.min ?? A.SP.minVs, gap = o.gap ?? A.SP.gap;
  const z = C.filter(c => c.gap <= gap && (!o.only || o.only(c))).map(c => Object.assign({}, c, { q: w * c.pm + (1 - w) * c.mk }))
    .filter(c => c.q - 1 / pay(c.price) >= min).sort((a, b) => (b.q - 1 / pay(b.price)) - (a.q - 1 / pay(a.price)));
  const by = {}, picks = [];
  z.forEach(c => { const s = by[c.d] || (by[c.d] = { n: 0, t: {} }); const cap = o.cap ?? A.npCap(c.ng); if (s.n >= cap || s.t[c.t]) return; s.n++; s.t[c.t] = 1; picks.push(c); });
  return { season: rec(picks), last30: rec(since(picks, d30)) };
}
const rules = {
  current: rule({}), modelWeight04: rule({ w: .4 }), modelWeight06: rule({ w: .6 }), bar1: rule({ min: .01 }), bar3: rule({ min: .03 }),
  gap08: rule({ gap: .08 }), cap2: rule({ cap: 2 }), lines15only: rule({ only: c => c.line === 1.5 }), favouritesOnly: rule({ only: c => c.price < 0 })
};

/* ---------- decision rules, written down before the numbers: flags, not changes ---------- */
const flags = [];
const cur = rules.current.season;
for (const [k, v] of Object.entries(rules)) { if (k === "current" || !v.season.n || !cur.n) continue;
  const lead = v.season.roi - cur.roi, se = Math.sqrt(v.season.noise ** 2 + cur.noise ** 2);
  if (lead > 2 * se && v.season.n >= 50) flags.push(`Rule "${k}" leads the current rule by ${(lead * 100).toFixed(1)} points, more than twice the noise (${(2 * se * 100).toFixed(1)}). Switch only if it does so again at the next review.`); }
const sp = lists.shotPicks.season;
if (sp.n >= 30 && sp.won < sp.expected - 2 * Math.sqrt(sp.expected * .5)) flags.push(`Shot Picks are winning less than their chances say (${sp.won} of ${sp.expected}): look at the model before the next pick.`);
const c30 = clv.shotPicks.last30;
if (c30.marketMoved >= 30 && c30.marketMove < 0) flags.push(`Over the last 30 days the whole market moved away from Shot Picks after listing (${(c30.marketMove * 100).toFixed(1)} points of chance): the edge may be gone.`);
else if (c30.moved >= 30 && c30.priceMove < 0) flags.push(`Over the last 30 days Shot Picks' prices moved against them after listing (${(c30.priceMove * 100).toFixed(1)}%): the market is no longer coming round to the model, and the edge may be gone.`);
const wk = Object.keys(vol).sort().slice(-3);
if (wk.length === 3 && wk.every(k => Math.abs(vol[k].gap) > .04 && Math.sign(vol[k].gap) === Math.sign(vol[wk[0]].gap))) flags.push(`Shot volume has been off by more than 4% the same way for three weeks: check the volume adjustment.`);
if (model.last30.n > 500 && Math.abs(model.last30.bestWeight - A.SP.w) >= .3) flags.push(`Over the last 30 days the best model weight on lines was ${model.last30.bestWeight}, against ${A.SP.w} in use.`);

const out = { at: now, through: nights.filter(d => d < today).slice(-1)[0], season, lists, clv, ladderRungs: rg, model, volume: vol, rules, flags };
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "eval.json"), JSON.stringify(out, null, 1) + "\n");
fs.writeFileSync(path.join(outDir, "eval.html"), require("./page")(out));
console.log(`eval: ${out.through}, ${shots.length} Shot Picks, ${lines.length} lines, ${flags.length} flag(s) -> ${outDir}`);
