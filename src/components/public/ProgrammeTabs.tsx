'use client';
import { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, CalendarDays, Clock, Coffee, FlaskConical, Layers, MapPin, Mic2, Search, Sparkles, Stethoscope, Trophy, Users } from 'lucide-react';
import { cn, fmtDate, fmtTime } from '@/lib/format';
import { useBookmarks } from '@/components/motion';
import { BRAND_CAMPUS, BRAND_CTA_BG, BRAND_DELEGATE_PASS } from '@/lib/brand';

function sessionArt(s: Session): { src: string; isCutout?: boolean } {
  const title = s.title.toLowerCase();
  if (title.includes('registration') || title.includes('kit')) return { src: BRAND_DELEGATE_PASS, isCutout: true };
  if (s.session_type === 'workshop' || title.includes('workshop')) return { src: '/workshops/emergency-medicine.jpg' };
  if (s.session_type === 'ceremony' || s.session_type === 'keynote' || title.includes('inaugural') || title.includes('valedictory')) return { src: BRAND_CTA_BG };
  if (s.session_type === 'competition' || s.session_type === 'talk' || s.session_type === 'panel') return { src: '/workshops/forensic-medicine.jpg' };
  if (s.session_type === 'break') return { src: BRAND_CAMPUS };
  return { src: BRAND_CTA_BG };
}

export const TYPE: Record<string, { icon: any; cls: string; dot: string; rim: string; bg: string; label: string; track: string }> = {
  keynote: {
    icon: Mic2, label: 'Keynote', track: 'Talks',
    cls: 'border-[#FFE600]/55 bg-[#FFE600]/10 text-[#FFF073]',
    dot: 'border-[#FFE600] bg-[#FFE600]',
    rim: 'border-[#FFE600]/55',
    bg: 'bg-[linear-gradient(105deg,rgba(18,12,48,.92)_0%,rgba(22,12,46,.82)_55%,rgba(255,230,0,.12)_100%)]',
  },
  talk: {
    icon: Mic2, label: 'Talk', track: 'Talks',
    cls: 'border-[#B537FF]/55 bg-[#B537FF]/10 text-[#E0B3FF]',
    dot: 'border-[#B537FF] bg-[#B537FF]',
    rim: 'border-[#B537FF]/55',
    bg: 'bg-[linear-gradient(105deg,rgba(18,12,48,.92)_0%,rgba(26,12,56,.82)_55%,rgba(181,55,255,.18)_100%)]',
  },
  panel: {
    icon: Users, label: 'Panel', track: 'Talks',
    cls: 'border-[#9946FD]/55 bg-[#9946FD]/10 text-[#D3AEFF]',
    dot: 'border-[#9946FD] bg-[#9946FD]',
    rim: 'border-[#9946FD]/55',
    bg: 'bg-[linear-gradient(105deg,rgba(18,12,48,.92)_0%,rgba(22,14,56,.82)_55%,rgba(153,70,253,.18)_100%)]',
  },
  workshop: {
    icon: FlaskConical, label: 'Workshops', track: 'Workshops',
    cls: 'border-[#02B7FD]/60 bg-[#02B7FD]/15 text-[#7CE5FF]',
    dot: 'border-[#02B7FD] bg-[#02B7FD]',
    rim: 'border-[#02B7FD]/65',
    bg: 'bg-[linear-gradient(105deg,rgba(10,16,52,.92)_0%,rgba(10,24,64,.82)_55%,rgba(2,183,253,.22)_100%)]',
  },
  competition: {
    icon: Trophy, label: 'Scientific event', track: 'Competitions',
    cls: 'border-[#FC2C9C]/60 bg-[#FC2C9C]/10 text-[#FF9BD1]',
    dot: 'border-[#FC2C9C] bg-[#FC2C9C]',
    rim: 'border-[#FC2C9C]/60',
    bg: 'bg-[linear-gradient(105deg,rgba(24,10,48,.92)_0%,rgba(34,12,58,.82)_55%,rgba(252,44,156,.2)_100%)]',
  },
  ceremony: {
    icon: Sparkles, label: 'Ceremony', track: 'Ceremonies',
    cls: 'border-[#FB9513]/65 bg-[#FB9513]/15 text-[#FDBA45]',
    dot: 'border-[#FD6535] bg-[#FD6535]',
    rim: 'border-[#FB9513]/60',
    bg: 'bg-[linear-gradient(105deg,rgba(28,12,44,.92)_0%,rgba(38,14,48,.82)_55%,rgba(253,101,53,.2)_100%)]',
  },
  break: {
    icon: Coffee, label: 'Break', track: 'Breaks',
    cls: 'border-white/25 bg-white/[0.06] text-slate-600',
    dot: 'border-slate-400 bg-slate-400',
    rim: 'border-white/20',
    bg: 'bg-[linear-gradient(105deg,rgba(18,14,42,.92)_0%,rgba(14,12,34,.86)_100%)]',
  },
  other: {
    icon: Stethoscope, label: 'General', track: 'General',
    cls: 'border-[#D946EF]/60 bg-[#D946EF]/15 text-[#F0ABFC]',
    dot: 'border-[#D946EF] bg-[#D946EF]',
    rim: 'border-[#D946EF]/60',
    bg: 'bg-[linear-gradient(105deg,rgba(24,12,52,.92)_0%,rgba(34,14,62,.82)_55%,rgba(217,70,239,.2)_100%)]',
  },
};

const TRACK_ICON: Record<string, any> = {
  all: Layers,
  General: Stethoscope,
  Workshops: FlaskConical,
  Competitions: Trophy,
  Ceremonies: Users,
  Breaks: Coffee,
  Talks: Mic2,
};

export interface Session { id: string; session_date: string; start_time: string; end_time: string; title: string; speaker: string | null; venue: string | null; session_type: string; description: string | null }

export function ProgrammeTabs({ sessions }: { sessions: Session[] }) {
  const days = useMemo(() => [...new Set(sessions.map((s) => s.session_date))], [sessions]);
  const tracks = useMemo(() => [...new Set(sessions.map((s) => (TYPE[s.session_type] ?? TYPE.other).track))], [sessions]);
  const [day, setDay] = useState<string>(days[0] ?? '');
  const [track, setTrack] = useState<string>('all');
  const [q, setQ] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const { saved, toggle } = useBookmarks();
  if (!days.length) return <p className="text-slate-500">The programme will be published soon.</p>;
  const list = sessions.filter((s) => {
    const tr = (TYPE[s.session_type] ?? TYPE.other).track;
    if (savedOnly ? !saved.includes(s.id) : day && s.session_date !== day) return false;
    if (track !== 'all'&& tr !== track) return false;
    if (q && !`${s.title} ${s.speaker ?? ''} ${s.venue ?? ''} ${s.description ?? ''}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="mb-7 flex flex-col gap-4">
        {/* Day selector capsule + My schedule button */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Programme days" className="inline-flex w-full overflow-x-auto rounded-2xl border border-white/15 bg-[#0D0924]/85 p-1 backdrop-blur-xl sm:w-auto">
            {days.map((d, i) => {
              const on = !savedOnly && d === day;
              return (
                <button
                  key={d}
                  role="tab"
                  aria-selected={on}
                  onClick={() => { setDay(d); setSavedOnly(false); }}
                  className={cn(
                    'flex flex-1 shrink-0 items-center justify-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-[background,border-color,color] duration-300 sm:flex-none sm:px-5',
                    on
                      ? 'border border-white/25 bg-[linear-gradient(105deg,#FC2C9C_0%,#9946FD_52%,#02B7FD_100%)] text-white'
                      : 'border border-transparent text-slate-500 hover:bg-white/[0.05] hover:text-white',
                    i > 0 && !on && 'sm:border-l-white/10',
                  )}
                >
                  <CalendarDays className={cn('h-4 w-4 shrink-0', on ? 'text-white': 'text-[#7CBCE0]')}/>
                  <span className="leading-tight">
                    <span className={cn('block font-display text-[9px] font-bold uppercase tracking-[0.18em]', on ? 'text-white/90': 'text-slate-400')}>Day {i + 1}</span>
                    <span className="block whitespace-nowrap text-xs font-bold sm:text-[13px]">{fmtDate(d, { weekday: 'short', day: '2-digit', month: 'short'})}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <button onClick={() => setSavedOnly((x) => !x)} aria-pressed={savedOnly}
            className={cn('neon-outline inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] transition-colors duration-300 sm:w-auto', savedOnly ? 'border-[#02B7FD]/65 bg-[#02B7FD]/15 text-[#7CE5FF]': 'border-white/20 bg-[#0D0924]/75 text-white hover:border-transparent')}>
            <BookmarkCheck className="h-4 w-4 shrink-0"/> My schedule{saved.length > 0 && <span className="rounded-full bg-white/15 px-1.5 text-[10px]">{saved.length}</span>}
          </button>
        </div>

        {/* Track pills with icons + search */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by track">
            {['all', ...tracks].map((t) => {
              const TI = TRACK_ICON[t] ?? Layers;
              const on = track === t;
              return (
                <button key={t} onClick={() => setTrack(t)} aria-pressed={on}
                  className={cn('glow-hover inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold', on ? 'border border-white/20 bg-[linear-gradient(105deg,#FC2C9C,#9946FD,#02B7FD)] text-white': 'border border-white/15 bg-[#0D0924]/70 text-slate-500 hover:border-transparent hover:text-white')}>
                  <TI className="h-3.5 w-3.5"/>{t === 'all'? 'All tracks': t}
                </button>
              );
            })}
          </div>
          <div className="relative lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#7CBCE0]"/>
            <input aria-label="Search sessions" className="input input-sm w-full rounded-full pl-9" placeholder="Search sessions, speakers…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      {savedOnly && <div className="mb-4 text-xs text-slate-400">Showing sessions you saved on this device. Saved sessions also appear in your delegate portal.</div>}
      {list.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500">{savedOnly ? 'No saved sessions yet. Tap the bookmark on any session to save it.': 'No sessions match these filters.'}</div>
      ) : (
        <ol role="tabpanel" className="relative space-y-4 before:absolute before:bottom-4 before:left-[7.25rem] before:top-4 before:hidden before:w-[2px] before:bg-[linear-gradient(180deg,#D946EF,#02B7FD_50%,#FD6535)] before:opacity-75 sm:before:block">
          {list.map((s) => {
            const t = TYPE[s.session_type] ?? TYPE.other;
            const Icon = t.icon;
            const isSaved = saved.includes(s.id);
            return (
              <li key={s.id} className="relative grid gap-2.5 sm:grid-cols-[7rem_1fr] sm:gap-8">
                <div className="flex items-baseline gap-2 pt-1 text-sm font-semibold tabular-nums text-white sm:block sm:pt-5 sm:text-right">
                  <span className="font-display text-[13px] font-bold text-white sm:text-sm">{fmtTime(s.start_time)}</span>
                  <span className="text-xs font-normal text-slate-400 sm:mt-0.5 sm:block">to {fmtTime(s.end_time)}</span>
                </div>
                <span className={cn('absolute left-[6.98rem] top-6 hidden h-3 w-3 rounded-full border-2 ring-4 ring-[#060414] sm:block', t.dot)} aria-hidden />
                <div className={cn('card card-hover relative overflow-hidden rounded-[20px] border p-5 sm:p-6', t.rim, t.bg)}>
                  {/* Thematic right-side visual blended seamlessly into the card */}
                  {(() => {
                    const art = sessionArt(s);
                    return art.isCutout ? (
                      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] items-center justify-end overflow-hidden pr-8 sm:flex" aria-hidden>
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_50%,rgba(252,44,156,.30),rgba(153,70,253,.15)_45%,transparent_75%)]"/>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={art.src} alt="" className="relative h-[132%] w-auto -rotate-6 object-contain opacity-95"/>
                      </div>
                    ) : (
                      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[56%] overflow-hidden sm:block" aria-hidden>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={art.src}
                          alt=""
                          className="h-full w-full object-cover object-right opacity-90 [mask-image:linear-gradient(to_left,rgba(0,0,0,1)_36%,rgba(0,0,0,.55)_68%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_left,rgba(0,0,0,1)_36%,rgba(0,0,0,.55)_68%,transparent_100%)]"
                        />
                      </div>
                    );
                  })()}

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold', t.cls)}>
                      <Icon className="h-3.5 w-3.5"/>{t.label}
                    </span>
                    <button onClick={() => toggle(s.id)} aria-pressed={isSaved} aria-label={isSaved ? `Remove ${s.title} from my schedule`: `Save ${s.title} to my schedule`}
                      className={cn('neon-outline inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors duration-300', isSaved ? 'border-[#02B7FD]/60 bg-[#02B7FD]/15 text-[#7CE5FF]': 'border-white/25 bg-[#0A071E]/75 text-white hover:border-transparent')}>
                      {isSaved ? <BookmarkCheck className="h-3.5 w-3.5"/> : <Bookmark className="h-3.5 w-3.5"/>}{isSaved ? 'Saved': 'Save'}
                    </button>
                  </div>
                  <h3 className="relative z-10 mt-3 font-display text-base font-bold text-white sm:pr-56 sm:text-xl">{s.title}</h3>
                  {s.description && <p className="relative z-10 mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-500 sm:pr-56 sm:text-sm">{s.description}</p>}
                  <div className="relative z-10 mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 sm:pr-52 sm:text-[13px]">
                    {s.speaker && <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#C084FC]"/>{s.speaker}</span>}
                    {s.speaker && (s.venue || !savedOnly) && <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden/>}
                    {s.venue && <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#FF85DC]"/>{s.venue}</span>}
                    {s.venue && !savedOnly && <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden/>}
                    {!savedOnly && <span className="flex items-center gap-1.5 text-slate-400"><CalendarDays className="h-3.5 w-3.5 text-[#69D8FF]"/>{fmtDate(s.session_date, { day: '2-digit', month: 'short'})}</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
