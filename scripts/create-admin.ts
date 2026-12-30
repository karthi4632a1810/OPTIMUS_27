/** Creates (or resets) an administrator.  Usage: npm run create-admin -- email@domain "Full Name" super_admin 'StrongPassw0rd' */
import bcrypt from 'bcryptjs';
async function main() {
  const [email, name, role = 'super_admin', password] = process.argv.slice(2);
  if (!email || !name || !password) throw new Error('Usage: npm run create-admin -- <email> "<name>" <role> <password>');
  const hash = await bcrypt.hash(password, 12);
  const sql = `insert into admin_users(email,name,role,password_hash,must_change_password) values (lower($1),$2,$3,$4,true)
               on conflict (email) do update set name = excluded.name, role = excluded.role, password_hash = excluded.password_hash, is_active = true, must_change_password = true`;
  if (process.env.DATABASE_URL) {
    const pg = await import('pg');
    const c = new pg.default.Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'false' ? undefined : { rejectUnauthorized: false } });
    await c.connect(); await c.query(sql, [email, name, role, hash]); await c.end();
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite(process.env.PGLITE_DIR ?? 'data/pglite'); await db.query(sql, [email, name, role, hash]); await db.close();
  }
  console.log(`Admin ${email} saved (${role}). They must change the password at first login.`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
