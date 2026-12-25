# Price history

Every price check the build makes is appended here, one JSON object a line, and never changed or removed.
`odds.json` keeps only each game's latest prices and drops games after 120 days; this folder keeps everything.

- `odds-YYYY-MM.jsonl` — one row per check, written by `build_data.py` (`hist_append`):
  `k` (date|away|home), `kind` (`props` for goal and shots prices, `lines` for moneyline and total),
  `at` (UTC), `et` (Eastern wall time), `hrs` (hours before puck drop), `look` (which check it was), then the prices.
- `odds-seed.jsonl` — what `odds.json` held on Dec 25, 2026, when this history started: each game's last check
  (`seed: 1`), its first check where kept (`first: 1`), and its saved lines. These rows have no `hrs`;
  Oct 24–28 were cut to the best price each way before that fix (`slim: 1`).

The last price before puck drop for a game is its latest `props` row with `hrs > 0`.
