import fs from "node:fs";
import path from "node:path";

export type Reply = {
  id: string;
  at: string;
  model: string;
  input: number;
  cacheWrite5m: number;
  cacheWrite1h: number;
  cacheRead: number;
  output: number;
  speed: string;
};

export type Transcript = {
  replies: Reply[];
  developerMessages: string[];
  compactions: string[];
};

export function findTranscripts(configDir: string, sessionId: string): string[] {
  const projects = path.join(configDir, "projects");
  if (!fs.existsSync(projects)) return [];
  const found: string[] = [];
  for (const entry of fs.readdirSync(projects, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(projects, entry.name);
    const main = path.join(dir, `${sessionId}.jsonl`);
    if (fs.existsSync(main)) found.push(main);
    const subDir = path.join(dir, sessionId, "subagents");
    if (fs.existsSync(subDir)) {
      for (const f of fs.readdirSync(subDir)) {
        if (f.endsWith(".jsonl")) found.push(path.join(subDir, f));
      }
    }
  }
  return found;
}

const num = (v: unknown): number => (typeof v === "number" ? v : 0);

function isDeveloperMessage(line: any): boolean {
  if (line.type !== "user") return false;
  if (line.isSidechain || line.isMeta || line.isCompactSummary) return false;
  const origin = line.origin;
  if (origin && typeof origin === "object" && origin.kind !== undefined && origin.kind !== "human") {
    return false;
  }
  const content = line.message?.content;
  if (typeof content === "string") return !content.startsWith("<task-notification>");
  if (!Array.isArray(content)) return false;
  if (content.some((b: any) => b?.type === "tool_result")) return false;
  return content.some((b: any) => b?.type === "text");
}

export function readTranscripts(paths: string[]): Transcript {
  const replies = new Map<string, Reply>();
  const developerMessages: string[] = [];
  const compactions: string[] = [];

  for (const file of paths) {
    if (!fs.existsSync(file)) continue;
    const isSubagent = path.basename(path.dirname(file)) === "subagents";
    for (const text of fs.readFileSync(file, "utf8").split("\n")) {
      if (!text.trim()) continue;
      let line: any;
      try {
        line = JSON.parse(text);
      } catch {
        continue;
      }
      if (!line || typeof line !== "object") continue;
      const at = line.timestamp;
      if (line.type === "assistant" && line.message?.id && line.message.usage) {
        const id = line.message.id;
        if (replies.has(id)) continue;
        const u = line.message.usage;
        replies.set(id, {
          id,
          at,
          model: line.message.model ?? "",
          input: num(u.input_tokens),
          cacheWrite5m: num(u.cache_creation?.ephemeral_5m_input_tokens),
          cacheWrite1h: num(u.cache_creation?.ephemeral_1h_input_tokens),
          cacheRead: num(u.cache_read_input_tokens),
          output: num(u.output_tokens),
          speed: typeof u.speed === "string" ? u.speed : "standard",
        });
      } else if (line.type === "system" && line.subtype === "compact_boundary") {
        compactions.push(at);
      } else if (!isSubagent && isDeveloperMessage(line)) {
        developerMessages.push(at);
      }
    }
  }
  const byTime = (a: string, b: string) => Date.parse(a) - Date.parse(b);
  return {
    replies: [...replies.values()].sort((a, b) => byTime(a.at, b.at)),
    developerMessages: developerMessages.sort(byTime),
    compactions: compactions.sort(byTime),
  };
}
