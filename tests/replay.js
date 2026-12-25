#!/usr/bin/env node
/* Replays fixed past nights through the page's model and lists what it would pick: the Shot Picks and the Likely
   Scorers, with each pick's side, line, price and chance. tests/replay.test.js checks the output against
   tests/golden/replay.json, so a change that alters picks is caught unless it was meant to.
   After a change that is meant to alter picks:   GL_DATA=data.json node tests/replay.js --update   */
const fs = require("fs"), path = require("path");
const { loadApp, loadData } = require("./harness");
const GOLDEN = path.join(__dirname, "golden", "replay.json");
const NIGHTS = ["2026-12-02", "2026-12-04", "2026-12-06", "2026-12-08", "2026-12-10",
                "2026-12-12", "2026-12-14", "2026-12-16", "2026-12-18", "2026-12-20"];
const r3 = x => x == null ? null : Math.round(x * 1000) / 1000;

function replay(data) {
  const A = loadApp({ data, now: "2026-12-25T07:00:00Z" });
  const out = {};
  for (const d of NIGHTS) {
    const rows = A.slate(d), cap = A.npCap(A.matchups(d).length);
    const shots = A.shotSelect(A.shotCands(d, rows), cap).map(c => ({ p: c.r.p, n: c.r.name, side: c.side, line: c.line, price: c.price, ps: r3(c.ps) }));
    const likely = A.likelySelect(rows.filter(A.likelyOk), cap).map(r => ({ p: r.p, n: r.name, price: r.px.price, ps: r3(r.ps) }));
    out[d] = { games: A.matchups(d).length, shots, likely };
  }
  return out;
}

if (require.main === module) {
  const data = loadData();
  if (!data) { console.error("set GL_DATA to a data.json path"); process.exit(2); }
  const out = replay(data);
  if (process.argv.includes("--update")) { fs.writeFileSync(GOLDEN, JSON.stringify(out, null, 1) + "\n"); console.log("wrote " + GOLDEN); }
  else console.log(JSON.stringify(out, null, 1));
}
module.exports = { replay, GOLDEN, NIGHTS };
