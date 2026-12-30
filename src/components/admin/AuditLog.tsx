'use client';
import { useEffect, useState } from 'react';
import { fmtDateTime } from '@/lib/format';
import { api } from './kit';
export function AuditLog() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [entity, setEntity] = useState('');
  useEffect(() => { api(`/api/admin/audit${entity ? `?entity=${entity}`: ''}`).then((r) => setRows(r.rows)).catch(() => setRows([])); }, [entity]);
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3"><div><h2 className="font-display font-semibold text-white">Audit log</h2><p className="text-xs text-slate-500">Append-only record of administrative and financial actions (latest 300).</p></div>
        <select aria-label="Entity" className="input input-sm w-auto" value={entity} onChange={(e) => setEntity(e.target.value)}><option value="">All</option>{['registration', 'payment', 'refund', 'expenses', 'income', 'workshop', 'event', 'admin_user', 'report', 'auth'].map((x) => <option key={x}>{x}</option>)}</select></div>
      <div className="max-h-[420px] overflow-auto"><table className="table-x"><thead><tr><th>When</th><th>Who</th><th>Entity</th><th>Action</th><th>Change</th></tr></thead><tbody>
        {(rows ?? []).map((r) => <tr key={r.id}><td className="whitespace-nowrap text-xs">{fmtDateTime(r.created_at)}</td><td className="text-xs">{r.actor_label}</td><td className="text-xs">{r.entity}</td><td className="text-xs font-medium">{r.action}</td><td className="max-w-[420px] truncate font-mono text-[11px] text-slate-500" title={JSON.stringify(r.after_data)}>{r.after_data ? JSON.stringify(r.after_data).slice(0, 160) : ''}</td></tr>)}
      </tbody></table></div>
    </section>
  );
}
