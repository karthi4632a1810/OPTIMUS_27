import Link from 'next/link';
import { Mic2, FlaskConical, ArrowRight, Award, Users } from 'lucide-react';
import { getActiveEvent } from '@/lib/event';
import { faculty } from '@/lib/public-data';
import { PageHero } from '@/components/public/PageHero';
import { PersonCard } from '@/components/public/PersonCard';
import { EventCard } from '@/components/public/EventCard';
import { Empty } from '@/components/ui';
import { NeonBadge, GradientText } from '@/components/glass';
import { Stagger, StaggerItem, ScrollReveal } from '@/components/motion';

export const metadata = { title: 'Speakers & Faculty'};

export default async function Speakers() {
  const ev = await getActiveEvent();
  const f = await faculty(ev.id);
  const speakers = f.filter((x) => x.kind !== 'faculty'), wf = f.filter((x) => x.kind !== 'speaker');
  return (
    <>
      <PageHero eyebrow="Speakers & faculty" title="Speakers & faculty" intro="Clinicians and teachers leading the keynote sessions and hands-on workshops."/>
      <div className="container-x relative z-10 no-print">
        <div className="stat-ribbon grid grid-cols-1 divide-y divide-white/10 overflow-hidden rounded-[24px] ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rounded-[28px]">
          {[
            { v: speakers.length, l: 'Speakers'},
            { v: wf.length, l: 'Workshop faculty'},
            { v: f.length, l: 'Total listed'},
          ].map((x, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-5">
              <div className="font-display text-2xl font-bold tabular-nums text-white">{x.v}</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80 sm:tracking-[0.14em]">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="py-14 sm:py-16">
        <div className="container-x space-y-14">
          {!f.length && <Empty title="Faculty will be announced soon">Check back closer to the event.</Empty>}

          {speakers.length > 0 && (
            <div>
              <ScrollReveal>
                <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="eyebrow mb-2">Keynote and invited talks</div>
                    <h2 className="h-section text-white"><GradientText>Speakers</GradientText></h2>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]"><Mic2 className="h-5 w-5"/></span>
                </div>
              </ScrollReveal>
              <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.09}>
                {speakers.map((x) => (
                  <StaggerItem key={x.id}><PersonCard key={x.id} name={x.name} title={x.title} designation={x.designation} department={x.department} institution={x.institution} bio={x.bio} photo={x.photo_url} badge={x.kind === 'both'? 'Speaker & faculty': 'Speaker'} /></StaggerItem>
                ))}
              </Stagger>
            </div>
          )}

          {wf.length > 0 && (
            <div>
              <ScrollReveal>
                <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="eyebrow mb-2">Hands-on training</div>
                    <h2 className="h-section text-white"><GradientText>Workshop faculty</GradientText></h2>
                  </div>
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-[#02B7FD]/60 bg-[#02B7FD]/10 text-[#7CE5FF]"><FlaskConical className="h-5 w-5"/></span>
                </div>
              </ScrollReveal>
              <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" gap={0.09}>
                {wf.map((x) => (
                  <StaggerItem key={x.id}><PersonCard key={x.id} name={x.name} title={x.title} designation={x.designation} department={x.department} institution={x.institution} bio={x.bio} photo={x.photo_url} badge="Faculty"/></StaggerItem>
                ))}
              </Stagger>
            </div>
          )}

          <Stagger className="grid gap-5 md:grid-cols-2" gap={0.1}>
            <StaggerItem><EventCard title="What to expect at a session"description="Each workshop runs as a short demo followed by guided practice on simulators or real instruments, with faculty assessment. Certificates are issued only on recorded attendance." type="Format" icon={Award} tone="pink" footer={<Link href="/workshops" className="inline-flex items-center gap-2 text-sm font-semibold text-[#69D8FF] transition hover:gap-3">Browse workshops <ArrowRight className="h-4 w-4"/></Link>} /></StaggerItem>
            <StaggerItem><EventCard title="Getting in touch with a speaker"description="For session queries, co-facilitation or speaking requests, please use the contact form and quote your organisation." type="Contact" icon={Users} tone="cyan" footer={<Link href="/contact" className="inline-flex items-center gap-2 text-sm font-semibold text-[#69D8FF] transition hover:gap-3">Contact organisers <ArrowRight className="h-4 w-4"/></Link>} /></StaggerItem>
          </Stagger>
        </div>
      </section>
    </>
  );
}
