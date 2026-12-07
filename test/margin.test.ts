import { test } from "node:test";
import assert from "node:assert/strict";
import { margin, removeMargin, type Method } from "../src/index.js";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("margin of a 1X2 market", () => {
  close(margin([2.0, 3.5, 4.0]), 1 / 2 + 1 / 3.5 + 1 / 4 - 1);
});

test("fair market without margin stays unchanged for every method", () => {
  for (const m of ["multiplicative", "additive", "power", "shin"] as Method[]) {
    const r = removeMargin([2, 4, 4], m);
    r.probabilities.forEach((p, i) => close(p, [0.5, 0.25, 0.25][i]!, 1e-7));
  }
});

test("every method returns probabilities that sum to 1", () => {
  for (const m of ["multiplicative", "additive", "power", "shin"] as Method[]) {
    const r = removeMargin([1.95, 3.6, 4.2], m);
    close(sum(r.probabilities), 1, 1e-9);
    r.odds.forEach((o, i) => close(o, 1 / r.probabilities[i]!));
  }
});

test("multiplicative = proportional normalisation", () => {
  const r = removeMargin([1.9, 1.9], "multiplicative");
  r.probabilities.forEach((p) => close(p, 0.5));
});

test("power and shin take more margin from the longshot than multiplicative", () => {
  const odds = [1.25, 5.5, 13];
  const mult = removeMargin(odds, "multiplicative").probabilities;
  for (const m of ["power", "shin"] as Method[]) {
    const p = removeMargin(odds, m).probabilities;
    assert.ok(p[2]! < mult[2]!, `${m}: longshot ${p[2]} should be below ${mult[2]}`);
    assert.ok(p[0]! > mult[0]!, `${m}: favourite ${p[0]} should be above ${mult[0]}`);
  }
});

test("shin returns a positive insider share z on a margined market", () => {
  const r = removeMargin([1.95, 3.6, 4.2], "shin");
  assert.ok(r.parameter! > 0 && r.parameter! < 0.2);
});

test("additive refuses when a longshot would go negative", () => {
  assert.throws(() => removeMargin([1.1, 4, 80], "additive"), RangeError);
});

test("invalid input is rejected", () => {
  assert.throws(() => removeMargin([2]), RangeError);
  assert.throws(() => removeMargin([2, 1]), RangeError);
  assert.throws(() => removeMargin([2, Number.NaN]), RangeError);
});
