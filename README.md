# fair-odds

[![CI](https://github.com/stanisic-dev/fair-odds/actions/workflows/ci.yml/badge.svg)](https://github.com/stanisic-dev/fair-odds/actions/workflows/ci.yml)

Remove the bookmaker margin from a market, get **fair probabilities and odds**, spot **value bets** and size stakes with **Kelly**.
TypeScript, zero runtime dependencies, tested, with a CLI and a Docker image.

Extracted and cleaned up from the pricing core of [BetGenius](https://betgenius.live), an AI football-predictions platform I built and run.

## Why

Bookmaker odds always add up to more than 100 %. The extra is the margin (vig, overround).
To compare prices or judge a bet you first need the *fair* probability — and how you remove the margin matters,
because bookmakers load more of it onto longshots (the favourite–longshot bias).

| Method | Idea | When |
|---|---|---|
| `multiplicative` | scale every implied probability by the same factor | quick baseline |
| `additive` | subtract an equal share of the margin from each outcome | two-way markets with similar prices |
| `power` | `p = q^k`, solve for `k` | good default for 1X2 |
| `shin` | Shin (1993) model with a share `z` of insider money | best fit on most football markets |

## Install

```bash
npm install            # dev dependencies only (TypeScript)
npm test               # 12 tests with node:test
npm run build
```

## CLI

```text
$ node dist/cli.js 1.95 3.60 4.20 --offer 2.10,3.50,4.60
Method: shin   Margin: 2.87%
Outcome  Book odds  Fair prob  Fair odds
1        1.95       50.21%     1.992
2        3.60       26.87%     3.722
3        4.20       22.93%     4.362

Value: outcome 3 @ 4.6  EV 5.47%  stake 0.38% of bankroll (0.25× Kelly)

Value: outcome 1 @ 2.1  EV 5.43%  stake 1.23% of bankroll (0.25× Kelly)
```

Options: `--method multiplicative|additive|power|shin`, `--offer o1,o2,...`, `--kelly <fraction>` (default 0.25), `--json`.

## Docker

```bash
docker build -t fair-odds .
docker run --rm fair-odds 1.95 3.60 4.20 --method power
```

Multi-stage build: tests run inside the build stage; the runtime image contains only the compiled CLI and runs as a non-root user.

## Library

```ts
import { removeMargin, findValue, kellyStake, americanToDecimal } from "fair-odds";

const sharp = removeMargin([1.95, 3.6, 4.2], "shin");   // reference (sharp) market
sharp.margin;          // 0.0287
sharp.probabilities;   // [0.502, 0.269, 0.229]

const value = findValue([2.10, 3.50, 4.60], sharp.probabilities, { fraction: 0.25 });
// [{ outcome: 2, expectedValue: 0.0547, kelly: 0.0038, ... }, { outcome: 0, ... }]

kellyStake(2.0, 0.6, { fraction: 0.5, maxShare: 0.05 });  // 0.05
americanToDecimal(-150);                                  // 1.667
```

## Notes

- Fair probabilities are only as good as the reference market. Use a sharp book (low margin, high limits).
- Full Kelly is aggressive; a fraction (¼–½) is the usual choice because `p` is an estimate.
- Nothing here is betting advice.

## License

MIT © Nikola Stanišić
