import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Compass, FlaskConical, ScanLine, Sparkles, Trophy, Users, Wrench, Syringe, Bone } from 'lucide-react';
import { getActiveEvent, registrationWindow } from '@/lib/event';
import { publicWorkshops } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { EventCard } from '@/components/public/EventCard';

import { GradientText, NeonBadge } from '@/components/glass';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';


export const metadata = { title: 'Events'};

const TRACKS = [
  { title: 'Medical technology exhibition', desc: 'Booths, device demos and simulated care environments where industry partners and faculty show tools, devices and digital health ideas.', icon: FlaskConical, tone: 'violet'as const },
  { title: 'Clinical quiz', desc: 'Team-based quiz rounds on clinical reasoning, diagnostics and latest updates, run across event days with a live judging panel.', icon: Trophy, tone: 'orange'as const },
  { title: 'Surgical simulation', desc: 'Guided practice in suturing, knot-tying and airway management on simulators, with structured feedback and competency checks.', icon: ScanLine, tone: 'cyan'as const },
  { title: 'Cultural events', desc: 'Interdisciplinary performance, art and quiz corners that bring together delegates and faculty between clinical sessions.', icon: Sparkles, tone: 'pink'as const },
  { title: 'Interactive sessions', desc: 'Case discussions, journal clubs and panel conversations where delegates ask questions and debate evidence.', icon: Users, tone: 'violet'as const },
  { title: 'Exhibitions and displays', desc: 'Research posters, student showcases and institutional displays open to every delegate throughout the conference.', icon: Compass, tone: 'cyan'as const },
];

export default async function Events() {
  const ev = await getActiveEvent();
  const ws = await publicWorkshops(ev);
  const win = registrationWindow(ev);
  return (
    <>
      <PageHero eyebrow="Events" title="Events at OPTIMUS" intro="Beyond the main sessions, the conference runs exhibitions, competitions, simulations and cultural moments."/>

      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-2 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:rounded-[28px] lg:grid-cols-4">
          {[
            { v: ws.length, l: 'Workshop sessions'},
            { v: 6, l: 'Event tracks'},
            { v: 3, l: 'Conference days'},
            { v: win.open ? 'Open': 'Closed', l: 'Registration status'},
          ].map((x, i) => (
            <div key={i} className={`flex flex-col items-start gap-1 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-5 ${i < 2 ? 'border-b border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'border-r border-white/10' : ''} ${i < 3 ? 'lg:border-r lg:border-white/10' : 'lg:border-r-0'}`}>
              <div className="font-display text-xl font-bold leading-tight text-white sm:text-2xl">{x.v}</div>
              <div className="text-[10px] font-semibold uppercase leading-snug tracking-[0.1em] text-white/80 sm:text-[11px] sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14 sm:py-16">
        <div className="container-x space-y-14">
          <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" gap={0.1}>
            {TRACKS.map((t, i) => (
              <StaggerItem key={t.title}>
                <EventCard title={t.title} description={t.desc} type={`Track ${i + 1}`} icon={t.icon} tone={t.tone} footer={<span className="text-xs text-slate-500">Part of the OPTIMUS programme · dates as scheduled</span>} />
              </StaggerItem>
            ))}
          </Stagger>

          <ScrollReveal>
            <div className="neon-panel relative overflow-hidden rounded-[28px] p-8 sm:p-12">
              <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-75" viewBox="0 0 1200 280" preserveAspectRatio="none" aria-hidden>
                <defs>
                  <linearGradient id="ev-cta-wave" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0"/>
                    <stop offset="50%" stopColor="#B537FF" stopOpacity="0.65"/>
                    <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.85"/>
                  </linearGradient>
                </defs>
                <path d="M220 260 C460 150, 740 260, 1200 70" fill="none" stroke="url(#ev-cta-wave)" strokeWidth="2"/>
                <path d="M360 280 C580 185, 860 285, 1200 125" fill="none" stroke="url(#ev-cta-wave)" strokeWidth="1.2" opacity="0.55"/>
              </svg>
              <div className="relative max-w-3xl">
                <NeonBadge tone="cyan" dot>Interactive reservations</NeonBadge>
                <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"><GradientText>Reserve your place</GradientText></h2>
                <p className="mt-3 text-slate-500">Choose your delegate category and the workshops you want. Sessions that clash are disabled automatically, and limited seats are held once you confirm your registration.</p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link href="/register" className="btn-primary w-full sm:w-auto">Register now <ArrowRight className="h-4 w-4"/></Link>
                  <Link href="/workshops" className="btn-outline w-full sm:w-auto"><Wrench className="h-4 w-4"/> Explore workshops</Link>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.1}>
            {ws.slice(0, 6).map((w) => (
              <StaggerItem key={w.id}>
                <EventCard title={w.title} description={w.summary ?? `${w.available} of ${w.capacity} seats available`} type={`${w.speciality ?? 'Workshop'} · ${w.tier}`} icon={w.tier === 'major'? Syringe : Bone} tone={w.tier === 'major'? 'orange': 'pink'} when={`${w.starts_at.slice(0, 10)} · ${w.starts_at.slice(11, 16)}–${w.ends_at.slice(11, 16)}`} footer={<Link href={`/workshops/${w.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#69D8FF] transition hover:gap-3">View workshop <ArrowRight className="h-4 w-4"/></Link>} />
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
    </>
  );
}

