'use client';
import { useEffect, useState } from 'react';
import { Banknote, CalendarCheck, CheckCircle2, Clock, FlaskConical, Hourglass, Landmark, Receipt, ScanLine, Users, XCircle, Armchair, Wallet } from 'lucide-react';
import { Kpi } from '@/components/ui';
import { formatINR, formatNumber } from '@/lib/format';
import { api, DateRange, Spinner } from './kit';
import { ChartCard, TrendLine, RevenueArea, HBar, WorkshopBars, StatusDonut, IncomeExpense } from './Charts';

export function Dashboard({ categories, workshops, showFinance }: { categories: { id: string; name: string }[]; workshops: { id: string; title: string }[]; showFinance: boolean }) {
  const [f, setF] = useState({ from: '', to: '', category_id: '', workshop_id: ''});
  const [d, setD] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as any).toString();
    api(`/api/admin/dashboard?${qs}`).then((x) => { setD(x); setErr(null); }).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  }, [f]);
  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Dashboard overview</h1><p className="mt-1 text-sm text-slate-500">Live figures from the registration and finance database.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRange from={f.from} to={f.to} onChange={(from, to) => setF({ ...f, from, to })} />
          <select aria-label="Category filter" className="input input-sm w-auto" value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Workshop filter" className="input input-sm w-44" value={f.workshop_id} onChange={(e) => setF({ ...f, workshop_id: e.target.value })}><option value="">All workshops</option>{workshops.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}</select>
          {loading && <Spinner className="text-royal"/>}
        </div>
      </div>
      {err && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            <Kpi label="Total registrations" value={formatNumber(d.counts.total)} icon={<Users className="h-4 w-4"/>} />
            <Kpi label="Today" value={formatNumber(d.counts.today)} tone="cyan" icon={<CalendarCheck className="h-4 w-4"/>} />
            <Kpi label="Confirmed" value={formatNumber(d.counts.confirmed)} tone="green" icon={<CheckCircle2 className="h-4 w-4"/>} />
            <Kpi label="Pending" value={formatNumber(d.counts.pending)} tone="gold" icon={<Clock className="h-4 w-4"/>} />
            <Kpi label="Cancelled" value={formatNumber(d.counts.cancelled)} tone="red" icon={<XCircle className="h-4 w-4"/>} />
            <Kpi label="Checked in" value={formatNumber(d.checkins)} tone="navy" icon={<ScanLine className="h-4 w-4"/>} />
            <Kpi label="Workshop bookings" value={formatNumber(d.seats.bookings)} hint={`${d.seats.waitlisted} on waiting lists`} icon={<FlaskConical className="h-4 w-4"/>} />
            <Kpi label="Seats available" value={formatNumber(d.seats.available)} tone="cyan" icon={<Armchair className="h-4 w-4"/>} />
            {showFinance && <>
              <Kpi label="Fees collected" value={formatINR(d.fin.verifiedCollections - d.fin.refunds)} hint="Verified, net of refunds" tone="green" icon={<Banknote className="h-4 w-4"/>} />
              <Kpi label="Outstanding" value={formatINR(d.fin.outstanding)} hint={`${d.fin.outstandingCount} delegates`} tone="gold" icon={<Hourglass className="h-4 w-4"/>} />
              <Kpi label="Approved expenses" value={formatINR(d.fin.approvedExpenses)} tone="red" icon={<Receipt className="h-4 w-4"/>} />
              <Kpi label="Net balance" value={formatINR(d.fin.availableBalance)} hint="Collected − refunds − charges − paid" tone="navy" icon={<Landmark className="h-4 w-4"/>} />
            </>}
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <ChartCard title="Daily registration trend" subtitle="New registrations per day (IST)"empty={!d.dailyRegs.length}>
              <TrendLine data={d.dailyRegs} keys={[{ key: 'registrations', name: 'Registrations'}, { key: 'confirmed', name: 'Confirmed'}]} />
            </ChartCard>
            {showFinance && <ChartCard title="Daily revenue trend" subtitle="Verified payments by payment date"empty={!d.dailyRevenue.length}><RevenueArea data={d.dailyRevenue} /></ChartCard>}
            <ChartCard title="Registrations by delegate category"empty={!d.byCategory.length}><HBar data={d.byCategory} /></ChartCard>
            <ChartCard title="Payment status distribution"empty={!d.paymentStatus.length}><StatusDonut data={d.paymentStatus} /></ChartCard>
            <ChartCard title="Workshop-wise registrations" subtitle="Top 25 sessions by bookings"empty={!d.byWorkshop.some((x: any) => x.booked || x.waitlisted)}><WorkshopBars data={d.byWorkshop.filter((x: any) => x.booked || x.waitlisted).slice(0, 10)} /></ChartCard>
            <ChartCard title="Institution-wise registrations" subtitle="Top 10 institutions"empty={!d.byInstitution.length}><HBar data={d.byInstitution} /></ChartCard>
            {showFinance && <ChartCard title="Income versus expenditure" subtitle="Verified collections + other income vs approved expenses"empty={!d.incomeVsExp.length}><IncomeExpense data={d.incomeVsExp} /></ChartCard>}
          </div>
        </>
      )}
      {!d && loading && <div className="grid h-64 place-items-center"><Spinner className="h-6 w-6 text-royal"/></div>}
      <p className="mt-6 flex items-center gap-2 text-xs text-slate-400"><Wallet className="h-3.5 w-3.5"/>Every chart is backed by downloadable data in Reports & Excel Export.</p>
    </div>
  );
}
