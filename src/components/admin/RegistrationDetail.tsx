'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Ban, BadgeCheck, Copy, Download, FileText, Gift, History, Mail, Pencil, Plus, Receipt, RotateCcw, ShieldCheck, Undo2 } from 'lucide-react';
import { cn, formatINR, fmtDate, fmtDateTime, fmtTime, PAYMENT_MODE_LABEL } from '@/lib/format';
import { INDIAN_STATES } from '@/lib/india';
import { PayBadge, RegBadge, LedgerBadge, Badge } from '@/components/ui';
import { api, Confirm, Field, Modal, Spinner, useToast } from './kit';
import { VerifyModal, RefundModal, RecordPaymentModal } from './PaymentModals';

type Perms = { edit: boolean; cancel: boolean; approve: boolean; verify: boolean; record: boolean; refund: boolean };

export function RegistrationDetail({ id, perms, categories, workshops }: { id: string; perms: Perms; categories: { id: string; name: string; conference_fee: number }[]; workshops: { id: string; title: string; starts_at: string; ends_at: string; fee: number; capacity: number; booked: number }[] }) {
  const t = useToast();
  const [r, setR] = useState<any>(null);
  const [modal, setModal] = useState<null | 'edit'| 'workshops'| 'cancel'| 'approve'| 'comp'| 'record'>(null);
  const [verify, setVerify] = useState<any>(null);
  const [refund, setRefund] = useState<any>(null);
  const load = useCallback(() => api(`/api/admin/registrations/${id}`).then(setR).catch((e) => t.err(e.message)), [id, t]);
  useEffect(() => { load(); }, [load]);
  if (!r) return <div className="grid h-64 place-items-center"><Spinner className="h-6 w-6 text-royal"/></div>;

  const act = async (url: string, body: unknown, msg: string) => { try { await api(url, { method: 'POST', json: body }); t.ok(msg); setModal(null); load(); } catch (e: any) { t.err(e.message); } };
  const cancelled = r.status === 'cancelled';
  const link = typeof window !== 'undefined'? window.location.origin + r.delegate_link : r.delegate_link;

  return (
    <div>
      <Link href="/admin/registrations" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-midnight"><ArrowLeft className="h-4 w-4"/>All registrations</Link>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="font-mono text-2xl font-bold tracking-tight text-royal">{r.reg_code}</h1><RegBadge s={r.status} /><PayBadge s={r.payment_status} />{r.approved_manually && <Badge tone="blue">Manually approved</Badge>}{r.source === 'manual'&& <Badge>Manual entry</Badge>}</div>
          <div className="mt-1 text-lg font-semibold">{r.title} {r.full_name}</div>
          <div className="text-sm text-slate-500">Registered {fmtDateTime(r.created_at)}{r.confirmed_at && `· confirmed ${fmtDateTime(r.confirmed_at)}`}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {perms.edit && !cancelled && <button className="btn-outline btn-sm" onClick={() => setModal('edit')}><Pencil className="h-3.5 w-3.5"/>Edit details</button>}
          {perms.edit && !cancelled && <button className="btn-outline btn-sm" onClick={() => setModal('workshops')}><Plus className="h-3.5 w-3.5"/>Change workshops</button>}
          {perms.approve && r.status === 'pending'&& <button className="btn-outline btn-sm" onClick={() => setModal('approve')}><BadgeCheck className="h-3.5 w-3.5"/>Approve</button>}
          {perms.record && !cancelled && Number(r.balance_due) > 0 && <button className="btn-primary btn-sm" onClick={() => setModal('record')}><Plus className="h-3.5 w-3.5"/>Record payment</button>}
          {perms.record && !cancelled && !r.is_complimentary && <button className="btn-outline btn-sm" onClick={() => setModal('comp')}><Gift className="h-3.5 w-3.5"/>Complimentary</button>}
          {perms.edit && <button className="btn-outline btn-sm" onClick={() => act(`/api/admin/registrations/${id}/resend`, {}, 'Confirmation re-sent (see notification log)')}><Mail className="h-3.5 w-3.5"/>Re-send confirmation</button>}
          <a className="btn-outline btn-sm" href={`/api/public/registrations/${r.reg_code}/acknowledgement`}><FileText className="h-3.5 w-3.5"/>Acknowledgement</a>
          {r.payments.some((p: any) => p.status === 'verified') && <a className="btn-outline btn-sm" href={`/api/public/registrations/${r.reg_code}/receipt`}><Receipt className="h-3.5 w-3.5"/>Receipt</a>}
          {perms.cancel && !cancelled && <button className="btn-danger btn-sm" onClick={() => setModal('cancel')}><Ban className="h-3.5 w-3.5"/>Cancel</button>}
        </div>
      </div>

      {r.duplicates?.length > 0 && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#FFE600]/40 bg-[#FFE600]/10 p-4 text-sm text-[#FFF073]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/><div><b>Possible duplicate registration.</b> Same email or mobile as: {r.duplicates.map((d: any) => <Link key={d.id} href={`/admin/registrations/${d.id}`} className="ml-1 font-mono font-semibold underline">{d.reg_code} ({d.status})</Link>)}</div>
        </div>
      )}
      {cancelled && <div className="mb-5 rounded-xl border border-[#FC2C9C]/45 bg-[#FC2C9C]/10 p-4 text-sm text-[#FF9BD1]"><b>Cancelled</b> {fmtDateTime(r.cancelled_at)} — {r.cancel_reason}{Number(r.net_paid) > 0 && <> · <b>{formatINR(r.net_paid)}</b> received is still held; record a refund from the payments list if applicable.</>}</div>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="card p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Participant profile</h2>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              {[['Email', r.email], ['Mobile', r.mobile], ['WhatsApp', r.whatsapp], ['City', r.city], ['State', r.state], ['Category', r.category_name], ['Institution', r.institution], ['Department', r.department], ['Designation', r.designation], ['Medical reg. no.', r.medical_reg_no], ['Conference', r.include_conference ? 'Included': 'Workshops only'], ['Coupon', r.coupon_code]].map(([k, v]) => (
                <div key={k as string}><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 break-words font-medium text-midnight">{v || '—'}</dd></div>
              ))}
            </dl>
            {r.admin_notes && <div className="mt-4 rounded-lg border border-white/10 bg-[#0A071E]/60 p-3 text-sm"><span className="text-xs font-semibold text-slate-400">Admin notes: </span>{r.admin_notes}</div>}
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-white/15 bg-[#0A071E]/60 px-3 py-2 text-xs"><span className="text-slate-400">Delegate self-service link:</span><code className="flex-1 truncate text-[#00F0FF]">{link}</code><button className="btn-ghost btn-sm" onClick={() => { navigator.clipboard.writeText(link); t.ok('Link copied'); }}><Copy className="h-3.5 w-3.5"/></button></div>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Workshops</h2>
            {r.workshops.length === 0 ? <p className="text-sm text-slate-500">No workshops selected.</p> : (
              <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Workshop</th><th>Date & time</th><th>Venue</th><th className="text-right">Fee</th><th>Booking</th><th>Attendance</th></tr></thead><tbody>
                {r.workshops.map((w: any) => (
                  <tr key={w.id} className={w.status === 'cancelled'? 'opacity-50': ''}><td className="font-medium">{w.title}</td><td className="whitespace-nowrap text-xs">{fmtDate(w.starts_at)} · {fmtTime(w.starts_at)}–{fmtTime(w.ends_at)}</td><td className="text-xs">{w.venue}</td><td className="text-right tabular-nums">{formatINR(w.fee)}</td>
                    <td>{w.status === 'booked'? <Badge tone="green">Booked</Badge> : w.status === 'waitlisted'? <Badge tone="amber">Waitlist #{w.waitlist_position}</Badge> : <Badge tone="red">Cancelled</Badge>}</td><td>{w.attended ? <Badge tone="green">Present</Badge> : '—'}</td></tr>
                ))}
              </tbody></table></div>
            )}
          </section>

          <section className="card p-6">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Payments ledger</h2>
            {r.payments.filter((p: any) => p.status !== 'created').length === 0 ? <p className="text-sm text-slate-500">No payments recorded yet.</p> : (
              <div className="overflow-x-auto"><table className="table-x"><thead><tr><th>Txn</th><th>Date</th><th>Mode</th><th>Reference</th><th className="text-right">Amount</th><th>Status</th><th>Verified by</th><th></th></tr></thead><tbody>
                {r.payments.filter((p: any) => p.status !== 'created').map((p: any) => (
                  <tr key={p.id}><td className="font-mono text-xs">{p.txn_code}</td><td className="whitespace-nowrap text-xs">{fmtDateTime(p.paid_at ?? p.created_at)}</td><td>{PAYMENT_MODE_LABEL[p.mode]}</td><td className="font-mono text-xs">{p.gateway_payment_id ?? p.reference ?? '—'}{p.screenshot_url && <a className="ml-2 font-sans text-royal underline" href={`/api/admin/files?key=${encodeURIComponent(p.screenshot_url)}`} target="_blank" rel="noreferrer">proof</a>}</td>
                    <td className="text-right tabular-nums">{formatINR(p.amount)}</td><td><LedgerBadge s={p.status} />{p.remarks && <div className="mt-1 max-w-[180px] text-[11px] text-slate-500">{p.remarks}</div>}</td><td className="text-xs">{p.verified_by_name ?? (p.submitted_by === 'gateway'&& p.status === 'verified'? 'Razorpay': '—')}</td>
                    <td className="whitespace-nowrap">{perms.verify && p.status === 'awaiting_verification'&& <button className="btn-primary btn-sm" onClick={() => setVerify({ ...p, reg_code: r.reg_code, full_name: r.full_name })}><ShieldCheck className="h-3.5 w-3.5"/>Verify</button>}
                      {perms.refund && p.status === 'verified'&& Number(p.amount) > 0 && <button className="btn-ghost btn-sm" onClick={() => setRefund(p)}><Undo2 className="h-3.5 w-3.5"/>Refund</button>}</td></tr>
                ))}
              </tbody></table></div>
            )}
            {r.refunds.length > 0 && (<><h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">Refunds</h3>
              <ul className="space-y-2 text-sm">{r.refunds.map((f: any) => <li key={f.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-violet-50/60 px-3 py-2"><RotateCcw className="h-4 w-4 text-violet-600"/><span className="font-mono text-xs">{f.refund_code}</span><b className="tabular-nums">{formatINR(f.amount)}</b><Badge tone="violet">{f.status}</Badge><span className="text-slate-600">{f.reason}</span><span className="ml-auto text-xs text-slate-400">{fmtDateTime(f.created_at)}</span></li>)}</ul></>)}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="border-b border-white/10 bg-[linear-gradient(100deg,rgba(2,183,253,.18),rgba(153,70,253,.2)_55%,rgba(252,44,156,.18))] px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#FFE600]">Payment summary</div>
            <dl className="grid gap-2 p-5 text-sm">
              {[['Conference fee', r.conference_fee], ['Workshop charges', r.workshop_total], ['Discounts', -r.auto_discount], ['Coupon discount', -r.coupon_discount], ['Waiver', -r.waiver_amount], ['Tax', r.tax_amount]].filter(([k, v]) => Number(v) !== 0 || k === 'Conference fee'|| k === 'Workshop charges').map(([k, v]) => (
                <div key={k as string} className="flex justify-between"><dt className="text-slate-600">{k}</dt><dd className="tabular-nums">{Number(v) < 0 ? `– ${formatINR(-Number(v))}`: formatINR(v as number)}</dd></div>
              ))}
              <div className="my-1 border-t"/>
              <div className="flex justify-between font-semibold"><dt>Total payable</dt><dd className="tabular-nums">{formatINR(r.total_payable)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">Received (verified)</dt><dd className="tabular-nums">{formatINR(r.amount_received)}</dd></div>
              {Number(r.amount_refunded) > 0 && <div className="flex justify-between"><dt className="text-slate-600">Refunded</dt><dd className="tabular-nums">– {formatINR(r.amount_refunded)}</dd></div>}
              <div className={cn('flex justify-between font-semibold', Number(r.balance_due) > 0 ? 'text-amber-700': 'text-emerald-700')}><dt>Balance due</dt><dd className="tabular-nums">{formatINR(r.balance_due)}</dd></div>
            </dl>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500"><History className="h-4 w-4"/>Change history</h2>
            <ol className="relative space-y-4 border-l border-white/15 pl-4">
              {r.history.map((h: any) => (
                <li key={h.id} className="text-sm"><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[#00F0FF] ring-2 ring-[#0F0B26]"/>
                  <div className="font-medium capitalize text-white">{h.action.replace(/_/g, ' ')}</div>
                  <div className="text-xs text-slate-400">{fmtDateTime(h.created_at)} · {h.actor_label}</div>
                  {h.details && Object.keys(h.details).length > 0 && <pre className="mt-1 max-h-28 overflow-auto whitespace-pre-wrap rounded border border-white/10 bg-[#0A071E]/70 p-2 text-[11px] text-slate-500">{JSON.stringify(h.details, null, 1).replace(/[{}"]/g, '').trim()}</pre>}
                </li>
              ))}
            </ol>
          </section>
          {r.notifications?.length > 0 && (
            <section className="card p-5"><h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Notifications</h2>
              <ul className="space-y-2 text-xs">{r.notifications.map((n: any) => <li key={n.id} className="flex items-start gap-2"><Badge tone={n.status === 'sent'? 'green': n.status === 'failed'? 'red': 'slate'}>{n.channel}</Badge><span className="flex-1 text-slate-600">{n.template.replace(/_/g, ' ')} — {n.status}{n.status !== 'sent'&& <span className="block text-slate-400">{n.detail}</span>}</span></li>)}</ul></section>
          )}
        </div>
      </div>

      {modal === 'edit'&& <EditModal r={r} categories={categories} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal === 'workshops'&& <WorkshopsModal r={r} workshops={workshops} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      <Confirm open={modal === 'cancel'} onClose={() => setModal(null)} title="Cancel registration"danger confirmLabel="Cancel registration"withReason reasonLabel="Cancellation reason"message={<>This frees {r.workshops.filter((w: any) => w.status === 'booked').length} workshop seat(s) and automatically promotes waiting-list delegates. Payments are not refunded automatically.</>}
        onConfirm={(reason) => act(`/api/admin/registrations/${id}/cancel`, { reason }, 'Registration cancelled')} />
      <Confirm open={modal === 'approve'} onClose={() => setModal(null)} title="Approve pending registration"confirmLabel="Approve"withReason reasonLabel="Approval note"message={<>Confirms this registration even though {formatINR(r.balance_due)} is still due (e.g. pay-at-venue or sponsored). The balance stays outstanding in finance reports.</>}
        onConfirm={(note) => act(`/api/admin/registrations/${id}/approve`, { note }, 'Registration approved')} />
      <Confirm open={modal === 'comp'} onClose={() => setModal(null)} title="Mark as complimentary"confirmLabel="Make complimentary"withReason reasonLabel="Reason / approval reference"message="Waives the full fee (recorded as a complimentary waiver, not revenue) and confirms the registration."onConfirm={(reason) => act(`/api/admin/registrations/${id}/complimentary`, { reason }, 'Marked complimentary')} />
      {modal === 'record'&& <RecordPaymentModal registration={{ id: r.id, reg_code: r.reg_code, full_name: r.full_name, balance_due: r.balance_due }} onClose={() => setModal(null)} onDone={() => { setModal(null); load(); }} />}
      {verify && <VerifyModal payment={verify} onClose={() => setVerify(null)} onDone={() => { setVerify(null); load(); }} />}
      {refund && <RefundModal payment={refund} onClose={() => setRefund(null)} onDone={() => { setRefund(null); load(); }} />}
    </div>
  );
}

function EditModal({ r, categories, onClose, onSaved }: { r: any; categories: { id: string; name: string }[]; onClose: () => void; onSaved: () => void }) {
  const t = useToast();
  const [f, setF] = useState({ title: r.title ?? 'Dr.', full_name: r.full_name, email: r.email, mobile: r.mobile, whatsapp: r.whatsapp ?? '', city: r.city ?? '', state: r.state ?? '', institution: r.institution ?? '', department: r.department ?? '', designation: r.designation ?? '', medical_reg_no: r.medical_reg_no ?? '', category_id: r.category_id, include_conference: r.include_conference, admin_notes: r.admin_notes ?? ''});
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); try { await api(`/api/admin/registrations/${r.id}`, { method: 'PATCH', json: f }); t.ok('Registration updated'); onSaved(); } catch (e: any) { t.err(e.message); } finally { setBusy(false); } };
  const inp = (k: keyof typeof f) => <input className="input input-sm" value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />;
  return (
    <Modal open onClose={onClose} title="Edit registration" size="lg" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save changes</button></>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title"><select className="input input-sm" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })}>{['Dr.', 'Mr.', 'Ms.', 'Prof.'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Full name" className="sm:col-span-2">{inp('full_name')}</Field>
        <Field label="Email">{inp('email')}</Field><Field label="Mobile">{inp('mobile')}</Field><Field label="WhatsApp">{inp('whatsapp')}</Field>
        <Field label="City">{inp('city')}</Field>
        <Field label="State"><select className="input input-sm" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Medical reg. no.">{inp('medical_reg_no')}</Field>
        <Field label="Institution" className="sm:col-span-3">{inp('institution')}</Field>
        <Field label="Department">{inp('department')}</Field><Field label="Designation">{inp('designation')}</Field>
        <Field label="Category" hint="Changing category re-prices the conference fee"><select className="input input-sm" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" className="h-4 w-4 rounded" checked={f.include_conference} onChange={(e) => setF({ ...f, include_conference: e.target.checked })} />Include conference registration</label>
        <Field label="Admin notes (internal)" className="sm:col-span-3"><textarea className="input min-h-[70px]" value={f.admin_notes} onChange={(e) => setF({ ...f, admin_notes: e.target.value })} /></Field>
      </div>
      <p className="mt-4 text-xs text-slate-500">All changes are recorded in the registration history and audit log.</p>
    </Modal>
  );
}

function WorkshopsModal({ r, workshops, onClose, onSaved }: { r: any; workshops: any[]; onClose: () => void; onSaved: () => void }) {
  const t = useToast();
  const [sel, setSel] = useState<string[]>(r.workshops.filter((w: any) => w.status !== 'cancelled').map((w: any) => w.workshop_id));
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); try { await api(`/api/admin/registrations/${r.id}`, { method: 'PATCH', json: { workshop_ids: sel } }); t.ok('Workshops updated and fees recalculated'); onSaved(); } catch (e: any) { t.err(e.message); } finally { setBusy(false); } };
  return (
    <Modal open onClose={onClose} title="Change workshops" size="lg" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save & recalculate</button></>}>
      <p className="mb-3 text-sm text-slate-500">Seats are allocated in a locked transaction. If a workshop is full the delegate is placed on its waiting list. Overlapping timings are rejected.</p>
      <div className="grid max-h-[55vh] gap-2 overflow-y-auto sm:grid-cols-2">
        {workshops.map((w) => { const on = sel.includes(w.id); const left = w.capacity - w.booked; return (
          <label key={w.id} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm', on ? 'border-[#02B7FD]/60 bg-[#02B7FD]/10': 'border-white/15 bg-white/[0.02]')}>
            <input type="checkbox" className="mt-0.5 h-4 w-4 rounded" checked={on} onChange={(e) => setSel(e.target.checked ? [...sel, w.id] : sel.filter((x) => x !== w.id))} />
            <span className="flex-1"><span className="block font-medium">{w.title}</span><span className="text-xs text-slate-500">{fmtDate(w.starts_at)} · {fmtTime(w.starts_at)}–{fmtTime(w.ends_at)} · {formatINR(w.fee)} · <span className={left <= 0 ? 'text-rose-600': ''}>{left} left</span></span></span>
          </label>); })}
      </div>
    </Modal>
  );
}
