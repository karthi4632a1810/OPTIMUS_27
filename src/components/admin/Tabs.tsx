'use client';
import { useState } from 'react';
import { cn } from '@/lib/format';
export function Tabs({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [k, setK] = useState(tabs[0].key);
  return (
    <div>
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1" role="tablist">
        {tabs.map((t) => <button key={t.key} role="tab" aria-selected={k === t.key} onClick={() => setK(t.key)} className={cn('shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition', k === t.key ? 'bg-midnight text-white': 'text-slate-600 hover:bg-slate-100')}>{t.label}</button>)}
      </div>
      {tabs.map((t) => <div key={t.key} hidden={k !== t.key}>{t.content}</div>)}
    </div>
  );
}
