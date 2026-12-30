/**
 * Applies SQL migrations (and optionally the starter seed) to the configured database.
 *   DATABASE_URL=postgres://... npm run migrate        # schema only
 *   DATABASE_URL=postgres://... npm run seed           # schema + starter event + first super admin
 * Without DATABASE_URL it targets the embedded test database in ./data/pglite.
 */
import { runMigrations } from '../src/lib/migrate';
import { ensureSeed } from '../src/lib/seed';

async function main() {
  const seed = process.argv.includes('--seed');
  if (process.env.DATABASE_URL) {
    const pg = await import('pg');
    const client = new pg.default.Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'false' ? undefined : { rejectUnauthorized: false } });
    await client.connect();
    const d = { exec: async (s: string) => { await client.query(s); }, query: async (t: string, p: unknown[] = []) => (await client.query(t, p as any[])).rows };
    await runMigrations(d);
    if (seed) await ensureSeed(d);
    await client.end();
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(process.env.PGLITE_DIR ?? 'data/pglite');
    const d = { exec: async (s: string) => { await db.exec(s); }, query: async (t: string, p: unknown[] = []) => (await db.query(t, p as any[])).rows as any[] };
    await runMigrations(d);
    if (seed) await ensureSeed(d);
    await db.close();
  }
  console.log('Done.');
}
main().catch((e) => { console.error(e); process.exit(1); });
