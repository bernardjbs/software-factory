import fs from "node:fs";
import path from "node:path";

export class RunlogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RunlogError";
  }
}

// Real path of the nearest existing parent, with the not-yet-created tail put back.
function realpathOfPlanned(target: string): string {
  const tail: string[] = [];
  let current = path.resolve(target);
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    tail.unshift(path.basename(current));
    current = parent;
  }
  return path.join(fs.realpathSync(current), ...tail);
}

function gitRoot(cwd: string): string {
  let out;
  try {
    out = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], { cwd });
  } catch {
    throw new RunlogError(`not a git repo: ${cwd}`);
  }
  if (out.exitCode !== 0) throw new RunlogError(`not a git repo: ${cwd}`);
  return fs.realpathSync(out.stdout.toString().trim());
}

export function resolveRunDir(
  env: Record<string, string | undefined>,
  cwd: string,
): { runDir: string; repoRoot: string } {
  const raw = env.FACTORY_RUN_DIR;
  if (!raw) throw new RunlogError("FACTORY_RUN_DIR is not set");
  const repoRoot = gitRoot(cwd);
  const runDir = realpathOfPlanned(path.resolve(cwd, raw));
  // Trailing slash on both sides: a sibling such as "<repo>-research" shares the repo's prefix but is not inside it.
  if ((runDir + "/").startsWith(repoRoot + "/")) {
    throw new RunlogError(`FACTORY_RUN_DIR is inside the repo (${runDir}); the run log must live outside it`);
  }
  return { runDir, repoRoot };
}
