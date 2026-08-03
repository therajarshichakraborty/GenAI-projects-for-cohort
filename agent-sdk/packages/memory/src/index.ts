/** In memory file based and SQLite persistent memory and session adapters */

import { Memory, SessionData, SessionStore } from "@operon-sdk/core";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import Database from "better-sqlite3";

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
  private queue: Promise<any> = Promise.resolve();

  constructor(filePath: string = "./operon_memory.json") {
    this.filePath = path.resolve(filePath);
  }

  private async enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.queue.then(operation);
    this.queue = next.catch(() => {});
    return next;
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
    return this.enqueue(async () => {
      const store = await this.readStore();
      return key in store ? store[key] : null;
    });
  }

  public async set(key: string, value: unknown): Promise<void> {
    return this.enqueue(async () => {
      const store = await this.readStore();
      store[key] = value;
      await this.writeStore(store);
    });
  }

  public async delete(key: string): Promise<void> {
    return this.enqueue(async () => {
      const store = await this.readStore();
      delete store[key];
      await this.writeStore(store);
    });
  }

  public async clear(): Promise<void> {
    return this.enqueue(async () => {
      await this.writeStore({});
    });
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
  private db: Database.Database;

  constructor(dbPath: string = "./operon_memory.sqlite") {
    this.db = new Database(dbPath);
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS memory_kv (key TEXT PRIMARY KEY, value TEXT)"
    );
  }

  public async get(key: string): Promise<unknown | null> {
    const stmt = this.db.prepare("SELECT value FROM memory_kv WHERE key = ?");
    const row: any = stmt.get(key);
    if (!row) return null;
    try {
      return JSON.parse(row.value);
    } catch {
      return row.value;
    }
  }

  public async set(key: string, value: unknown): Promise<void> {
    const stmt = this.db.prepare(
      "INSERT OR REPLACE INTO memory_kv (key, value) VALUES (?, ?)"
    );
    stmt.run(key, JSON.stringify(value));
  }

  public async delete(key: string): Promise<void> {
    const stmt = this.db.prepare("DELETE FROM memory_kv WHERE key = ?");
    stmt.run(key);
  }

  public async clear(): Promise<void> {
    this.db.exec("DELETE FROM memory_kv");
  }
}

export class SqliteSessionStore implements SessionStore {
  private db: Database.Database;

  constructor(dbPath: string = "./operon_sessions.sqlite") {
    this.db = new Database(dbPath);
    this.db.exec(
      "CREATE TABLE IF NOT EXISTS sessions (session_id TEXT PRIMARY KEY, data TEXT)"
    );
  }

  public async loadSession(sessionId: string): Promise<SessionData | null> {
    const stmt = this.db.prepare(
      "SELECT data FROM sessions WHERE session_id = ?"
    );
    const row: any = stmt.get(sessionId);
    if (!row) return null;
    try {
      return JSON.parse(row.data);
    } catch {
      return null;
    }
  }

  public async saveSession(session: SessionData): Promise<void> {
    const stmt = this.db.prepare(
      "INSERT OR REPLACE INTO sessions (session_id, data) VALUES (?, ?)"
    );
    stmt.run(session.sessionId, JSON.stringify(session));
  }
}
