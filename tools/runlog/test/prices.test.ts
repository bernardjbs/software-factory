import { expect, test } from "bun:test";
import prices from "../prices.json";
import { dollars, zeroTokens } from "../src/prices";

test("1,000,000 output tokens cost the model's output price", () => {
  const t = { ...zeroTokens(), output: 1_000_000 };
  for (const [key, p] of Object.entries(prices.models)) expect(dollars(key, t, prices)).toBe(p.output);
});

test("each token type uses its own price", () => {
  const t = { input: 1_000_000, cacheWrite5m: 1_000_000, cacheWrite1h: 1_000_000, cacheRead: 1_000_000, output: 0 };
  expect(dollars("claude-opus-5-5", t, prices)).toBeCloseTo(4 + 5 + 8 + 0.2, 9);
});

test("a model with no entry has null dollars", () => {
  expect(dollars("model-x", { ...zeroTokens(), output: 5 }, prices)).toBeNull();
});

test("prices.json records when and where it was checked", () => {
  expect(prices.checked).toMatch(/^\d{4}-\d\d-\d\d$/);
  expect(prices.source).toStartWith("https://");
});
