#!/usr/bin/env node
/* Builds index.html from the files in src/. The page is one self-contained file, so the styles, the LP solver
   (javascript-lp-solver 0.4.24, Unlicense, used by the DFS optimizer) and the app (src/app/*.js, in name order) are written into src/page.html
   where its {{CSS}}, {{LP}} and {{APP}} markers sit. Usage: node build.js [out]   (default index.html) */
const fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, "src", f), "utf8");
// the app is one script with one shared scope, kept in src/app/ as numbered sections and joined in name order
const appDir = path.join(__dirname, "src", "app");
const APP = fs.readdirSync(appDir).filter(f => f.endsWith(".js")).sort().map(f => fs.readFileSync(path.join(appDir, f), "utf8")).join("");
const parts = { CSS: src("styles.css"), LP: src("lp_solver.js"), APP };
let page = src("page.html");
for (const [k, v] of Object.entries(parts)) {
  const mark = "{{" + k + "}}";
  if (page.split(mark).length !== 2) throw new Error("src/page.html must hold " + mark + " exactly once");
  page = page.split(mark).join(v);          // split/join, not replace: the app's own text holds $-patterns
}
const out = process.argv[2] || path.join(__dirname, "index.html");
fs.writeFileSync(out, page);
console.log("built " + out + " (" + page.length + " bytes)");
