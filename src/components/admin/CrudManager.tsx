'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Download } from 'lucide-react';
import { ENTITIES, Field as FieldDef } from '@/lib/crud-config';
import { cn, formatINR, fmtDate, fmtDateTime, fmtTime } from '@/lib/format';
import { Badge, Empty } from '@/components/ui';
import { api, download, Confirm, Field, Modal, Spinner, UploadButton, useToast } from './kit';

const toLocalInput = (v: string | null) => {
  if (!v) return '';
  const d = new Date(v);
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour') === '24'? '00': g('hour')}:${g('minute')}`;
};

function cell(f: FieldDef, row: any) {
  const v = row[f.name];
  if (v == null || v === '') return <span className="text-slate-300">—</span>;
  switch (f.type) {
    case 'money': return <span className="tabular-nums">{formatINR(v)}</span>;
    case 'bool': return v ? <Badge tone="green">Yes</Badge> : <Badge>No</Badge>;
    case 'date': return fmtDate(v);
    case 'datetime': return <span className="whitespace-nowrap text-xs">{fmtDateTime(v)}</span>;
    case 'time': return fmtTime(String(v));
    case 'image': return /* eslint-disable-next-line @next/next/no-img-element */ <img src={v} alt="" className="h-9 w-9 rounded-lg object-cover"/>;
    case 'select': {
      const lbl = row[`${f.name}__label`] ?? f.options?.find((o) => o.value === v)?.label ?? v;
      if (f.name === 'approval_status'|| f.name === 'status') return <Badge tone={v === 'approved'|| v === 'received'? 'green': v === 'rejected'|| v === 'cancelled'? 'red': 'amber'}>{lbl}</Badge>;
      return lbl;
    }
    default: return <span className="line-clamp-2">{String(v)}</span>;
  }
}

export function CrudManager({ entity, canEdit, perms = [], title, description, exportReport, compact }: { entity: string; canEdit: boolean; perms?: string[]; title?: string; description?: string; exportReport?: string; compact?: boolean }) {
  const cfg = ENTITIES[entity];
  const t = useToast();
  const [rows, setRows] = useState<any[] | null>(null);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<any | null>(null);
  const [deleting, setDeleting] = useState<any | null>(null);
  const [opts, setOpts] = useState<Record<string, { value: string; label: string }[]>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) });
    api(`/api/admin/crud/${entity}?${p}`).then((r) => setRows(r.rows)).catch((e) => t.err(e.message));
  }, [entity, q, filters, t]);
  useEffect(() => { const h = setTimeout(load, 200); return () => clearTimeout(h); }, [load]);
  useEffect(() => {
    for (const f of cfg.fields) if (f.optionsFrom && !opts[f.optionsFrom]) api(`/api/admin/options/${f.optionsFrom}`).then((r) => setOpts((o) => ({ ...o, [f.optionsFrom!]: r.options }))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  const listFields = useMemo(() => cfg.fields.filter((f) => f.list), [cfg]);
  const openNew = () => setEditing(Object.fromEntries(cfg.fields.map((f) => [f.name, f.default ?? (f.type === 'bool'? false : '')])));
  const save = async () => {
    setBusy(true);
    const payload: Record<string, unknown> = {};
    for (const f of cfg.fields) {
      if (editing.id && f.readOnlyOnEdit) continue;
      let v = editing[f.name];
      if (f.type === 'datetime'&& v) v = String(v).length === 16 ? `${v}:00+05:30`: v;
      payload[f.name] = v;
    }
    try {
      if (editing.id) await api(`/api/admin/crud/${entity}/${editing.id}`, { method: 'PATCH', json: payload });
      else await api(`/api/admin/crud/${entity}`, { method: 'POST', json: payload });
      t.ok(`${cfg.singular[0].toUpperCase() + cfg.singular.slice(1)} saved`);
      setEditing(null); load();
    } catch (e: any) { t.err(e.message); } finally { setBusy(false); }
  };
  const runAction = async (row: any, key: string) => {
    try { await api(`/api/admin/crud/${entity}/${row.id}/${key}`, { method: 'POST', json: {} }); t.ok('Done'); load(); } catch (e: any) { t.err(e.message); }
  };

  const input = (f: FieldDef) => {
    const v = editing[f.name];
    const set = (val: unknown) => setEditing({ ...editing, [f.name]: val });
    const ro = !!editing.id && f.readOnlyOnEdit;
    if (ro) return <div className="input input-sm border-white/10 bg-[#0A071E]/60 text-slate-400">{f.type === 'select'? f.options?.find((o) => o.value === v)?.label ?? v : String(v ?? '—')}</div>;
    switch (f.type) {
      case 'textarea': return <textarea className="input min-h-[90px]" value={v ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'bool': return <label className="flex items-center gap-2 pt-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
      case 'select': {
        const options = f.options ?? opts[f.optionsFrom!] ?? [];
        return <select className="input input-sm" value={v ?? ''} onChange={(e) => set(e.target.value)}><option value="">{f.required ? 'Select…': '— None —'}</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
      }
      case 'image': return <UploadButton value={v || null} onChange={set} kind="image"folder={entity} />;
      case 'file': return <UploadButton value={v || null} onChange={set} kind="file"visibility="private"folder={entity} label="Attach"/>;
      case 'datetime': return <input type="datetime-local" className="input input-sm" value={String(v ?? '').length > 16 ? toLocalInput(v) : v ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'date': return <input type="date" className="input input-sm" value={v ? String(v).slice(0, 10) : ''} onChange={(e) => set(e.target.value)} />;
      case 'time': return <input type="time" className="input input-sm" value={v ? String(v).slice(0, 5) : ''} onChange={(e) => set(e.target.value)} />;
      case 'number': case 'money': return <input type="number" min={0} step={f.type === 'money'? '0.01': '1'} className="input input-sm" value={v ?? ''} onChange={(e) => set(e.target.value)} />;
      default: return <input type={f.type === 'email'? 'email': f.type === 'url'? 'url': 'text'} className="input input-sm" value={v ?? ''} onChange={(e) => set(e.target.value)} />;
    }
  };

  return (
    <div className={cn(!compact && 'card overflow-hidden')}>
      <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', compact ? 'mb-3': 'border-b border-white/10 p-4')}>
        <div>{title !== ''&& <h2 className="font-display font-semibold text-white">{title ?? cfg.title}</h2>}{description && <p className="text-xs text-slate-500">{description}</p>}</div>
        <div className="flex flex-wrap items-center gap-2">
          {cfg.filters?.map((fl) => <select key={fl.name} aria-label={fl.label} className="input input-sm w-auto" value={filters[fl.name] ?? ''} onChange={(e) => setFilters({ ...filters, [fl.name]: e.target.value })}><option value="">All · {fl.label}</option>{fl.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>)}
          {cfg.search && <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input className="input input-sm w-52 pl-9" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>}
          {exportReport && <button className="btn-outline btn-sm py-2" onClick={() => download(`/api/admin/reports/${exportReport}?${new URLSearchParams({ ...(q ? { q } : {}), ...(filters.approval_status ? { status: filters.approval_status } : {}) })}`).catch((e) => t.err(e.message))}><Download className="h-3.5 w-3.5"/>Excel</button>}
          {canEdit && <button className="btn-primary btn-sm py-2" onClick={openNew}><Plus className="h-3.5 w-3.5"/>Add {cfg.singular}</button>}
        </div>
      </div>
      {rows === null ? <div className="grid h-32 place-items-center"><Spinner className="text-royal"/></div> : rows.length === 0 ? <div className={compact ? '': 'p-4'}><Empty title={`No ${cfg.singular} records yet`}>{canEdit ? `Use “Add ${cfg.singular}” to create one.`: ''}</Empty></div> : (
        <div className={cn('max-h-[65vh] overflow-auto', compact && 'card')}>
          <table className="table-x">
            <thead><tr>{listFields.map((f) => <th key={f.name} className={f.type === 'money'? 'text-right': ''}>{f.label}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {listFields.map((f) => <td key={f.name} className={f.type === 'money'? 'text-right': ''}>{cell(f, r)}</td>)}
                  <td className="whitespace-nowrap text-right">
                    {cfg.actions?.filter((a) => perms.includes(a.perm) && Object.entries(a.when ?? {}).every(([k, v]) => r[k] === v)).map((a) => (
                      <button key={a.key} className={cn('btn-sm btn mr-1', a.tone === 'danger'? 'text-rose-600 hover:bg-rose-50': 'bg-royal-50 text-royal hover:bg-royal-100')} onClick={() => (!a.confirm || confirm(a.confirm)) && runAction(r, a.key)}>{a.label}</button>
                    ))}
                    {r.attachment_url && <a className="btn-ghost btn-sm" href={`/api/admin/files?key=${encodeURIComponent(r.attachment_url)}`} target="_blank" rel="noreferrer">File</a>}
                    {canEdit && <button className="btn-ghost btn-sm" onClick={() => setEditing({ ...r })} aria-label="Edit"><Pencil className="h-3.5 w-3.5"/></button>}
                    {canEdit && cfg.deletable && <button className="btn-ghost btn-sm text-rose-600" onClick={() => setDeleting(r)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5"/></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`${editing.id ? 'Edit': 'Add'} ${cfg.singular}`} size="lg" footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy && <Spinner />}Save</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            {cfg.fields.filter((f) => !(f.name === cfg.codeField?.name && !editing.id) && !(f.name === 'approval_status'&& !editing.id) && !(f.name === 'used_count'&& !editing.id)).map((f) => (
              f.type === 'bool'? <div key={f.name}>{input(f)}</div> : <Field key={f.name} label={f.label} required={f.required} hint={f.help} className={f.span === 2 || f.type === 'textarea'? 'sm:col-span-2': ''}>{input(f)}</Field>
            ))}
          </div>
        </Modal>
      )}
      <Confirm open={!!deleting} onClose={() => setDeleting(null)} danger title={`Delete ${cfg.singular}?`} confirmLabel="Delete"message="This cannot be undone. The deletion is recorded in the audit log."onConfirm={async () => { try { await api(`/api/admin/crud/${entity}/${deleting.id}`, { method: 'DELETE'}); t.ok('Deleted'); setDeleting(null); load(); } catch (e: any) { t.err(e.message); } }} />
    </div>
  );
}
