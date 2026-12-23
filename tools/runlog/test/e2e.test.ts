import { afterAll, afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Database } from "bun:sqlite";
import { main } from "../src/cli";

// An e2e integration test: a whole run with one Review fix round, recorded through main,
// then costed from invented transcripts.

const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const temp = () => {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runlog-e2e-")));
  made.push(d);
  return d;
};

let out: string[] = [];
let err: string[] = [];
let outSpy: any, errSpy: any;
beforeEach(() => {
  out = []; err = [];
  outSpy = spyOn(process.stdout, "write").mockImplementation(((s: string) => { out.push(String(s)); return true; }) as any);
  errSpy = spyOn(process.stderr, "write").mockImplementation(((s: string) => { err.push(String(s)); return true; }) as any);
});
afterEach(() => { outSpy.mockRestore(); errSpy.mockRestore(); });

const T = (hhmm: string) => `2026-01-01T${hhmm}:00.000Z`;
const SESSION = "sess-e2e";
const MODEL = "claude-sonnet-5-5";

const reply = (id: string, at: string, input: number, output: number, sidechain = false) =>
  JSON.stringify({
    type: "assistant", timestamp: T(at), ...(sidechain ? { isSidechain: true } : {}),
    message: { id, model: MODEL, usage: { input_tokens: input, output_tokens: output, cache_read_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 } } },
  });
const developer = (at: string) => JSON.stringify({ type: "user", timestamp: T(at), message: { role: "user", content: "carry on" } });

// [id, time, input, output]: replies inside a window, in the main session.
const inside: [string, string, number, number][] = [
  ["m1", "10:05", 100, 1000], ["m2", "10:25", 200, 2000], // plan
  ["m3", "10:35", 300, 3000], // build
  ["m4", "10:42", 400, 4000], // check
  ["m5", "10:48", 500, 5000], // review, rejected
  ["m6", "10:55", 600, 6000], // build again, round 1
  ["m8", "11:00", 800, 8000], // check
  ["m9", "11:05", 900, 9000], // review, accepted
  ["m10", "11:10", 1000, 10000], // merge
];
const SUB: [string, string, number, number] = ["s1", "10:56", 700, 7000]; // subagent, inside the second build window
const OUTSIDE: [string, string, number, number] = ["m11", "12:00", 5, 5]; // after every window

function fixtureConfig(): string {
  const dir = temp();
  const proj = path.join(dir, "projects", "-work-widgets");
  fs.mkdirSync(path.join(proj, SESSION, "subagents"), { recursive: true });
  const lines = inside.map(([id, at, i, o]) => reply(id, at, i, o));
  lines.push(reply("m1", "10:05", 100, 1000)); // the same reply written twice
  lines.splice(2, 0, developer("10:20")); // 15 minutes after m1, inside Plan
  lines.push(reply(...OUTSIDE));
  fs.writeFileSync(path.join(proj, `${SESSION}.jsonl`), lines.join("\n") + "\n");
  fs.writeFileSync(path.join(proj, SESSION, "subagents", "agent-one.jsonl"), reply(...SUB, true) + "\n");
  return dir;
}

test("a run with one Review fix round: windows, rounds, tokens and waiting time", () => {
  const cwd = temp();
  Bun.spawnSync(["git", "init", "-q"], { cwd });
  Bun.spawnSync(["git", "remote", "add", "origin", "https://github.com/example/widgets.git"], { cwd });
  const runDir = temp();
  fs.mkdirSync(path.join(runDir, "example", "widgets", "12-x"), { recursive: true });
  fs.writeFileSync(path.join(runDir, "example", "widgets", "12-x", "stages-commit"), "abc123\n");
  const env = { FACTORY_RUN_DIR: runDir, CLAUDE_CONFIG_DIR: fixtureConfig(), CLAUDE_CODE_SESSION_ID: SESSION };

  let clock = T("09:00");
  const at = (hhmm: string) => { clock = T(hhmm); return () => clock; };
  const run = (hhmm: string, ...args: string[]) => expect(main(["12", ...args], env, cwd, at(hhmm))).toBe(0);

  run("09:00", "intake", "start");
  run("09:01", "intake", "end", "--verdict", "accepted", "--lane", "small", "--size", "small");
  run("10:00", "plan", "start");
  run("10:30", "plan", "end", "--verdict", "accepted");
  run("10:31", "build", "start");
  run("10:40", "build", "end", "--verdict", "accepted");
  run("10:41", "check", "start");
  run("10:45", "check", "end", "--verdict", "accepted");
  run("10:46", "review", "start");
  run("10:50", "review", "end", "--verdict", "rejected", "--reason", "one finding");
  run("10:51", "review", "round", "1", "--reason", "fix the finding");
  run("10:52", "build", "start");
  run("10:58", "build", "end", "--verdict", "accepted");
  run("10:59", "check", "start");
  run("11:02", "check", "end", "--verdict", "accepted");
  run("11:03", "review", "start");
  run("11:08", "review", "end", "--verdict", "accepted");
  run("11:09", "merge", "start");
  run("11:12", "merge", "end", "--verdict", "accepted");
  expect(err.join("")).toBe("");

  expect(main(["12", "cost"], env, cwd)).toBe(0);
  const report = out.join("");
  expect(err.join("")).toBe("");

  const db = new Database(path.join(runDir, "runlog.sqlite"));
  const windows = db.query("SELECT stage, pass, round, agent_ms AS a, waiting_ms AS w FROM windows ORDER BY id").all() as any[];
  expect(windows.map((w) => `${w.stage}:${w.pass}:${w.round}`)).toEqual([
    "intake:1:0", "plan:1:0", "build:1:0", "check:1:0", "review:1:0", "build:2:1", "check:2:1", "review:2:1", "merge:1:1",
  ]);
  expect(windows).toHaveLength(9);

  // Plan: a developer message 15 minutes after the last reply.
  expect(windows[1].w).toBe(15 * 60_000);
  expect(report).toContain("plan pass 1 round 0: agent 15m0s, waiting 15m0s, 3300 tokens");
  expect(report).toContain("build pass 2 round 1: agent 6m0s, waiting 0m0s, 14300 tokens");

  // Every reply inside a window is counted once; the repeat and the late reply are not.
  const counted = [...inside, SUB];
  const input = counted.reduce((n, r) => n + r[2], 0);
  const output = counted.reduce((n, r) => n + r[3], 0);
  const perWindow = db.query("SELECT SUM(input + output) AS n FROM window_tokens").get() as { n: number };
  expect(perWindow.n).toBe(input + output);
  expect(report).toContain(`totals: input ${input}, cache write 5m 0, cache write 1h 0, cache read 0, output ${output}`);
  expect(db.query("SELECT replies FROM run_size").get()).toEqual({ replies: counted.length });
  expect(db.query("SELECT stages_commit AS c FROM runs").get()).toEqual({ c: "abc123" });
});
