'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDownUp, Copy, Download, Filter, Plus, Search, X } from 'lucide-react';
import { cn, formatINR, fmtDateTime, PAYMENT_STATUS_LABEL } from '@/lib/format';
import { PayBadge, RegBadge, Badge, Empty } from '@/components/ui';
import { api, download, DateRange, Pagination, Spinner, useToast } from './kit';

type Opt = { id: string; name: string };
export function RegistrationsTable({ title, subtitle, preset = {}, categories, workshops, canCreate, canExport, participantsMode }: {
  title: string; subtitle: string; preset?: Record<string, string>; categories: Opt[]; workshops: Opt[]; canCreate: boolean; canExport: boolean; participantsMode?: boolean;
}) {
  const t = useToast();
  const [f, setF] = useState<Record<string, string>>({ q: '', status: '', payment_status: '', category_id: '', workshop_id: '', attendance: '', duplicates: '', from: '', to: '', ...preset });
  const [sort, setSort] = useState({ sort: 'created_at', dir: 'desc'});
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [data, setData] = useState<{ rows: any[]; total: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [q, setQ] = useState(f.q);

  useEffect(() => { const h = setTimeout(() => { setF((x) => ({ ...x, q })); setPage(1); }, 300); return () => clearTimeout(h); }, [q]);
  const qs = useCallback(() => new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), ...sort, page: String(page), page_size: String(size) }).toString(), [f, sort, page, size]);
  useEffect(() => {
    setLoading(true);
    api(`/api/admin/registrations?${qs()}`).then(setData).catch((e) => t.err(e.message)).finally(() => setLoading(false));
  }, [qs, t]);

  const setFilter = (k: string, v: string) => { setF((x) => ({ ...x, [k]: v })); setPage(1); setSel([]); };
  const th = (k: string, label: string, cls = '') => (
    <th className={cls}><button className="inline-flex items-center gap-1 hover:text-midnight" onClick={() => setSort((s) => ({ sort: k, dir: s.sort === k && s.dir === 'desc'? 'asc': 'desc'}))}>{label}<ArrowDownUp className={cn('h-3 w-3', sort.sort === k ? 'text-royal': 'opacity-40')} /></button></th>
  );
  const active = Object.entries(f).filter(([k, v]) => v && k !== 'q'&& !(k in preset)).length;
  const exportFiltered = async () => {
    try {
      const p = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v)));
      await download(`/api/admin/reports/${participantsMode ? 'confirmed_participants': 'all_registrations'}?${p}`);
    } catch (e: any) { t.err(e.message); }
  };
  const exportSelected = async () => { try { await download('/api/admin/reports/all_registrations', { ids: sel }); } catch (e: any) { t.err(e.message); } };
  const rows = data?.rows ?? [];

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">{title}</h1><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>
        <div className="flex flex-wrap gap-2">
          {canExport && <button className="btn-outline" onClick={exportFiltered}><Download className="h-4 w-4"/>Export {active || f.q ? 'filtered': 'all'} (Excel)</button>}
          {canCreate && <Link href="/admin/registrations/new" className="btn-primary"><Plus className="h-4 w-4"/>Manual registration</Link>}
        </div>
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/10 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input className="input input-sm pl-9" placeholder="Search name, mobile, email or registration ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search registrations"/></div>
          <div className="flex flex-wrap items-center gap-2">
            {!('status'in preset) && <select aria-label="Status" className="input input-sm w-auto" value={f.status} onChange={(e) => setFilter('status', e.target.value)}><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option></select>}
            <select aria-label="Payment status" className="input input-sm w-auto" value={f.payment_status} onChange={(e) => setFilter('payment_status', e.target.value)}><option value="">All payments</option>{Object.entries(PAYMENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <button className={cn('btn-outline btn-sm py-2', active > 0 && 'border-royal text-royal')} onClick={() => setShowFilters(!showFilters)}><Filter className="h-3.5 w-3.5"/>Advanced{active ? `(${active})`: ''}</button>
          </div>
        </div>
        {showFilters && (
          <div className="grid gap-3 border-b border-white/10 bg-[#0A071E]/60 p-4 md:grid-cols-2 xl:grid-cols-5">
            <select aria-label="Category" className="input input-sm" value={f.category_id} onChange={(e) => setFilter('category_id', e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select aria-label="Workshop" className="input input-sm" value={f.workshop_id} onChange={(e) => setFilter('workshop_id', e.target.value)}><option value="">All workshops</option>{workshops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select aria-label="Attendance" className="input input-sm" value={f.attendance} onChange={(e) => setFilter('attendance', e.target.value)}><option value="">Any attendance</option><option value="in">Checked in</option><option value="out">Not checked in</option></select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={f.duplicates === '1'} onChange={(e) => setFilter('duplicates', e.target.checked ? '1': '')} />Possible duplicates only</label>
            <div className="xl:col-span-5 flex flex-wrap items-center justify-between gap-2"><DateRange from={f.from} to={f.to} onChange={(a, b) => { setF((x) => ({ ...x, from: a, to: b })); setPage(1); }} />
              <button className="btn-ghost btn-sm" onClick={() => { setF({ q: '', status: '', payment_status: '', category_id: '', workshop_id: '', attendance: '', duplicates: '', from: '', to: '', ...preset }); setQ(''); }}><X className="h-3.5 w-3.5"/>Clear filters</button></div>
          </div>
        )}
        {sel.length > 0 && (
          <div className="flex items-center gap-3 border-b border-royal/10 bg-royal-50/70 px-4 py-2 text-sm"><b>{sel.length}</b> selected
            {canExport && <button className="btn-outline btn-sm" onClick={exportSelected}><Download className="h-3.5 w-3.5"/>Export selected</button>}
            <button className="btn-outline btn-sm" onClick={() => { navigator.clipboard.writeText(rows.filter((r) => sel.includes(r.id)).map((r) => r.email).join(', ')); t.ok('Emails copied'); }}><Copy className="h-3.5 w-3.5"/>Copy emails</button>
            <button className="btn-ghost btn-sm" onClick={() => setSel([])}>Clear</button></div>
        )}
        <div className="relative max-h-[65vh] overflow-auto">
          {loading && <div className="absolute inset-0 z-20 grid place-items-center bg-[#060414]/60 backdrop-blur-[2px]"><Spinner className="h-5 w-5 text-[#00F0FF]"/></div>}
          <table className="table-x min-w-[1200px]">
            <thead><tr>
              <th className="w-8"><input type="checkbox" aria-label="Select all on page" className="h-4 w-4 rounded" checked={rows.length > 0 && rows.every((r) => sel.includes(r.id))} onChange={(e) => setSel(e.target.checked ? [...new Set([...sel, ...rows.map((r) => r.id)])] : sel.filter((id) => !rows.some((r) => r.id === id)))} /></th>
              <th>S.No</th>{th('reg_code', 'Reg. ID')}{th('created_at', 'Date')}{th('name', 'Participant')}<th>Mobile</th>{th('institution', 'Medical college')}{th('category', 'Category')}<th>Workshops</th>
              {th('total', 'Total', 'text-right')}{th('paid', 'Paid', 'text-right')}{th('pending', 'Pending', 'text-right')}<th>Payment</th><th>Status</th><th>Attendance</th><th></th>
            </tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id}>
                  <td><input type="checkbox" aria-label={`Select ${r.reg_code}`} className="h-4 w-4 rounded" checked={sel.includes(r.id)} onChange={(e) => setSel(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))} /></td>
                  <td className="tabular-nums text-slate-400">{(page - 1) * size + i + 1}</td>
                  <td><Link href={`/admin/registrations/${r.id}`} className="font-mono text-xs font-semibold text-royal hover:underline">{r.reg_code}</Link>{r.duplicate_flag && <Badge tone="amber" className="ml-1">Dup?</Badge>}{r.source === 'manual'&& <Badge className="ml-1">Manual</Badge>}</td>
                  <td className="whitespace-nowrap text-xs">{fmtDateTime(r.created_at)}</td>
                  <td><div className="font-medium text-midnight">{r.title} {r.full_name}</div><div className="text-xs text-slate-500">{r.email}</div></td>
                  <td className="whitespace-nowrap tabular-nums">{r.mobile}</td>
                  <td className="max-w-[200px] truncate" title={r.institution}>{r.institution}<div className="text-xs text-slate-400">{r.department}</div></td>
                  <td className="whitespace-nowrap">{r.category}</td>
                  <td className="max-w-[220px] text-xs" title={r.workshops}>{r.workshops ?? <span className="text-slate-400">—</span>}</td>
                  <td className="text-right tabular-nums">{formatINR(r.total_payable)}</td>
                  <td className="text-right tabular-nums">{formatINR(r.net_paid)}</td>
                  <td className={cn('text-right tabular-nums', Number(r.balance_due) > 0 && 'font-semibold text-amber-700')}>{formatINR(r.balance_due)}</td>
                  <td><PayBadge s={r.payment_status} /></td>
                  <td><RegBadge s={r.status} /></td>
                  <td>{r.checked_in ? <Badge tone="green">Checked in</Badge> : <span className="text-xs text-slate-400">—</span>}</td>
                  <td><Link href={`/admin/registrations/${r.id}`} className="btn-ghost btn-sm">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && rows.length === 0 && <div className="p-6"><Empty title="No registrations found">Adjust the search or filters.</Empty></div>}
        </div>
        <Pagination page={page} pageSize={size} total={data?.total ?? 0} onPage={setPage} onSize={(s) => { setSize(s); setPage(1); }} />
      </div>
    </div>
  );
}
