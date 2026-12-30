import { requirePage } from '@/lib/auth';
import { can, ROLE_PERMISSIONS } from '@/lib/rbac';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { budgetRows } from '@/lib/excel';
import { formatINR } from '@/lib/format';
import { Kpi } from '@/components/ui';
import { CrudManager } from '@/components/admin/CrudManager';
export default async function Expenses() {
  const u = await requirePage('expenses.view');
  const ev = await getActiveEvent();
  const budget = await budgetRows(ev.id);
  const vendors = await db.query<any>(
    `select vendor_name, count(*)::int as n, sum(amount) filter (where approval_status='approved') as approved, sum(amount_paid) filter (where approval_status='approved') as paid,
            sum(amount) filter (where approval_status='pending') as pending from expenses where event_id = $1 and approval_status <> 'rejected'group by 1 order by approved desc nulls last`, [ev.id]);
  const T = budget.reduce((a, b) => ({ budget: a.budget + Number(b.budget_amount), approved: a.approved + Number(b.approved), paid: a.paid + Number(b.paid), pending: a.pending + Number(b.pending) }), { budget: 0, approved: 0, paid: 0, pending: 0 });
  const edit = can(u.role, 'expenses.manage');
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold tracking-tight">Expense management</h1><p className="mt-1 text-sm text-slate-500">Expenses need approval before they count towards totals. Financial records are never deleted — reject instead.</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Total budget" value={formatINR(T.budget)} tone="navy"/><Kpi label="Approved spend" value={formatINR(T.approved)} hint={`${T.budget ? Math.round((T.approved / T.budget) * 100) : 0}% of budget`} tone="red"/>
        <Kpi label="Paid to vendors" value={formatINR(T.paid)} tone="green"/><Kpi label="Payable (approved, unpaid)" value={formatINR(T.approved - T.paid)} tone="gold"/><Kpi label="Awaiting approval" value={formatINR(T.pending)} tone="slate"/>
      </div>
      <CrudManager entity="expenses"canEdit={edit} perms={ROLE_PERMISSIONS[u.role]} title="Expense register"exportReport={can(u.role, 'reports.finance') ? 'expense_register': undefined} />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden"><div className="border-b border-slate-100 px-5 py-3 font-semibold">Vendor-wise report</div>
          <div className="max-h-96 overflow-auto"><table className="table-x"><thead><tr><th>Vendor</th><th className="text-right">Bills</th><th className="text-right">Approved</th><th className="text-right">Paid</th><th className="text-right">Payable</th><th className="text-right">Pending approval</th></tr></thead>
            <tbody>{vendors.map((v) => <tr key={v.vendor_name}><td>{v.vendor_name}</td><td className="text-right">{v.n}</td><td className="text-right tabular-nums">{formatINR(v.approved)}</td><td className="text-right tabular-nums">{formatINR(v.paid)}</td><td className="text-right tabular-nums">{formatINR(Number(v.approved ?? 0) - Number(v.paid ?? 0))}</td><td className="text-right tabular-nums">{formatINR(v.pending)}</td></tr>)}
              {!vendors.length && <tr><td colSpan={6} className="py-6 text-center text-slate-400">No expenses recorded</td></tr>}</tbody></table></div></section>
        <CrudManager entity="expense_categories"canEdit={edit} title="Categories & budget tracking"description="Configure categories and their budget allocation"exportReport={can(u.role, 'reports.finance') ? 'budget_vs_actual': undefined} />
      </div>
    </div>
  );
}
