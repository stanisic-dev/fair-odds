import { test } from "node:test";
import assert from "node:assert/strict";
import {
  americanToDecimal, decimalToAmerican, fractionalToDecimal, impliedProbability,
  expectedValue, edge, kellyStake, findValue,
} from "../src/index.js";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("format conversions", () => {
  close(americanToDecimal(150), 2.5);
  close(americanToDecimal(-200), 1.5);
  assert.equal(decimalToAmerican(2.5), 150);
  assert.equal(decimalToAmerican(1.5), -200);
  close(fractionalToDecimal("5/2"), 3.5);
  close(fractionalToDecimal("evens"), 2);
  close(impliedProbability(4), 0.25);
  assert.throws(() => americanToDecimal(50), RangeError);
  assert.throws(() => fractionalToDecimal("abc"), RangeError);
});

test("expected value and edge", () => {
  close(expectedValue(2.2, 0.5), 0.1);
  close(expectedValue(1.8, 0.5), -0.1);
  close(edge(2.2, 2.0), 0.1);
});

test("kelly stake", () => {
  close(kellyStake(2.0, 0.6), 0.2);
  close(kellyStake(2.0, 0.6, { fraction: 0.25 }), 0.05);
  close(kellyStake(2.0, 0.6, { maxShare: 0.1 }), 0.1);
  assert.equal(kellyStake(2.0, 0.4), 0);
});

test("findValue returns only positive-EV outcomes, best first", () => {
  const v = findValue([2.2, 3.0, 5.2], [0.5, 0.3, 0.2], { fraction: 0.5 });
  assert.deepEqual(v.map((x) => x.outcome), [0, 2]);
  close(v[0]!.expectedValue, 0.1);
  assert.ok(v.every((x) => x.kelly > 0));
  assert.throws(() => findValue([2], [0.5, 0.5]), RangeError);
});
