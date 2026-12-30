import { Queryable, db } from './db';
import type { AdminUser } from './auth';

export async function audit(
  q: Queryable | null,
  actor: AdminUser | null,
  entity: string,
  entityId: string | null,
  action: string,
  before?: unknown,
  after?: unknown,
) {
  const runner = q ?? db;
  await runner.query(
    `insert into audit_logs(actor_id, actor_label, entity, entity_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6,$7)`,
    [actor?.id ?? null, actor ? `${actor.name} <${actor.email}>` : 'system', entity, entityId, action,
      before === undefined ? null : JSON.stringify(scrub(before)), after === undefined ? null : JSON.stringify(scrub(after))],
  );
}

export async function regHistory(q: Queryable, registrationId: string, action: string, details: unknown, actor: AdminUser | null, label?: string) {
  await q.query(
    `insert into registration_history(registration_id, action, details, actor_id, actor_label) values ($1,$2,$3,$4,$5)`,
    [registrationId, action, JSON.stringify(details ?? {}), actor?.id ?? null, label ?? (actor ? actor.name : 'Delegate')],
  );
}

function scrub(v: any): any {
  if (!v || typeof v !== 'object') return v;
  const out: any = Array.isArray(v) ? [] : {};
  for (const [k, val] of Object.entries(v)) {
    if (/password|token|secret/i.test(k)) continue;
    out[k] = val;
  }
  return out;
}
