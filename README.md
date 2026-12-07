# fair-odds

[![CI](https://github.com/stanisic-dev/fair-odds/actions/workflows/ci.yml/badge.svg)](https://github.com/stanisic-dev/fair-odds/actions/workflows/ci.yml)

A small TypeScript library and CLI for working with bookmaker odds: remove the margin, get fair probabilities,
compare prices across bookmakers, and decide whether an offered price is worth a bet.

**Live demo:** https://stanisic-dev.github.io/fair-odds/

![demo](docs/demo.png)

## Background

I run [BetGenius](https://betgenius.live), a football predictions site. Its first versions ranked matches with
hand-built scores (league position, recent form, home record) and tracked every pick until it was settled.
After about a year of results the lesson was clear: a score can pick winners at a 60–65 % rate and still lose money,
because the bookmaker has already priced the obvious favourite. The only reliable test of a pick is the price —
did we get more than the fair odds?

So the newer parts of BetGenius start from the market instead. They remove the margin from a low-margin bookmaker,
treat that as the fair probability, and only look at outcomes where another bookmaker pays more than fair.
This repository is that pricing core, rewritten as a standalone, tested library.

## What it does

**Margin removal.** Bookmaker probabilities add up to more than 100 %; the excess is the margin. There is no single
correct way to take it out, because bookmakers load more of it onto longshots. Four methods are included:

| Method | How it works | Notes |
|---|---|---|
| `multiplicative` | divides every implied probability by their sum | simple baseline, overrates longshots |
| `additive` | subtracts an equal share of the margin from each outcome | fine for two close outcomes, fails on big longshots |
| `power` | raises each probability to a power `k`, solving for `k` | good general choice for 1X2 |
| `shin` | Shin's (1993) model of a market with a share `z` of informed money | usually the best fit on football markets |

**Several bookmakers.** `consensusFair` averages the fair probabilities of the same market across books,
and `bestPrices` finds the highest price for each outcome and which book offers it.

**Derived markets.** `drawNoBetPrice` and `doubleChancePrice` build DNB and double-chance prices from a 1X2 market,
so you can compare them with what bookmakers quote for those markets directly.

**Value and staking.** `expectedValue`, `findValue` and `kellyStake` (with a fraction and a hard cap).
`closingLineValue` compares the price you took with the fair closing price, which is how BetGenius checks
whether a selection rule has an edge long before the profit numbers are big enough to trust.

## Quick start

```bash
npm install
npm test          # 18 tests, node:test
npm run build
node dist/cli.js 1.95 3.60 4.20 --offer 2.10,3.50,4.60
```

```text
Method: shin   Margin: 2.87%
Outcome  Book odds  Fair prob  Fair odds
1        1.95       50.21%     1.992
2        3.60       26.87%     3.722
3        4.20       22.93%     4.362

Value: outcome 3 @ 4.6  EV 5.47%  stake 0.38% of bankroll (0.25× Kelly)

Value: outcome 1 @ 2.1  EV 5.43%  stake 1.23% of bankroll (0.25× Kelly)
```

CLI options: `--method multiplicative|additive|power|shin`, `--offer o1,o2,...`, `--kelly <fraction>` (default 0.25), `--json`.

## As a library

```ts
import { removeMargin, consensusFair, bestPrices, findValue, closingLineValue } from "fair-odds";

// One low-margin bookmaker as the reference
const fair = removeMargin([1.95, 3.6, 4.2], "shin");
fair.margin;          // 0.0287
fair.probabilities;   // [0.502, 0.269, 0.229]

// Or the average of several
const books = [[1.95, 3.6, 4.2], [2.0, 3.5, 4.0], [1.9, 3.7, 4.4]];
consensusFair(books);           // [0.498, 0.270, 0.232]
bestPrices(books);              // [{odds: 2.0, book: 1}, {odds: 3.7, book: 2}, {odds: 4.4, book: 2}]

// Where does another bookmaker pay more than fair?
findValue([2.10, 3.50, 4.60], fair.probabilities, { fraction: 0.25 });

// After the match: did we beat the closing price?
closingLineValue(2.10, 0.49);   // 0.029 → 2.9 % better than the close
```

## Docker

```bash
docker build -t fair-odds .
docker run --rm fair-odds 1.95 3.60 4.20 --method power
```

The build stage runs the tests, so a broken build never produces an image. The final image contains only the compiled
CLI and runs as a non-root user.

## Project layout

```text
src/odds.ts      odds formats, implied probability
src/margin.ts    margin and the four removal methods (power and Shin are solved by bisection)
src/markets.ts   several bookmakers, DNB / double chance, closing-line value
src/value.ts     expected value, value search, Kelly staking
src/cli.ts       command-line interface
test/            unit tests (node:test)
docs/            the browser demo, served by GitHub Pages
```

## Limits

Fair probabilities are only as good as the reference market; use a bookmaker with a low margin and high limits.
Kelly assumes the probability is known, which it never is, so use a fraction of it. This is a pricing tool, not betting advice.

## License

MIT
