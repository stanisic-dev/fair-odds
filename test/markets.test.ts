import { test } from "node:test";
import assert from "node:assert/strict";
import { bestPrices, closingLineValue, consensusFair, doubleChancePrice, drawNoBetPrice } from "../src/index.js";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

const books = [
  [1.95, 3.6, 4.2],
  [2.0, 3.5, 4.0],
  [1.9, 3.7, 4.4],
];

test("consensus fair probabilities sum to 1 and sit between the books", () => {
  const p = consensusFair(books);
  close(p.reduce((a, b) => a + b, 0), 1);
  assert.ok(p[0]! > 0.48 && p[0]! < 0.52);
});

test("best price per outcome and which book has it", () => {
  assert.deepEqual(bestPrices(books), [
    { odds: 2.0, book: 1 },
    { odds: 3.7, book: 2 },
    { odds: 4.4, book: 2 },
  ]);
});

test("draw-no-bet price is consistent with the 1X2 probabilities", () => {
  // No-margin market: home 50 %, draw 25 %, away 25 %.
  // DNB home = 0.5 / (0.5 + 0.25) = 2/3  →  fair price 1.5
  close(drawNoBetPrice(2, 4), 1.5);
});

test("double chance price", () => {
  // Home 50 % + draw 25 % = 75 %  →  1.333…
  close(doubleChancePrice(2, 4), 4 / 3);
});

test("closing-line value", () => {
  close(closingLineValue(2.1, 0.5), 0.05);
  close(closingLineValue(1.9, 0.5), -0.05);
  assert.throws(() => closingLineValue(2, 1), RangeError);
});

test("inconsistent books are rejected", () => {
  assert.throws(() => consensusFair([[2, 2], [2, 3, 4]]), RangeError);
  assert.throws(() => bestPrices([]), RangeError);
});
