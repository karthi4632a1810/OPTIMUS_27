import fs from 'node:fs';
import path from 'node:path';

interface Execer {
  exec(sql: string): Promise<void>;
  query<T = any>(text: string, params?: unknown[]): Promise<T[]>;
}

export async function runMigrations(d: Execer) {
  const dir = path.resolve(process.cwd(), 'supabase/migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  await d.exec(`create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())`);
  const done = new Set((await d.query<{ version: string }>('select version from schema_migrations')).map((r) => r.version));
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await d.exec(sql);
    await d.query('insert into schema_migrations(version) values ($1) on conflict do nothing', [f]);
    console.log(`[db] applied migration ${f}`);
  }
}
