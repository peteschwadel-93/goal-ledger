/* Core maths and helpers, with no data loaded. Run: node --test tests/ */
const test = require("node:test"), assert = require("node:assert/strict");
const { loadApp } = require("./harness");
const A = loadApp();
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || "") + ` ${a} vs ${b}`);

test("payout and break-even", () => {
  near(A.payout(150), 2.5, 1e-12); near(A.payout(-150), 1 + 100 / 150, 1e-12); near(A.payout(100), 2, 1e-12);
  near(A.breakEven(-110), 110 / 210, 1e-12); near(A.breakEven(300), 0.25, 1e-12);
});

test("shot distribution: chances are probabilities, rise with expected shots and fall with the line", () => {
  for (const line of [0.5, 1.5, 2.5, 3.5, 4.5]) {
    let last = 0;
    for (let mu = 0.2; mu <= 8; mu += 0.2) {
      const p = A.nbOver(mu, line);
      assert.ok(p >= 0 && p <= 1, `nbOver(${mu},${line}) = ${p}`);
      assert.ok(p >= last - 1e-12, `not rising in mu at ${mu}, ${line}`); last = p;
    }
  }
  for (let mu = 0.5; mu <= 6; mu += 0.5) for (const line of [0.5, 1.5, 2.5, 3.5])
    assert.ok(A.nbOver(mu, line + 1) <= A.nbOver(mu, line) + 1e-12, `not falling in the line at ${mu}, ${line}`);
  let tot = 0;                                             // the chances of exactly 0, 1, 2 ... shots add up to one
  for (let k = 0; k < 60; k++) tot += (k === 0 ? 1 : A.nbOver(3, k - 0.5)) - A.nbOver(3, k + 0.5);
  near(tot, 1, 1e-9, "the distribution sums to one");
  assert.ok(A.nbOver(3, 2.5) < 1 - Math.exp(-3) * (1 + 3 + 4.5) + 0.02, "spread at least as wide as Poisson");
});

test("market side: the best-price book's own line wins only when it says less", () => {
  const h = { fairO: 0.55, line: 2.5, o: { own: 0.50 }, u: { own: 0.48 } };
  near(A.mkSide(h, "o"), 0.50, 1e-12, "over: own 0.50 is below the middle book's 0.55");
  near(A.mkSide(h, "u"), 0.45, 1e-12, "under: the middle book's 0.45 is below own 0.48");
  near(A.mkSide({ fairO: 0.4, line: 1.5, o: {}, u: null }, "o"), 0.4, 1e-12, "no own line: the middle book");
  assert.equal(A.mkSide({ fairO: null }, "o"), null);
});

test("market shots: worked back from the main line, they reproduce its over chance", () => {
  for (const [fair, line] of [[0.35, 1.5], [0.5, 2.5], [0.62, 1.5], [0.28, 3.5]]) {
    const h = { fairO: fair, line, o: {}, u: {} };
    near(A.nbOver(A.mktShots(h), line), fair, 1e-6, `fair ${fair} at ${line}`);
  }
  assert.equal(A.mktShots({ fairO: null }), null);
});

test("ladder rungs: the model averaged with the market on every rung", () => {
  const h = { fairO: 0.45, line: 2.5, o: { own: 0.45 }, u: {} }, r = { sh: h, xs: 3.4 };
  const xm = A.mktShots(h), w = A.SP.w;
  for (const need of [2, 3, 4, 5]) near(A.rungChance(r, need), w * A.nbOver(3.4, need - 0.5) + (1 - w) * A.nbOver(xm, need - 0.5), 1e-9, `rung ${need}+`);
  near(A.rungChance(r, 3), w * A.nbOver(3.4, 2.5) + (1 - w) * 0.45, 1e-6, "the main rung is the usual Shot Picks blend");
  const solo = A.rungChance({ sh: { fairO: null, line: 2.5 }, xs: 3.4 }, 2);
  near(solo, A.nbOver(3.4, 1.5), 1e-12, "no market: the model alone");
});

test("Eastern wall-clock times, the form the odds store saves them in", () => {
  assert.equal(A.etWall("2026-11-20T00:00:00Z"), "2026-11-19T19:00");     // winter, UTC-5
  assert.equal(A.etWall("2026-10-15T23:30:00Z"), "2026-10-15T19:30");     // summer time, UTC-4
});
