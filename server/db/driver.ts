import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (t: Pick<Db, "query">) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

// Postgres type ids that both drivers return differently by default.
const INT8 = 20, NUMERIC = 1700, DATE = 1082;

export async function createDb(local: boolean): Promise<Db> {
  if (!local) return createPg(process.env.DATABASE_URL!);
  const memory = process.env.LOCAL_DB === "memory";
  const d = await createPglite(memory ? undefined : join(process.cwd(), ".data", "pglite"));
  const { migrate } = await import("./migrate");
  await migrate(d, { local: true });
  const { seed } = await import("./seed");
  await seed(d, { local: true });
  return d;
}

async function createPg(connectionString: string): Promise<Db> {
  const { default: pg } = await import("pg");
  pg.types.setTypeParser(INT8, Number);
  pg.types.setTypeParser(NUMERIC, Number);
  pg.types.setTypeParser(DATE, (s: string) => s);
  const isLocalHost = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
  const ca = process.env.DATABASE_CA_CERT;
  const pool = new pg.Pool({
    connectionString, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000,
    // Supabase signs with its own CA. Supply it in DATABASE_CA_CERT to verify the server as well as encrypt.
    ssl: isLocalHost ? false : ca ? { ca } : { rejectUnauthorized: false },
  });
  pool.on("error", (e) => console.error("[db] idle client error", e.message));
  return {
    query: async (sql, params = []) => (await pool.query(sql, params)).rows,
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query("begin");
        const out = await fn({ query: async (sql, params = []) => (await c.query(sql, params)).rows });
        await c.query("commit");
        return out;
      } catch (e) {
        await c.query("rollback").catch(() => {});
        throw e;
      } finally { c.release(); }
    },
    exec: async (sql) => { await pool.query(sql); },
    close: () => pool.end(),
  };
}

async function createPglite(dir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dir) claim(dir);
  const p = new PGlite({ dataDir: dir, parsers: { [INT8]: Number, [NUMERIC]: Number, [DATE]: (s: string) => s } });
  await p.waitReady;
  return {
    query: async <T,>(sql: string, params: unknown[] = []) => (await p.query<T>(sql, params)).rows,
    tx: (fn) => p.transaction((t) => fn({ query: async <T,>(sql: string, params: unknown[] = []) => (await t.query<T>(sql, params)).rows })) as never,
    exec: async (sql) => { await p.exec(sql); },
    close: () => p.close(),
  };
}

/** The embedded database allows one process at a time. A clear message beats a corrupted folder. */
function claim(dir: string) {
  mkdirSync(join(dir, ".."), { recursive: true });
  const lock = `${dir}.pid`;
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, "utf8"));
    if (pid && pid !== process.pid && alive(pid)) {
      throw new Error(`The local database is in use by process ${pid} (usually the dev server). Stop it first, then try again.`);
    }
  }
  writeFileSync(lock, String(process.pid));
}
function alive(pid: number) { try { process.kill(pid, 0); return true; } catch { return false; } }
