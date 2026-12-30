import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Database access layer.
 *  - Production: set DATABASE_URL to the Supabase Postgres connection string → node-postgres pool.
 *  - Test mode: no DATABASE_URL → an embedded PostgreSQL (PGlite) stored in ./data/pglite.
 * Both run the identical SQL migrations in /supabase/migrations.
 */

export type Row = Record<string, any>;
export interface Queryable {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}
interface Driver extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<void>;
  kind: 'postgres' | 'pglite';
}

const g = globalThis as unknown as { __dbDriver?: Promise<Driver> };

export const isTestDatabase = () => !process.env.DATABASE_URL;

async function createPg(): Promise<Driver> {
  const pg = await import('pg');
  const { Pool, types } = pg.default ?? (pg as any);
  types.setTypeParser(1700, (v: string) => parseFloat(v)); // numeric
  types.setTypeParser(20, (v: string) => parseInt(v, 10)); // int8
  types.setTypeParser(1082, (v: string) => v); // date as YYYY-MM-DD
  const isServerless = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT || process.env.NETLIFY);
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DB_POOL_MAX ?? (isServerless ? 2 : 10)),
    idleTimeoutMillis: isServerless ? 1000 : 10000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: isServerless,
    ssl: process.env.DATABASE_SSL === 'false' ? undefined : { rejectUnauthorized: false },
  });
  return {
    kind: 'postgres',
    async query(text, params = []) {
      const r = await pool.query(text, params as any[]);
      return r.rows;
    },
    async exec(sql) {
      await pool.query(sql);
    },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const res = await fn({ query: async (t, p = []) => (await client.query(t, p as any[])).rows });
        await client.query('commit');
        return res;
      } catch (e) {
        await client.query('rollback').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function createPglite(): Promise<Driver> {
  const { PGlite } = await import('@electric-sql/pglite');
  const isServerless = Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT || process.env.NETLIFY);
  const dir = process.env.PGLITE_DIR
    ? path.resolve(process.cwd(), process.env.PGLITE_DIR)
    : isServerless
      ? path.join(os.tmpdir(), 'pglite')
      : path.resolve(process.cwd(), 'data/pglite');
  fs.mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir, {
    parsers: {
      1700: (v: string) => parseFloat(v),
      20: (v: string) => parseInt(v, 10),
      1082: (v: string) => v,
    },
  });
  await db.waitReady;
  return {
    kind: 'pglite',
    async query(text, params = []) {
      const r = await db.query(text, params as any[]);
      return r.rows as any[];
    },
    async exec(sql) {
      await db.exec(sql);
    },
    async tx(fn) {
      return db.transaction(async (t) =>
        fn({ query: async (text, params = []) => (await t.query(text, params as any[])).rows as any[] }),
      );
    },
  };
}

async function init(): Promise<Driver> {
  const driver = process.env.DATABASE_URL ? await createPg() : await createPglite();
  if (driver.kind === 'pglite' || process.env.AUTO_MIGRATE === 'true') {
    const { runMigrations } = await import('./migrate');
    await runMigrations(driver);
    if (driver.kind === 'pglite') {
      const { ensureSeed } = await import('./seed');
      await ensureSeed(driver);
    }
  }
  return driver;
}

function driver(): Promise<Driver> {
  if (!g.__dbDriver) g.__dbDriver = init().catch((e) => {
    g.__dbDriver = undefined;
    throw e;
  });
  return g.__dbDriver;
}

export const db = {
  async query<T = Row>(text: string, params?: unknown[]): Promise<T[]> {
    return (await driver()).query<T>(text, params);
  },
  async one<T = Row>(text: string, params?: unknown[]): Promise<T | null> {
    const rows = await (await driver()).query<T>(text, params);
    return rows[0] ?? null;
  },
  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
    return (await driver()).tx(fn);
  },
  async exec(sql: string) {
    return (await driver()).exec(sql);
  },
};

export async function one<T = Row>(q: Queryable, text: string, params?: unknown[]): Promise<T | null> {
  const rows = await q.query<T>(text, params);
  return rows[0] ?? null;
}
