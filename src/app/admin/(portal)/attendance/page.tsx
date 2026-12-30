import Link from 'next/link';
import { QrCode } from 'lucide-react';
import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { stats } from '@/lib/checkin';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { fmtDate, fmtDateTime, fmtTime } from '@/lib/format';
import { Kpi, Badge } from '@/components/ui';
import { XlsxButton } from '@/components/admin/FinanceFilters';
import { Suspense } from 'react';
export const dynamic = 'force-dynamic';
export default async function Attendance() {
  const u = await requirePage('attendance.view');
  const s = await stats(u);
  const ev = await getActiveEvent();
  const recent = await db.query<any>(`select a.checked_in_at, a.method, coalesce(w.title,'Conference') as session, r.reg_code, r.full_name, x.name as staff from attendance a join registrations r on r.id = a.registration_id left join workshops w on w.id = a.workshop_id left join admin_users x on x.id = a.checked_in_by where r.event_id = $1 order by a.checked_in_at desc limit 25`, [ev.id]);
  const wsIn = s.workshops.reduce((a, w) => a + w.checked_in, 0), wsExp = s.workshops.reduce((a, w) => a + w.expected, 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Attendance</h1><p className="mt-1 text-sm text-slate-500">Real-time check-in counts from QR scans and manual check-ins.</p></div>
        <div className="flex gap-2">{can(u.role, 'reports.participants') && <Suspense><XlsxButton report="attendance_report"label="Attendance Excel"/></Suspense>}{can(u.role, 'checkin.perform') && <Link href="/checkin" className="btn-primary"><QrCode className="h-4 w-4"/>Open check-in portal</Link>}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {s.conference && <><Kpi label="Conference checked in" value={s.conference.checked_in} hint={`of ${s.conference.expected} confirmed`} tone="green"/><Kpi label="Conference yet to arrive" value={Math.max(0, s.conference.expected - s.conference.checked_in)} tone="gold"/></>}
        <Kpi label="Workshop check-ins" value={wsIn} hint={`of ${wsExp} confirmed bookings`} tone="royal"/><Kpi label="Workshop attendance rate" value={`${wsExp ? Math.round((wsIn / wsExp) * 100) : 0}%`} tone="cyan"/>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card overflow-hidden xl:col-span-2"><div className="border-b border-slate-100 px-5 py-3 font-semibold">Workshop-wise attendance</div>
          <div className="max-h-[520px] overflow-auto"><table className="table-x"><thead><tr><th>Workshop</th><th>When</th><th className="text-right">Present</th><th className="text-right">Expected</th><th className="w-36">Rate</th><th /></tr></thead><tbody>
            {s.workshops.map((w) => { const pct = w.expected ? Math.round((w.checked_in / w.expected) * 100) : 0; return <tr key={w.id}><td>{w.title}<div className="text-xs text-slate-400">{w.venue}</div></td><td className="whitespace-nowrap text-xs">{fmtDate(w.starts_at)} {fmtTime(w.starts_at)}</td><td className="text-right tabular-nums">{w.checked_in}</td><td className="text-right tabular-nums">{w.expected}</td><td><div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, pct)}%`}} /></div><div className="text-right text-[11px] text-slate-500">{pct}%</div></td><td><Link className="btn-ghost btn-sm" href={`/admin/workshops/${w.id}`}>List</Link></td></tr>; })}
          </tbody></table></div></section>
        <section className="card overflow-hidden"><div className="border-b border-slate-100 px-5 py-3 font-semibold">Latest check-ins</div>
          <ul className="max-h-[520px] divide-y divide-slate-100 overflow-auto">{recent.map((r, i) => <li key={i} className="px-5 py-3 text-sm"><div className="flex justify-between gap-2"><span className="font-medium">{r.full_name}</span><Badge tone={r.method === 'qr'? 'blue': 'slate'}>{r.method}</Badge></div><div className="text-xs text-slate-500">{r.reg_code} · {r.session} · {fmtDateTime(r.checked_in_at)}{r.staff ? `· ${r.staff}`: ''}</div></li>)}
            {!recent.length && <li className="px-5 py-8 text-center text-sm text-slate-400">No check-ins yet</li>}</ul></section>
      </div>
      <p className="text-xs text-slate-400">Certificate eligibility: delegates with at least {ev.certificate_min_attendance} recorded attendance(s) — configurable in Settings. Workshop certificates require attendance at that workshop.</p>
    </div>
  );
}
