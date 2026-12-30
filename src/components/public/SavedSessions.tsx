'use client';
import { useEffect, useState } from 'react';
import { Bookmark, Clock } from 'lucide-react';
import { cn, fmtDate, fmtTime } from '@/lib/format';
import { BOOKMARK_KEY } from '@/components/motion';

type Session = { id: string; session_date: string; start_time: string; end_time: string; title: string; speaker: string | null; venue: string | null; session_type: string };

export function SavedSessions({ sessions }: { sessions: Session[] }) {
  const [saved, setSaved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(BOOKMARK_KEY); if (raw) setSaved(JSON.parse(raw)); } catch {}
    setReady(true);
  }, []);
  function remove(id: string) {
    const next = saved.filter((x) => x !== id);
    setSaved(next);
    try { localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next)); } catch {}
  }
  const items = sessions.filter((s) => saved.includes(s.id)).sort((a, b) => `${a.session_date}${a.start_time}`.localeCompare(`${b.session_date}${b.start_time}`));
  return (
    <div className="neon-panel rounded-[22px] p-6">
      <div className="mb-1 flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFE600]"><Bookmark className="h-4 w-4 text-[#00F0FF]"/>My saved sessions</div>
      <p className="mb-4 text-xs text-slate-500">Sessions you bookmarked on the <a href="/programme" className="font-semibold text-[#00F0FF] underline-offset-2 hover:underline">programme page</a> on this device.</p>
      {!ready ? null : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-4 py-5 text-sm text-slate-400">Nothing saved yet. Open the scientific programme and tap “Save” on the sessions you want to attend.</div>
      ) : (
        <ul className="grid gap-2.5">
          {items.map((s) => (
            <li key={s.id} className={cn('flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm')}>
              <div className="min-w-0">
                <div className="font-medium text-white">{s.title}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-400">
                  <span>{fmtDate(s.session_date, { weekday: 'short', day: '2-digit', month: 'short'})}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3"/>{fmtTime(s.start_time)} – {fmtTime(s.end_time)}</span>
                  {s.venue && <span>{s.venue}</span>}
                </div>
                {s.speaker && <div className="mt-0.5 text-xs text-slate-500">{s.speaker}</div>}
              </div>
              <button onClick={() => remove(s.id)} className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-400 transition hover:border-[rgba(251,113,133,.5)] hover:text-[#FDA4AF]">Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
