import { afterAll, describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RunlogError, resolveRunDir } from "../src/paths";

const made: string[] = [];
function temp(): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runlog-paths-")));
  made.push(dir);
  return dir;
}
function makeRepo(): string {
  const dir = temp();
  const r = Bun.spawnSync(["git", "init", "-q", dir]);
  if (r.exitCode !== 0) throw new Error("git init failed");
  return dir;
}
afterAll(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

function message(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(RunlogError);
    return (e as Error).message;
  }
  throw new Error("expected a RunlogError, nothing thrown");
}

describe("resolveRunDir", () => {
  test("refuses when FACTORY_RUN_DIR is not set", () => {
    const repo = makeRepo();
    expect(message(() => resolveRunDir({}, repo))).toContain("FACTORY_RUN_DIR is not set");
  });

  test("refuses the repo root", () => {
    const repo = makeRepo();
    expect(message(() => resolveRunDir({ FACTORY_RUN_DIR: repo }, repo))).toContain("inside the repo");
  });

  test("refuses a folder inside the repo, existing or not yet created", () => {
    const repo = makeRepo();
    fs.mkdirSync(path.join(repo, "runs"));
    expect(message(() => resolveRunDir({ FACTORY_RUN_DIR: path.join(repo, "runs") }, repo))).toContain("inside the repo");
    expect(message(() => resolveRunDir({ FACTORY_RUN_DIR: path.join(repo, "new", "deep") }, repo))).toContain("inside the repo");
  });

  test("refuses a symlink pointing inside the repo", () => {
    const repo = makeRepo();
    fs.mkdirSync(path.join(repo, "runs"));
    const link = path.join(temp(), "link");
    fs.symlinkSync(path.join(repo, "runs"), link);
    expect(message(() => resolveRunDir({ FACTORY_RUN_DIR: link }, repo))).toContain("inside the repo");
  });

  test("accepts a sibling folder named <repo>-research", () => {
    const repo = makeRepo();
    const sibling = `${repo}-research`;
    fs.mkdirSync(sibling);
    made.push(sibling);
    const out = resolveRunDir({ FACTORY_RUN_DIR: sibling }, repo);
    expect(out.runDir).toBe(sibling);
    expect(out.repoRoot).toBe(repo);
  });

  test("accepts a run folder that does not exist yet, outside the repo", () => {
    const repo = makeRepo();
    const target = path.join(temp(), "later", "run");
    const out = resolveRunDir({ FACTORY_RUN_DIR: target }, repo);
    expect(out.runDir).toBe(target);
  });

  test("refuses when cwd is not in a git repo", () => {
    const outside = temp();
    expect(message(() => resolveRunDir({ FACTORY_RUN_DIR: temp() }, outside))).toContain("not a git repo");
  });
});
