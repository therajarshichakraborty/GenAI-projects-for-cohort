/** In memory file based and SQLite persistent memory and session adapters */

import { Memory, SessionData, SessionStore } from "@operon-sdk/core";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { Database } from "bun:sqlite";

export class InMemoryStorage implements Memory {
  private store = new Map<string, unknown>();

  public async get(key: string): Promise<unknown | null> {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  public async set(key: string, value: unknown): Promise<void> {
    this.store.set(key, value);
  }

  public async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  public async clear(): Promise<void> {
    this.store.clear();
  }
}

export class InMemorySessionStore implements SessionStore {
  private sessions = new Map<string, SessionData>();

  public async loadSession(sessionId: string): Promise<SessionData | null> {
    return this.sessions.get(sessionId) || null;
  }

  public async saveSession(session: SessionData): Promise<void> {
    this.sessions.set(session.sessionId, session);
  }
}

export class FileMemory implements Memory {
  private filePath: string;

  constructor(filePath: string = "./operon_memory.json") {
    this.filePath = path.resolve(filePath);
  }

  private async readStore(): Promise<Record<string, unknown>> {
    try {
      const data = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(data);
    } catch {
      return {};
    }
  }

  private async writeStore(store: Record<string, unknown>): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(store, null, 2), "utf-8");
  }

  public async get(key: string): Promise<unknown | null> {
    const store = await this.readStore();
    return key in store ? store[key] : null;
  }

  public async set(key: string, value: unknown): Promise<void> {
    const store = await this.readStore();
    store[key] = value;
    await this.writeStore(store);
  }

  public async delete(key: string): Promise<void> {
    const store = await this.readStore();
    delete store[key];
    await this.writeStore(store);
  }

  public async clear(): Promise<void> {
    await this.writeStore({});
  }
}

export class FileSessionStore implements SessionStore {
  private baseDir: string;

  constructor(baseDir: string = "./operon_sessions") {
    this.baseDir = path.resolve(baseDir);
  }

  private getSessionFilePath(sessionId: string): string {
    const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, "_");
    return path.join(this.baseDir, `${safeId}.json`);
  }

  public async loadSession(sessionId: string): Promise<SessionData | null> {
    const file = this.getSessionFilePath(sessionId);
    try {
      const data = await fs.readFile(file, "utf-8");
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  public async saveSession(session: SessionData): Promise<void> {
    await fs.mkdir(this.baseDir, { recursive: true });
    const file = this.getSessionFilePath(session.sessionId);
    await fs.writeFile(file, JSON.stringify(session, null, 2), "utf-8");
  }
}

export class SqliteMemory implements Memory {
  private db: Database;

  constructor(dbPath: string = "./operon_memory.sqlite") {
    this.db = new Database(dbPath);
    this.db.run(
      "CREATE TABLE IF NOT EXISTS memory_kv (key TEXT PRIMARY KEY, value TEXT)"
    );
  }

  public async get(key: string): Promise<unknown | null> {
    const query = this.db.query("SELECT value FROM memory_kv WHERE key = ?");
    const row: any = query.get(key);
    if (!row) return null;
    try {
      return JSON.parse(row.value);
    } catch {
      return row.value;
    }
  }

  public async set(key: string, value: unknown): Promise<void> {
    const query = this.db.query(
      "INSERT OR REPLACE INTO memory_kv (key, value) VALUES (?, ?)"
    );
    query.run(key, JSON.stringify(value));
  }

  public async delete(key: string): Promise<void> {
    const query = this.db.query("DELETE FROM memory_kv WHERE key = ?");
    query.run(key);
  }

  public async clear(): Promise<void> {
    this.db.run("DELETE FROM memory_kv");
  }
}

export class SqliteSessionStore implements SessionStore {
  private db: Database;

  constructor(dbPath: string = "./operon_sessions.sqlite") {
    this.db = new Database(dbPath);
    this.db.run(
      "CREATE TABLE IF NOT EXISTS sessions (session_id TEXT PRIMARY KEY, data TEXT)"
    );
  }

  public async loadSession(sessionId: string): Promise<SessionData | null> {
    const query = this.db.query(
      "SELECT data FROM sessions WHERE session_id = ?"
    );
    const row: any = query.get(sessionId);
    if (!row) return null;
    try {
      return JSON.parse(row.data);
    } catch {
      return null;
    }
  }

  public async saveSession(session: SessionData): Promise<void> {
    const query = this.db.query(
      "INSERT OR REPLACE INTO sessions (session_id, data) VALUES (?, ?)"
    );
    query.run(session.sessionId, JSON.stringify(session));
  }
}
