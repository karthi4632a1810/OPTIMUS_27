import { Suspense } from 'react';
import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { getActiveEvent } from '@/lib/event';
import { financeSummary } from '@/lib/finance';
import { financeTables } from '@/lib/finance-reports';
import { formatINR, fmtDate, fmtDateTime, PAYMENT_MODE_LABEL } from '@/lib/format';
import { Kpi, PayBadge, Badge } from '@/components/ui';
import { FinanceFilters, XlsxButton } from '@/components/admin/FinanceFilters';
import { CrudManager } from '@/components/admin/CrudManager';
import Link from 'next/link';

function Section({ title, report, children, note }: { title: string; report?: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3"><div><h2 className="font-semibold">{title}</h2>{note && <p className="text-xs text-slate-500">{note}</p>}</div>{report && <XlsxButton report={report} />}</div>
      <div className="max-h-[420px] overflow-auto">{children}</div>
    </section>
  );
}

export default async function Finance({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const u = await requirePage('finance.view');
  const sp = await searchParams;
  const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.from ?? '') ? sp.from! : null, to = /^\d{4}-\d{2}-\d{2}$/.test(sp.to ?? '') ? sp.to! : null;
  const ev = await getActiveEvent();
  const s = await financeSummary({ eventId: ev.id, from, to });
  const tb = await financeTables(ev.id, from, to);
  const exp = can(u.role, 'reports.finance');
  const totalMode = tb.byMode.reduce((a, b) => a + Number(b.total), 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Finance dashboard</h1><p className="mt-1 text-sm text-slate-500">Billed revenue, verified collections, refunds, gateway fees and expenditure are calculated separately — nothing is counted twice.</p></div>
        <div className="flex flex-wrap items-center gap-2"><Suspense><FinanceFilters /></Suspense>{exp && <Suspense><XlsxButton report="financial_summary"label="Event financial summary"primary /></Suspense>}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Registration revenue" value={formatINR(s.registrationRevenue)} hint="Billed · conference fees"/>
        <Kpi label="Workshop revenue" value={formatINR(s.workshopRevenue)} hint="Billed · workshop fees" tone="cyan"/>
        <Kpi label="Sponsorship revenue" value={formatINR(s.sponsorship)} hint="Received" tone="gold"/>
        <Kpi label="Other income" value={formatINR(s.otherIncome)} hint="Received" tone="gold"/>
        <Kpi label="Gross amount collected" value={formatINR(s.grossCollected)} hint="Verified payments + income" tone="green"/>
        <Kpi label="Discounts & waivers" value={formatINR(s.discounts + s.waivers)} hint={`${formatINR(s.waivers)} complimentary`} tone="slate"/>
        <Kpi label="Pending payments" value={formatINR(s.outstanding)} hint={`${s.outstandingCount} delegates`} tone="gold"/>
        <Kpi label="Total refunds" value={formatINR(s.refunds)} tone="red"/>
        <Kpi label="Gateway charges" value={formatINR(s.gatewayCharges)} hint="Fee + GST from Razorpay" tone="red"/>
        <Kpi label="Total expenses" value={formatINR(s.approvedExpenses)} hint={`${formatINR(s.expensesPendingApproval)} awaiting approval`} tone="red"/>
        <Kpi label="Net income" value={formatINR(s.netIncome)} hint="Collected − refunds − charges − expenses" tone="navy"/>
        <Kpi label="Available balance" value={formatINR(s.availableBalance)} hint="After expenses actually paid" tone="royal"/>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Daily collection report"report={exp ? 'daily_collections': undefined} note="Verified payments by payment date (IST)">
          <table className="table-x"><thead><tr><th>Date</th><th className="text-right">Txns</th><th className="text-right">Collected</th><th className="text-right">Gateway charges</th><th className="text-right">Net</th></tr></thead>
            <tbody>{tb.daily.map((d) => <tr key={d.day}><td>{fmtDate(d.day)}</td><td className="text-right">{d.n}</td><td className="text-right tabular-nums">{formatINR(d.total)}</td><td className="text-right tabular-nums">{formatINR(d.charges)}</td><td className="text-right font-semibold tabular-nums">{formatINR(Number(d.total) - Number(d.charges))}</td></tr>)}
              {!tb.daily.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No verified collections in this period</td></tr>}</tbody></table>
        </Section>
        <Section title="Payment-mode-wise collection"report={exp ? 'payment_transactions': undefined}>
          <table className="table-x"><thead><tr><th>Mode</th><th className="text-right">Txns</th><th className="text-right">Amount</th><th className="w-1/3">Share</th></tr></thead>
            <tbody>{tb.byMode.map((m) => { const pct = totalMode ? Math.round((Number(m.total) / totalMode) * 100) : 0; return <tr key={m.mode}><td>{PAYMENT_MODE_LABEL[m.mode]}</td><td className="text-right">{m.n}</td><td className="text-right tabular-nums">{formatINR(m.total)}</td><td><div className="flex items-center gap-2"><div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className="h-full rounded-full bg-royal" style={{ width: `${pct}%`}} /></div><span className="w-9 text-right text-xs">{pct}%</span></div></td></tr>; })}
              {!tb.byMode.length && <tr><td colSpan={4} className="py-6 text-center text-slate-400">No data</td></tr>}</tbody></table>
        </Section>
        <Section title="Category-wise revenue"note="Billed vs collected per delegate category">
          <table className="table-x"><thead><tr><th>Category</th><th className="text-right">Regs</th><th className="text-right">Billed</th><th className="text-right">Collected</th><th className="text-right">Outstanding</th></tr></thead>
            <tbody>{tb.byCategory.map((c) => <tr key={c.name}><td>{c.name}</td><td className="text-right">{c.n}</td><td className="text-right tabular-nums">{formatINR(c.billed)}</td><td className="text-right tabular-nums">{formatINR(c.collected)}</td><td className="text-right tabular-nums">{formatINR(c.outstanding)}</td></tr>)}</tbody></table>
        </Section>
        <Section title="Workshop-wise revenue"report={exp ? 'workshop_revenue': undefined} note="Billed workshop fees of active bookings">
          <table className="table-x"><thead><tr><th>Workshop</th><th>Date</th><th className="text-right">Booked</th><th className="text-right">Billed</th></tr></thead>
            <tbody>{tb.byWorkshop.map((w, i) => <tr key={i}><td>{w.title}</td><td className="whitespace-nowrap text-xs">{fmtDate(w.starts_at)}</td><td className="text-right">{w.booked}/{w.capacity}</td><td className="text-right tabular-nums">{formatINR(w.billed)}</td></tr>)}</tbody></table>
        </Section>
        <Section title="Pending payment report"report={exp ? 'pending_payments': undefined} note="Top 50 by balance; full list in Excel">
          <table className="table-x"><thead><tr><th>Registration</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-right">Pending</th><th>Status</th></tr></thead>
            <tbody>{tb.pending.map((p) => <tr key={p.id}><td><Link className="font-mono text-xs font-semibold text-royal" href={`/admin/registrations/${p.id}`}>{p.reg_code}</Link><div className="text-xs">{p.full_name} · {p.mobile}</div></td><td className="text-right tabular-nums">{formatINR(p.total_payable)}</td><td className="text-right tabular-nums">{formatINR(p.net_paid)}</td><td className="text-right font-semibold tabular-nums text-amber-700">{formatINR(p.balance_due)}</td><td><PayBadge s={p.payment_status} /></td></tr>)}
              {!tb.pending.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No pending payments 🎉</td></tr>}</tbody></table>
        </Section>
        <Section title="Refund report"report={exp ? 'refund_details': undefined}>
          <table className="table-x"><thead><tr><th>Refund</th><th>Registration</th><th>Date</th><th>Status</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{tb.refunds.map((r) => <tr key={r.refund_code}><td className="font-mono text-xs">{r.refund_code}</td><td className="text-xs">{r.reg_code} · {r.full_name}<div className="text-slate-400">{r.reason}</div></td><td className="text-xs">{fmtDateTime(r.created_at)}</td><td><Badge tone="violet">{r.status}</Badge></td><td className="text-right tabular-nums">{formatINR(r.amount)}</td></tr>)}
              {!tb.refunds.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No refunds</td></tr>}</tbody></table>
        </Section>
        <Section title="Budget versus actual expenses"report={exp ? 'budget_vs_actual': undefined}>
          <table className="table-x"><thead><tr><th>Category</th><th className="text-right">Budget</th><th className="text-right">Approved</th><th className="text-right">Variance</th><th className="w-28">Utilisation</th></tr></thead>
            <tbody>{tb.budget.map((b) => <tr key={b.id}><td>{b.name}</td><td className="text-right tabular-nums">{formatINR(b.budget_amount)}</td><td className="text-right tabular-nums">{formatINR(b.approved)}</td><td className={`text-right tabular-nums ${b.variance < 0 ? 'font-semibold text-rose-600': ''}`}>{formatINR(b.variance)}</td><td><div className="h-1.5 rounded-full bg-slate-100"><div className={`h-full rounded-full ${b.util > 100 ? 'bg-rose-500': b.util > 85 ? 'bg-amber-500': 'bg-emerald-500'}`} style={{ width: `${Math.min(100, b.util)}%`}} /></div><div className="text-right text-[11px] text-slate-500">{b.util}%</div></td></tr>)}</tbody></table>
        </Section>
        <Section title="Income and expense statement"report={exp ? 'financial_summary': undefined}>
          <table className="table-x"><tbody>
            {([['Verified registration collections', s.verifiedCollections], ['Sponsorship revenue', s.sponsorship], ['Other income', s.otherIncome], ['Gross amount collected', s.grossCollected, true], ['Less: refunds', -s.refunds], ['Less: gateway charges', -s.gatewayCharges], ['Less: approved expenses', -s.approvedExpenses], ['Net income', s.netIncome, true], ['Expenses actually paid', s.expensesPaid], ['Available balance', s.availableBalance, true], ['Receivable from delegates', s.outstanding]] as [string, number, boolean?][]).map(([k, v, b]) => (
              <tr key={k} className={b ? 'bg-slate-50 font-semibold': ''}><td>{k}</td><td className="text-right tabular-nums">{v < 0 ? `– ${formatINR(-v)}`: formatINR(v)}</td></tr>))}
          </tbody></table>
        </Section>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-bold">Sponsorship & other income</h2>
        <CrudManager entity="income"canEdit={can(u.role, 'income.manage')} title=""exportReport={exp ? 'sponsorship_income': undefined} />
      </div>
    </div>
  );
}
