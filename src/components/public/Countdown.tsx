'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Layers, Users } from 'lucide-react';

const TILE_RIMS = [
  'border-[#FC2C9C]/65 bg-[linear-gradient(170deg,rgba(252,44,156,.14),rgba(14,10,36,.72))]',
  'border-[#02B7FD]/65 bg-[linear-gradient(170deg,rgba(2,183,253,.14),rgba(14,10,36,.72))]',
  'border-[#218EFD]/65 bg-[linear-gradient(170deg,rgba(33,142,253,.14),rgba(14,10,36,.72))]',
  'border-[#B537FF]/65 bg-[linear-gradient(170deg,rgba(181,55,255,.15),rgba(14,10,36,.72))]',
];

export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = now == null ? 0 : Math.max(0, new Date(target).getTime() - now);
  const parts = [
    ['Days', Math.floor(diff / 86400000)],
    ['Hours', Math.floor((diff / 3600000) % 24)],
    ['Minutes', Math.floor((diff / 60000) % 60)],
    ['Seconds', Math.floor((diff / 1000) % 60)],
  ] as const;
  if (now != null && diff === 0) return <div className="text-sm font-semibold text-[#69D8FF]">The event is underway — welcome!</div>;
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-2.5" role="timer" aria-label="Time until the event starts">
      {parts.map(([l, v], i) => {
        const val = now == null ? '--': String(v).padStart(2, '0');
        return (
          <div key={l} className={`tile-glow relative overflow-hidden rounded-xl border px-1 py-3 text-center backdrop-blur-xl sm:rounded-2xl sm:px-2 sm:py-3.5 ${TILE_RIMS[i]}`}>
            <div className="relative h-8 overflow-hidden font-display text-xl font-bold tabular-nums text-white sm:h-10 sm:text-[30px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={val} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-0 block">
                  {val}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="mt-1 truncate text-[8.5px] font-bold uppercase tracking-[0.06em] text-slate-500 sm:text-[10px] sm:tracking-[0.14em]">{l}</div>
          </div>
        );
      })}
    </div>
  );
}

const STAT_ICONS = [CalendarDays, Layers, Users];
const STAT_ICON_TONES = ['border-[#FC2C9C]/45 bg-[#FC2C9C]/10 text-[#FF8ED0]', 'border-[#02B7FD]/45 bg-[#02B7FD]/10 text-[#69D8FF]', 'border-[#B537FF]/45 bg-[#B537FF]/10 text-[#D8A6FF]'];

export function CountdownCard({ target, open, statusLabel, closes, stats }: {
  target: string | null; open: boolean; statusLabel: string; closes?: string | null;
  stats?: { label: string; value: string | number }[];
}) {
  return (
    <div className="neon-panel relative overflow-hidden rounded-[24px] p-4 sm:rounded-[26px] sm:p-6">
      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/90 sm:tracking-[0.2em]">Event begins in</div>
        <span className={`badge ${open ? 'border-[#02B7FD]/55 bg-[#02B7FD]/10 text-[#7CE5FF]': 'border-white/15 text-slate-400'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-[#02E8A8]': 'bg-slate-400'}`} />{statusLabel}
        </span>
      </div>
      <div className="relative mt-4 sm:mt-5">{target && <Countdown target={target} />}</div>
      {stats && stats.length > 0 && (
        <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-5 sm:mt-6 sm:gap-3">
          {stats.map((s, i) => {
            const Icon = STAT_ICONS[i % STAT_ICONS.length];
            return (
              <div key={s.label} className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:items-start sm:gap-2.5 sm:text-left">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${STAT_ICON_TONES[i % STAT_ICON_TONES.length]}`}>
                  <Icon className="h-4 w-4"/>
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="font-display text-lg font-bold tabular-nums text-white sm:text-2xl">{s.value}</div>
                  <div className="mt-0.5 text-[10px] font-medium leading-tight text-slate-500 sm:text-[11px]">{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {closes && <p className="relative mt-4 text-center text-xs text-slate-400">Registration closes {closes}</p>}
    </div>
  );
}
