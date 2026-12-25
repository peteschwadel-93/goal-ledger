/* Checks that need the real data. Skipped unless GL_DATA points at a data.json:
     GL_DATA=data.json node --test tests/*.test.js                                         */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const { loadApp, loadData, PAGE } = require("./harness");
const { replay, GOLDEN } = require("./replay");
const data = loadData(), skip = data ? false : "GL_DATA not set";

test("replayed nights pick the same players, sides, lines and prices as the golden copy", { skip }, () => {
  const want = JSON.parse(fs.readFileSync(GOLDEN, "utf8")), got = replay(data);
  for (const d of Object.keys(want)) {
    for (const k of ["shots", "likely"]) {
      const key = x => [x.p, x.side, x.line, x.price].join("|");
      assert.deepEqual(got[d][k].map(key), want[d][k].map(key), `${d} ${k} changed (run tests/replay.js --update if that was meant)`);
      got[d][k].forEach((x, i) => assert.ok(Math.abs(x.ps - want[d][k][i].ps) <= 0.002, `${d} ${k} ${x.n}: chance ${x.ps} vs ${want[d][k][i].ps}`));
    }
  }
});

test("lines saved after puck drop are set aside", { skip }, () => {
  const A = loadApp({ data, now: "2026-12-25T07:00:00Z" }), D = A.data();
  let checked = 0;
  for (const g of D.games.filter(g => g.s === 2026)) {
    const o = D.odds[`${g.d}|${g.a}|${g.h}`];
    if (!o || !o.ln || !o.lat || o.lat < A.etWall(g.ts)) continue;
    const m = A.matchups(g.d).find(m => m.a === g.a && m.h === g.h);
    assert.ok(m, `no matchup for ${g.d} ${g.a}@${g.h}`);
    assert.equal((A.oddsOf(m) || {}).ln, undefined, `${g.d} ${g.a}@${g.h}: in-game line was used`);
    checked++;
  }
  assert.ok(checked > 0, "found no game with a line saved after puck drop to check");
});

test("every finished night builds, and every chance is a probability", { skip }, () => {
  const A = loadApp({ data, now: "2026-12-25T07:00:00Z" }), D = A.data();
  const nights = [...new Set(D.games.filter(g => g.s === 2026).map(g => g.d))];
  for (const d of nights) {
    const rows = A.slate(d);
    for (const r of rows) {
      for (const k of ["pr", "ps"]) if (r[k] != null) assert.ok(r[k] >= 0 && r[k] <= 1, `${d} ${r.name} ${k}=${r[k]}`);
      if (r.xs != null) assert.ok(r.xs >= 0 && r.xs < 15, `${d} ${r.name} expected shots ${r.xs}`);
    }
  }
});

test("a night a run left part-way is finished by the next run", { skip }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gl-lock-"));
  const dataPath = path.join(dir, "data.json"), storePath = path.join(dir, "picks.json");
  fs.writeFileSync(dataPath, JSON.stringify(data));
  const t = "2026-12-20T19:00:00-05:00";
  fs.writeFileSync(storePath, JSON.stringify({ "2026-12-20": { at: "2026-12-20T23:00", locked: 0,
    shots: [{ p: 1, n: "Test Player", ts: t, lk: 0 }], picks: [{ p: 2, n: "Other", ts: t, lk: 0 }], ls: [] } }));
  execFileSync(process.execPath, [path.join(__dirname, "..", "lock_picks.js"), PAGE, dataPath, storePath], { stdio: "pipe" });
  const night = JSON.parse(fs.readFileSync(storePath, "utf8"))["2026-12-20"];
  assert.equal(night.shots[0].lk, 1); assert.equal(night.picks[0].lk, 1); assert.equal(night.done, 1);
});
