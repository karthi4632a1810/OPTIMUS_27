import { getActiveEvent } from '@/lib/event';
import { PageHero } from '@/components/public/PageHero';
import { VenueBlock, ContactBlock } from '@/components/public/Sections';
import { GlassCard, GradientText, NeonBadge } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';
import { MapPin, CalendarDays, Train, Hotel, Bus } from 'lucide-react';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Venue'};

export default async function Venue() {
  const ev = await getActiveEvent();
  return (
    <>
      <PageHero eyebrow="Venue" title={ev.venue_name ?? 'Venue'} intro={ev.venue_address ?? undefined} />

      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-2 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:rounded-[28px] lg:grid-cols-4">
          {[
            { v: fmtDate(ev.start_date, { day: '2-digit', month: 'short', year: 'numeric'}), l: 'Start date'},
            { v: fmtDate(ev.end_date, { day: '2-digit', month: 'short', year: 'numeric'}), l: 'End date'},
            { v: 3, l: 'Days'},
            { v: ev.venue_name, l: 'Venue'},
          ].map((x, i) => (
            <div key={i} className={`flex flex-col items-start gap-0.5 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-5 ${i < 2 ? 'border-b border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 3 ? 'lg:border-r lg:border-white/10' : 'lg:border-r-0'}`}>
              <div className="text-sm font-semibold leading-tight text-white">{x.v}</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/80 sm:text-[11px] sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14 sm:py-16">
        <div className="container-x space-y-12">
          <ScrollReveal><div className="eyebrow mb-4">Location and access</div><h2 className="h-section text-white"><GradientText>The campus</GradientText></h2></ScrollReveal>
          <VenueBlock ev={ev} />

          <div className="grid gap-6 lg:grid-cols-2">
            <Stagger className="grid gap-5 md:grid-cols-2 lg:col-span-2" gap={0.1}>
              <StaggerItem>
                <div className="card card-hover group flex h-full flex-col rounded-[22px] border border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))] p-6">
                  <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]"><Train className="h-5 w-5"/></div>
                  <h3 className="mt-4 font-display font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">Travel and directions</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{ev.venue_address}. Use the map link above for turn-by-turn directions; shuttle and parking details will be confirmed by the organisers.</p>
                </div>
              </StaggerItem>
              <StaggerItem>
                <div className="card card-hover group flex h-full flex-col rounded-[22px] border border-[#FC2C9C]/55 bg-[linear-gradient(165deg,rgba(32,10,46,.9),rgba(10,7,28,.96))] p-6">
                  <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]"><Hotel className="h-5 w-5"/></div>
                  <h3 className="mt-4 font-display font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">Accommodation</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{ev.contact_address ?? 'Hotel recommendations are shared with delegates who request them on the contact form.'}</p>
                </div>
              </StaggerItem>
            </Stagger>

            <div className="neon-panel card-hover flex flex-col justify-between rounded-[22px] p-6 lg:col-span-2">
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]"><Bus className="h-5 w-5"/></span>
                <div>
                  <h3 className="font-display font-bold text-white">On-site logistics</h3>
                  <p className="mt-1 text-sm text-slate-500">Registration desk, kit collection and workshop distribution are in the main foyer on each day.</p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {[
                  { t: 'Registration desk', d: 'Open from 07:30 each day', c: 'border-[#FFE600]/45 bg-[#FFE600]/5', lbl: 'text-[#FFE600]' },
                  { t: 'Workshops', d: 'Skills Lab and seminar halls', c: 'border-[#02B7FD]/45 bg-[#02B7FD]/5', lbl: 'text-[#7CE5FF]' },
                  { t: 'Exhibition', d: 'Exhibition Hall', c: 'border-[#FC2C9C]/45 bg-[#FC2C9C]/5', lbl: 'text-[#FF9BD1]' },
                ].map((x) => (
                  <div key={x.t} className={`rounded-xl border p-3.5 ${x.c}`}>
                    <div className={`font-display text-[11px] font-bold uppercase tracking-[0.14em] ${x.lbl}`}>{x.t}</div>
                    <div className="mt-1 text-xs text-slate-500">{x.d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <ScrollReveal>
              <div className=" eyebrow mb-4">Contact</div>
              <h2 className="h-section text-white"><GradientText>Questions about the venue?</GradientText></h2>
            </ScrollReveal>
            <div className="mt-6"><ContactBlock ev={ev} /></div>
          </div>
        </div>
      </section>
    </>
  );
}
