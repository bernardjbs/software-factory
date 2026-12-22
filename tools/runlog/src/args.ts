import { RunlogError } from "./paths";

export type Stage = "intake" | "plan" | "build" | "check" | "review" | "merge";
export type Cause = "stage" | "rule" | "widened";
export type Command =
  | {
      kind: "event"; issue: number; stage: Stage; event: "start" | "end" | "round";
      round?: number; verdict?: "accepted" | "rejected"; reason?: string; cause?: Cause;
      lane?: "small" | "ambiguous" | "high-risk"; size?: "small" | "medium" | "large";
    }
  | { kind: "cost"; issue: number; attempt?: number };

const STAGES = ["intake", "plan", "build", "check", "review", "merge"];
const CHOICES: Record<string, string[]> = {
  "--verdict": ["accepted", "rejected"],
  "--cause": ["stage", "rule", "widened"],
  "--lane": ["small", "ambiguous", "high-risk"],
  "--size": ["small", "medium", "large"],
};

function toInt(text: string | undefined, what: string): number {
  if (text === undefined || !/^\d+$/.test(text)) throw new RunlogError(`${what} must be a whole number, got ${text ?? "nothing"}`);
  return Number(text);
}

// Reads "--name value" pairs; every name must be in allowed.
function readOptions(rest: string[], allowed: string[]): Record<string, string> {
  const opts: Record<string, string> = {};
  for (let i = 0; i < rest.length; i += 2) {
    const name = rest[i];
    if (!allowed.includes(name)) throw new RunlogError(`unknown option ${name}`);
    const value = rest[i + 1];
    if (value === undefined) throw new RunlogError(`${name} needs a value`);
    opts[name] = value;
  }
  return opts;
}

export function parseArgs(argv: string[]): Command {
  if (argv[0] === "cost" || argv[1] === "cost") {
    const issueAt = argv[0] === "cost" ? 1 : 0;
    const issue = toInt(argv[issueAt], "issue");
    const opts = readOptions(argv.slice(2), ["--attempt"]);
    return opts["--attempt"] === undefined
      ? { kind: "cost", issue }
      : { kind: "cost", issue, attempt: toInt(opts["--attempt"], "--attempt") };
  }
  const issue = toInt(argv[0], "issue");
  const stage = argv[1];
  if (!STAGES.includes(stage)) throw new RunlogError(`unknown stage ${stage ?? "(none)"}; expected one of ${STAGES.join(", ")}`);
  const event = argv[2];
  if (event !== "start" && event !== "end" && event !== "round") throw new RunlogError(`event must be start|end|round, got ${event ?? "nothing"}`);
  let rest = argv.slice(3);
  const cmd: Command = { kind: "event", issue, stage: stage as Stage, event };
  if (event === "round") {
    cmd.round = toInt(rest[0], "round number");
    rest = rest.slice(1);
  }
  const opts = readOptions(rest, ["--reason", ...Object.keys(CHOICES)]);
  for (const [name, allowed] of Object.entries(CHOICES)) {
    if (opts[name] !== undefined && !allowed.includes(opts[name])) {
      throw new RunlogError(`${name} must be one of ${allowed.join(", ")}, got ${opts[name]}`);
    }
  }
  if (opts["--verdict"]) cmd.verdict = opts["--verdict"] as "accepted" | "rejected";
  if (opts["--reason"] !== undefined) cmd.reason = opts["--reason"];
  if (opts["--cause"]) cmd.cause = opts["--cause"] as Cause;
  if (opts["--lane"]) cmd.lane = opts["--lane"] as "small" | "ambiguous" | "high-risk";
  if (opts["--size"]) cmd.size = opts["--size"] as "small" | "medium" | "large";
  return cmd;
}

export function projectFromRemote(url: string): string {
  const m = /^(?:git@github\.com:|https:\/\/(?:[^/@\s]+@)?github\.com\/|ssh:\/\/git@github\.com\/)([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(url.trim());
  // The error never carries a login, in any remote form.
  if (!m) throw new RunlogError(`not a GitHub remote: ${url.trim().replace(/^([a-z][a-z0-9+.-]*:\/\/).*@/i, "$1").replace(/^[^/\s]*@/, "")}`);
  return `${m[1]}/${m[2]}`;
}
