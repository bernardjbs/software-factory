import { afterAll, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findTranscripts, readTranscripts } from "../src/transcripts";

const config = path.join(import.meta.dir, "fixtures", "config");
const main = path.join(config, "projects/-work-widgets/sess-aaa.jsonl");
const subs = [
  path.join(config, "projects/-work-widgets/sess-aaa/subagents/agent-one.jsonl"),
  path.join(config, "projects/-work-widgets/sess-aaa/subagents/agent-two.jsonl"),
];

test("three lines sharing one message id give one reply, tokens once", () => {
  const t = readTranscripts([main]);
  const r = t.replies.filter((x) => x.id === "msg_one");
  expect(r.length).toBe(1);
  expect(r[0]).toEqual({
    id: "msg_one", at: "2026-01-01T10:00:05.000Z", model: "model-a",
    input: 10, cacheWrite5m: 30, cacheWrite1h: 0, cacheRead: 100, output: 20, speed: "standard",
  });
});

test("1h cache write is read apart from 5m; speed fast is kept", () => {
  const r = readTranscripts([main]).replies.find((x) => x.id === "msg_two")!;
  expect(r.cacheWrite1h).toBe(500);
  expect(r.cacheWrite5m).toBe(0);
  expect(r.speed).toBe("fast");
});

test("developer messages: typed ones count, tool results and exclusions do not", () => {
  const t = readTranscripts([main]);
  expect(t.developerMessages).toEqual([
    "2026-01-01T10:00:00.000Z", // string content
    "2026-01-01T10:03:00.000Z", // text block
    "2026-01-01T10:04:50.000Z", // origin human
  ]);
});

test("isMeta, isSidechain, compact summary, task-notification text and origin are excluded", () => {
  const t = readTranscripts([main]).developerMessages;
  for (const at of ["10:04:00", "10:04:10", "10:04:20", "10:04:30", "10:04:40", "10:00:08", "10:04:55"]) {
    expect(t).not.toContain(`2026-01-01T${at}.000Z`);
  }
});

test("subagent files: replies count, user lines are not developer messages", () => {
  const t = readTranscripts(subs);
  expect(t.replies.map((r) => r.id)).toEqual(["msg_sub1", "msg_sub2"]);
  expect(t.developerMessages).toEqual([]);
});

test("a compact_boundary line gives one compaction", () => {
  expect(readTranscripts([main]).compactions).toEqual(["2026-01-01T10:02:00.000Z"]);
});

test("malformed line is skipped; replies are sorted by time across files", () => {
  const t = readTranscripts([...subs, main]);
  expect(t.replies.map((r) => r.id)).toEqual(["msg_one", "msg_sub1", "msg_sub2", "msg_two"]);
});

test("a missing path is skipped", () => {
  expect(readTranscripts([path.join(config, "nope.jsonl")]).replies).toEqual([]);
});

test("findTranscripts finds main and both subagent files; unknown session gives []", () => {
  expect(findTranscripts(config, "sess-aaa").sort()).toEqual([main, ...subs].sort());
  expect(findTranscripts(config, "sess-zzz")).toEqual([]);
  expect(findTranscripts(path.join(config, "absent"), "sess-aaa")).toEqual([]);
});

const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const ask = (at: string, tool: string, id: string) => JSON.stringify({
  type: "assistant", timestamp: `2026-01-01T${at}.000Z`,
  message: { id: `msg_${id}`, model: "model-a", usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "tool_use", id, name: tool }] },
});
const result = (at: string, id: string) => JSON.stringify({
  type: "user", timestamp: `2026-01-01T${at}.000Z`,
  message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "answer" }] },
});
function write(subdir: string, lines: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "runlog-tr-"));
  made.push(dir);
  const folder = path.join(dir, subdir);
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "s.jsonl");
  fs.writeFileSync(file, lines.join("\n") + "\n");
  return file;
}
const lines = [ask("11:00:00", "AskUserQuestion", "q1"), result("11:00:30", "q1"), ask("11:01:00", "Bash", "b1"), result("11:01:10", "b1"), result("11:02:00", "unknown")];

test("an answer through the question tool counts as a developer message; a Bash result does not", () => {
  expect(readTranscripts([write("main", lines)]).developerMessages).toEqual(["2026-01-01T11:00:30.000Z"]);
});

test("the same lines in a subagent file count for nothing", () => {
  expect(readTranscripts([write("subagents", lines)]).developerMessages).toEqual([]);
});
