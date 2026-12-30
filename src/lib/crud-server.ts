import { db, one } from './db';
import { ENTITIES, EntityConfig, Field } from './crud-config';
import { AdminUser, HttpError } from './auth';
import { can } from './rbac';
import { audit } from './audit';
import { getActiveEvent } from './event';

const SYSTEM_READONLY = new Set(['approval_status', 'used_count']);

export function entity(key: string): EntityConfig {
  const e = ENTITIES[key];
  if (!e) throw new HttpError(404, 'Unknown data type');
  return e;
}

export function assertView(e: EntityConfig, u: AdminUser) {
  if (!can(u.role, e.perm) && !(e.viewPerm && can(u.role, e.viewPerm))) throw new HttpError(403, 'You do not have permission to view this');
}
export function assertEdit(e: EntityConfig, u: AdminUser) {
  if (!can(u.role, e.perm)) throw new HttpError(403, 'You do not have permission to change this');
}

function coerce(f: Field, v: unknown): unknown {
  if (v === undefined) return undefined;
  if (v === '' || v === null) {
    if (f.required) throw new HttpError(422, `${f.label} is required`, { field: f.name });
    return f.type === 'bool' ? false : null;
  }
  switch (f.type) {
    case 'number':
    case 'money': {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) throw new HttpError(422, `${f.label} must be a positive number`, { field: f.name });
      return f.type === 'money' ? Math.round(n * 100) / 100 : Math.trunc(n);
    }
    case 'bool': return v === true || v === 'true' || v === 'on';
    case 'date': if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw new HttpError(422, `${f.label} must be a date`, { field: f.name }); return v;
    case 'time': if (!/^\d{2}:\d{2}/.test(String(v))) throw new HttpError(422, `${f.label} must be a time`, { field: f.name }); return v;
    case 'datetime': {
      const s = String(v);
      const withTz = /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s : `${s}:00+05:30`.replace(/:00:00\+/, ':00+');
      if (isNaN(+new Date(withTz))) throw new HttpError(422, `${f.label} must be a date and time`, { field: f.name });
      return withTz;
    }
    case 'select':
      if (f.options && !f.options.some((o) => o.value === v)) throw new HttpError(422, `Invalid ${f.label}`, { field: f.name });
      return String(v);
    case 'email': if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) throw new HttpError(422, `${f.label} must be a valid email`, { field: f.name }); return String(v).trim().toLowerCase();
    case 'url': if (!/^https?:\/\//i.test(String(v))) throw new HttpError(422, `${f.label} must start with https://`, { field: f.name }); return String(v).trim();
    case 'image':
    case 'file': {
      const s = String(v);
      if (!/^(\/api\/media\/|https:\/\/|private\/)/.test(s)) throw new HttpError(422, `Invalid ${f.label}`, { field: f.name });
      return s;
    }
    default: {
      const s = String(v).trim();
      if (s.length > (f.type === 'textarea' ? 8000 : 500)) throw new HttpError(422, `${f.label} is too long`, { field: f.name });
      return s;
    }
  }
}

function payload(e: EntityConfig, input: Record<string, unknown>, mode: 'create' | 'update') {
  const out: Record<string, unknown> = {};
  for (const f of e.fields) {
    if (SYSTEM_READONLY.has(f.name)) continue;
    if (e.codeField?.name === f.name) continue;
    if (mode === 'update' && f.readOnlyOnEdit) continue;
    let v = input[f.name];
    if (v === undefined && mode === 'create') v = f.default ?? (f.required ? '' : undefined);
    const c = coerce(f, v);
    if (c !== undefined) out[f.name] = c;
  }
  if (e.key === 'coupons' && typeof out.code === 'string') {
    out.code = (out.code as string).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (out.discount_type === 'percent' && Number(out.value) > 100) throw new HttpError(422, 'Percentage cannot exceed 100');
  }
  if (e.key === 'expenses' && out.amount_paid != null && out.amount != null && Number(out.amount_paid) > Number(out.amount))
    throw new HttpError(422, 'Amount paid cannot exceed the expense amount');
  if (e.key === 'programme' && out.start_time && out.end_time && String(out.end_time) <= String(out.start_time))
    throw new HttpError(422, 'End time must be after start time');
  return out;
}

export async function listEntity(e: EntityConfig, query: URLSearchParams) {
  const ev = await getActiveEvent();
  const params: unknown[] = [ev.id];
  const where = ['t.event_id = $1'];
  const q = query.get('q');
  if (q && e.search?.length) {
    params.push(`%${q}%`);
    where.push(`(${e.search.map((s) => `t.${s}::text ilike $${params.length}`).join(' or ')})`);
  }
  for (const f of e.filters ?? []) {
    const v = query.get(f.name);
    if (v && f.options.some((o) => o.value === v)) { params.push(v); where.push(`t.${f.name} = $${params.length}`); }
  }
  if (e.key === 'expenses' && query.get('category_id')) { params.push(query.get('category_id')); where.push(`t.category_id = $${params.length}::uuid`); }
  const extraSelect =
    e.key === 'expenses' ? ', (select name from expense_categories c where c.id = t.category_id) as category_id__label, (select name from admin_users u where u.id = t.approved_by) as approved_by_name'
    : e.key === 'programme' ? ', (select title from workshops w where w.id = t.workshop_id) as workshop_id__label'
    : e.key === 'income' ? ', (select name from sponsors s where s.id = t.sponsor_id) as sponsor_id__label'
    : '';
  const rows = await db.query(`select t.*${extraSelect} from ${e.table} t where ${where.join(' and ')} order by ${e.orderBy.split(',').map((s) => 't.' + s.trim()).join(', ')} limit 2000`, params);
  return rows;
}

export async function optionsFor(name: 'workshops' | 'expense_categories' | 'sponsors') {
  const ev = await getActiveEvent();
  if (name === 'workshops')
    return db.query<{ value: string; label: string }>(`select id as value, title || ' — ' || to_char(starts_at at time zone 'Asia/Kolkata','DD Mon, HH12:MI AM') as label from workshops where event_id = $1 order by starts_at`, [ev.id]);
  if (name === 'expense_categories') return db.query<any>(`select id as value, name as label from expense_categories where event_id = $1 order by sort_order, name`, [ev.id]);
  return db.query<any>(`select id as value, name as label from sponsors where event_id = $1 order by name`, [ev.id]);
}

async function nextCode(prefix: string, table: string, col: string) {
  const r = await db.one<{ n: number }>(`select coalesce(max(nullif(regexp_replace(${col}, '\\D', '', 'g'), '')::int), 0) + 1 as n from ${table}`);
  return `${prefix}-${String(r!.n).padStart(5, '0')}`;
}

export async function createEntity(e: EntityConfig, input: Record<string, unknown>, u: AdminUser) {
  assertEdit(e, u);
  const ev = await getActiveEvent();
  const data = payload(e, input, 'create');
  data.event_id = ev.id;
  if (e.codeField) data[e.codeField.name] = await nextCode(e.codeField.prefix, e.table, e.codeField.name);
  if (e.key === 'expenses' || e.key === 'income') data.created_by = u.id;
  const cols = Object.keys(data);
  const [row] = await db.query(`insert into ${e.table} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning *`, cols.map((c) => data[c]));
  await audit(null, u, e.key, (row as any).id, 'create', undefined, row);
  return row;
}

export async function updateEntity(e: EntityConfig, id: string, input: Record<string, unknown>, u: AdminUser) {
  assertEdit(e, u);
  const before = await db.one<any>(`select * from ${e.table} where id = $1`, [id]);
  if (!before) throw new HttpError(404, 'Not found');
  const data = payload(e, input, 'update');
  for (const k of Object.keys(data)) if (!(k in input)) delete data[k];
  if (e.key === 'expenses' && before.approval_status === 'approved' && ('amount' in data) && Number(data.amount) !== Number(before.amount) && !can(u.role, 'expenses.approve'))
    throw new HttpError(403, 'Only an approver can change the amount of an approved expense');
  const cols = Object.keys(data);
  if (!cols.length) return before;
  const [row] = await db.query(
    `update ${e.table} set ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')}${['expenses'].includes(e.key) ? ', updated_at = now()' : ''} where id = $1 returning *`,
    [id, ...cols.map((c) => data[c])],
  );
  await audit(null, u, e.key, id, 'update', before, row);
  return row;
}

export async function deleteEntity(e: EntityConfig, id: string, u: AdminUser) {
  assertEdit(e, u);
  if (!e.deletable) throw new HttpError(409, 'Financial records cannot be deleted. Mark them as cancelled/rejected instead.');
  const before = await db.one(`select * from ${e.table} where id = $1`, [id]);
  if (!before) throw new HttpError(404, 'Not found');
  await db.query(`delete from ${e.table} where id = $1`, [id]);
  await audit(null, u, e.key, id, 'delete', before, undefined);
}

export async function runAction(e: EntityConfig, id: string, action: string, body: Record<string, unknown>, u: AdminUser) {
  const a = e.actions?.find((x) => x.key === action);
  if (!a) throw new HttpError(404, 'Unknown action');
  if (!can(u.role, a.perm)) throw new HttpError(403, 'You do not have permission for this action');
  if (e.key === 'expenses') {
    return db.tx(async (q) => {
      const row = await one<any>(q, 'select * from expenses where id = $1 for update', [id]);
      if (!row) throw new HttpError(404, 'Not found');
      if (row.approval_status !== 'pending') throw new HttpError(409, `Expense is already ${row.approval_status}`);
      const status = action === 'approve' ? 'approved' : 'rejected';
      const remarks = typeof body.remarks === 'string' && body.remarks ? body.remarks : row.remarks;
      const [after] = await q.query(`update expenses set approval_status = $2, approved_by = $3, approved_at = now(), remarks = $4, updated_at = now() where id = $1 returning *`, [id, status, u.id, remarks]);
      await audit(q, u, 'expenses', id, action, { approval_status: row.approval_status }, { approval_status: status, remarks });
      return after;
    });
  }
  throw new HttpError(400, 'Unsupported');
}
