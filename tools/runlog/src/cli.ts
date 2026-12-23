import fs from "node:fs";
import path from "node:path";
import { parseArgs, projectFromRemote } from "./args";
import os from "node:os";
import { runCost } from "./cost";
import { openDb } from "./db";
import prices from "../prices.json";
import { recordEvent } from "./events";
import { RunlogError, resolveRunDir } from "./paths";

const USAGE = `usage: runlog <issue> <stage> start|end|round [n] [--verdict accepted|rejected] [--reason "text"]
              [--cause stage|rule|widened] [--lane small|ambiguous|high-risk] [--size small|medium|large]
       runlog <issue> cost [--attempt n]
`;

const warn = (msg: string) => void process.stderr.write(`runlog: ${msg}\n`);

// Only when exactly one run folder for the issue, under this project's own folder
// (<runDir>/<owner>/<name>/), holds a stages-commit file.
function readStagesCommit(runDir: string, project: string, issue: number): string | null {
  let found: string[] = [];
  const projectDir = path.join(runDir, project);
  try {
    for (const entry of fs.readdirSync(projectDir, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name.startsWith(`${issue}-`) && fs.existsSync(path.join(projectDir, entry.name, "stages-commit"))) {
        found.push(path.join(projectDir, entry.name, "stages-commit"));
      }
    }
  } catch {
    return null;
  }
  if (found.length > 1) warn(`${found.length} run folders for issue ${issue} hold a stages-commit; none recorded`);
  if (found.length !== 1) return null;
  let text: string;
  try {
    text = fs.readFileSync(found[0], "utf8").trim();
  } catch {
    warn(`the stages-commit file for issue ${issue} cannot be read; none recorded`);
    return null;
  }
  if (!text) {
    warn(`the stages-commit file for issue ${issue} is empty; none recorded`);
    return null;
  }
  return text;
}

function gitRemote(cwd: string): string {
  const out = Bun.spawnSync(["git", "remote", "get-url", "origin"], { cwd });
  if (out.exitCode !== 0) throw new RunlogError("no git remote named origin");
  return out.stdout.toString().trim();
}

// Recording never blocks a run: always returns 0.
export function main(
  argv: string[],
  env: Record<string, string | undefined>,
  cwd: string,
  now: () => string = () => new Date().toISOString(),
): number {
  try {
    if (argv.length === 0 || argv[0] === "--help" || argv[0] === "-h") {
      process.stdout.write(USAGE);
      return 0;
    }
    const cmd = parseArgs(argv);
    const { runDir } = resolveRunDir(env, cwd);
    const project = projectFromRemote(gitRemote(cwd));
    if (cmd.kind === "cost") {
      const db = openDb(runDir);
      try {
        const configDir = env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
        process.stdout.write(runCost(db, project, cmd.issue, cmd.attempt, configDir, prices));
      } finally {
        db.close();
      }
      return 0;
    }
    const stagesCommit = cmd.stage === "intake" && cmd.event === "start" ? readStagesCommit(runDir, project, cmd.issue) : null;
    const db = openDb(runDir);
    try {
      const warnings = recordEvent(db, {
        project, issue: cmd.issue, stage: cmd.stage, event: cmd.event, at: now(),
        round: cmd.round, verdict: cmd.verdict, reason: cmd.reason, cause: cmd.cause, lane: cmd.lane, size: cmd.size,
        sessionId: env.CLAUDE_CODE_SESSION_ID ?? null, stagesCommit,
      });
      for (const w of warnings) warn(w);
    } finally {
      db.close();
    }
  } catch (error) {
    warn((error instanceof Error ? error.message : String(error)).split("\n")[0]);
  }
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2), process.env, process.cwd()));
