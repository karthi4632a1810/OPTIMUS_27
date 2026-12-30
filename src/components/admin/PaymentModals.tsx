'use client';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { formatINR, fmtDateTime, PAYMENT_MODE_LABEL } from '@/lib/format';
import { api, Field, Modal, Spinner, useToast, UploadButton } from './kit';

export function VerifyModal({ payment: p, onClose, onDone }: { payment: any; onClose: () => void; onDone: () => void }) {
  const t = useToast();
  const [remarks, setRemarks] = useState('');
  const [amount, setAmount] = useState(String(p.amount));
  const [busy, setBusy] = useState<string | null>(null);
  const isPdf = p.screenshot_url?.endsWith('.pdf');
  const go = async (decision: 'verify'| 'reject') => {
    setBusy(decision);
    try { await api(`/api/admin/payments/${p.id}/verify`, { method: 'POST', json: { decision, remarks, amount: decision === 'verify'? Number(amount) : undefined } }); t.ok(decision === 'verify'? 'Payment verified': 'Payment rejected'); onDone(); }
    catch (e: any) { t.err(e.message); } finally { setBusy(null); }
  };
  const proof = p.screenshot_url ? `/api/admin/files?key=${encodeURIComponent(p.screenshot_url)}`: null;
  return (
    <Modal open onClose={onClose} title={`Verify payment ${p.txn_code}`} size="lg" footer={<>
      <button className="btn-outline" onClick={onClose}>Close</button>
      <button className="btn-danger" onClick={() => go('reject')} disabled={!!busy || remarks.trim().length < 3} title="Enter remarks to reject">{busy === 'reject'&& <Spinner />}Reject</button>
      <button className="btn-primary" onClick={() => go('verify')} disabled={!!busy}>{busy === 'verify'&& <Spinner />}Mark verified</button>
    </>}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#0A071E]/80 p-2">
          {proof ? (isPdf ? <a className="btn-outline w-full" href={proof} target="_blank" rel="noreferrer">Open PDF proof</a> : <a href={proof} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={proof} alt="Payment screenshot" className="max-h-[420px] w-full rounded-lg object-contain"/></a>) : <div className="p-8 text-center text-sm text-slate-400">No screenshot</div>}
        </div>
        <div className="space-y-3 text-sm">
          <dl className="grid gap-2">
            {[['Registration', `${p.reg_code} · ${p.full_name}`], ['Mode', PAYMENT_MODE_LABEL[p.mode]], ['Reference / UTR', p.reference], ['Submitted', fmtDateTime(p.created_at)], ['Claimed amount', formatINR(p.amount)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-white/10 pb-2"><dt className="text-slate-400">{k}</dt><dd className="text-right font-medium text-white">{v}</dd></div>
            ))}
          </dl>
          <Field label="Amount actually received (₹)" hint="Adjust only if the bank statement shows a different amount."><input className="input input-sm" type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Remarks" hint="Required when rejecting (shown to the delegate)."><textarea className="input min-h-[70px]" value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
          <p className="rounded-lg border border-[#FFE600]/35 bg-[#FFE600]/10 p-2.5 text-xs text-[#FFF073]">Check the reference against the bank / UPI statement before verifying. Verification is logged with your name and cannot be silently changed.</p>
        </div>
      </div>
    </Modal>
  );
}

export function RefundModal({ payment: p, onClose, onDone }: { payment: any; onClose: () => void; onDone: () => void }) {
  const t = useToast();
  const max = Number(p.amount) - Number(p.refunded ?? 0);
  const [f, setF] = useState({ amount: String(max), reason: '', via_gateway: false });
  const [busy, setBusy] = useState(false);
  const save = async () => { setBusy(true); try { await api(`/api/admin/payments/${p.id}/refund`, { method: 'POST', json: { ...f, amount: Number(f.amount) } }); t.ok('Refund recorded'); onDone(); } catch (e: any) { t.err(e.message); } finally { setBusy(false); } };
  return (
    <Modal open onClose={onClose} title={`Refund against ${p.txn_code}`} size="sm" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-danger" onClick={save} disabled={busy || f.reason.trim().length < 3}>{busy && <Spinner />}Record refund</button></>}>
      <div className="grid gap-4">
        <p className="text-sm text-slate-600">Paid {formatINR(p.amount)} via {PAYMENT_MODE_LABEL[p.mode]}. Refundable: <b>{formatINR(max)}</b>.</p>
        <Field label="Refund amount (₹)" required><input className="input" type="number" min={1} max={max} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Reason" required><textarea className="input min-h-[70px]" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        {p.mode === 'gateway'&& <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 rounded" checked={f.via_gateway} onChange={(e) => setF({ ...f, via_gateway: e.target.checked })} /><span>Initiate the refund through Razorpay now<span className="block text-xs text-slate-500">Leave unticked if you already refunded from the Razorpay dashboard or outside the gateway.</span></span></label>}
        <p className="text-xs text-slate-500">Refunds are stored as separate ledger entries; the original payment is never overwritten.</p>
      </div>
    </Modal>
  );
}

export function RecordPaymentModal({ registration, onClose, onDone }: { registration?: { id: string; reg_code: string; full_name: string; balance_due: number }; onClose: () => void; onDone: () => void }) {
  const t = useToast();
  const [reg, setReg] = useState(registration ?? null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<any[]>([]);
  const [f, setF] = useState({ mode: 'cash', amount: registration ? String(registration.balance_due) : '', reference: '', paid_at: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata'}).format(new Date()), remarks: '', screenshot_key: ''as string | null });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (registration || q.trim().length < 3) { setFound([]); return; }
    const h = setTimeout(() => api(`/api/admin/registrations?q=${encodeURIComponent(q)}&page_size=8`).then((r) => setFound(r.rows)).catch(() => {}), 250);
    return () => clearTimeout(h);
  }, [q, registration]);
  const save = async () => {
    if (!reg) return;
    setBusy(true);
    try { await api('/api/admin/payments', { method: 'POST', json: { registration_id: reg.id, ...f, amount: Number(f.amount), screenshot_key: f.screenshot_key || ''} }); t.ok('Payment recorded as verified'); onDone(); }
    catch (e: any) { t.err(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Record a payment" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy || !reg || !(Number(f.amount) > 0)}>{busy && <Spinner />}Save payment</button></>}>
      {!reg ? (
        <div>
          <Field label="Find registration"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input autoFocus className="input input-sm pl-9" placeholder="Registration ID, name or mobile" value={q} onChange={(e) => setQ(e.target.value)} /></div></Field>
          <ul className="mt-3 divide-y divide-white/10 rounded-xl border border-white/15 bg-[#0A071E]/60">
            {found.map((r) => <li key={r.id}><button className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-white/5" onClick={() => { setReg(r); setF((x) => ({ ...x, amount: String(r.balance_due) })); }}><span><b className="font-mono text-xs text-[#00F0FF]">{r.reg_code}</b> · <span className="text-white">{r.full_name}</span><span className="block text-xs text-slate-400">{r.mobile}</span></span><span className="text-xs tabular-nums text-[#FFE600]">Due {formatINR(r.balance_due)}</span></button></li>)}
            {q.length >= 3 && !found.length && <li className="px-3 py-3 text-sm text-slate-400">No matches</li>}
          </ul>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#02B7FD]/35 bg-[#02B7FD]/10 p-3 text-sm text-white sm:col-span-2"><b className="font-mono text-[#00F0FF]">{reg.reg_code}</b> · {reg.full_name} — balance due <b>{formatINR(reg.balance_due)}</b>{!registration && <button className="ml-2 text-xs text-[#00F0FF] underline" onClick={() => setReg(null)}>change</button>}</div>
          <Field label="Mode" required><select className="input input-sm" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="upi">UPI</option><option value="qr">QR code</option></select></Field>
          <Field label="Amount received (₹)" required hint="Partial payments allowed"><input className="input input-sm" type="number" min={1} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="Reference / receipt no."><input className="input input-sm" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
          <Field label="Payment date"><input className="input input-sm" type="date" value={f.paid_at} onChange={(e) => setF({ ...f, paid_at: e.target.value })} /></Field>
          <Field label="Proof (optional)" className="sm:col-span-2"><UploadButton value={f.screenshot_key} onChange={(v) => setF({ ...f, screenshot_key: v })} visibility="private"kind="file"folder="payment-proofs"/></Field>
          <Field label="Remarks" className="sm:col-span-2"><input className="input input-sm" value={f.remarks} onChange={(e) => setF({ ...f, remarks: e.target.value })} /></Field>
        </div>
      )}
    </Modal>
  );
}
