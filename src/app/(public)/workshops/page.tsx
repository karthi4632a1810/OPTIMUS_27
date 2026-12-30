import { getActiveEvent } from '@/lib/event';
import { publicWorkshops } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { WorkshopBrowser } from '@/components/public/WorkshopBrowser';
import { GlassCard, NeonBadge } from '@/components/glass';
import { AnimatedCounter, ScrollReveal } from '@/components/motion';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Workshops'};

export default async function Workshops() {
  const ev = await getActiveEvent();
  const ws = await publicWorkshops(ev);
  const days = [...new Set(ws.map((w) => w.starts_at.slice(0, 10)))].sort();
  const majors = ws.filter((w) => w.tier === 'major').length;
  const free = ws.reduce((s, w) => s + w.available, 0);

  return (
    <>
      <PageHero eyebrow="Workshops" title="Hands-on workshops" intro={`${ws.length} sessions across ${new Set(ws.map((w) => w.speciality)).size} specialities. Seat counts are live from the registration database.`} />
      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-2 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:rounded-[28px] lg:grid-cols-4">
          {[
            { v: <AnimatedCounter value={ws.length} />, l: 'Workshop sessions'},
            { v: majors, l: 'Major (full-day)'},
            { v: <AnimatedCounter value={free} />, l: 'Seats available'},
            { v: days.length, l: 'Event days'},
          ].map((s, i) => (
            <ScrollReveal key={i} delay={i * 0.05} className={`${i < 2 ? 'border-b border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 3 ? 'lg:border-r lg:border-white/10' : 'lg:border-r-0'}`}>
              <div className="flex h-full flex-col items-start gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-5">
                <div className="font-display text-2xl font-bold tabular-nums text-white">{s.v}</div>
                <div className="text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-white/80 sm:text-[11px] sm:tracking-[0.14em]">{s.l}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
      <section className="py-12 sm:py-16"><div className="container-x"><WorkshopBrowser workshops={ws} /></div></section>
    </>
  );
}
