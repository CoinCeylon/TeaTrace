import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * Single SQLite database (file: data/teatrace.db).
 * The schema is created on first use, so a fresh clone works with `npm run dev`.
 */

const DB_PATH = process.env.TEATRACE_DB ?? path.join(process.cwd(), "data", "teatrace.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS actors (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  org           TEXT NOT NULL,
  role          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  location      TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS batches (
  id                TEXT PRIMARY KEY,
  code              TEXT NOT NULL UNIQUE,
  product           TEXT NOT NULL,
  category          TEXT NOT NULL,
  region            TEXT NOT NULL,
  quantity_kg       REAL NOT NULL,
  created_by        TEXT NOT NULL REFERENCES actors(id),
  current_holder_id TEXT NOT NULL REFERENCES actors(id),
  status            TEXT NOT NULL DEFAULT 'active',
  policy_id         TEXT,
  asset_name        TEXT,
  created_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id              TEXT PRIMARY KEY,
  batch_id        TEXT NOT NULL REFERENCES batches(id),
  seq             INTEGER NOT NULL,
  type            TEXT NOT NULL,
  actor_id        TEXT NOT NULL REFERENCES actors(id),
  to_actor_id     TEXT REFERENCES actors(id),
  location        TEXT,
  notes           TEXT,
  data_json       TEXT NOT NULL,
  private_json    TEXT,
  private_salt    TEXT,
  private_commit  TEXT,
  occurred_at     TEXT NOT NULL,
  prev_hash       TEXT NOT NULL,
  hash            TEXT NOT NULL,
  anchor_status   TEXT NOT NULL DEFAULT 'pending',
  tx_hash         TEXT,
  anchor_error    TEXT,
  anchored_at     TEXT,
  confirmed_at    TEXT,
  block_height    INTEGER,
  created_at      TEXT NOT NULL,
  UNIQUE(batch_id, seq)
);

CREATE TABLE IF NOT EXISTS scans (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id   TEXT NOT NULL REFERENCES batches(id),
  visitor    TEXT NOT NULL,
  user_agent TEXT,
  scanned_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_batch ON events(batch_id, seq);
CREATE INDEX IF NOT EXISTS idx_batches_holder ON batches(current_holder_id);
CREATE INDEX IF NOT EXISTS idx_scans_batch ON scans(batch_id);
`;

declare global {
  var __teatraceDb: Database.Database | undefined;
}

export function db(): Database.Database {
  if (!globalThis.__teatraceDb) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const conn = new Database(DB_PATH);
    conn.pragma("journal_mode = WAL");
    conn.pragma("foreign_keys = ON");
    conn.exec(SCHEMA);
    globalThis.__teatraceDb = conn;
  }
  return globalThis.__teatraceDb;
}

export function nowIso(): string {
  return new Date().toISOString();
}
