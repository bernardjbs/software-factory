import { afterAll, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runCost } from "../src/cost";
import { openDb } from "../src/db";
import { recordEvent } from "../src/events";
import type { Prices } from "../src/prices";

const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const temp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "runlog-cost-")); made.push(d); return d; };

const prices: Prices = {
  checked: "2026-01-01", source: "https://example.test",
  models: { "model-a": { input: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1, output: 10 } },
};
const T = (hhmm: string) => `2026-01-01T${hhmm}:00.000Z`;

function transcriptLine(kind: "reply" | "dev", at: string, id = "", model = "model-a"): string {
  if (kind === "dev") return JSON.stringify({ type: "user", timestamp: T(at), message: { role: "user", content: "hello" } });
  return JSON.stringify({
    type: "assistant", timestamp: T(at),
    message: { id, model, usage: { input_tokens: 100, output_tokens: 1000, cache_read_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 } } },
  });
}
function config(sessions: Record<string, string[]>): string {
  const dir = temp();
  const proj = path.join(dir, "projects", "-work-widgets");
  fs.mkdirSync(proj, { recursive: true });
  for (const [id, lines] of Object.entries(sessions)) fs.writeFileSync(path.join(proj, `${id}.jsonl`), lines.join("\n") + "\n");
  return dir;
}
function seed(events: [string, string, string, string | null][]) {
  const db = openDb(temp());
  recordEvent(db, { project: "example/widgets", issue: 12, stage: "intake", event: "start", at: T("09:00"), sessionId: null, stagesCommit: null });
  recordEvent(db, { project: "example/widgets", issue: 12, stage: "intake", event: "end", at: T("09:01"), sessionId: null, stagesCommit: null });
  for (const [stage, event, at, sessionId] of events) {
    recordEvent(db, { project: "example/widgets", issue: 12, stage: stage as any, event: event as any, at: T(at), sessionId, stagesCommit: null });
  }
  return db;
}
const count = (db: any, table: string) => (db.query(`SELECT COUNT(*) AS n FROM ${table}`).get() as any).n;

test("report rows, totals, size, and the rows written", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1"), transcriptLine("dev", "10:20"), transcriptLine("reply", "10:25", "m2")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("plan pass 1 round 0: agent 15m0s, waiting 15m0s, 2200 tokens, $0.02");
  expect(report).toContain("dollars: $0.02");
  expect(report).toContain("size: 2 replies, 1 developer messages, 0 compactions, peak context 100");
  expect(db.query("SELECT stage, agent_ms AS a, waiting_ms AS w, open FROM windows WHERE stage = 'plan'").all()).toEqual([{ stage: "plan", a: 15 * 60000, w: 15 * 60000, open: 0 }]);
  expect(db.query("SELECT model, output, dollars FROM window_tokens").all()).toEqual([{ model: "model-a", output: 2000, dollars: 0.0202 }]);
});

test("a model with no price keeps tokens, null dollars, and a warning once", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1", "model-x"), transcriptLine("reply", "10:06", "m2", "model-x")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report.match(/no price for model-x/g)).toHaveLength(1);
  expect(report).toContain("$n/a");
  expect(report).toContain("1 unpriced");
  expect(db.query("SELECT model, output, dollars FROM window_tokens").all()).toEqual([{ model: "model-x", output: 2000, dollars: null }]);
});

test("events from two sessions read both transcripts", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")], s2: [transcriptLine("reply", "10:45", "m2")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"], ["build", "start", "10:40", "s2"], ["build", "end", "11:00", "s2"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("size: 2 replies");
  expect(db.query("SELECT COUNT(*) AS n FROM window_tokens").get()).toEqual({ n: 2 });
});

test("no session on the start event, and a session with no transcript, are reported", () => {
  const cfg = config({});
  const db = seed([["plan", "start", "10:00", null], ["plan", "end", "10:30", null], ["build", "start", "10:40", "ghost"], ["build", "end", "11:00", "ghost"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("no session recorded for plan");
  expect(report).toContain("no transcript for session ghost");
  expect(report).not.toContain("no session recorded for build");
});

test("running twice leaves the same rows, not doubled", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  runCost(db, "example/widgets", 12, undefined, cfg, prices);
  runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect([count(db, "windows"), count(db, "window_tokens"), count(db, "run_size")]).toEqual([2, 1, 1]);
});

test("attempt picks the run; none and unknown runs throw", () => {
  const db = seed([["plan", "start", "10:00", null]]);
  recordEvent(db, { project: "example/widgets", issue: 12, stage: "intake", event: "start", at: T("12:00"), sessionId: null, stagesCommit: null });
  const cfg = config({});
  expect(runCost(db, "example/widgets", 12, 1, cfg, prices)).toContain("run 12 attempt 1");
  expect(runCost(db, "example/widgets", 12, undefined, cfg, prices)).toContain("attempt 2");
  expect(() => runCost(db, "example/widgets", 99, undefined, cfg, prices)).toThrow("no run for issue");
});

test("open windows are marked open", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")] });
  const db = seed([["review", "start", "10:00", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("review pass 1 round 0 open");
});

test("a window with some unpriced models shows the count on its row", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1"), transcriptLine("reply", "10:06", "m2", "model-x")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("plan pass 1 round 0: agent 30m0s, waiting 0m0s, 2200 tokens, $0.01 (+1 unpriced)");
});

test("run size leaves out replies and developer messages outside every window", () => {
  const cfg = config({ s1: [
    transcriptLine("reply", "08:00", "o1"), transcriptLine("dev", "08:01"),
    transcriptLine("reply", "10:05", "m1"), transcriptLine("dev", "10:10"),
    transcriptLine("reply", "12:00", "o2"), transcriptLine("dev", "12:01"),
  ] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("size: 1 replies, 1 developer messages, 0 compactions");
});

test("a window whose start has no session but whose end has one still reports no session recorded", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")] });
  const db = seed([["plan", "start", "10:00", null], ["plan", "end", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("no session recorded for plan");
});

test("an open window shows its close time and warns how it closed: next event, or last reply", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1"), transcriptLine("reply", "10:45", "m2")] });
  const db = seed([["review", "start", "10:00", "s1"], ["merge", "start", "10:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain(`review pass 1 round 0 open (counted to ${T("10:30")}): `);
  expect(report).toContain(`merge pass 1 round 0 open (counted to ${T("10:45")}): `);
  expect(report).toContain(`review pass 1 has no end: counted to ${T("10:30")}, the run's next event\n`);
  expect(report).toContain(`merge pass 1 has no end: counted to ${T("10:45")}, the last reply in the run's sessions\n`);
});

test("an open window with nothing after it says it closed at its own start", () => {
  const cfg = config({ s1: [transcriptLine("reply", "09:50", "m1")] });
  const db = seed([["review", "start", "10:00", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain(`review pass 1 has no end: counted to ${T("10:00")}, its own start (nothing came after it)\n`);
  expect(report).not.toContain("the last reply in the run's sessions");
});

test("a closed window gives no no-end warning", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"]]);
  expect(runCost(db, "example/widgets", 12, undefined, cfg, prices)).not.toContain("has no end");
});

test("a window holding no reply warns once; a window with a reply does not", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s1"], ["build", "start", "11:00", "s1"], ["build", "end", "11:30", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report.match(/no replies found for build pass 1/g)).toHaveLength(1);
  expect(report).not.toContain("no replies found for plan pass 1");
});

test("start and end events with different sessions warn; same or missing sessions do not", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1")], s2: [transcriptLine("reply", "10:20", "m2")] });
  const db = seed([
    ["plan", "start", "10:00", "s1"], ["plan", "end", "10:30", "s2"],
    ["build", "start", "11:00", "s1"], ["build", "end", "11:30", "s1"],
    ["check", "start", "12:00", null], ["check", "end", "12:30", "s1"],
  ]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain("session changed during plan pass 1\n");
  expect(report).not.toContain("session changed during build");
  expect(report).not.toContain("session changed during check");
});

test("a second start with no end closes the first at the next event and says so", () => {
  const cfg = config({ s1: [transcriptLine("reply", "10:05", "m1"), transcriptLine("reply", "10:45", "m2")] });
  const db = seed([["plan", "start", "10:00", "s1"], ["plan", "start", "10:30", "s1"], ["plan", "end", "11:00", "s1"]]);
  const report = runCost(db, "example/widgets", 12, undefined, cfg, prices);
  expect(report).toContain(`plan pass 1 has no end: counted to ${T("10:30")}, the run's next event\n`);
  expect(report).not.toContain("plan pass 2 has no end");
});
