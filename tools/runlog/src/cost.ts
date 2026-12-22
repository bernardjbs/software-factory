import type { Database } from "bun:sqlite";
import { RunlogError } from "./paths";
import type { EventRow } from "./events";
import { dollars, zeroTokens, type Prices, type Tokens } from "./prices";
import { buildWindows, splitCost, type WindowCost } from "./split";
import { findTranscripts, readTranscripts } from "./transcripts";

const ms = (iso: string): number => Date.parse(iso);

export function formatSpan(span: number): string {
  const totalSeconds = Math.round(span / 1000);
  if (totalSeconds >= 3600) return `${Math.floor(totalSeconds / 3600)}h${Math.floor((totalSeconds % 3600) / 60)}m`;
  return `${Math.floor(totalSeconds / 60)}m${totalSeconds % 60}s`;
}

const total = (t: Tokens): number => t.input + t.cacheWrite5m + t.cacheWrite1h + t.cacheRead + t.output;
const money = (d: number | null): string => (d === null ? "n/a" : d.toFixed(2));

export function runCost(
  db: Database, project: string, issue: number, attempt: number | undefined, configDir: string, prices: Prices,
): string {
  const run = (attempt === undefined
    ? db.query("SELECT id, attempt FROM runs WHERE project = ? AND issue = ? ORDER BY attempt DESC LIMIT 1").get(project, issue)
    : db.query("SELECT id, attempt FROM runs WHERE project = ? AND issue = ? AND attempt = ?").get(project, issue, attempt)) as
    | { id: number; attempt: number } | null;
  if (!run) throw new RunlogError(`no run for issue ${issue}${attempt === undefined ? "" : ` attempt ${attempt}`}`);

  const events = db
    .query("SELECT run_id AS runId, stage, kind, at, verdict, reason, cause, round, session_id AS sessionId FROM events WHERE run_id = ? ORDER BY id")
    .all(run.id) as EventRow[];

  const warnings: string[] = [];
  const warn = (m: string) => void (warnings.includes(m) || warnings.push(m));

  // The run's transcripts are the union of every event's session.
  const sessions = [...new Set(events.map((e) => e.sessionId).filter((s): s is string => !!s))];
  const paths: string[] = [];
  for (const id of sessions) {
    const found = findTranscripts(configDir, id);
    if (found.length === 0) warn(`no transcript for session ${id}`);
    paths.push(...found);
  }
  const transcript = readTranscripts(paths);
  const lastReply = transcript.replies.length ? transcript.replies[transcript.replies.length - 1].at : null;
  const windows = buildWindows(events, lastReply);
  for (const w of windows) if (!w.startSession) warn(`no session recorded for ${w.stage}`);
  const costs = splitCost(windows, transcript, prices);
  for (const c of costs) {
    const w = c.window;
    const name = `${w.stage} pass ${w.pass}`;
    if (w.open) warn(`${name} has no end: counted to ${w.end}, ${{ reply: "the last reply in the run's sessions", start: "its own start (nothing came after it)", event: "the run's next event" }[w.closedBy ?? "event"]}`);
    if (c.replies === 0) warn(`no replies found for ${name}`);
    if (w.startSession && w.endSession && w.startSession !== w.endSession) warn(`session changed during ${name}`);
  }

  const priced = (c: WindowCost) =>
    [...c.byModel].map(([key, t]) => {
      const d = dollars(key, t, prices);
      if (d === null) warn(`no price for ${key}`);
      return { key, t, d };
    });

  // Run size counts what falls inside some window.
  const inside = (at: string) => windows.some((w) => ms(w.start) <= ms(at) && ms(at) <= ms(w.end));
  let replies = 0, peak = 0;
  for (const r of transcript.replies) {
    if (!inside(r.at)) continue;
    replies++;
    peak = Math.max(peak, r.input + r.cacheWrite5m + r.cacheWrite1h + r.cacheRead);
  }
  const developerMessages = transcript.developerMessages.filter(inside).length;
  const compactions = transcript.compactions.filter(inside).length;

  db.transaction(() => {
    db.query("DELETE FROM window_tokens WHERE window_id IN (SELECT id FROM windows WHERE run_id = ?)").run(run.id);
    db.query("DELETE FROM windows WHERE run_id = ?").run(run.id);
    db.query("DELETE FROM run_size WHERE run_id = ?").run(run.id);
    for (const c of costs) {
      const w = c.window;
      const info = db
        .query("INSERT INTO windows (run_id, stage, pass, round, started_at, ended_at, open, agent_ms, waiting_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .run(run.id, w.stage, w.pass, w.round, w.start, w.end, w.open ? 1 : 0, c.agentMs, c.waitingMs);
      for (const { key, t, d } of priced(c)) {
        db.query("INSERT INTO window_tokens (window_id, model, input, cache_write_5m, cache_write_1h, cache_read, output, dollars) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .run(Number(info.lastInsertRowid), key, t.input, t.cacheWrite5m, t.cacheWrite1h, t.cacheRead, t.output, d);
      }
    }
    db.query("INSERT INTO run_size (run_id, replies, developer_messages, peak_context, compactions) VALUES (?, ?, ?, ?, ?)")
      .run(run.id, replies, developerMessages, peak, compactions);
  })();

  const lines: string[] = [`run ${issue} attempt ${run.attempt}`];
  const sum = zeroTokens();
  let dollarTotal = 0, unpriced = 0;
  for (const c of costs) {
    const rows = priced(c);
    const t = zeroTokens();
    let d: number | null = rows.length === 0 ? 0 : null;
    let rowUnpriced = 0;
    for (const r of rows) {
      for (const k of Object.keys(t) as (keyof Tokens)[]) { t[k] += r.t[k]; sum[k] += r.t[k]; }
      if (r.d === null) { unpriced++; rowUnpriced++; }
      else { d = (d ?? 0) + r.d; dollarTotal += r.d; }
    }
    const w = c.window;
    lines.push(
      `${w.stage} pass ${w.pass} round ${w.round}${w.open ? ` open (counted to ${w.end})` : ""}: agent ${formatSpan(c.agentMs)}, waiting ${formatSpan(c.waitingMs)}, ${total(t)} tokens, $${money(d)}${d !== null && rowUnpriced ? ` (+${rowUnpriced} unpriced)` : ""}`,
    );
  }
  lines.push(
    `totals: input ${sum.input}, cache write 5m ${sum.cacheWrite5m}, cache write 1h ${sum.cacheWrite1h}, cache read ${sum.cacheRead}, output ${sum.output}`,
    `dollars: $${dollarTotal.toFixed(2)}${unpriced ? ` (${unpriced} unpriced model row${unpriced === 1 ? "" : "s"})` : ""}`,
    `size: ${replies} replies, ${developerMessages} developer messages, ${compactions} compactions, peak context ${peak}`,
  );
  for (const m of warnings) lines.push(m);
  return lines.join("\n") + "\n";
}
