import type { EventRow } from "./events";
import type { Stage } from "./args";
import type { Transcript } from "./transcripts";
import { zeroTokens, type Prices, type Tokens } from "./prices";

export type Window = {
  stage: Stage; pass: number; round: number; start: string; end: string; open: boolean;
  sessionIds: string[]; startSession?: string | null; endSession?: string | null;
  closedBy?: "event" | "reply" | "start";
};

export type WindowCost = { window: Window; byModel: Map<string, Tokens>; agentMs: number; waitingMs: number; replies: number };

const ms = (iso: string): number => Date.parse(iso);

// Events arrive in recorded order. A window runs from a stage's start to its next end.
export function buildWindows(events: EventRow[], lastReplyAt: string | null): Window[] {
  const windows: Window[] = [];
  const open = new Map<Stage, { w: Window; at: number }>();
  const passes = new Map<Stage, number>();
  events.forEach((e, i) => {
    if (e.kind === "start") {
      const previous = open.get(e.stage);
      if (previous) {
        // A second start with no end: the first closes at the run's next event.
        previous.w.end = events[previous.at + 1].at;
        previous.w.open = true;
        previous.w.closedBy = "event";
      }
      const pass = (passes.get(e.stage) ?? 0) + 1;
      passes.set(e.stage, pass);
      const w: Window = {
        stage: e.stage, pass, round: e.round, start: e.at, end: e.at, open: false,
        sessionIds: e.sessionId ? [e.sessionId] : [], startSession: e.sessionId,
      };
      windows.push(w);
      open.set(e.stage, { w, at: i });
    } else if (e.kind === "end") {
      const o = open.get(e.stage);
      if (!o) return; // an end with no open start is ignored
      o.w.end = e.at;
      o.w.endSession = e.sessionId;
      if (e.sessionId && !o.w.sessionIds.includes(e.sessionId)) o.w.sessionIds.push(e.sessionId);
      open.delete(e.stage);
    }
  });
  // Still open: closes at the run's next event (any stage or kind), else the last reply, else its own start.
  for (const { w, at } of open.values()) {
    const next = events[at + 1];
    const replied = !!lastReplyAt && ms(lastReplyAt) > ms(w.start);
    w.end = next ? next.at : replied ? lastReplyAt! : w.start;
    w.open = true;
    w.closedBy = next ? "event" : replied ? "reply" : "start";
  }
  return windows;
}

function keyFor(model: string, prompt: number, speed: string, prices: Prices): string {
  const threshold = prices.models[model]?.long_threshold;
  if (threshold !== undefined && prompt > threshold) return `${model}@long`;
  if (speed !== "standard") return `${model}@${speed}`;
  return model;
}

export function splitCost(windows: Window[], t: Transcript, prices: Prices): WindowCost[] {
  const costs: WindowCost[] = windows.map((window) => ({ window, byModel: new Map(), agentMs: 0, waitingMs: 0, replies: 0 }));
  // First window by start time holds an item; windows may share an instant, never take it twice.
  const order = costs.map((_, i) => i).sort((a, b) => ms(windows[a].start) - ms(windows[b].start) || a - b);
  const owner = (at: string): number => {
    const x = ms(at);
    return order.find((i) => ms(windows[i].start) <= x && x <= ms(windows[i].end)) ?? -1;
  };

  const items: { at: number; kind: "reply" | "dev" }[][] = costs.map(() => []);
  for (const r of t.replies) {
    const i = owner(r.at);
    if (i < 0) continue;
    const tokens = costs[i].byModel;
    const key = keyFor(r.model, r.input + r.cacheWrite5m + r.cacheWrite1h + r.cacheRead, r.speed, prices);
    const cur = tokens.get(key) ?? zeroTokens();
    cur.input += r.input;
    cur.cacheWrite5m += r.cacheWrite5m;
    cur.cacheWrite1h += r.cacheWrite1h;
    cur.cacheRead += r.cacheRead;
    cur.output += r.output;
    tokens.set(key, cur);
    costs[i].replies++;
    items[i].push({ at: ms(r.at), kind: "reply" });
  }
  for (const d of t.developerMessages) {
    const i = owner(d);
    if (i >= 0) items[i].push({ at: ms(d), kind: "dev" });
  }
  costs.forEach((c, i) => {
    // Waiting counts only the first developer message after a reply (or the window start).
    const list = items[i].sort((a, b) => a.at - b.at || (a.kind === "reply" ? -1 : 1));
    let previous: { at: number; kind: "reply" | "dev" | "start" } = { at: ms(c.window.start), kind: "start" };
    for (const item of list) {
      if (item.kind === "dev" && previous.kind !== "dev") c.waitingMs += item.at - previous.at;
      previous = item;
    }
    c.agentMs = ms(c.window.end) - ms(c.window.start) - c.waitingMs;
  });
  return costs;
}
