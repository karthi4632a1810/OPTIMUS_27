import Link from 'next/link';
import { ArrowRight, Building2, CalendarDays, Download, FlaskConical, GraduationCap, HelpCircle, Layers, LayoutGrid, MapPin, Play, PlayCircle, Share2, Stethoscope, Microscope, Ticket, Trophy, Users, ShieldCheck } from 'lucide-react';
import { getActiveEvent, registrationWindow } from '@/lib/event';
import { fmtDate, lines } from '@/lib/format';
import { publicWorkshops, programme, faculty, categories, faqs, gallery, sponsors } from '@/lib/public-data';
import { CountdownCard } from '@/components/public/Countdown';
import { WorkshopCard } from '@/components/public/WorkshopCard';
import { ProgrammeTabs } from '@/components/public/ProgrammeTabs';
import { PersonCard } from '@/components/public/PersonCard';
import { FeeTable, FaqList, VenueBlock, ContactBlock, SponsorsGrid } from '@/components/public/Sections';
import { MotionDiv, MotionP, MotionH1, MotionFigure } from '@/components/motion-primitives';
import { GlassCard, GradientText, NeonBadge } from '@/components/glass';
import { BRAND_CAMPUS, BRAND_CTA_BG, BRAND_DELEGATE_PASS, BRAND_MARK, BRAND_RESERVED_CHAIR } from '@/lib/brand';
import { ScrollReveal, Stagger, StaggerItem } from '@/components/motion';

export default async function Home() {
  const ev = await getActiveEvent();
  const [ws, prog, fac, cats, fq, gal, sp] = await Promise.all([
    publicWorkshops(ev), programme(ev.id), faculty(ev.id), categories(ev.id), faqs(ev.id), gallery(ev.id), sponsors(ev.id),
  ]);
  const win = registrationWindow(ev);
  const specialities = new Set(ws.map((w) => w.speciality)).size;
  const seats = ws.reduce((s, w) => s + w.available, 0);
  const featuredFaculty = fac.filter((f) => f.is_featured).length ? fac.filter((f) => f.is_featured) : fac;
  const featuredWs = [...ws].sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'major'? -1 : 1)).slice(0, 6);
  const startIso = ev.start_date ? `${ev.start_date}T09:00:00+05:30`: null;
  const nameParts = ev.name.trim().split(/\s+/);
  const nameTail = nameParts.length > 1 ? nameParts.pop() : '';
  const nameHead = nameParts.join(' ');
  const eventDays = ev.start_date && ev.end_date
    ? Math.max(1, Math.round((new Date(ev.end_date).getTime() - new Date(ev.start_date).getTime()) / 86400000) + 1)
    : 3;

  return (
    <>
      {/* ───────────── Hero (3-column cosmic butterfly stage) ───────────── */}
      <section className="relative isolate overflow-hidden pb-10 pt-28 sm:pb-14 sm:pt-36 lg:pt-40">
        {/* Flowing neon silk horizon waves */}
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="hero-grid absolute inset-0 opacity-45"/>
          <div className="absolute left-[4%] top-[8%] h-72 w-72 rounded-full bg-[#B026FF]/25 blur-[110px]"/>
          <div className="absolute left-[38%] top-[20%] h-80 w-80 rounded-full bg-[#FC2C9C]/18 blur-[120px]"/>
          <div className="absolute right-[2%] top-[12%] h-80 w-80 rounded-full bg-[#02B7FD]/20 blur-[120px]"/>
          <svg className="absolute inset-x-0 bottom-0 h-56 w-full opacity-75 sm:h-72" viewBox="0 0 1440 280" preserveAspectRatio="none">
            <defs>
              <linearGradient id="hero-wave-a" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9946FD" stopOpacity="0"/>
                <stop offset="22%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="52%" stopColor="#02B7FD" stopOpacity="0.75"/>
                <stop offset="82%" stopColor="#B537FF" stopOpacity="0.85"/>
                <stop offset="100%" stopColor="#FC2C9C" stopOpacity="0"/>
              </linearGradient>
              <linearGradient id="hero-wave-b" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#02B7FD" stopOpacity="0.1"/>
                <stop offset="35%" stopColor="#218EFD" stopOpacity="0.55"/>
                <stop offset="70%" stopColor="#D926FF" stopOpacity="0.65"/>
                <stop offset="100%" stopColor="#FC2C9C" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-20 190 C160 120, 320 220, 560 175 C780 135, 960 225, 1180 155 C1300 115, 1380 140, 1460 100" fill="none" stroke="url(#hero-wave-a)" strokeWidth="2"/>
            <path d="M-20 225 C220 165, 420 245, 720 195 C980 150, 1180 230, 1460 160" fill="none" stroke="url(#hero-wave-b)" strokeWidth="1.25" opacity="0.7"/>
          </svg>
        </div>

        <div className="container-x relative">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-6">
            {/* Left copy & CTAs */}
            <div className="order-2 text-center lg:order-1 lg:col-span-5 lg:text-left">
              <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }} className="mb-5 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
                {ev.edition_label && (
                  <span className="inline-flex items-center rounded-full border border-[#FB9513]/60 bg-[#FB9513]/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FDBA45]">
                    {ev.edition_label}
                  </span>
                )}
                {ev.institution_name && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/80 sm:text-[13px]">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B0A1CC]"/>{ev.institution_name}
                  </span>
                )}
              </MotionDiv>

              <MotionH1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-4xl font-extrabold italic leading-[1.02] tracking-[-0.03em] text-white sm:text-5xl xl:text-[64px]">
                {nameHead}{nameTail && <> <span className="inline-block bg-[linear-gradient(115deg,#FF58D6_0%,#FC2C9C_45%,#B537FF_100%)] bg-clip-text pr-2 text-transparent">{nameTail}</span></>}
              </MotionH1>

              <MotionP initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.75 }}
                className="mt-3 font-display text-xl font-bold italic tracking-tight sm:text-2xl xl:text-[28px]">
                <span className="text-white">Learn. </span>
                <span className="bg-[linear-gradient(100deg,#FF4FD8,#FC2C9C)] bg-clip-text text-transparent">Grow. </span>
                <span className="text-white">Transform.</span>
              </MotionP>

              {ev.tagline && (
                <MotionP initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.75 }}
                  className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-500 sm:text-[15px] lg:mx-0">
                  {ev.tagline}
                </MotionP>
              )}

              <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26, duration: 0.75 }}
                className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-white/85 sm:text-sm lg:justify-start">
                <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-[#69D8FF]"/>{fmtDate(ev.start_date, { day: 'numeric', month: 'short'})} – {fmtDate(ev.end_date, { day: 'numeric', month: 'short', year: 'numeric'})}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-[#FF8ED0]"/>{ev.venue_name}, Chennai</span>
              </MotionDiv>

              <MotionDiv initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.34, duration: 0.75 }}
                className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                <Link href="/register" className="btn-primary w-full px-6 py-3 text-[14px] sm:w-auto">Register Now <ArrowRight className="h-4 w-4"/></Link>
                <Link href="/workshops" className="btn-outline w-full px-6 py-3 text-[14px] sm:w-auto"><PlayCircle className="h-4 w-4 text-white/85"/> Explore Workshops</Link>
              </MotionDiv>
            </div>

            {/* Centerpiece butterfly logo with orbital neon rings & soft reflection */}
            <MotionDiv initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.14, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-3">
              <div className="group relative flex flex-col items-center justify-center py-2 lg:py-0">
                <div className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(252,44,156,.35)_0%,rgba(153,70,253,.20)_42%,rgba(2,183,253,.15)_68%,transparent_80%)] blur-2xl" aria-hidden/>
                <svg className="pointer-events-none absolute h-[240px] w-[300px] sm:h-[270px] sm:w-[340px]" viewBox="0 0 360 280" fill="none" aria-hidden>
                  <defs>
                    <linearGradient id="orbit-a" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FDCD0D" stopOpacity="0"/>
                      <stop offset="40%" stopColor="#FC2C9C" stopOpacity="0.9"/>
                      <stop offset="78%" stopColor="#02B7FD" stopOpacity="0.85"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
                    </linearGradient>
                  </defs>
                  <ellipse cx="180" cy="148" rx="150" ry="44" transform="rotate(-14 180 148)" stroke="url(#orbit-a)" strokeWidth="1.4" opacity="0.85"/>
                  <ellipse cx="180" cy="152" rx="126" ry="30" transform="rotate(10 180 152)" stroke="url(#orbit-a)" strokeWidth="1" opacity="0.55"/>
                  <circle cx="52" cy="180" r="2.2" fill="#02B7FD"/>
                  <circle cx="308" cy="116" r="2.2" fill="#FDCD0D"/>
                  <circle cx="288" cy="176" r="1.8" fill="#FC2C9C"/>
                </svg>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={BRAND_MARK} alt={`${ev.name} butterfly emblem`} className="logo-glow relative z-10 h-48 w-auto object-contain sm:h-52 lg:h-56"/>
                {/* Subtle mirrored glass reflection under butterfly */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={BRAND_MARK} alt="" aria-hidden className="pointer-events-none relative -mt-2 h-14 w-auto -scale-y-100 object-contain opacity-25 [mask-image:linear-gradient(to_bottom,rgba(0,0,0,.6),transparent)] [-webkit-mask-image:linear-gradient(to_bottom,rgba(0,0,0,.6),transparent)]"/>
              </div>
            </MotionDiv>

            {/* Right neon countdown card */}
            <MotionDiv initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="order-3 lg:col-span-4">
              <CountdownCard
                target={startIso ? String(startIso) : null}
                open={win.open}
                statusLabel={win.open ? 'Registration open': (win.reason ?? 'Registration closed')}
                stats={[
                  { value: ws.length, label: 'Workshop Sessions'},
                  { value: specialities, label: 'Specialities'},
                  { value: seats, label: 'Seats Available'},
                ]}
              />
            </MotionDiv>
          </div>

          {/* ───────────── 4-feature glass capsule strip ───────────── */}
          <MotionDiv initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="neon-panel mt-8 overflow-hidden rounded-2xl sm:mt-12 sm:rounded-full">
            <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {[
                { icon: FlaskConical, t: 'Hands-on workshops', d: 'Small-group, simulation-based', ring: 'border-[#B537FF]/55 text-[#E0B3FF]'},
                { icon: Microscope, t: 'Scientific sessions', d: 'Paper, poster and case presentations', ring: 'border-[#FC2C9C]/55 text-[#FF9BD1]'},
                { icon: Trophy, t: 'Academic competitions', d: 'Test your clinical and research skills', ring: 'border-[#02B7FD]/55 text-[#7CE5FF]'},
                { icon: ShieldCheck, t: 'Secure registration', d: 'Online or bank transfer', ring: 'border-[#9946FD]/55 text-[#C99AFF]'},
              ].map((item, i) => (
                <div key={item.t} className={`flex items-center gap-3.5 px-5 py-4 transition-colors duration-300 hover:bg-white/[0.04] sm:px-6 ${i < 2 ? 'sm:border-b sm:border-white/10 lg:border-b-0' : ''} ${i % 2 === 0 ? 'sm:border-r sm:border-white/10 lg:border-r-0' : ''}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border bg-white/[0.04] ${item.ring}`}>
                    <item.icon className="h-[18px] w-[18px]"/>
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="text-sm font-semibold text-white">{item.t}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{item.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* ───────────── About highlights (2nd section) ───────────── */}
      <section className="relative isolate overflow-hidden py-16 sm:py-24">
        {/* Flowing neon silk waves framing the section */}
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#B537FF]/20 blur-[120px]"/>
          <div className="absolute -right-24 top-0 h-80 w-80 rounded-full bg-[#FC2C9C]/15 blur-[120px]"/>
          <div className="absolute bottom-0 right-1/4 h-72 w-96 rounded-full bg-[#02B7FD]/15 blur-[120px]"/>
          <svg className="absolute right-0 top-0 h-44 w-full max-w-2xl opacity-75" viewBox="0 0 720 180" preserveAspectRatio="none">
            <defs>
              <linearGradient id="about-wave-top" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9946FD" stopOpacity="0"/>
                <stop offset="45%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.9"/>
              </linearGradient>
            </defs>
            <path d="M0 90 C180 10, 320 140, 520 55 C600 22, 665 10, 720 0" fill="none" stroke="url(#about-wave-top)" strokeWidth="2"/>
            <path d="M60 120 C240 40, 380 165, 580 78 C640 52, 690 36, 720 26" fill="none" stroke="url(#about-wave-top)" strokeWidth="1.2" opacity="0.55"/>
          </svg>
          <svg className="absolute inset-x-0 bottom-0 h-32 w-full opacity-75" viewBox="0 0 1440 130" preserveAspectRatio="none">
            <defs>
              <linearGradient id="about-wave-bot" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="35%" stopColor="#02B7FD" stopOpacity="0.8"/>
                <stop offset="72%" stopColor="#9946FD" stopOpacity="0.7"/>
                <stop offset="100%" stopColor="#FC2C9C" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-20 40 C160 125, 360 120, 580 55 C820 -10, 1080 120, 1460 72" fill="none" stroke="url(#about-wave-bot)" strokeWidth="1.8"/>
          </svg>
        </div>

        <div className="container-x grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: headline, copy, 4 structured feature rows, outlined CTA */}
          <div className="lg:col-span-5">
            <ScrollReveal>
              <div className="eyebrow mb-4 text-white/90">About the event</div>
              <h2 className="font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.025em] text-white sm:text-4xl lg:text-[42px]">
                Learning <span className="bg-[linear-gradient(100deg,#FF65D8,#FC2C9C)] bg-clip-text text-transparent">you perform,</span><br/>
                not just <span className="bg-[linear-gradient(100deg,#FF65D8,#B537FF)] bg-clip-text text-transparent">observe.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-500 sm:text-[15px]">{ev.overview}</p>

              <ul className="mt-6 divide-y divide-white/[0.08]">
                {[
                  { icon: GraduationCap, t: 'Build practical clinical skills', d: 'Simulation-based training under expert supervision', ring: 'border-[#B537FF]/60 bg-[#B537FF]/10 text-[#DFB5FF]'},
                  { icon: Microscope, t: 'Present your research', d: 'Platform for case presentations and posters', ring: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]'},
                  { icon: Share2, t: 'Interdisciplinary learning', d: 'Across pre-clinical, para-clinical and clinical subjects', ring: 'border-[#9946FD]/60 bg-[#9946FD]/10 text-[#C99AFF]'},
                  { icon: Users, t: 'Connect and collaborate', d: 'With mentors, faculty and peers from across India', ring: 'border-[#FC2C9C]/55 bg-[#FC2C9C]/10 text-[#FF9BD1]'},
                ].map((f) => (
                  <li key={f.t} className="group flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors duration-300 group-hover:bg-white/[0.08] ${f.ring}`}>
                      <f.icon className="h-[18px] w-[18px]"/>
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{f.t}</div>
                      <div className="mt-0.5 text-xs leading-snug text-slate-500">{f.d}</div>
                    </div>
                  </li>
                ))}
              </ul>

              <Link href="/about" className="neon-outline mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#FC2C9C]/75 bg-[linear-gradient(105deg,rgba(252,44,156,.22),rgba(153,70,253,.18))] px-6 py-3 text-sm font-semibold text-white transition-[background-color,border-color] duration-300 hover:border-transparent hover:bg-[linear-gradient(105deg,rgba(252,44,156,.34),rgba(153,70,253,.28))] sm:w-auto">
                Read more about the event <ArrowRight className="h-4 w-4"/>
              </Link>
            </ScrollReveal>
          </div>

          {/* Right column: campus showcase card on top + 3 stat cards in a row below */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <Link href="/workshops" className="neon-panel card-hover group relative block aspect-[16/9] w-full overflow-hidden rounded-[22px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gal[0]?.image_url ?? BRAND_CAMPUS}
                alt={gal[0]?.caption ?? `${ev.venue_name} campus`}
                className="h-full w-full object-cover transition-transform duration-700 ease-premium group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,4,20,.1)_0%,rgba(6,4,20,.25)_48%,rgba(6,4,20,.92)_100%)]"/>
              <div className="absolute inset-0 grid place-items-center pb-8">
                <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-white/80 bg-[#0E0828]/55 text-white backdrop-blur-md transition-transform duration-300 ease-premium group-hover:scale-110 sm:h-16 sm:w-16">
                  <Play className="ml-0.5 h-6 w-6 fill-white"/>
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/85 sm:text-[11px]">{ev.venue_name}</div>
                <div className="mt-1 font-display text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                  Explore <span className="bg-[linear-gradient(100deg,#FF65D8,#FC2C9C)] bg-clip-text text-transparent">{ws.length} hands-on sessions</span>
                </div>
              </div>
            </Link>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {[
                { icon: CalendarDays, v: eventDays, l: 'Days', box: 'border-[#B537FF]/60 bg-[linear-gradient(145deg,rgba(181,55,255,.14),rgba(10,8,30,.78))]', ic: 'text-[#DFB5FF]'},
                { icon: Layers, v: `${ws.length}+`, l: 'Workshops', box: 'border-[#02B7FD]/75 bg-[linear-gradient(145deg,rgba(2,183,253,.18),rgba(10,8,30,.78))]', ic: 'text-[#7CE5FF]'},
                { icon: LayoutGrid, v: specialities, l: 'Specialities', box: 'border-[#B537FF]/60 bg-[linear-gradient(145deg,rgba(252,44,156,.12),rgba(10,8,30,.78))]', ic: 'text-[#FF9BD1]'},
              ].map((stat) => (
                <div key={stat.l} className={`card card-hover flex flex-col items-center justify-center gap-2 rounded-2xl border px-2.5 py-3.5 text-center sm:flex-row sm:justify-center sm:gap-3.5 sm:px-5 sm:py-4 sm:text-left ${stat.box}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/[0.05] sm:h-10 sm:w-10 ${stat.ic}`}>
                    <stat.icon className="h-[18px] w-[18px]"/>
                  </span>
                  <div className="min-w-0 leading-tight">
                    <div className="font-display text-lg font-bold tabular-nums text-white sm:text-2xl">{stat.v}</div>
                    <div className="mt-0.5 text-[10px] font-medium text-slate-500 sm:text-xs">{stat.l}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {ev.welcome_message && (
          <div className="container-x mt-20">
            <MotionFigure initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px'}} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="neon-panel relative overflow-hidden rounded-[26px] p-8 sm:p-12">
              <div className="relative eyebrow">Welcome message</div>
              <blockquote className="relative mt-5 max-w-4xl text-lg leading-relaxed text-slate-500 sm:text-xl">“{ev.welcome_message}”</blockquote>
              <figcaption className="relative mt-6 text-sm">
                <span className="font-display font-bold text-white">{ev.welcome_by}</span>{ev.welcome_by_designation && <span className="text-[#7CE5FF]"> · {ev.welcome_by_designation}</span>}
              </figcaption>
            </MotionFigure>
          </div>
        )}
      </section>

      {/* ───────────── Workshops ───────────── */}
      <section className="relative isolate overflow-hidden py-20 sm:py-24">
        <div className="pointer-events-none absolute right-0 top-0 -z-10 h-60 w-96 rounded-full bg-[#FC2C9C]/15 blur-[120px]" aria-hidden/>
        <div className="container-x">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end md:gap-6">
            <ScrollReveal>
              <div className="eyebrow mb-4">Workshops</div>
              <h2 className="font-display text-2xl font-extrabold leading-[1.12] tracking-[0.01em] text-white sm:text-3xl lg:text-4xl">
                Hands-on workshops <span className="bg-[linear-gradient(100deg,#FF4FD8,#B537FF_50%,#00F0FF)] bg-clip-text text-transparent">across specialities</span>
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">Seat availability below is live. Choose sessions that do not overlap — the registration form checks timings for you.</p>
            </ScrollReveal>
            <Link href="/workshops" className="neon-outline inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#FC2C9C]/75 bg-[linear-gradient(105deg,rgba(252,44,156,.2),rgba(153,70,253,.16))] px-5 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] text-white transition-[background-color,border-color] duration-300 hover:border-transparent hover:bg-[linear-gradient(105deg,rgba(252,44,156,.34),rgba(153,70,253,.28))] sm:w-auto">
              <CalendarDays className="h-4 w-4 text-[#FF9BD1]"/> View all {ws.length} sessions <ArrowRight className="h-3.5 w-3.5"/>
            </Link>
          </div>
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" gap={0.08}>
            {featuredWs.map((w) => <StaggerItem key={w.id}><WorkshopCard w={w} /></StaggerItem>)}
          </Stagger>
        </div>
      </section>

      {/* ───────────── Programme ───────────── */}
      <section className="relative isolate overflow-hidden py-20 sm:py-24">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="absolute right-0 top-0 h-64 w-96 rounded-full bg-[#FC2C9C]/14 blur-[120px]"/>
          <svg className="absolute right-0 top-0 h-40 w-full max-w-2xl opacity-70" viewBox="0 0 720 160" preserveAspectRatio="none">
            <defs>
              <linearGradient id="prog-wave-top" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9946FD" stopOpacity="0"/>
                <stop offset="50%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.9"/>
              </linearGradient>
            </defs>
            <path d="M0 95 C180 20, 320 130, 520 45 C610 10, 675 5, 720 0" fill="none" stroke="url(#prog-wave-top)" strokeWidth="2"/>
          </svg>
        </div>
        <div className="container-x">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-10 md:flex-row md:items-end md:gap-6">
            <ScrollReveal>
              <div className="eyebrow mb-4">Scientific programme</div>
              <h2 className="font-display text-2xl font-extrabold leading-[1.12] tracking-[0.01em] text-white sm:text-3xl lg:text-4xl">
                Three days, <span className="bg-[linear-gradient(100deg,#FF4FD8,#B537FF_50%,#00F0FF)] bg-clip-text text-transparent">carefully paced</span>
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">A structured mix of workshops, scientific sessions, competitions and key event milestones.</p>
            </ScrollReveal>
            <a href="/api/public/programme-pdf" className="neon-outline inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#FC2C9C]/75 bg-[linear-gradient(105deg,rgba(252,44,156,.2),rgba(153,70,253,.16))] px-5 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] text-white transition-[background-color,border-color] duration-300 hover:border-transparent hover:bg-[linear-gradient(105deg,rgba(252,44,156,.34),rgba(153,70,253,.28))] sm:w-auto">
              <Download className="h-4 w-4 text-[#FF9BD1]"/> Programme PDF
            </a>
          </div>
          <ScrollReveal><ProgrammeTabs sessions={prog} /></ScrollReveal>
        </div>
      </section>

      {/* ───────────── Faculty ───────────── */}
      {featuredFaculty.length > 0 && (
        <section className="py-20 sm:py-24">
          <div className="container-x">
            <ScrollReveal>
              <SectionTitle eyebrow="Speakers & faculty" title="Learn from those who practise it"/>
            </ScrollReveal>
            <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" gap={0.08}>
              {featuredFaculty.slice(0, 8).map((f) => (
                <StaggerItem key={f.id}>
                  <PersonCard key={f.id} name={f.name} title={f.title} designation={f.designation} department={f.department} institution={f.institution} photo={f.photo_url} badge={f.kind === 'speaker'? 'Speaker': 'Faculty'} />
                </StaggerItem>
              ))}
            </Stagger>
            <div className="mt-8 text-center"><Link href="/speakers" className="btn-outline">All speakers & faculty <ArrowRight className="h-4 w-4"/></Link></div>
          </div>
        </section>
      )}

      {/* ───────────── Fees (neon spotlight wave banner) ───────────── */}
      <section className="relative isolate overflow-hidden py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <div className="hero-grid absolute inset-0 opacity-40"/>
          <svg className="absolute -left-10 top-0 h-56 w-full max-w-2xl opacity-75" viewBox="0 0 700 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="fees-wave-l" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.9"/>
                <stop offset="55%" stopColor="#9946FD" stopOpacity="0.55"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-20 80 C140 120, 260 20, 480 40 C580 50, 640 20, 700 0" fill="none" stroke="url(#fees-wave-l)" strokeWidth="2.2"/>
            <path d="M-20 140 C160 175, 290 85, 520 95" fill="none" stroke="url(#fees-wave-l)" strokeWidth="1.2" opacity="0.6"/>
          </svg>
          <svg className="absolute bottom-0 right-0 h-56 w-full max-w-xl opacity-75" viewBox="0 0 600 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="fees-wave-r" x1="1" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#02B7FD" stopOpacity="0.85"/>
                <stop offset="50%" stopColor="#FC2C9C" stopOpacity="0.5"/>
                <stop offset="100%" stopColor="#9946FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M620 60 C460 140, 320 120, 120 220" fill="none" stroke="url(#fees-wave-r)" strokeWidth="2"/>
            <path d="M620 100 C470 170, 340 155, 190 220" fill="none" stroke="url(#fees-wave-r)" strokeWidth="1.1" opacity="0.55"/>
          </svg>
        </div>
        <div className="container-x">
          <MotionDiv initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px'}} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="neon-panel relative overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_14%_45%,rgba(252,44,156,.26),transparent_48%),radial-gradient(ellipse_at_88%_35%,rgba(2,183,253,.24),transparent_48%),linear-gradient(125deg,#140A34_0%,#0B0822_52%,#0B163A_100%)]">
            <div className="relative grid items-stretch lg:grid-cols-12">
              {/* Left full-height themed visual + intro */}
              <div className="relative flex min-w-0 flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_18%_25%,rgba(252,44,156,.34),transparent_60%),radial-gradient(ellipse_at_85%_88%,rgba(153,70,253,.3),transparent_60%),linear-gradient(155deg,#190A3C_0%,#0D0726_55%,#091334_100%)] p-5 sm:p-10 lg:col-span-5 lg:border-r lg:border-white/10">
                <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-70" viewBox="0 0 480 620" preserveAspectRatio="xMidYMid slice" aria-hidden>
                  <defs>
                    <linearGradient id="fees-left-beam" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.4"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
                    </linearGradient>
                    <linearGradient id="fees-left-wave" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.9"/>
                      <stop offset="50%" stopColor="#9946FD" stopOpacity="0.7"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.85"/>
                    </linearGradient>
                  </defs>
                  <polygon points="-10,0 130,0 320,620 40,620" fill="url(#fees-left-beam)" opacity="0.4"/>
                  <polygon points="340,0 490,0 260,620 120,620" fill="url(#fees-left-beam)" opacity="0.22"/>
                  <path d="M-20 480 C120 410, 290 540, 500 440" fill="none" stroke="url(#fees-left-wave)" strokeWidth="2"/>
                  <path d="M-20 520 C140 455, 310 575, 500 485" fill="none" stroke="url(#fees-left-wave)" strokeWidth="1.2" opacity="0.6"/>
                  <path d="M-20 110 C150 40, 290 160, 500 75" fill="none" stroke="url(#fees-left-wave)" strokeWidth="1.1" opacity="0.4"/>
                </svg>

                <div className="relative">
                  <div className="mb-4 flex max-w-xs items-center gap-3">
                    <Ticket className="h-5 w-5 shrink-0 text-[#FDBA45]"/>
                    <span className="h-px flex-1 bg-[linear-gradient(90deg,rgba(253,205,13,.65),rgba(252,44,156,.45),transparent)]"/>
                  </div>
                  <div className="eyebrow mb-3">Registration fees</div>
                  <h2 className="font-display text-2xl font-extrabold leading-[1.12] tracking-[0.01em] text-white sm:text-3xl xl:text-[38px]">
                    Simple, <span className="bg-[linear-gradient(100deg,#FF4FD8,#FC2C9C)] bg-clip-text text-transparent">transparent</span><br/>
                    fee <span className="bg-[linear-gradient(100deg,#B537FF,#00F0FF)] bg-clip-text text-transparent">structure</span>
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#A6DCF7] sm:text-[15px]">
                    Choose your delegate category, add the workshops you want, and see the exact total before you pay. Online payments are processed securely; UPI and bank transfers are verified by the finance team.
                  </p>
                  <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Link href="/register" className="btn-primary w-full px-6 py-3 sm:w-auto">Start Registration <ArrowRight className="h-4 w-4"/></Link>
                    <Link href="/policies/cancellation" className="btn-outline w-full px-5 py-3 sm:w-auto"><ShieldCheck className="h-4 w-4 text-[#D8A6FF]"/> Cancellation Policy</Link>
                  </div>
                </div>

                {/* Uploaded transparent OPTIMUS '27 Delegate Lanyard Pass */}
                <div className="relative mt-8 flex items-end justify-center lg:mt-10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={BRAND_DELEGATE_PASS}
                    alt={`${ev.name} delegate lanyard pass`}
                    className="h-52 w-auto max-w-full object-contain sm:h-64 lg:h-[290px]"
                  />
                </div>
              </div>

              {/* Right: Fee Table */}
              <div className="flex min-w-0 items-center p-3 sm:p-6 lg:col-span-7 lg:p-8">
                <div className="w-full min-w-0"><FeeTable cats={cats} ev={ev} /></div>
              </div>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* ───────────── Gallery ───────────── */}
      {gal.length > 0 && (
        <section className="py-20 sm:py-24">
          <div className="container-x">
            <ScrollReveal>
              <SectionTitle eyebrow="Previous edition" title="Moments from past events"/>
            </ScrollReveal>
            <Stagger className="grid grid-cols-2 gap-3 md:grid-cols-4" gap={0.06}>
              {gal.slice(0, 8).map((g, i) => (
                <StaggerItem key={g.id}>
                  <figure className={`group relative overflow-hidden rounded-2xl ${i === 0 ? 'col-span-2 row-span-2': ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.image_url} alt={g.caption ?? ''} className="aspect-square h-full w-full object-cover transition duration-700 ease-premium group-hover:scale-105" loading="lazy"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0417]/90 via-transparent to-transparent" aria-hidden />
                    {g.caption && <figcaption className="absolute inset-x-0 bottom-0 p-3 text-xs font-medium text-white">{g.caption}</figcaption>}
                  </figure>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}

      {/* ───────────── Sponsors ───────────── */}
      {sp.length > 0 && (
        <section className="border-y border-white/10 py-16">
          <div className="container-x">
            <SectionTitle eyebrow="Sponsors & partners" title="With the support of"/>
            <SponsorsGrid items={sp} />
          </div>
        </section>
      )}

      {/* ───────────── FAQ (full-height themed left cover) ───────────── */}
      <section className="relative isolate overflow-hidden py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <svg className="absolute -left-10 top-0 h-52 w-full max-w-2xl opacity-70" viewBox="0 0 700 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="faq-wave-l" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                <stop offset="55%" stopColor="#9946FD" stopOpacity="0.5"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-20 80 C140 120, 260 20, 480 40 C580 50, 640 20, 700 0" fill="none" stroke="url(#faq-wave-l)" strokeWidth="2.2"/>
            <path d="M-20 140 C160 175, 290 85, 520 95" fill="none" stroke="url(#faq-wave-l)" strokeWidth="1.2" opacity="0.55"/>
          </svg>
          <svg className="absolute bottom-0 right-0 h-52 w-full max-w-xl opacity-70" viewBox="0 0 600 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="faq-wave-r" x1="1" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#02B7FD" stopOpacity="0.85"/>
                <stop offset="50%" stopColor="#FC2C9C" stopOpacity="0.5"/>
                <stop offset="100%" stopColor="#9946FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M620 60 C460 140, 320 120, 120 220" fill="none" stroke="url(#faq-wave-r)" strokeWidth="2"/>
            <path d="M620 100 C470 170, 340 155, 190 220" fill="none" stroke="url(#faq-wave-r)" strokeWidth="1.1" opacity="0.5"/>
          </svg>
        </div>

        <div className="container-x">
          <MotionDiv initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px'}} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="neon-panel relative overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_14%_45%,rgba(252,44,156,.26),transparent_48%),radial-gradient(ellipse_at_88%_35%,rgba(2,183,253,.24),transparent_48%),linear-gradient(125deg,#140A34_0%,#0B0822_52%,#0B163A_100%)]">
            <div className="grid items-stretch lg:grid-cols-12">
              {/* Left side: full-bleed cosmic neon theme visual covering entire left edge & height */}
              <div className="relative flex min-h-[340px] min-w-0 flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_24%_28%,rgba(252,44,156,.42),transparent_56%),radial-gradient(ellipse_at_82%_78%,rgba(2,183,253,.36),transparent_58%),linear-gradient(155deg,#1B0A40_0%,#0B0624_52%,#0A1A44_100%)] p-6 sm:p-10 lg:col-span-5 lg:min-h-full lg:border-r lg:border-white/10">
                <div className="hero-grid absolute inset-0 opacity-60" aria-hidden />
                <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-85" viewBox="0 0 480 580" preserveAspectRatio="xMidYMid slice" aria-hidden>
                  <defs>
                    <linearGradient id="faq-beam" x1="0.15" y1="0" x2="0.85" y2="1">
                      <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.45"/>
                      <stop offset="60%" stopColor="#9946FD" stopOpacity="0.16"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
                    </linearGradient>
                    <linearGradient id="faq-orb-ring" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FFE600" stopOpacity="0.85"/>
                      <stop offset="48%" stopColor="#FC2C9C" stopOpacity="0.85"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.9"/>
                    </linearGradient>
                    <linearGradient id="faq-silk" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.9"/>
                      <stop offset="50%" stopColor="#B537FF" stopOpacity="0.7"/>
                      <stop offset="100%" stopColor="#02B7FD" stopOpacity="0.9"/>
                    </linearGradient>
                  </defs>
                  <polygon points="-20,0 160,0 380,580 70,580" fill="url(#faq-beam)" opacity="0.42"/>
                  <polygon points="310,0 500,0 280,580 120,580" fill="url(#faq-beam)" opacity="0.22"/>
                  <circle cx="240" cy="210" r="132" fill="none" stroke="url(#faq-orb-ring)" strokeWidth="1.2" opacity="0.55" strokeDasharray="6 6"/>
                  <circle cx="240" cy="210" r="102" fill="none" stroke="#02B7FD" strokeWidth="1" opacity="0.5"/>
                  <ellipse cx="240" cy="210" rx="164" ry="52" transform="rotate(-18 240 210)" fill="none" stroke="url(#faq-silk)" strokeWidth="1.4" opacity="0.65"/>
                  <ellipse cx="240" cy="210" rx="150" ry="44" transform="rotate(14 240 210)" fill="none" stroke="#02B7FD" strokeWidth="1" opacity="0.45"/>
                  <path d="M-20 420 C120 350, 290 480, 500 375" fill="none" stroke="url(#faq-silk)" strokeWidth="2.2"/>
                  <path d="M-20 462 C140 398, 310 515, 500 420" fill="none" stroke="url(#faq-silk)" strokeWidth="1.2" opacity="0.6"/>
                  <path d="M0 308 H120 L138 308 L152 276 L168 336 L184 294 L198 308 H480" fill="none" stroke="#00F0FF" strokeWidth="1.3" opacity="0.55"/>
                </svg>

                {/* Centered crest artwork using brand mark & theme rings */}
                <div className="relative flex flex-1 flex-col items-center justify-center py-6" aria-hidden>
                  <div className="relative grid h-36 w-36 place-items-center rounded-full border border-[#FC2C9C]/65 bg-[radial-gradient(circle,rgba(252,44,156,.22)_0%,rgba(14,8,42,.82)_72%)] sm:h-44 sm:w-44">
                    <div className="grid h-28 w-28 place-items-center rounded-full border border-[#02B7FD]/60 bg-[#0B0624]/60 sm:h-32 sm:w-32">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={BRAND_MARK} alt="" className="h-20 w-auto object-contain sm:h-24"/>
                    </div>
                  </div>
                  <div className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[#7CE5FF]">{ev.name} · Help Desk</div>
                </div>

                {/* Foreground FAQ Heading & CTA */}
                <div className="relative">
                  <div className="mb-3 flex max-w-xs items-center gap-3">
                    <HelpCircle className="h-5 w-5 shrink-0 text-[#FDBA45]"/>
                    <span className="h-px flex-1 bg-[linear-gradient(90deg,rgba(253,205,13,.65),rgba(252,44,156,.45),transparent)]"/>
                  </div>
                  <div className="eyebrow mb-3">FAQ</div>
                  <h2 className="font-display text-2xl font-extrabold leading-[1.12] tracking-[0.01em] text-white sm:text-3xl xl:text-[36px]">
                    Questions, <span className="bg-[linear-gradient(100deg,#FF4FD8,#FC2C9C_48%,#00F0FF)] bg-clip-text text-transparent">answered</span>
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#A6DCF7]">
                    Quick answers on registration, workshops, payments and digital passes. Can’t find what you need?
                  </p>
                  <Link href="/contact" className="btn-primary mt-5 w-full sm:w-auto">Contact the organisers <ArrowRight className="h-4 w-4"/></Link>
                </div>
              </div>

              {/* Right side: FAQ accordion */}
              <div className="flex min-w-0 flex-col justify-center p-4 sm:p-8 lg:col-span-7 lg:p-10">
                <FaqList items={fq} />
              </div>
            </div>
          </MotionDiv>
        </div>
      </section>

      {/* ───────────── Venue & contact ───────────── */}
      <section className="py-20 sm:py-24">
        <div className="container-x">
          <ScrollReveal>
            <SectionTitle eyebrow="Venue" title="Getting to the campus"/>
          </ScrollReveal>
          <VenueBlock ev={ev} />
          <div className="mt-12"><ContactBlock ev={ev} /></div>
        </div>
      </section>

      {/* ───────────── Final CTA (Reserved Seat Banner) ───────────── */}
      <section className="relative isolate overflow-hidden pb-16 pt-8 sm:pb-24">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
          <svg className="absolute -left-10 top-0 h-56 w-full max-w-2xl opacity-75" viewBox="0 0 700 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="cta-wave-l" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FC2C9C" stopOpacity="0.9"/>
                <stop offset="55%" stopColor="#9946FD" stopOpacity="0.55"/>
                <stop offset="100%" stopColor="#02B7FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M-20 80 C140 120, 260 20, 480 40 C580 50, 640 20, 700 0" fill="none" stroke="url(#cta-wave-l)" strokeWidth="2.2"/>
            <path d="M-20 140 C160 175, 290 85, 520 95" fill="none" stroke="url(#cta-wave-l)" strokeWidth="1.2" opacity="0.6"/>
          </svg>
          <svg className="absolute bottom-0 right-0 h-56 w-full max-w-xl opacity-75" viewBox="0 0 600 220" preserveAspectRatio="none">
            <defs>
              <linearGradient id="cta-wave-r" x1="1" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#02B7FD" stopOpacity="0.85"/>
                <stop offset="50%" stopColor="#FC2C9C" stopOpacity="0.5"/>
                <stop offset="100%" stopColor="#9946FD" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M620 60 C460 140, 320 120, 120 220" fill="none" stroke="url(#cta-wave-r)" strokeWidth="2"/>
            <path d="M620 100 C470 170, 340 155, 190 220" fill="none" stroke="url(#cta-wave-r)" strokeWidth="1.1" opacity="0.55"/>
          </svg>
        </div>

        <div className="container-x">
          <MotionDiv initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px'}} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="neon-panel relative overflow-hidden rounded-[28px] bg-[#090620]">
            {/* Uploaded auditorium spotlight background */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND_CTA_BG} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"/>
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(95deg,rgba(12,6,34,.72)_0%,rgba(8,6,26,.48)_48%,rgba(10,8,34,.42)_100%)]" aria-hidden/>
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_14%_55%,rgba(252,44,156,.20),transparent_48%),radial-gradient(ellipse_at_88%_30%,rgba(2,183,253,.15),transparent_52%)]" aria-hidden/>

            <div className="relative grid items-center gap-6 px-6 pb-8 pt-10 sm:px-10 sm:py-10 lg:grid-cols-12 lg:px-12 lg:py-8">
              {/* Left: Uploaded transparent neon Reserved Auditorium Chair */}
              <div className="flex items-end justify-center lg:col-span-4 lg:-mb-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={BRAND_RESERVED_CHAIR}
                  alt={`${ev.name} reserved seat`}
                  className="h-44 w-auto max-w-full object-contain sm:h-56 lg:h-[268px]"
                />
              </div>

              {/* Center: Heading, copy, CTAs */}
              <div className="text-center lg:col-span-6 lg:py-6">
                <div className="mx-auto mb-4 flex max-w-xs items-center justify-center gap-4">
                  <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,rgba(253,205,13,.65))]"/>
                  <Stethoscope className="h-7 w-7 shrink-0 text-[#FDBA45]"/>
                  <span className="h-px flex-1 bg-[linear-gradient(90deg,rgba(253,205,13,.65),transparent)]"/>
                </div>
                <h2 className="font-display text-3xl font-extrabold tracking-[0.01em] text-white sm:text-4xl lg:text-[42px]">
                  Secure <span className="bg-[linear-gradient(100deg,#FF4FD8,#FC2C9C_48%,#00F0FF)] bg-clip-text text-transparent">your seat</span>
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-500 sm:text-base">
                  Workshop seats are limited and allotted in the order payments are confirmed.
                </p>
                <div className="mt-7 flex flex-col justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
                  <Link href="/register" className="btn-primary w-full px-7 py-3 sm:w-auto">Register Now <ArrowRight className="h-4 w-4"/></Link>
                  <Link href="/workshops" className="btn-outline w-full px-6 py-3 sm:w-auto"><Users className="h-4 w-4 text-[#D8A6FF]"/> Check Seat Availability</Link>
                </div>
              </div>

              <div className="hidden lg:col-span-2 lg:block" aria-hidden/>
            </div>
          </MotionDiv>
        </div>
      </section>
    </>
  );
}

function SectionTitle({ eyebrow, title, intro }: { eyebrow?: string; title: string; intro?: React.ReactNode }) {
  return (
    <div className="mb-0 max-w-3xl">
      {eyebrow && <div className="eyebrow mb-4">{eyebrow}</div>}
      <h2 className="h-section text-white"><GradientText>{title}</GradientText></h2>
      {intro && <p className="mt-4 text-base leading-relaxed text-slate-500 sm:text-lg">{intro}</p>}
    </div>
  );
}
