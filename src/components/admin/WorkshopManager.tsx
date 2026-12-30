'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Download, Pencil, Plus, Users } from 'lucide-react';
import { cn, formatINR, fmtDate, fmtTime } from '@/lib/format';
import { Badge, Empty, Kpi } from '@/components/ui';
import { api, download, Field, Modal, Spinner, UploadButton, useToast } from './kit';

const local = (v: string) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(v));
  const g = (t: string) => p.find((x) => x.type === t)?.value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour') === '24'? '00': g('hour')}:${g('minute')}`;
};

export function WorkshopManager({ canManage, faculty }: { canManage: boolean; faculty: { id: string; name: string }[] }) {
  const t = useToast();
  const [rows, setRows] = useState<any[] | null>(null);
  const [edit, setEdit] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api('/api/admin/workshops').then((r) => setRows(r.rows)).catch((e) => t.err(e.message)), [t]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    setBusy(true);
    try {
      const body = { ...edit, fee: Number(edit.fee), capacity: Number(edit.capacity), sort_order: Number(edit.sort_order ?? 0) };
      if (edit.id) await api(`/api/admin/workshops/${edit.id}`, { method: 'PATCH', json: body }); else await api('/api/admin/workshops', { method: 'POST', json: body });
      t.ok('Workshop saved'); setEdit(null); load();
    } catch (e: any) { t.err(e.message); } finally { setBusy(false); }
  };
  const toggle = async (w: any, k: 'is_open'| 'is_published') => {
    try { await api(`/api/admin/workshops/${w.id}`, { method: 'PATCH', json: { ...pick(w), [k]: !w[k] } }); load(); } catch (e: any) { t.err(e.message); }
  };
  const tot = (rows ?? []).reduce((a, w) => ({ cap: a.cap + w.capacity, booked: a.booked + w.booked, wl: a.wl + w.waitlisted, rev: a.rev + Number(w.revenue), att: a.att + w.attended }), { cap: 0, booked: 0, wl: 0, rev: 0, att: 0 });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Workshop management</h1><p className="mt-1 text-sm text-slate-500">Sessions, capacity, waiting lists, faculty and revenue. Each timed session is a separate bookable workshop.</p></div>
        <div className="flex gap-2">
          <button className="btn-outline" onClick={() => download('/api/admin/reports/seat_availability').catch((e) => t.err(e.message))}><Download className="h-4 w-4"/>Seat availability</button>
          {canManage && <button className="btn-primary" onClick={() => setEdit({ title: '', tier: 'minor', speciality: '', summary: '', description: '', venue: '', fee: 0, capacity: 40, is_open: true, waitlist_enabled: true, is_published: true, starts_at: '', ends_at: '', faculty_ids: [], image_url: ''})}><Plus className="h-4 w-4"/>New workshop</button>}
        </div>
      </div>
      {rows && <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Sessions" value={rows.length} /><Kpi label="Total capacity" value={tot.cap} tone="navy"/><Kpi label="Booked" value={tot.booked} hint={`${tot.cap ? Math.round((tot.booked / tot.cap) * 100) : 0}% occupancy`} tone="green"/>
        <Kpi label="Waiting list" value={tot.wl} tone="gold"/><Kpi label="Workshop revenue (billed)" value={formatINR(tot.rev)} tone="cyan"/>
      </div>}
      {rows === null ? <div className="grid h-40 place-items-center"><Spinner className="text-royal"/></div> : rows.length === 0 ? <Empty title="No workshops yet"/> : (
        <div className="card overflow-auto">
          <table className="table-x min-w-[1100px]">
            <thead><tr><th>Workshop</th><th>Date & time</th><th>Venue</th><th className="text-right">Fee</th><th>Seats</th><th className="text-right">Waitlist</th><th className="text-right">Attended</th><th className="text-right">Revenue</th><th>Registration</th><th>Website</th><th /></tr></thead>
            <tbody>{rows.map((w) => { const pct = w.capacity ? Math.round((w.booked / w.capacity) * 100) : 0; return (
              <tr key={w.id}>
                <td><div className="font-semibold text-midnight">{w.title}</div><div className="text-xs text-slate-500">{w.code} · {w.speciality} · {w.tier}</div></td>
                <td className="whitespace-nowrap text-xs">{fmtDate(w.starts_at)}<div className="text-slate-500">{fmtTime(w.starts_at)} – {fmtTime(w.ends_at)}</div></td>
                <td className="max-w-[160px] text-xs">{w.venue}</td>
                <td className="text-right tabular-nums">{formatINR(w.fee)}</td>
                <td className="w-40"><div className="flex justify-between text-xs"><span className="tabular-nums">{w.booked}/{w.capacity}</span><span className="text-slate-400">{Math.max(0, w.capacity - w.booked)} left</span></div><div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className={cn('h-full rounded-full', pct >= 100 ? 'bg-rose-500': pct >= 80 ? 'bg-amber-500': 'bg-royal')} style={{ width: `${Math.min(100, pct)}%`}} /></div></td>
                <td className="text-right tabular-nums">{w.waitlisted}{!w.waitlist_enabled && <span className="block text-[10px] text-slate-400">disabled</span>}</td>
                <td className="text-right tabular-nums">{w.attended}</td>
                <td className="text-right tabular-nums">{formatINR(w.revenue)}</td>
                <td>{canManage ? <button onClick={() => toggle(w, 'is_open')}><Badge tone={w.is_open ? 'green': 'slate'}>{w.is_open ? 'Open': 'Closed'}</Badge></button> : <Badge tone={w.is_open ? 'green': 'slate'}>{w.is_open ? 'Open': 'Closed'}</Badge>}</td>
                <td>{canManage ? <button onClick={() => toggle(w, 'is_published')}><Badge tone={w.is_published ? 'blue': 'slate'}>{w.is_published ? 'Published': 'Hidden'}</Badge></button> : null}</td>
                <td className="whitespace-nowrap text-right"><Link href={`/admin/workshops/${w.id}`} className="btn-ghost btn-sm"><Users className="h-3.5 w-3.5"/>Participants</Link>
                  {canManage && <button className="btn-ghost btn-sm" onClick={() => setEdit({ ...w, starts_at: local(w.starts_at), ends_at: local(w.ends_at) })} aria-label="Edit"><Pencil className="h-3.5 w-3.5"/></button>}</td>
              </tr>); })}</tbody>
          </table>
        </div>
      )}
      {edit && (
        <Modal open onClose={() => setEdit(null)} title={edit.id ? 'Edit workshop': 'New workshop'} size="xl" footer={<><button className="btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save workshop</button></>}>
          <div className="grid gap-4 md:grid-cols-4">
            <Field label="Title" required className="md:col-span-2"><input className="input input-sm" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Speciality"><input className="input input-sm" value={edit.speciality ?? ''} onChange={(e) => setEdit({ ...edit, speciality: e.target.value })} /></Field>
            <Field label="Type"><select className="input input-sm" value={edit.tier} onChange={(e) => setEdit({ ...edit, tier: e.target.value })}><option value="major">Major</option><option value="minor">Minor</option></select></Field>
            <Field label="Starts" required><input type="datetime-local" className="input input-sm" value={edit.starts_at} onChange={(e) => setEdit({ ...edit, starts_at: e.target.value })} /></Field>
            <Field label="Ends" required><input type="datetime-local" className="input input-sm" value={edit.ends_at} onChange={(e) => setEdit({ ...edit, ends_at: e.target.value })} /></Field>
            <Field label="Fee (₹)" required hint="Existing bookings keep their original fee"><input type="number" min={0} className="input input-sm" value={edit.fee} onChange={(e) => setEdit({ ...edit, fee: e.target.value })} /></Field>
            <Field label="Maximum seats" required><input type="number" min={0} className="input input-sm" value={edit.capacity} onChange={(e) => setEdit({ ...edit, capacity: e.target.value })} /></Field>
            <Field label="Venue / hall" className="md:col-span-2"><input className="input input-sm" value={edit.venue ?? ''} onChange={(e) => setEdit({ ...edit, venue: e.target.value })} /></Field>
            <Field label="Code"><input className="input input-sm" value={edit.code ?? ''} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
            <Field label="Display order"><input type="number" className="input input-sm" value={edit.sort_order ?? 0} onChange={(e) => setEdit({ ...edit, sort_order: e.target.value })} /></Field>
            <Field label="Short summary (cards)" className="md:col-span-4"><input className="input input-sm" value={edit.summary ?? ''} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} /></Field>
            <Field label="Full description" className="md:col-span-4"><textarea className="input min-h-[110px]" value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Field label="Faculty names (shown on card)" className="md:col-span-2"><input className="input input-sm" value={edit.faculty_names ?? ''} onChange={(e) => setEdit({ ...edit, faculty_names: e.target.value })} /></Field>
            <Field label="Coordinators" className="md:col-span-2"><input className="input input-sm" value={edit.coordinator_names ?? ''} onChange={(e) => setEdit({ ...edit, coordinator_names: e.target.value })} /></Field>
            <Field label="Assign faculty profiles" className="md:col-span-2">
              <div className="max-h-36 overflow-y-auto rounded-xl border border-white/15 bg-[#0A071E]/60 p-2">{faculty.length ? faculty.map((f) => (
                <label key={f.id} className="flex items-center gap-2 px-1 py-1 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={(edit.faculty_ids ?? []).includes(f.id)} onChange={(e) => setEdit({ ...edit, faculty_ids: e.target.checked ? [...(edit.faculty_ids ?? []), f.id] : (edit.faculty_ids ?? []).filter((x: string) => x !== f.id) })} />{f.name}</label>
              )) : <p className="p-2 text-xs text-slate-400">Add faculty in Faculty Management first.</p>}</div>
            </Field>
            <Field label="Workshop image" className="md:col-span-2"><UploadButton value={edit.image_url || null} onChange={(v) => setEdit({ ...edit, image_url: v ?? ''})} folder="workshops"/></Field>
            <div className="flex flex-wrap gap-6 md:col-span-4">
              {([['is_open', 'Registration open'], ['waitlist_enabled', 'Waiting list enabled'], ['is_published', 'Published on website']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={!!edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.checked })} />{l}</label>)}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function pick(w: any) {
  const ks = ['code', 'title', 'speciality', 'tier', 'summary', 'description', 'image_url', 'faculty_names', 'coordinator_names', 'starts_at', 'ends_at', 'venue', 'fee', 'capacity', 'is_open', 'waitlist_enabled', 'is_published', 'sort_order'];
  const o: any = Object.fromEntries(ks.map((k) => [k, w[k] ?? (typeof w[k] === 'number'? 0 : '')]));
  o.starts_at = new Date(w.starts_at).toISOString(); o.ends_at = new Date(w.ends_at).toISOString(); o.fee = Number(w.fee);
  return o;
}
