import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, Clock, MapPin, UserRound, Users, Wallet } from 'lucide-react';
import { db } from '@/lib/db';
import { getActiveEvent } from '@/lib/event';
import { publicWorkshops } from '@/lib/public-data';
import { formatINR, fmtDate, fmtTime } from '@/lib/format';
import { WorkshopCover } from '@/components/public/WorkshopCover';
import { Badge } from '@/components/ui';
import { WORKSHOP_STATUS_LABEL } from '@/lib/workshop-shared';
import { PersonCard } from '@/components/public/PersonCard';

export default async function WorkshopDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = await getActiveEvent();
  const all = await publicWorkshops(ev);
  const w = all.find((x) => x.slug === slug);
  if (!w) notFound();
  const full = await db.one<any>('select description, coordinator_names from workshops where id = $1', [w.id]);
  const fac = await db.query<any>(`select f.* from workshop_faculty wf join faculty f on f.id = wf.faculty_id where wf.workshop_id = $1 and f.is_published order by f.sort_order`, [w.id]);
  const siblings = all.filter((x) => x.title === w.title && x.id !== w.id);
  const canBook = w.status === 'open'|| w.status === 'few'|| (w.status === 'sold_out'&& w.waitlist);
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#060414] pt-[64px]">
        <div className="relative">
          <WorkshopCover title={w.title} speciality={w.speciality} image={w.image_url} tier={w.tier} className="h-60 sm:h-80"/>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,4,20,.35)_0%,rgba(6,4,20,.55)_45%,rgba(6,4,20,.98)_100%)]" aria-hidden />
          <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-75" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="wsd-wave" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9946FD" stopOpacity="0"/>
                <stop offset="45%" stopColor="#FC2C9C" stopOpacity="0.8"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.9"/>
              </linearGradient>
            </defs>
            <path d="M0 95 C320 25, 680 115, 1120 45 C1280 20, 1380 18, 1440 10" fill="none" stroke="url(#wsd-wave)" strokeWidth="2"/>
          </svg>
        </div>
        <div className="container-x relative -mt-28 pb-8 sm:-mt-32 sm:pb-10">
          <Link href="/workshops" className="glow-hover mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A0620]/80 px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.08em] text-[#CEF0FF] backdrop-blur-md hover:text-white"><ArrowLeft className="h-3.5 w-3.5 text-[#00F0FF]"/>All workshops</Link>
          <div className="eyebrow block">{w.speciality}</div>
          <h1 className="mt-2 max-w-4xl font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"><span className="gradient-text-soft">{w.title}</span></h1>
        </div>
      </section>
      <section className="py-12 sm:py-14">
        <div className="container-x grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="neon-panel rounded-[24px] p-6 sm:p-8">
              <div className="eyebrow mb-3">Workshop overview</div>
              <div className="prose-body whitespace-pre-line text-[15px] leading-relaxed text-[#A6DCF7]">{full?.description ?? w.summary}</div>
            </div>
            {fac.length > 0 && (
              <>
                <h2 className="mb-4 mt-10 font-display text-xl font-bold text-white">Faculty</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {fac.map((f) => <PersonCard key={f.id} name={f.name} title={f.title} designation={f.designation} department={f.department} institution={f.institution} bio={f.bio} photo={f.photo_url} />)}
                </div>
              </>
            )}
            {siblings.length > 0 && (
              <div className="mt-10">
                <h2 className="mb-3 font-display text-lg font-bold text-white">Other sessions of this workshop</h2>
                <div className="grid gap-3">
                  {siblings.map((s) => (
                    <Link key={s.id} href={`/workshops/${s.slug}`} className="card card-hover group flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#B537FF]/45 bg-[linear-gradient(165deg,rgba(18,12,48,.9),rgba(9,7,26,.96))] p-4 text-sm">
                      <span className="font-medium text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{fmtDate(s.starts_at, { weekday: 'short', day: '2-digit', month: 'short'})}, {fmtTime(s.starts_at)} – {fmtTime(s.ends_at)}</span>
                      <Badge tone={s.status === 'sold_out'? 'red': s.status === 'closed'? 'slate': 'green'}>{WORKSHOP_STATUS_LABEL[s.status]}</Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <aside className="lg:col-span-4">
            <div className="neon-panel sticky top-24 rounded-[24px] p-6">
              <Badge tone={w.status === 'sold_out'? 'red': w.status === 'few'? 'amber': w.status === 'closed'? 'slate': 'green'}>{WORKSHOP_STATUS_LABEL[w.status]}</Badge>
              <div className="mt-4 font-display text-3xl font-bold tabular-nums text-white">{formatINR(w.fee)}</div>
              <div className="text-xs text-slate-500">per delegate{ev.conference_mandatory_for_workshops ? ' · conference registration required': ''}</div>
              <dl className="mt-6 grid gap-3.5 text-sm">
                {[
                  [CalendarDays, 'Date', fmtDate(w.starts_at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}), 'border-[#02B7FD]/55 bg-[#02B7FD]/10 text-[#7CE5FF]'],
                  [Clock, 'Time', `${fmtTime(w.starts_at)} – ${fmtTime(w.ends_at)}`, 'border-[#B537FF]/55 bg-[#B537FF]/10 text-[#DFB5FF]'],
                  [MapPin, 'Venue', w.venue ?? '—', 'border-[#FC2C9C]/55 bg-[#FC2C9C]/10 text-[#FF9BD1]'],
                  [UserRound, 'Faculty', w.faculty_names ?? 'To be announced', 'border-[#FB9513]/55 bg-[#FB9513]/10 text-[#FDBA45]'],
                  [Users, 'Seats', `${w.available} available of ${w.capacity}`, 'border-[#00E5A0]/55 bg-[#00E5A0]/10 text-[#6EF7CC]'],
                  [Wallet, 'Type', `${w.tier === 'major'? 'Major': 'Minor'} workshop`, 'border-[#FFE600]/55 bg-[#FFE600]/10 text-[#FFF073]'],
                ].map(([I, l, v, ic]: any) => (
                  <div key={l} className="flex items-start gap-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${ic}`}><I className="h-4 w-4"/></span>
                    <div><dt className="font-display text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFE600]">{l}</dt><dd className="font-medium text-white">{v}</dd></div>
                  </div>
                ))}
              </dl>
              {canBook ? (
                <Link href={`/register?w=${w.id}`} className={`${w.status === 'sold_out'? 'btn-dark': 'btn-primary'} mt-6 w-full`}>
                  {w.status === 'sold_out'? 'Join the waiting list': 'Register for this workshop'}
                </Link>
              ) : (
                <div className="mt-6 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-center text-sm font-medium text-slate-400">
                  {w.status === 'sold_out'? 'Sold out': 'Registration closed'}
                </div>
              )}
              {full?.coordinator_names && <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-500">Coordinators: {full.coordinator_names}</p>}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
