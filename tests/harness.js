/* Loads the built page's app script in Node, the way lock_picks.js does, and returns the functions it exposes
   (window.__GL_HOOK). With no data the app only defines its functions; with data it runs the whole model.
   Options: data (parsed data.json, or null), now (an ISO time the page's clock is held at). */
const fs = require("fs"), path = require("path");
const PAGE = process.env.GL_PAGE || path.join(__dirname, "..", "index.html");
const RealDate = global.__GL_RealDate || (global.__GL_RealDate = Date);

function appScript() {
  const page = fs.readFileSync(PAGE, "utf8");
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  return scripts[scripts.length - 1];
}

function loadApp({ data = null, now = "2026-12-22T22:00:00Z" } = {}) {
  const T = RealDate.parse(now);
  class FixedDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }
  global.Date = FixedDate;
  const els = {}, el = () => ({ hidden: false, textContent: "", innerHTML: "", dataset: {}, addEventListener() {}, setAttribute() {} });
  let api = null;
  global.window = { __GL_HOOK: a => { api = a; }, scrollTo() {}, scrollY: 0 };
  global.document = { getElementById: id => els[id] || (els[id] = el()), addEventListener() {}, querySelectorAll: () => [], activeElement: null, hidden: true };
  els["goal-data"] = { textContent: data ? JSON.stringify(data) : "" };
  global.location = { protocol: "node:", hostname: "", hash: "" };
  global.localStorage = { getItem: () => null, setItem() {} };
  global.history = { replaceState() {} };
  global.fetch = () => new Promise(() => {});           // no data: the page waits forever instead of loading data.json
  (0, eval)(appScript());
  return api;
}

let cached = null;
function loadData() {                                    // the real data, from GL_DATA (a data.json path), or null to skip
  if (!process.env.GL_DATA) return null;
  if (!cached) cached = JSON.parse(fs.readFileSync(process.env.GL_DATA, "utf8"));
  return JSON.parse(JSON.stringify(cached));
}

module.exports = { loadApp, loadData, PAGE };
