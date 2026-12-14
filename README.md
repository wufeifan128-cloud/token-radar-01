# Token Radar — pre-token protocols ranked by implied value

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/wufeifan128-cloud/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/wufeifan128-cloud/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

An entry for [make.fun's **Build the best token launch radar** bounty](https://make.fun/bounty/token-radar-01)
(`token-radar-01`, ends 2026-12-14 10:00 UTC).

It reads a sealed DefiLlama snapshot of 758 protocols, finds the ones that
**record no token** (no market cap, no CoinGecko id, no symbol) and are not a
wrapped / staked / bridged product of a token that already trades, ranks them
by an implied launch value, and hands in an offline web dashboard: the board,
a detail view for every protocol, and the steps to farm it.

> “Records no token” is the claim — never “has no token”. Implied value is
> this radar's own estimate from the snapshot's figures, not a prediction of
> whether or when a token launches.

## Model (hybrid-2: radar-3 ranking, radar-2 page and farm plans)

```
implied = TVL × R(category) × growth × age × chains
```

- **R(category)**: the median market-cap / TVL of the same category's
  live-token protocols (128 peers in the snapshot), winsorized at 3.0 so
  one extreme peer cannot set the median, then shrunk toward the global
  median in log space with weight n / (n + 12) — one peer gets 1/13 of
  the say, twelve peers get half. A category with no live peers takes the
  global median; the result is clamped to [0.2, 3.0]. On this snapshot
  the global median is 0.2138.
- **growth**: `1 + 0.5 × clamp(change_7d, −50%, +100%) / 100`.
- **age**: `0.7 + 0.3 × min(years with no token / 3, 1)`; unknown listing
  date counts as 1 year.
- **chains**: `1 + 0.05 × min(chains − 1, 4)`, at most 1.2.

No protocol name is special-cased: one formula scores every row. The board
covers the whole 40-protocol watchlist (the floor is $50,000,000 TVL) and
adds every other rankable pre-token protocol below the floor — 178 rows in
all on this snapshot. Live-token protocols are shown apart, with the market's
own market cap.

Each row carries a six-step farm plan derived from its own category, chains,
TVL and age, with a cost and a time per step.

## Run it

Node 22.18+ (standard library only, no install, no network):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

That writes `out/board.json`, `out/data.js`, `out/dashboard/`,
`out/screenshots/` and `out/dossier.json`. Two runs on the same snapshot
write the same bytes.

## Layout

```
main.ts                  Node 22 program: snapshot -> board -> dashboard -> dossier
lib/model.ts             the model, the board builder, the farm plans
vendor/makefun-board.ts  make.fun's dossier library, copied from the kit as-is
dashboard/               offline static page: index.html, styles.css, app.js
screenshots/             1-board.png (board), 2-detail.png (detail), 3-filtered.png (filtered)
LICENSE                  MIT
.makefun/owner.json      claim file naming the payout wallet
```

## Screenshots

The three screenshots are taken in a headless browser from the dashboard
this program writes (board, a protocol's detail view, a filtered view),
1280×800 each.
