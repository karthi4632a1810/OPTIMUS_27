import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock, MapPin, Users, UserRound } from 'lucide-react';
import { WorkshopCover } from './WorkshopCover';
import { formatINR, fmtDay, fmtTime } from '@/lib/format';
import { WORKSHOP_STATUS_LABEL, WorkshopStatus } from '@/lib/workshop-shared';

const STATUS_STYLE: Record<WorkshopStatus, { box: string; dot: string }> = {
  open: { box: 'border-[#00E5A0]/55 bg-[#00E5A0]/10 text-[#6EF7CC]', dot: 'bg-[#00F5A0]' },
  few: { box: 'border-[#FFE600]/55 bg-[#FFE600]/10 text-[#FFF073]', dot: 'bg-[#FFE600]' },
  sold_out: { box: 'border-[#FC2C9C]/55 bg-[#FC2C9C]/10 text-[#FF9BD1]', dot: 'bg-[#FC2C9C]' },
  closed: { box: 'border-white/15 bg-white/[0.05] text-slate-400', dot: 'bg-slate-400' },
};

const CARD_RIMS = [
  'border-[#B537FF]/55 bg-[linear-gradient(170deg,rgba(22,12,50,.92),rgba(10,7,28,.96))]',
  'border-[#FC2C9C]/55 bg-[linear-gradient(170deg,rgba(32,10,46,.92),rgba(10,7,28,.96))]',
  'border-[#02B7FD]/55 bg-[linear-gradient(170deg,rgba(10,20,52,.92),rgba(8,7,26,.96))]',
];

export interface PublicWorkshop {
  id: string; slug: string; title: string; speciality: string | null; tier: string; summary: string | null; image_url: string | null; faculty_names: string | null;
  starts_at: string; ends_at: string; venue: string | null; fee: number; capacity: number; available: number; status: WorkshopStatus; waitlist: boolean;
}

export function WorkshopCard({ w }: { w: PublicWorkshop }) {
  const pct = w.capacity ? Math.round(((w.capacity - w.available) / w.capacity) * 100) : 100;
  const st = STATUS_STYLE[w.status];
  const rim = CARD_RIMS[(w.title.length + (w.speciality?.length ?? 0)) % CARD_RIMS.length];
  return (
    <article className={`card card-hover group flex h-full flex-col overflow-hidden rounded-[22px] border ${rim}`}>
      <WorkshopCover title={w.title} speciality={w.speciality} image={w.image_url} tier={w.tier} className="h-44 sm:h-48"/>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="truncate font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#45DCFF] sm:text-[11px]">{w.speciality}</span>
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.box}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`}/>
            {WORKSHOP_STATUS_LABEL[w.status]}
          </span>
        </div>
        <h3 className="font-display text-base font-bold leading-snug tracking-[0.01em] text-white transition-colors duration-300 group-hover:text-[#FF85DC] sm:text-[17px]">{w.title}</h3>
        {w.summary && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-500">{w.summary}</p>}
        <dl className="mt-4 grid gap-2 text-[12.5px] text-slate-500">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#C084FC]"/><dt className="sr-only">Date</dt><dd>{fmtDay(w.starts_at)}</dd></span>
            <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden/>
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 shrink-0 text-[#C084FC]"/><dt className="sr-only">Time</dt><dd>{fmtTime(w.starts_at)} – {fmtTime(w.ends_at)}</dd></span>
          </div>
          {w.venue && <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-[#C084FC]"/><dt className="sr-only">Venue</dt><dd className="truncate">{w.venue}</dd></div>}
          {w.faculty_names && <div className="flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 shrink-0 text-[#C084FC]"/><dt className="sr-only">Faculty</dt><dd className="truncate">{w.faculty_names}</dd></div>}
        </dl>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
            <span className="flex items-center gap-1.5 text-slate-500"><Users className="h-3.5 w-3.5 text-[#7CBCE0]"/>{w.available} of {w.capacity} seats available</span>
            <span className="font-semibold text-white/80">{pct}% booked</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className={`h-full rounded-full ${pct >= 90 ? 'bg-[linear-gradient(90deg,#FD6535,#FC2C9C)]': pct >= 70 ? 'bg-[linear-gradient(90deg,#FFE600,#FD6535)]': 'bg-[linear-gradient(90deg,#FC2C9C,#9946FD,#02B7FD)]'}`} style={{ width: `${Math.max(pct, 2)}%`}}/>
          </div>
        </div>
        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-4">
            <div>
              <div className="font-display text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-400">Fee</div>
              <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-white">{formatINR(w.fee)}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/workshops/${w.slug}`} className="btn-outline btn-sm px-3.5 py-2 text-[10.5px]">View details</Link>
              {w.status === 'open'|| w.status === 'few'? (
                <Link href={`/register?w=${w.id}`} className="btn-primary btn-sm px-4 py-2 text-[10.5px]">Register <ArrowRight className="h-3 w-3"/></Link>
              ) : w.status === 'sold_out'&& w.waitlist ? (
                <Link href={`/register?w=${w.id}`} className="btn-dark btn-sm px-3.5 py-2 text-[10.5px]">Join waitlist</Link>
              ) : (
                <span className="btn-sm btn cursor-not-allowed border border-white/10 bg-white/[0.04] px-3.5 py-2 text-[10.5px] text-slate-400">{w.status === 'sold_out'? 'Sold out': 'Closed'}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
