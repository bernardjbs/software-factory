import { expect, test } from "bun:test";
import type { EventRow } from "../src/events";
import { buildWindows, splitCost } from "../src/split";
import { zeroTokens, type Prices } from "../src/prices";
import type { Reply, Transcript } from "../src/transcripts";

const prices: Prices = {
  checked: "2026-01-01", source: "https://example.test",
  models: {
    "model-a": { input: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1, output: 1, long_threshold: 1000 },
    "model-a@long": { input: 2, cache_write_5m: 2, cache_write_1h: 2, cache_read: 2, output: 2 },
    "model-b": { input: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1, output: 1 },
  },
};
const T = (hhmm: string) => `2026-01-01T${hhmm.length === 5 ? hhmm + ":00" : hhmm}.000Z`;
const ev = (stage: string, kind: string, at: string, p: Partial<EventRow> = {}): EventRow =>
  ({ runId: 1, stage, kind, at: T(at), verdict: null, reason: null, cause: null, round: 0, sessionId: null, ...p }) as EventRow;
const reply = (at: string, p: Partial<Reply> = {}): Reply =>
  ({ id: `m${at}${Math.random()}`, at: T(at), model: "model-a", input: 1, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 1, speed: "standard", ...p });
const tr = (replies: Reply[], dev: string[] = [], compactions: string[] = []): Transcript =>
  ({ replies, developerMessages: dev.map(T), compactions: compactions.map(T) });
const MIN = 60_000;

test("waiting is the gap back to the latest earlier reply; agent is the rest", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30")], null);
  const [c] = splitCost(w, tr([reply("10:05")], ["10:20"]), prices);
  expect(c.waitingMs).toBe(15 * MIN);
  expect(c.agentMs).toBe(15 * MIN);
});

test("with no earlier reply the gap runs from the window start", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30")], null);
  const [c] = splitCost(w, tr([], ["10:07"]), prices);
  expect(c.waitingMs).toBe(7 * MIN);
});

test("back-to-back developer messages count the wait once (ruling O)", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30")], null);
  const [c] = splitCost(w, tr([reply("10:05")], ["10:20", "10:25"]), prices);
  expect(c.waitingMs).toBe(15 * MIN);
});

test("a reply after the window is not counted; the boundary instants are", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30")], null);
  const [c] = splitCost(w, tr([reply("10:00"), reply("10:30"), reply("10:31")]), prices);
  expect(c.byModel.get("model-a")!.output).toBe(2);
});

test("a shared instant goes to the first window only (ruling N)", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30"), ev("build", "start", "10:30"), ev("build", "end", "11:00")], null);
  const [p, b] = splitCost(w, tr([reply("10:10"), reply("10:30")], ["10:30"]), prices);
  expect(p.byModel.get("model-a")!.output).toBe(2);
  expect(b.byModel.size).toBe(0);
  expect(p.waitingMs).toBe(0);
  expect(b.waitingMs).toBe(0);
});

test("a second build, check, review carries round 1 and pass 2", () => {
  const w = buildWindows([
    ev("build", "start", "10:00"), ev("build", "end", "10:10"),
    ev("check", "start", "10:10"), ev("check", "end", "10:20"),
    ev("check", "round", "10:20", { round: 1 }),
    ev("build", "start", "10:21", { round: 1 }), ev("build", "end", "10:30", { round: 1 }),
    ev("check", "start", "10:30", { round: 1 }), ev("check", "end", "10:40", { round: 1 }),
  ], null);
  expect(w.map((x) => [x.stage, x.pass, x.round])).toEqual([["build", 1, 0], ["check", 1, 0], ["build", 2, 1], ["check", 2, 1]]);
});

test("an open review closes at the last reply; an open window closes at the run's next event", () => {
  const [a] = buildWindows([ev("review", "start", "10:00")], T("10:45"));
  expect(a.end).toBe(T("10:45"));
  expect(a.open).toBe(true);
  const [b] = buildWindows([ev("review", "start", "10:00"), ev("check", "round", "10:12", { round: 1 })], T("10:45"));
  expect(b.end).toBe(T("10:12"));
  expect(b.open).toBe(true);
});

test("an end with no open start of its stage is ignored", () => {
  expect(buildWindows([ev("plan", "end", "10:00")], null)).toEqual([]);
});

test("session ids are the distinct non-null ids of the start and end", () => {
  const [w] = buildWindows([ev("plan", "start", "10:00", { sessionId: "s1" }), ev("plan", "end", "10:10", { sessionId: "s2" })], null);
  expect(w.sessionIds).toEqual(["s1", "s2"]);
  const [x] = buildWindows([ev("plan", "start", "10:00", { sessionId: "s1" }), ev("plan", "end", "10:10", { sessionId: "s1" })], null);
  expect(x.sessionIds).toEqual(["s1"]);
});

test("price keys: long prompt, fast speed, plain (ruling K/L/S)", () => {
  const w = buildWindows([ev("plan", "start", "10:00"), ev("plan", "end", "10:30")], null);
  const [c] = splitCost(w, tr([
    reply("10:01", { input: 500, cacheRead: 600 }),
    reply("10:02", { input: 1000 }),
    reply("10:03", { model: "model-b", speed: "fast" }),
    reply("10:04", { model: "model-b" }),
  ]), prices);
  expect([...c.byModel.keys()].sort()).toEqual(["model-a", "model-a@long", "model-b", "model-b@fast"]);
  expect(c.byModel.get("model-a@long")!.input).toBe(500);
  expect(c.byModel.get("model-a")!.input).toBe(1000);
});

test("zeroTokens is all zero", () => {
  expect(Object.values(zeroTokens()).every((v) => v === 0)).toBe(true);
});
