/** In memory file based and SQLite persistent memory and session adapters */
import { Memory, SessionData, SessionStore } from "@operon-sdk/core";
export declare class InMemoryStorage implements Memory {
    private store;
    get(key: string): Promise<unknown | null>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
}
export declare class InMemorySessionStore implements SessionStore {
    private sessions;
    loadSession(sessionId: string): Promise<SessionData | null>;
    saveSession(session: SessionData): Promise<void>;
}
export declare class FileMemory implements Memory {
    private filePath;
    private queue;
    constructor(filePath?: string);
    private enqueue;
    private readStore;
    private writeStore;
    get(key: string): Promise<unknown | null>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
}
export declare class FileSessionStore implements SessionStore {
    private baseDir;
    constructor(baseDir?: string);
    private getSessionFilePath;
    loadSession(sessionId: string): Promise<SessionData | null>;
    saveSession(session: SessionData): Promise<void>;
}
export declare class SqliteMemory implements Memory {
    private db;
    constructor(dbPath?: string);
    get(key: string): Promise<unknown | null>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    clear(): Promise<void>;
}
export declare class SqliteSessionStore implements SessionStore {
    private db;
    constructor(dbPath?: string);
    loadSession(sessionId: string): Promise<SessionData | null>;
    saveSession(session: SessionData): Promise<void>;
}
