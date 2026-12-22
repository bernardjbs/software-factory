import { afterAll, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDb } from "../src/db";

const made: string[] = [];
afterAll(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function temp(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "runlog-db-"));
  made.push(dir);
  return dir;
}

test("openDb creates runlog.sqlite with the five tables, WAL and foreign keys on", () => {
  const dir = temp();
  const db = openDb(dir);
  expect(fs.existsSync(path.join(dir, "runlog.sqlite"))).toBe(true);
  const names = (db.query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
  expect(names).toEqual(["events", "run_size", "runs", "window_tokens", "windows"]);
  expect((db.query("PRAGMA journal_mode").get() as { journal_mode: string }).journal_mode).toBe("wal");
  expect((db.query("PRAGMA foreign_keys").get() as { foreign_keys: number }).foreign_keys).toBe(1);
  db.close();
});

test("openDb creates a run folder that does not exist yet", () => {
  const dir = path.join(temp(), "not", "yet");
  openDb(dir).close();
  expect(fs.existsSync(path.join(dir, "runlog.sqlite"))).toBe(true);
});

test("opening twice keeps the rows the first open wrote", () => {
  const dir = temp();
  const first = openDb(dir);
  first.run("INSERT INTO runs (project, issue, attempt, started_at) VALUES ('p', 7, 1, '2026-01-01T00:00:00Z')");
  first.close();
  const second = openDb(dir);
  const rows = second.query("SELECT project, issue FROM runs").all();
  expect(rows).toEqual([{ project: "p", issue: 7 }]);
  second.close();
});
