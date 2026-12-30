'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Download, QrCode } from 'lucide-react';
import { formatINR, fmtDate, fmtTime, fmtDateTime } from '@/lib/format';
import { Badge, Kpi, PayBadge, Empty } from '@/components/ui';
import { api, download, Spinner, useToast } from './kit';
export function WorkshopParticipants({ id, back }: { id: string; back: boolean }) {
  const t = useToast();
  const [d, setD] = useState<any>(null);
  useEffect(() => { api(`/api/admin/workshops/${id}/participants`).then(setD).catch((e) => t.err(e.message)); }, [id, t]);
  if (!d) return <div className="grid h-40 place-items-center"><Spinner className="text-royal"/></div>;
  const w = d.workshop, booked = d.rows.filter((r: any) => r.status === 'booked'), present = booked.filter((r: any) => r.checked_in_at).length;
  return (
    <div>
      {back && <Link href="/admin/workshops" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-midnight"><ArrowLeft className="h-4 w-4"/>Workshops</Link>}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">{w.title}</h1><p className="mt-1 text-sm text-slate-500">{fmtDate(w.starts_at, { weekday: 'long', day: 'numeric', month: 'long'})} · {fmtTime(w.starts_at)}–{fmtTime(w.ends_at)} · {w.venue}</p></div>
        <div className="flex gap-2"><Link href={`/checkin?workshop=${w.id}`} className="btn-outline"><QrCode className="h-4 w-4"/>Check in delegates</Link><button className="btn-primary" onClick={() => download(`/api/admin/reports/workshop_participants?workshop_id=${w.id}`).catch((e) => t.err(e.message))}><Download className="h-4 w-4"/>Participant list (Excel)</button></div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5"><Kpi label="Capacity" value={w.capacity} tone="navy"/><Kpi label="Booked" value={w.booked} tone="green"/><Kpi label="Available" value={Math.max(0, w.capacity - w.booked)} tone="cyan"/><Kpi label="Waiting list" value={w.waitlisted} tone="gold"/><Kpi label="Present" value={`${present} / ${booked.length}`} /></div>
      {d.rows.length === 0 ? <Empty title="No participants yet"/> : (
        <div className="card overflow-auto"><table className="table-x"><thead><tr><th>#</th><th>Reg. ID</th><th>Name</th><th>Mobile</th><th>Institution</th><th>Category</th><th>Booking</th><th className="text-right">Fee</th><th>Payment</th><th>Attendance</th></tr></thead><tbody>
          {d.rows.map((r: any, i: number) => <tr key={r.id}><td className="text-slate-400">{i + 1}</td><td><Link className="font-mono text-xs font-semibold text-royal" href={`/admin/registrations/${r.id}`}>{r.reg_code}</Link></td><td>{r.title} {r.full_name}</td><td>{r.mobile}</td><td className="max-w-[200px] truncate">{r.institution}</td><td>{r.category}</td>
            <td>{r.status === 'booked'? <Badge tone="green">Booked</Badge> : <Badge tone="amber">Waitlist #{r.waitlist_position}</Badge>}</td><td className="text-right tabular-nums">{formatINR(r.fee)}</td><td><PayBadge s={r.payment_status} /></td><td>{r.checked_in_at ? <Badge tone="green">{fmtDateTime(r.checked_in_at)}</Badge> : '—'}</td></tr>)}
        </tbody></table></div>
      )}
    </div>
  );
}
