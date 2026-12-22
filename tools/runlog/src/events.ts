import type { Database } from "bun:sqlite";
import { RunlogError } from "./paths";
import type { Cause, Stage } from "./args";

export type EventInput = {
  project: string; issue: number; stage: Stage; event: "start" | "end" | "round"; at: string;
  round?: number; verdict?: "accepted" | "rejected"; reason?: string; cause?: Cause;
  lane?: "small" | "ambiguous" | "high-risk"; size?: "small" | "medium" | "large";
  sessionId: string | null; stagesCommit: string | null;
};

export type EventRow = {
  runId: number; stage: Stage; kind: "start" | "end" | "round"; at: string;
  verdict: string | null; reason: string | null; cause: string | null; round: number; sessionId: string | null;
};

const REASON_MAX = 200;

// Returns warnings; the event is written whatever they say.
export function recordEvent(db: Database, e: EventInput): string[] {
  const warnings: string[] = [];
  let runId: number;
  if (e.stage === "intake" && e.event === "start") {
    const top = db.query("SELECT MAX(attempt) AS a FROM runs WHERE project = ? AND issue = ?").get(e.project, e.issue) as { a: number | null };
    const info = db
      .query("INSERT INTO runs (project, issue, attempt, stages_commit, started_at) VALUES (?, ?, ?, ?, ?)")
      .run(e.project, e.issue, (top.a ?? 0) + 1, e.stagesCommit, e.at);
    runId = Number(info.lastInsertRowid);
  } else {
    const run = db.query("SELECT id FROM runs WHERE project = ? AND issue = ? ORDER BY attempt DESC LIMIT 1").get(e.project, e.issue) as { id: number } | null;
    if (!run) throw new RunlogError(`no run for issue ${e.issue}; record "intake start" first`);
    runId = run.id;
  }
  if (e.stage === "intake" && e.event === "end") {
    db.query("UPDATE runs SET lane = COALESCE(?, lane), size_guess = COALESCE(?, size_guess) WHERE id = ?").run(e.lane ?? null, e.size ?? null, runId);
  }
  if (e.event === "round" && e.round !== undefined) {
    db.query("UPDATE runs SET current_round = ? WHERE id = ?").run(e.round, runId);
  }
  const current = db.query("SELECT current_round AS r FROM runs WHERE id = ?").get(runId) as { r: number };

  let reason = e.reason === undefined ? null : e.reason.split("\n")[0];
  if (reason !== null && reason.length > REASON_MAX) {
    reason = reason.slice(0, REASON_MAX);
    warnings.push(`reason cut to ${REASON_MAX} characters`);
  }
  if (e.verdict === "rejected" && (e.stage === "plan" || e.stage === "merge") && e.event === "end" && !e.cause) {
    warnings.push("rejected without a cause");
  }
  db.query(
    "INSERT INTO events (run_id, stage, kind, at, verdict, reason, cause, round, session_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(runId, e.stage, e.event, e.at, e.verdict ?? null, reason, e.cause ?? null, current.r, e.sessionId);
  return warnings;
}
