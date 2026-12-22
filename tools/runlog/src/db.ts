import { Database } from "bun:sqlite";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY, project TEXT NOT NULL, issue INTEGER NOT NULL,
  attempt INTEGER NOT NULL, stages_commit TEXT, started_at TEXT NOT NULL,
  lane TEXT, size_guess TEXT, current_round INTEGER NOT NULL DEFAULT 0,
  UNIQUE (project, issue, attempt));
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL REFERENCES runs(id),
  stage TEXT NOT NULL CHECK (stage IN ('intake','plan','build','check','review','merge')),
  kind TEXT NOT NULL CHECK (kind IN ('start','end','round')), at TEXT NOT NULL,
  verdict TEXT CHECK (verdict IN ('accepted','rejected')), reason TEXT,
  cause TEXT CHECK (cause IN ('stage','rule','widened')), round INTEGER NOT NULL,
  session_id TEXT);
CREATE TABLE IF NOT EXISTS windows (id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL REFERENCES runs(id),
  stage TEXT NOT NULL, pass INTEGER NOT NULL, round INTEGER NOT NULL,
  started_at TEXT NOT NULL, ended_at TEXT NOT NULL, open INTEGER NOT NULL,
  agent_ms INTEGER NOT NULL, waiting_ms INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS window_tokens (window_id INTEGER NOT NULL REFERENCES windows(id), model TEXT NOT NULL,
  input INTEGER NOT NULL, cache_write_5m INTEGER NOT NULL, cache_write_1h INTEGER NOT NULL,
  cache_read INTEGER NOT NULL, output INTEGER NOT NULL, dollars REAL,
  PRIMARY KEY (window_id, model));
CREATE TABLE IF NOT EXISTS run_size (run_id INTEGER PRIMARY KEY REFERENCES runs(id), replies INTEGER NOT NULL,
  developer_messages INTEGER NOT NULL, peak_context INTEGER NOT NULL, compactions INTEGER NOT NULL);
`;

// The caller has already approved runDir through resolveRunDir.
export function openDb(runDir: string): Database {
  fs.mkdirSync(runDir, { recursive: true });
  const db = new Database(path.join(runDir, "runlog.sqlite"), { create: true });
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}
