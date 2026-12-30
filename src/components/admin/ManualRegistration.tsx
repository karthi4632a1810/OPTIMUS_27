'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn, formatINR, fmtDate, fmtTime } from '@/lib/format';
import { INDIAN_STATES } from '@/lib/india';
import { overlaps } from '@/lib/workshop-shared';
import { api, Field, Spinner, useToast } from './kit';

export function ManualRegistration({ categories, workshops, conferenceMandatory }: { categories: any[]; workshops: any[]; conferenceMandatory: boolean }) {
  const t = useToast();
  const router = useRouter();
  const [f, setF] = useState({ title: 'Dr.', full_name: '', email: '', mobile: '', whatsapp: '', city: '', state: 'Tamil Nadu', institution: '', department: '', designation: '', medical_reg_no: '', category_id: categories[0]?.id ?? '', include_conference: true, coupon_code: ''});
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));
  const chosen = workshops.filter((w) => sel.includes(w.id));
  const save = async () => {
    setBusy(true);
    try {
      const r = await api('/api/admin/registrations', { method: 'POST', json: { ...f, include_conference: f.include_conference || (conferenceMandatory && sel.length > 0), workshop_ids: sel, join_waitlist: [] } });
      t.ok(`Registration ${r.code} created${r.duplicate ? '(flagged as possible duplicate)': ''}`);
      router.push(`/admin/registrations/${r.id}`);
    } catch (e: any) { t.err(e.message); setBusy(false); }
  };
  const inp = (k: keyof typeof f, p: any = {}) => <input className="input input-sm" value={String(f[k])} onChange={(e) => set(k, e.target.value)} {...p} />;
  return (
    <div className="max-w-5xl">
      <Link href="/admin/registrations" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-midnight"><ArrowLeft className="h-4 w-4"/>All registrations</Link>
      <h1 className="mb-1 text-2xl font-bold tracking-tight">Manual registration</h1>
      <p className="mb-6 text-sm text-slate-500">For on-spot or offline registrations. Seat limits still apply; full workshops place the delegate on the waiting list. Record payment on the next screen.</p>
      <div className="card grid gap-4 p-6 sm:grid-cols-6">
        <Field label="Title" className="sm:col-span-1"><select className="input input-sm" value={f.title} onChange={(e) => set('title', e.target.value)}>{['Dr.', 'Mr.', 'Ms.', 'Prof.'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Full name" required className="sm:col-span-3">{inp('full_name')}</Field>
        <Field label="Category" required className="sm:col-span-2"><select className="input input-sm" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name} — {formatINR(c.conference_fee)}</option>)}</select></Field>
        <Field label="Email" required className="sm:col-span-2">{inp('email', { type: 'email'})}</Field>
        <Field label="Mobile" required className="sm:col-span-2">{inp('mobile')}</Field>
        <Field label="WhatsApp" className="sm:col-span-2">{inp('whatsapp')}</Field>
        <Field label="City" required className="sm:col-span-2">{inp('city')}</Field>
        <Field label="State" required className="sm:col-span-2"><select className="input input-sm" value={f.state} onChange={(e) => set('state', e.target.value)}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Medical reg. no." className="sm:col-span-2">{inp('medical_reg_no')}</Field>
        <Field label="Institution" required className="sm:col-span-4">{inp('institution')}</Field>
        <Field label="Coupon" className="sm:col-span-2">{inp('coupon_code')}</Field>
        <Field label="Department" className="sm:col-span-3">{inp('department')}</Field>
        <Field label="Designation" className="sm:col-span-3">{inp('designation')}</Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-6"><input type="checkbox" className="h-4 w-4 rounded" checked={f.include_conference || (conferenceMandatory && sel.length > 0)} disabled={conferenceMandatory && sel.length > 0} onChange={(e) => set('include_conference', e.target.checked)} />Include conference registration</label>
      </div>
      <div className="card mt-6 p-6">
        <h2 className="mb-3 font-semibold">Workshops</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {workshops.map((w) => { const on = sel.includes(w.id); const clash = !on && chosen.find((c) => overlaps(c, w)); const left = w.capacity - w.booked; return (
            <label key={w.id} className={cn('flex items-start gap-3 rounded-xl border p-3 text-sm', on ? 'border-[#02B7FD]/60 bg-[#02B7FD]/10': clash ? 'border-white/10 opacity-50': 'border-white/15 bg-white/[0.02]')}>
              <input type="checkbox" disabled={!!clash} className="mt-0.5 h-4 w-4 rounded" checked={on} onChange={(e) => setSel(e.target.checked ? [...sel, w.id] : sel.filter((x) => x !== w.id))} />
              <span><span className="block font-medium">{w.title}</span><span className="text-xs text-slate-500">{fmtDate(w.starts_at)} {fmtTime(w.starts_at)} · {formatINR(w.fee)} · <span className={left <= 0 ? 'font-semibold text-rose-600': ''}>{left <= 0 ? 'full → waitlist': `${left} left`}</span></span>{clash && <span className="block text-xs text-amber-700">Clashes with {clash.title}</span>}</span>
            </label>); })}
        </div>
      </div>
      <div className="mt-6 flex justify-end"><button className="btn-primary px-6" disabled={busy} onClick={save}>{busy && <Spinner />}Create registration</button></div>
    </div>
  );
}
