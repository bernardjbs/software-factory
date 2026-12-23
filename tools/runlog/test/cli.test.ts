import { afterAll, afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Database } from "bun:sqlite";
import { main } from "../src/cli";

const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
function temp(): string {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runlog-cli-")));
  made.push(d);
  return d;
}
function repo(remote: string | null): string {
  const d = temp();
  Bun.spawnSync(["git", "init", "-q"], { cwd: d });
  if (remote) Bun.spawnSync(["git", "remote", "add", "origin", remote], { cwd: d });
  return d;
}

let err: string[] = [];
let out: string[] = [];
let errSpy: any, outSpy: any;
beforeEach(() => {
  err = []; out = [];
  errSpy = spyOn(process.stderr, "write").mockImplementation(((s: string) => { err.push(String(s)); return true; }) as any);
  outSpy = spyOn(process.stdout, "write").mockImplementation(((s: string) => { out.push(String(s)); return true; }) as any);
});
afterEach(() => { errSpy.mockRestore(); outSpy.mockRestore(); });

const fixed = () => "2026-01-01T00:00:00.000Z";

test("main with FACTORY_RUN_DIR unset returns 0 and says so", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  expect(main(["12", "intake", "start"], {}, cwd, fixed)).toBe(0);
  expect(err.join("")).toBe("runlog: FACTORY_RUN_DIR is not set\n");
});

test("main with a non-GitHub remote returns 0 and creates no database", () => {
  const cwd = repo("git@gitlab.com:example/widgets.git");
  const runDir = path.join(temp(), "runs");
  expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: runDir }, cwd, fixed)).toBe(0);
  expect(err.join("")).toContain("runlog: ");
  expect(err.join("")).toContain("not a GitHub remote");
  expect(fs.existsSync(path.join(runDir, "runlog.sqlite"))).toBe(false);
});

test("main records events, session id and stages-commit from a single run folder", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const runDir = temp();
  fs.mkdirSync(path.join(runDir, "example", "widgets", "12-fix-thing"), { recursive: true });
  fs.writeFileSync(path.join(runDir, "example", "widgets", "12-fix-thing", "stages-commit"), "abc123\n");
  const env = { FACTORY_RUN_DIR: runDir, CLAUDE_CODE_SESSION_ID: "sess-9" };
  expect(main(["12", "intake", "start"], env, cwd, fixed)).toBe(0);
  expect(main(["12", "intake", "end", "--verdict", "accepted", "--lane", "small", "--size", "small"], env, cwd, fixed)).toBe(0);
  expect(err.join("")).toBe("");
  const db = new Database(path.join(runDir, "runlog.sqlite"));
  expect(db.query("SELECT project, stages_commit AS c, lane FROM runs").get()).toEqual({ project: "example/widgets", c: "abc123", lane: "small" });
  expect(db.query("SELECT session_id AS s, at FROM events ORDER BY id").all()).toEqual([
    { s: "sess-9", at: fixed() }, { s: "sess-9", at: fixed() },
  ]);
});

test("stages-commit is null when several run folders match, with one stderr line", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const runDir = temp();
  for (const f of ["12-a", "12-b"]) {
    fs.mkdirSync(path.join(runDir, "example", "widgets", f), { recursive: true });
    fs.writeFileSync(path.join(runDir, "example", "widgets", f, "stages-commit"), "abc123\n");
  }
  expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: runDir }, cwd, fixed)).toBe(0);
  expect(err.join("").trim().split("\n")).toHaveLength(1);
  expect(err.join("")).toMatch(/^runlog: .*2/);
  const db = new Database(path.join(runDir, "runlog.sqlite"));
  expect((db.query("SELECT stages_commit AS c FROM runs").get() as any).c).toBeNull();
});

test("recordEvent warnings print as runlog lines; an event with no run still exits 0", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const runDir = temp();
  const env = { FACTORY_RUN_DIR: runDir };
  expect(main(["12", "plan", "start"], env, cwd, fixed)).toBe(0);
  expect(err.join("")).toContain("runlog: no run for issue");
  err.length = 0;
  main(["12", "intake", "start"], env, cwd, fixed);
  expect(main(["12", "plan", "end", "--verdict", "rejected"], env, cwd, fixed)).toBe(0);
  expect(err.join("")).toBe("runlog: rejected without a cause\n");
});

test("main catches a raw error such as the run folder being a file", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const file = path.join(temp(), "afile");
  fs.writeFileSync(file, "x");
  expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: file }, cwd, fixed)).toBe(0);
  const lines = err.join("").trim().split("\n");
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/^runlog: /);
});

test("usage on no args, --help and -h; bad args and cost stay exit 0", () => {
  const cwd = repo(null);
  for (const a of [[], ["--help"], ["-h"]]) {
    out.length = 0;
    expect(main(a, {}, cwd, fixed)).toBe(0);
    expect(out.join("")).toContain("usage");
  }
  expect(main(["nonsense"], {}, cwd, fixed)).toBe(0);
  expect(err.join("")).toMatch(/^runlog: /);
  err.length = 0;
  expect(main(["12", "cost"], {}, cwd, fixed)).toBe(0);
  expect(err.join("")).toBe("runlog: FACTORY_RUN_DIR is not set\n");
});

test("a thrown null or undefined is caught as one runlog line", async () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const events = await import("../src/events");
  for (const thrown of [null, undefined]) {
    err.length = 0;
    const spy = spyOn(events, "recordEvent").mockImplementation((() => { throw thrown; }) as any);
    try {
      expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: temp() }, cwd, fixed)).toBe(0);
    } finally {
      spy.mockRestore();
    }
    expect(err.join("")).toBe(`runlog: ${String(thrown)}\n`);
  }
});

test("an unreadable or empty stages-commit gives null and one warning; the run still opens", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  for (const make of [
    (file: string) => fs.mkdirSync(file),
    (file: string) => fs.writeFileSync(file, ""),
    (file: string) => fs.writeFileSync(file, " \n\t\n"),
  ]) {
    err.length = 0;
    const runDir = temp();
    fs.mkdirSync(path.join(runDir, "example", "widgets", "12-fix-thing"), { recursive: true });
    make(path.join(runDir, "example", "widgets", "12-fix-thing", "stages-commit"));
    expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: runDir }, cwd, fixed)).toBe(0);
    const lines = err.join("").trim().split("\n");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^runlog: .*stages-commit/);
    const db = new Database(path.join(runDir, "runlog.sqlite"));
    expect(db.query("SELECT stages_commit AS c FROM runs").all()).toEqual([{ c: null }]);
    db.close();
  }
});

test("stages-commit is read only from this project's folder, never another project's or the flat folder", () => {
  const cwd = repo("git@github.com:example/widgets.git");
  const runDir = temp();
  for (const dir of [path.join("other", "gadgets", "12-x"), path.join("example", "gadgets", "12-x"), "12-x"]) {
    fs.mkdirSync(path.join(runDir, dir), { recursive: true });
    fs.writeFileSync(path.join(runDir, dir, "stages-commit"), "wrong\n");
  }
  expect(main(["12", "intake", "start"], { FACTORY_RUN_DIR: runDir }, cwd, fixed)).toBe(0);
  expect(err.join("")).toBe("");
  const db = new Database(path.join(runDir, "runlog.sqlite"));
  expect((db.query("SELECT stages_commit AS c FROM runs").get() as any).c).toBeNull();
  db.close();
});
