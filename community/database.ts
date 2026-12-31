// The database on this computer, for trying things out and for the tests: it answers like Cloudflare's.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Env } from "./worker";

export function localDatabase(file = ":memory:"): Env["DB"] {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(join(import.meta.dirname, "schema.sql"), "utf-8"));
  const prepare = (sql: string, values: unknown[] = []): ReturnType<Env["DB"]["prepare"]> => ({
    bind: (...next) => prepare(sql, next),
    all: async <T>() => ({ results: db.prepare(sql).all(...values as SQLInputValue[]) as T[] }),
    first: async <T>() => (db.prepare(sql).get(...values as SQLInputValue[]) ?? null) as T | null,
  });
  return {
    prepare: (sql) => prepare(sql),
    // All of them or none.
    async batch<T>(statements: ReturnType<Env["DB"]["prepare"]>[]) {
      db.exec("BEGIN");
      try { const done = []; for (const s of statements) done.push(await s.all<T>()); db.exec("COMMIT"); return done; } catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };
}
