import "server-only";
import { createDb, type Db } from "./driver";

/**
 * One async handle to the database.
 *  - DATABASE_URL set: PostgreSQL (Supabase).
 *  - Not set, outside production: an embedded Postgres stored in .data/pglite, migrated and seeded on first use.
 *  - Not set in production: no database. Public pages use the content defaults and forms fall back to email or webhook.
 */
const g = globalThis as unknown as { __db?: Promise<Db> };

export const isLocalDb = (): boolean =>
  !process.env.DATABASE_URL && (process.env.NODE_ENV !== "production" || !!process.env.LOCAL_DB);

/** False while building without a database, so static pages are produced from the content defaults. */
export const dbEnabled = (): boolean =>
  !!process.env.DATABASE_URL || (isLocalDb() && process.env.NEXT_PHASE !== "phase-production-build");

export class DbUnavailable extends Error {
  constructor() { super("No database is configured"); }
}

export function db(): Promise<Db> {
  if (!dbEnabled()) return Promise.reject(new DbUnavailable());
  g.__db ??= createDb(isLocalDb()).catch((e) => { g.__db = undefined; throw e; });
  return g.__db;
}

export type Params = unknown[];
/** Anything that can run a query: the pool, or an open transaction. */
export type Q = Pick<Db, "query">;

export async function query<T = Record<string, unknown>>(sql: string, params: Params = [], on?: Q): Promise<T[]> {
  return (on ?? (await db())).query<T>(sql, params);
}
export async function one<T = Record<string, unknown>>(sql: string, params: Params = [], on?: Q): Promise<T | null> {
  return (await query<T>(sql, params, on))[0] ?? null;
}
export async function tx<T>(fn: (t: Q) => Promise<T>): Promise<T> {
  return (await db()).tx(fn);
}

/**
 * Runs queries as a signed-in client. The transaction drops to the `authenticated` role with the user's id in the
 * JWT claims, so row-level security, not application code, decides which rows exist. Every portal query uses this.
 */
export async function withUser<T>(userId: string, fn: (t: Q) => Promise<T>): Promise<T> {
  return tx(async (t) => {
    await t.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role: "authenticated" })]);
    await t.query("set local role authenticated");
    return fn(t);
  });
}

/** Builds `col = $n` lists from an allow-listed object. Keys must come from code, never from a request. */
export function setClause(data: Record<string, unknown>, from = 1): { sql: string; params: unknown[] } {
  const keys = Object.keys(data);
  for (const k of keys) if (!/^[a-z_]+$/.test(k)) throw new Error(`Bad column name: ${k}`);
  return { sql: keys.map((k, i) => `${k} = $${i + from}`).join(", "), params: keys.map((k) => data[k]) };
}
export const json = (v: unknown) => JSON.stringify(v ?? null);
