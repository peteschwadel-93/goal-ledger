# Goal Ledger

NHL anytime-goalscorer picks, rebuilt by GitHub Actions every half hour and served by GitHub Pages.

## Setup (once)

1. Create a new **public** repository and add everything in this folder to it, including `.github/workflows/refresh.yml`.
2. **Settings → Secrets and variables → Actions → New repository secret.** Name `ODDS_API_KEY`, value your Odds API key.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Actions → Refresh Goal Ledger → Run workflow.** The first run takes a few minutes (it downloads three seasons).

The page is then at `https://<your-username>.github.io/<repository-name>/` and updates itself while open.

## Price requests

`ODDS_LOOKS` in `.github/workflows/refresh.yml` sets when each game is priced, in hours before puck drop.
`"24,2"` prices tomorrow's games a day ahead and again two hours out: about 2 requests a game plus 4 a day
for moneylines and totals, roughly 540 a month in a full NHL month. `"6"` is one look, roughly 330 a month.
Prices already fetched are stored in `odds.json` and never asked for again.

## Working on the code

The page is built from `src/`; `index.html` is not kept in the repository, every refresh run builds it.

- `src/page.html` is the page's shell, with `{{CSS}}`, `{{LP}}` and `{{APP}}` markers.
- `src/styles.css`, `src/lp_solver.js` (javascript-lp-solver 0.4.24, Unlicense, for the DFS optimizer) and `src/app/*.js`
  fill them. The app is one script with one shared scope, split into numbered sections joined in name order:
  `00-core` constants and formatting, `10-model` the goal and shots models, `20-market-lineups` prices, lineups and
  matchups, `30-slate-shots-ladders` the slate, Shot Picks and ladders, `40-parlays-bets` parlays and My bets,
  `50-picks-helpers`, then one file per tab (`60`–`66`) and `90-render-start-live`.
- `node build.js` writes `index.html`.

Tests (`node --test tests/unit.test.js tests/data.test.js`, and `python -m unittest discover -s tests -p 'test_*.py'`):
- `unit.test.js`: the core maths, no data needed. The refresh run stops before deploying if these fail.
- `data.test.js`: with `GL_DATA=data.json`, replays ten fixed past nights and checks the picks match
  `tests/golden/replay.json`, checks in-game lines are set aside, every night builds, and a half-locked night is
  finished. After a change that is meant to alter picks: `GL_DATA=data.json node tests/replay.js --update`.
- `.github/workflows/test.yml` runs them all on every code change, against the live data.

`eval/run.js` is the daily model check (`.github/workflows/eval.yml`), served at `/eval.html`: the lists against their
chances, closing-line value, pick rules replayed, model against market on every line, ladder rungs and shot volume.

`history/` keeps every price check, appended and never rewritten; see `history/README.md`.
