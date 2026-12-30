'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Download } from 'lucide-react';
import { DateRange, download, useToast } from './kit';
export function FinanceFilters() {
  const r = useRouter(); const sp = useSearchParams();
  const from = sp.get('from') ?? '', to = sp.get('to') ?? '';
  return <DateRange from={from} to={to} onChange={(f, t) => r.push(`?${new URLSearchParams(Object.fromEntries(Object.entries({ from: f, to: t }).filter(([, v]) => v)))}`)} />;
}
export function XlsxButton({ report, label = 'Excel', primary }: { report: string; label?: string; primary?: boolean }) {
  const sp = useSearchParams(); const t = useToast();
  const p = new URLSearchParams(Object.fromEntries([['from', sp.get('from') ?? ''], ['to', sp.get('to') ?? '']].filter(([, v]) => v)));
  return <button className={primary ? 'btn-primary': 'btn-outline btn-sm'} onClick={() => download(`/api/admin/reports/${report}?${p}`).catch((e) => t.err(e.message))}><Download className="h-3.5 w-3.5"/>{label}</button>;
}
