'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { fmtDateTime, ROLE_LABEL } from '@/lib/format';
import { Badge } from '@/components/ui';
import { api, Field, Modal, Spinner, useToast } from './kit';
const DESC: Record<string, string> = {
  super_admin: 'Full system access, configuration, permissions and reporting.',
  event_coordinator: 'Registrations, delegates, event content and workshops.',
  finance_admin: 'Payments, verification, refunds, expenses and financial reports.',
  workshop_coordinator: 'Assigned workshop registrations, seats and attendance only.',
  checkin_staff: 'QR scanning and attendance functions only.',
  management_viewer: 'Read-only access to dashboards and reports.',
};
export function UsersManager({ workshops, me }: { workshops: { id: string; name: string }[]; me: string }) {
  const t = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/api/admin/users').then((r) => setRows(r.rows)).catch((e) => t.err(e.message)), [t]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    setBusy(true);
    try {
      if (edit.id) await api(`/api/admin/users/${edit.id}`, { method: 'PATCH', json: { name: edit.name, role: edit.role, is_active: edit.is_active, assigned_workshop_ids: edit.assigned_workshop_ids, ...(edit.password ? { password: edit.password } : {}) } });
      else await api('/api/admin/users', { method: 'POST', json: edit });
      t.ok('User saved'); setEdit(null); load();
    } catch (e: any) { t.err(e.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-3"><div><h1 className="text-2xl font-bold tracking-tight">User management</h1><p className="mt-1 text-sm text-slate-500">Role-based access is enforced on every page and API call, not just the menu.</p></div>
        <button className="btn-primary" onClick={() => setEdit({ name: '', email: '', role: 'event_coordinator', password: '', assigned_workshop_ids: [], is_active: true })}><Plus className="h-4 w-4"/>Add user</button></div>
      <div className="card overflow-auto"><table className="table-x"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Last login</th><th /></tr></thead><tbody>
        {rows.map((u) => <tr key={u.id}><td className="font-medium">{u.name}{u.id === me && <Badge className="ml-2" tone="blue">You</Badge>}</td><td>{u.email}</td><td>{ROLE_LABEL[u.role]}{u.role === 'workshop_coordinator'&& <div className="text-xs text-slate-400">{u.assigned_workshop_ids.length} workshop(s)</div>}</td>
          <td>{u.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Disabled</Badge>}{u.must_change_password && <Badge className="ml-1" tone="amber">Password reset pending</Badge>}</td><td className="text-xs">{u.last_login_at ? fmtDateTime(u.last_login_at) : '—'}</td>
          <td><button className="btn-ghost btn-sm" onClick={() => setEdit({ ...u, password: ''})}><Pencil className="h-3.5 w-3.5"/></button></td></tr>)}
      </tbody></table></div>
      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{Object.entries(DESC).map(([k, v]) => <div key={k} className="card p-4 text-sm"><div className="font-semibold">{ROLE_LABEL[k]}</div><div className="text-slate-500">{v}</div></div>)}</div>
      {edit && <Modal open onClose={() => setEdit(null)} title={edit.id ? 'Edit user': 'Add user'} footer={<><button className="btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save</button></>}>
        <div className="grid gap-4">
          <Field label="Full name" required><input className="input input-sm" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <Field label="Email" required><input className="input input-sm" type="email" disabled={!!edit.id} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
          <Field label="Role" required hint={DESC[edit.role]}><select className="input input-sm" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          {edit.role === 'workshop_coordinator'&& <Field label="Assigned workshops"><div className="max-h-48 overflow-y-auto rounded-xl border border-white/15 bg-[#0A071E]/60 p-2">{workshops.map((w) => <label key={w.id} className="flex items-center gap-2 px-1 py-1 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={edit.assigned_workshop_ids.includes(w.id)} onChange={(e) => setEdit({ ...edit, assigned_workshop_ids: e.target.checked ? [...edit.assigned_workshop_ids, w.id] : edit.assigned_workshop_ids.filter((x: string) => x !== w.id) })} />{w.name}</label>)}</div></Field>}
          <Field label={edit.id ? 'Reset password (optional)': 'Temporary password'} required={!edit.id} hint="Min 10 characters with upper, lower and a number. The user must change it at next sign-in."><input className="input input-sm" type="text" autoComplete="new-password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>
          {edit.id && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked })} />Account active</label>}
        </div>
      </Modal>}
    </div>
  );
}
