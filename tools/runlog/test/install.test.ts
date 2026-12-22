import { afterAll, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Installs from a throwaway clone (a local bare origin, branch main) holding the working copy of
// tools/runlog, twice, and checks the build leaves nothing behind in the clone.

const repoRoot = path.resolve(import.meta.dir, "../../..");
const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });

const run = (cmd: string[], cwd: string, env: Record<string, string> = {}) => {
  const p = Bun.spawnSync(cmd, { cwd, env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" });
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
};

test("install.sh builds outside the repo: two installs, clean tree, working binary", () => {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runlog-install-")));
  made.push(base);
  const origin = path.join(base, "origin.git");
  const clone = path.join(base, "clone");
  const bin = path.join(base, "bin");
  const git = (args: string[], cwd: string) => {
    const r = run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], cwd);
    expect(r.code).toBe(0);
    return r;
  };

  git(["init", "--bare", "--initial-branch=main", origin], base);
  git(["init", "--initial-branch=main", clone], base);
  git(["remote", "add", "origin", origin], clone);
  const tar = Bun.spawnSync(["sh", "-c", `tar -C "${repoRoot}" --exclude=node_modules -cf - tools/runlog | tar -C "${clone}" -xf -`]);
  expect(tar.exitCode).toBe(0);
  git(["add", "tools/runlog"], clone);
  git(["commit", "-m", "snapshot"], clone);
  git(["push", "-u", "origin", "main"], clone);

  for (let i = 0; i < 2; i++) {
    const r = run(["bash", "tools/runlog/install.sh"], clone, { RUNLOG_BIN_DIR: bin });
    expect(r.err).not.toContain("not clean");
    expect(r.code).toBe(0);
    expect(git(["status", "--porcelain"], clone).out).toBe("");
  }

  const exe = run([path.join(bin, "runlog")], base);
  expect(exe.code).toBe(0);
  expect(exe.out + exe.err).toContain("usage: runlog");
}, 120000);
