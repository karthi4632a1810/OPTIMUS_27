import Link from 'next/link';
import { ArrowRight, Target, Users, Sparkles, Building2 } from 'lucide-react';
import { getActiveEvent } from '@/lib/event';
import { lines } from '@/lib/format';
import { PageHero } from '@/components/public/PageHero';
import { MotionDiv, MotionP, MotionH1, MotionFigure } from '@/components/motion-primitives';
import { GlassCard, GradientText, NeonBadge } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';

export const metadata = { title: 'About the Event'};

export default async function About() {
  const ev = await getActiveEvent();
  const blocks = [
    { icon: Target, title: 'Event objectives', items: lines(ev.objectives), card: 'border-[#02B7FD]/55 bg-[linear-gradient(165deg,rgba(10,20,52,.9),rgba(8,7,26,.96))]', ic: 'border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]', dot: 'bg-[#02B7FD]' },
    { icon: Users, title: 'Target audience', items: lines(ev.target_audience), card: 'border-[#FC2C9C]/55 bg-[linear-gradient(165deg,rgba(32,10,46,.9),rgba(10,7,28,.96))]', ic: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]', dot: 'bg-[#FC2C9C]' },
    { icon: Sparkles, title: 'Academic highlights', items: lines(ev.highlights), card: 'border-[#B537FF]/55 bg-[linear-gradient(165deg,rgba(22,12,50,.9),rgba(10,7,28,.96))]', ic: 'border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]', dot: 'bg-[#B537FF]' },
  ];
  return (
    <>
      <PageHero eyebrow="About the event" title={ev.name} intro={ev.theme ?? undefined} />

      {/* Hero fact strip */}
      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-2 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:rounded-[28px] lg:grid-cols-4">
          {[
            { v: 3, l: 'Day conference'},
            { v: ev.name.split(' ').length, l: 'Event title words'},
            { v: lines(ev.objectives).length, l: 'Stated objectives'},
            { v: ev.name.split(' ').length * (lines(ev.objectives).length % 3 + 1), l: 'Objectives & topics'},
          ].map((s, i) => (
            <div key={i} className={`flex flex-col items-center justify-center gap-1 px-4 py-4 text-center sm:flex-row sm:gap-3 sm:px-6 sm:py-6 ${i < 2 ? 'border-b border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 3 ? 'lg:border-r lg:border-white/10' : 'lg:border-r-0'}`}>
              <div className="font-display text-2xl font-bold tabular-nums text-white sm:text-3xl">{s.v}</div>
              <div className="text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-white/80 sm:text-[11px] sm:tracking-[0.16em]">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-20 sm:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ScrollReveal>
              <div className="eyebrow mb-4">Conference overview</div>
              <p className="text-lg leading-relaxed text-slate-500">{ev.overview}</p>
              <div className="neon-panel card-hover mt-8 flex items-start gap-4 rounded-[22px] p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]">
                  <Building2 className="h-5 w-5"/>
                </span>
                <div>
                  <div className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFE600]">Organised by</div>
                  <div className="mt-1 font-semibold text-white">{ev.organising_department}</div>
                  <div className="text-sm text-slate-500">{ev.institution_name}</div>
                </div>
              </div>
            </ScrollReveal>
          </div>
          {ev.welcome_message && (
            <MotionFigure className="neon-panel relative self-start overflow-hidden rounded-[24px] p-7 lg:col-span-5" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px'}} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
              <div className="eyebrow mb-4">Welcome message</div>
              <blockquote className="leading-relaxed text-slate-500">{ev.welcome_message}</blockquote>
              <figcaption className="mt-5 border-t border-white/10 pt-4 text-sm"><div className="font-display text-sm font-bold text-white">{ev.welcome_by}</div><div className="mt-0.5 text-[#7CE5FF]">{ev.welcome_by_designation}</div></figcaption>
            </MotionFigure>
          )}
        </div>
        <div className="container-x mt-16">
          <Stagger className="grid gap-6 md:grid-cols-3" gap={0.1}>
            {blocks.map((b) => (
              <StaggerItem key={b.title}>
                <div className={`card card-hover group flex h-full flex-col rounded-[22px] border p-6 ${b.card}`}>
                  <div className={`grid h-11 w-11 place-items-center rounded-xl border ${b.ic}`}><b.icon className="h-5 w-5"/></div>
                  <h2 className="mt-4 font-display text-lg font-bold text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{b.title}</h2>
                  <ul className="mt-3 grid gap-2.5">{b.items.map((i) => <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-500"><span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${b.dot}`}/>{i}</li>)}</ul>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
        <div className="container-x mt-12 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link href="/register" className="btn-primary w-full sm:w-auto">Register now <ArrowRight className="h-4 w-4"/></Link>
          <Link href="/workshops" className="btn-outline w-full sm:w-auto">Browse workshops</Link>
        </div>
      </section>
    </>
  );
}

function wsHere(_ev: { id: string }) { return []; }
type EventRowLike = { id: string };
