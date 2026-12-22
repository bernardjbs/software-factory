import { afterAll, expect, test } from "bun:test";
import { openDb } from "../src/db";
import { recordEvent, type EventInput } from "../src/events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
function fresh() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "runlog-ev-"));
  made.push(dir);
  return { db: openDb(dir), dir };
}
let n = 0;
function ev(p: Partial<EventInput>): EventInput {
  return { project: "example/widgets", issue: 12, stage: "plan", event: "start", at: `2026-01-01T00:00:${String(n++).padStart(2, "0")}Z`, sessionId: null, stagesCommit: null, ...p };
}
const events = (db: any) => db.query("SELECT stage, kind, round, verdict, reason, cause, session_id AS sessionId, run_id AS runId FROM events ORDER BY id").all();

test("intake start numbers attempts; later events attach to the latest", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  recordEvent(db, ev({ stage: "intake" }));
  recordEvent(db, ev({ stage: "plan" }));
  const runs = db.query("SELECT attempt FROM runs ORDER BY attempt").all();
  expect(runs).toEqual([{ attempt: 1 }, { attempt: 2 }]);
  const rows = events(db) as any[];
  const attempt2 = (db.query("SELECT id FROM runs WHERE attempt = 2").get() as any).id;
  expect(rows[2].runId).toBe(attempt2);
});

test("attempts are counted per project and issue", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  recordEvent(db, ev({ stage: "intake", issue: 13 }));
  recordEvent(db, ev({ stage: "intake", project: "example/other" }));
  expect(db.query("SELECT attempt FROM runs").all()).toEqual([{ attempt: 1 }, { attempt: 1 }, { attempt: 1 }]);
});

test("an event with no run throws", () => {
  const { db } = fresh();
  expect(() => recordEvent(db, ev({ stage: "plan" }))).toThrow("no run for issue");
});

test("intake start stores stages commit; intake end stores lane and size", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake", stagesCommit: "abc123" }));
  recordEvent(db, ev({ stage: "intake", event: "end", verdict: "accepted", lane: "small", size: "medium" }));
  expect(db.query("SELECT stages_commit AS c, lane, size_guess AS s FROM runs").get()).toEqual({ c: "abc123", lane: "small", s: "medium" });
});

test("a round event sets current_round and later events store it", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  recordEvent(db, ev({ stage: "check", event: "round", round: 1 }));
  recordEvent(db, ev({ stage: "build" }));
  const rows = events(db) as any[];
  expect(rows.map((r) => r.round)).toEqual([0, 1, 1]);
  expect((db.query("SELECT current_round AS r FROM runs").get() as any).r).toBe(1);
});

test("rejected without a cause warns on plan and merge, still writes", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  const w = recordEvent(db, ev({ stage: "plan", event: "end", verdict: "rejected" }));
  expect(w).toEqual(["rejected without a cause"]);
  expect(recordEvent(db, ev({ stage: "merge", event: "end", verdict: "rejected" }))).toEqual(["rejected without a cause"]);
  expect(recordEvent(db, ev({ stage: "plan", event: "end", verdict: "rejected", cause: "rule" }))).toEqual([]);
  expect(recordEvent(db, ev({ stage: "build", event: "end", verdict: "rejected" }))).toEqual([]);
  expect(events(db)).toHaveLength(5);
});

test("a reason keeps its first line, cut to 200 characters with a warning", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  expect(recordEvent(db, ev({ stage: "plan", event: "end", reason: "first\nsecond" }))).toEqual([]);
  const w = recordEvent(db, ev({ stage: "plan", event: "end", reason: "x".repeat(250) }));
  expect(w).toHaveLength(1);
  expect(w[0]).toContain("200");
  const rows = events(db) as any[];
  expect(rows[1].reason).toBe("first");
  expect(rows[2].reason).toBe("x".repeat(200));
});

test("session id is stored", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake", sessionId: "sess-1" }));
  expect((events(db) as any[])[0].sessionId).toBe("sess-1");
});

test("a second intake end without lane or size keeps the stored values", () => {
  const { db } = fresh();
  recordEvent(db, ev({ stage: "intake" }));
  recordEvent(db, ev({ stage: "intake", event: "end", lane: "small", size: "medium" }));
  recordEvent(db, ev({ stage: "intake", event: "end" }));
  expect(db.query("SELECT lane, size_guess AS s FROM runs").get()).toEqual({ lane: "small", s: "medium" });
  recordEvent(db, ev({ stage: "intake", event: "end", lane: "high-risk" }));
  expect(db.query("SELECT lane, size_guess AS s FROM runs").get()).toEqual({ lane: "high-risk", s: "medium" });
});
