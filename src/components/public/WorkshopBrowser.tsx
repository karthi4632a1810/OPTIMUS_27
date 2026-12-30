'use client';
import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { WorkshopCard, PublicWorkshop } from './WorkshopCard';
import { cn, fmtDay, istDateKey } from '@/lib/format';
import { Empty } from '@/components/ui';

export function WorkshopBrowser({ workshops }: { workshops: PublicWorkshop[] }) {
  const [q, setQ] = useState('');
  const [day, setDay] = useState('all');
  const [tier, setTier] = useState('all');
  const [avail, setAvail] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const days = useMemo(() => [...new Set(workshops.map((w) => istDateKey(w.starts_at)))].sort(), [workshops]);
  const list = workshops.filter((w) =>
    (day === 'all'|| istDateKey(w.starts_at) === day) && (tier === 'all'|| w.tier === tier) && (!avail || w.status === 'open'|| w.status === 'few') &&
    (!q || `${w.title} ${w.speciality} ${w.faculty_names}`.toLowerCase().includes(q.toLowerCase())));
  const chip = (on: boolean) => cn('glow-hover rounded-full px-3 py-1.5 text-xs font-medium sm:px-4 sm:py-2 sm:text-sm', on ? 'bg-[linear-gradient(105deg,#9946FD,#218EFD,#02B7FD)] text-white': 'border border-white/10 bg-white/[0.04] text-slate-400 hover:border-[rgba(252,44,156,.4)] hover:text-white');
  const activeCount = (tier !== 'all' ? 1 : 0) + (avail ? 1 : 0) + (q.trim() ? 1 : 0);

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:mb-8 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex flex-wrap gap-2">
          <button className={chip(day === 'all')} onClick={() => setDay('all')}>All days</button>
          {days.map((d, i) => <button key={d} className={chip(day === d)} onClick={() => setDay(d)}>Day {i + 1} · {fmtDay(d)}</button>)}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"/>
              <input className="input input-sm w-full pl-9" placeholder="Search speciality…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <button onClick={() => setShowFilters((x) => !x)} aria-expanded={showFilters}
              className={cn('glow-hover inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition', showFilters || activeCount > 0 ? 'border-[rgba(2,183,253,.5)] bg-[rgba(2,183,253,.12)] text-[#69D8FF]' : 'border-white/15 bg-white/[0.04] text-slate-300 hover:text-white')}>
              <SlidersHorizontal className="h-3.5 w-3.5"/> Filters{activeCount > 0 && <span className="rounded-full bg-white/15 px-1.5 text-[10px]">{activeCount}</span>}
            </button>
          </div>
          <div className={cn(showFilters ? 'flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0' : 'hidden lg:flex lg:items-center lg:gap-3')}>
            <select aria-label="Workshop type" className="input input-sm w-full sm:w-auto" value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="all">All types</option><option value="major">Major workshops</option><option value="minor">Minor workshops</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-400">
              <input type="checkbox" checked={avail} onChange={(e) => setAvail(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-transparent text-[#9946FD] focus:ring-[#02B7FD]"/> Seats available
            </label>
            <div className="relative hidden lg:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"/>
              <input className="input input-sm w-56 pl-9" placeholder="Search speciality…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
        </div>
      </div>
      {list.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((w) => <WorkshopCard key={w.id} w={w} />)}</div> : <Empty title="No workshops match these filters">Try another day or clear the search.</Empty>}
    </>
  );
}
