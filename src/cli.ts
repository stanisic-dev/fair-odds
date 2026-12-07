#!/usr/bin/env node
/**
 * fair-odds CLI
 *   fair-odds 1.95 3.60 4.20                 # fair odds with Shin
 *   fair-odds 1.95 3.60 4.20 --method power
 *   fair-odds 1.95 3.60 4.20 --offer 2.20,3.40,4.60 --kelly 0.25
 *   fair-odds 1.95 3.60 4.20 --json
 */
import { removeMargin, type Method } from "./margin.js";
import { findValue } from "./value.js";

const METHODS: Method[] = ["multiplicative", "additive", "power", "shin"];

function usage(code: number): never {
  console.log(`Usage: fair-odds <odds...> [--method ${METHODS.join("|")}] [--offer o1,o2,...] [--kelly fraction] [--json]`);
  process.exit(code);
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("-h") || args.includes("--help")) usage(0);

let method: Method = "shin";
let offer: number[] | undefined;
let kelly = 0.25;
let json = false;
const odds: number[] = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i]!;
  if (a === "--method") {
    const m = args[++i] as Method;
    if (!METHODS.includes(m)) usage(2);
    method = m;
  } else if (a === "--offer") {
    offer = (args[++i] ?? "").split(",").map(Number);
  } else if (a === "--kelly") {
    kelly = Number(args[++i]);
  } else if (a === "--json") {
    json = true;
  } else {
    odds.push(Number(a));
  }
}

try {
  const fair = removeMargin(odds, method);
  const value = offer ? findValue(offer, fair.probabilities, { fraction: kelly }) : undefined;
  if (json) {
    console.log(JSON.stringify({ ...fair, value }, null, 2));
  } else {
    const pct = (x: number) => (x * 100).toFixed(2) + "%";
    console.log(`Method: ${fair.method}   Margin: ${pct(fair.margin)}`);
    console.log("Outcome  Book odds  Fair prob  Fair odds");
    odds.forEach((o, i) =>
      console.log(`${String(i + 1).padEnd(9)}${o.toFixed(2).padEnd(11)}${pct(fair.probabilities[i]!).padEnd(11)}${fair.odds[i]!.toFixed(3)}`),
    );
    if (value) {
      if (value.length === 0) console.log("\nNo value at the offered odds.");
      for (const v of value) {
        console.log(`\nValue: outcome ${v.outcome + 1} @ ${v.offeredOdds}  EV ${pct(v.expectedValue)}  stake ${pct(v.kelly)} of bankroll (${kelly}× Kelly)`);
      }
    }
  }
} catch (e) {
  console.error(`Error: ${(e as Error).message}`);
  process.exit(1);
}
