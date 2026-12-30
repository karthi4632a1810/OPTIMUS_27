import { Download, Bookmark } from 'lucide-react';
import { getActiveEvent } from '@/lib/event';
import { programme } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { ProgrammeTabs } from '@/components/public/ProgrammeTabs';
import { GlassCard, GradientText } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';

export const metadata = { title: 'Scientific Programme'};

export default async function Programme() {
  const ev = await getActiveEvent();
  const s = await programme(ev.id);
  const days = [...new Set(s.map((x) => x.session_date))];
  const withSpeaker = s.filter((x) => x.speaker).length;
  return (
    <>
      <PageHero eyebrow="Scientific programme" title="Programme schedule" intro="Sessions, workshops and scientific events by day. Timings are in IST and may be updated by the organisers.">
        <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center">
          <a href={ev.programme_pdf_url ?? '/api/public/programme-pdf'} className="btn-gold w-full sm:w-auto"><Download className="h-4 w-4 shrink-0"/> Download Programme PDF</a>
          <div className="neon-panel flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs leading-relaxed text-slate-500 sm:items-center sm:text-sm">
            <Bookmark className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF] sm:mt-0"/> Save any session below — your personal schedule stays in your browser and in your delegate portal.
          </div>
        </div>
      </PageHero>

      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-[28px]">
          {[
            { v: days.length, l: 'Event days'},
            { v: s.length, l: 'Scheduled sessions'},
            { v: withSpeaker, l: 'Sessions with a named speaker'},
          ].map((x, i) => (
            <ScrollReveal key={i} delay={i * 0.06}>
              <div className="flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-5">
                <div className="font-display text-2xl font-bold tabular-nums text-white">{x.v}</div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80 sm:tracking-[0.14em]">{x.l}</div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>

      <section className="py-12 sm:py-16"><div className="container-x"><ProgrammeTabs sessions={s} /></div></section>
    </>
  );
}
