'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Download, Plus, Search, ShieldCheck, Undo2 } from 'lucide-react';
import { formatINR, fmtDateTime, PAYMENT_MODE_LABEL, LEDGER_STATUS_LABEL } from '@/lib/format';
import { Kpi, LedgerBadge, Empty } from '@/components/ui';
import { api, download, DateRange, Pagination, Spinner, useToast } from './kit';
import { VerifyModal, RefundModal, RecordPaymentModal } from './PaymentModals';

export function PaymentsLedger({ perms }: { perms: { verify: boolean; record: boolean; refund: boolean; export: boolean } }) {
  const t = useToast();
  const [f, setF] = useState({ q: '', status: '', mode: '', from: '', to: ''});
  const [qq, setQq] = useState('');
  const [page, setPage] = useState(1);
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [verify, setVerify] = useState<any>(null);
  const [refund, setRefund] = useState<any>(null);
  const [record, setRecord] = useState(false);
  useEffect(() => { const h = setTimeout(() => { setF((x) => ({ ...x, q: qq })); setPage(1); }, 300); return () => clearTimeout(h); }, [qq]);
  const load = useCallback(() => {
    setLoading(true);
    api(`/api/admin/payments?${new URLSearchParams({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), page: String(page) })}`).then(setD).catch((e) => t.err(e.message)).finally(() => setLoading(false));
  }, [f, page, t]);
  useEffect(() => { load(); }, [load]);
  const s = d?.summary;
  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Payments</h1><p className="mt-1 text-sm text-slate-500">Append-only payment ledger. Manual payments stay pending until verified by an authorised finance administrator.</p></div>
        <div className="flex gap-2">
          {perms.export && <button className="btn-outline" onClick={() => download(`/api/admin/reports/payment_transactions?${new URLSearchParams(Object.fromEntries(Object.entries({ from: f.from, to: f.to, q: f.q }).filter(([, v]) => v)))}`).catch((e) => t.err(e.message))}><Download className="h-4 w-4"/>Export ledger</button>}
          {perms.record && <button className="btn-primary" onClick={() => setRecord(true)}><Plus className="h-4 w-4"/>Record payment</button>}
        </div>
      </div>
      {s && <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Awaiting verification" value={s.awaiting} hint={formatINR(s.awaiting_amount)} tone="royal"/>
        <Kpi label="Verified receipts" value={formatINR(s.verified_amount)} tone="green"/>
        <Kpi label="Failed attempts" value={s.failed} tone="red"/>
        <Kpi label="Ledger entries" value={d.total} tone="navy"/>
      </div>}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/10 p-4 xl:flex-row xl:items-center">
          <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/><input className="input input-sm pl-9" placeholder="Transaction ID, registration ID, name, UTR…" value={qq} onChange={(e) => setQq(e.target.value)} /></div>
          <select aria-label="Status" className="input input-sm w-auto" value={f.status} onChange={(e) => { setF({ ...f, status: e.target.value }); setPage(1); }}><option value="">All statuses</option>{Object.entries(LEDGER_STATUS_LABEL).filter(([k]) => k !== 'created').map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select aria-label="Mode" className="input input-sm w-auto" value={f.mode} onChange={(e) => { setF({ ...f, mode: e.target.value }); setPage(1); }}><option value="">All modes</option>{Object.entries(PAYMENT_MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <DateRange from={f.from} to={f.to} onChange={(a, b) => { setF({ ...f, from: a, to: b }); setPage(1); }} />
        </div>
        <div className="relative max-h-[65vh] overflow-auto">
          {loading && <div className="absolute inset-0 z-20 grid place-items-center bg-[#060414]/60 backdrop-blur-[2px]"><Spinner className="h-5 w-5 text-[#00F0FF]"/></div>}
          <table className="table-x min-w-[1250px]">
            <thead><tr><th>Transaction ID</th><th>Registration</th><th>Payment date</th><th>Mode</th><th>Reference</th><th className="text-right">Total payable</th><th className="text-right">Amount</th><th className="text-right">Balance</th><th>Proof</th><th>Status</th><th>Verified by</th><th>Remarks</th><th /></tr></thead>
            <tbody>{(d?.rows ?? []).map((p: any) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.txn_code}</td>
                <td><Link href={`/admin/registrations/${p.registration_id}`} className="font-mono text-xs font-semibold text-royal">{p.reg_code}</Link><div className="text-xs">{p.full_name}</div></td>
                <td className="whitespace-nowrap text-xs">{fmtDateTime(p.paid_at ?? p.created_at)}</td>
                <td className="whitespace-nowrap">{PAYMENT_MODE_LABEL[p.mode]}</td>
                <td className="max-w-[150px] truncate font-mono text-xs" title={p.gateway_payment_id ?? p.reference}>{p.gateway_payment_id ?? p.reference ?? '—'}</td>
                <td className="text-right tabular-nums">{formatINR(p.total_payable)}</td>
                <td className="text-right font-semibold tabular-nums">{formatINR(p.amount)}{Number(p.refunded) > 0 && <div className="text-[11px] font-normal text-violet-600">– {formatINR(p.refunded)} refunded</div>}</td>
                <td className="text-right tabular-nums">{formatINR(p.balance_due)}</td>
                <td>{p.screenshot_url ? <a className="text-xs font-medium text-royal underline" href={`/api/admin/files?key=${encodeURIComponent(p.screenshot_url)}`} target="_blank" rel="noreferrer">View</a> : '—'}</td>
                <td><LedgerBadge s={p.status} /></td>
                <td className="text-xs">{p.verified_by_name ?? (p.submitted_by === 'gateway'&& p.status === 'verified'? 'Razorpay (auto)': '—')}{p.verified_at && <div className="text-slate-400">{fmtDateTime(p.verified_at)}</div>}</td>
                <td className="max-w-[160px] text-xs text-slate-500">{p.remarks}</td>
                <td className="whitespace-nowrap">{perms.verify && p.status === 'awaiting_verification'&& <button className="btn-primary btn-sm" onClick={() => setVerify(p)}><ShieldCheck className="h-3.5 w-3.5"/>Verify</button>}
                  {perms.refund && p.status === 'verified'&& Number(p.amount) - Number(p.refunded) > 0 && <button className="btn-ghost btn-sm" onClick={() => setRefund(p)}><Undo2 className="h-3.5 w-3.5"/>Refund</button>}</td>
              </tr>))}</tbody>
          </table>
          {d && d.rows.length === 0 && <div className="p-6"><Empty title="No payments match"/></div>}
        </div>
        <Pagination page={page} pageSize={d?.pageSize ?? 25} total={d?.total ?? 0} onPage={setPage} />
      </div>
      {verify && <VerifyModal payment={verify} onClose={() => setVerify(null)} onDone={() => { setVerify(null); load(); }} />}
      {refund && <RefundModal payment={refund} onClose={() => setRefund(null)} onDone={() => { setRefund(null); load(); }} />}
      {record && <RecordPaymentModal onClose={() => setRecord(false)} onDone={() => { setRecord(false); load(); }} />}
    </div>
  );
}
