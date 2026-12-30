'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { api, Field, Spinner, UploadButton, useToast } from './kit';

type F = { name: string; label: string; type?: 'text'| 'textarea'| 'date'| 'datetime'| 'image'| 'file'| 'number'| 'bool'| 'url'; span?: boolean; hint?: string };
const toLocal = (v: string | null) => {
  if (!v) return '';
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(v));
  const g = (t: string) => p.find((x) => x.type === t)?.value;
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour') === '24'? '00': g('hour')}:${g('minute')}`;
};

export function EventForm({ event, groups }: { event: any; groups: { title: string; fields: F[] }[] }) {
  const t = useToast();
  const router = useRouter();
  const init = Object.fromEntries(groups.flatMap((g) => g.fields).map((f) => [f.name, f.type === 'datetime'? toLocal(event[f.name]) : event[f.name] ?? (f.type === 'bool'? false : '')]));
  const [v, setV] = useState<Record<string, any>>(init);
  const [busy, setBusy] = useState(false);
  const dirty = Object.keys(v).filter((k) => JSON.stringify(v[k]) !== JSON.stringify(init[k]));
  const save = async () => {
    setBusy(true);
    try { await api('/api/admin/event', { method: 'PATCH', json: Object.fromEntries(dirty.map((k) => [k, v[k]])) }); t.ok('Saved — changes are live on the website'); router.refresh(); }
    catch (e: any) { t.err(e.message); } finally { setBusy(false); }
  };
  const input = (f: F) => {
    const set = (x: any) => setV({ ...v, [f.name]: x });
    switch (f.type) {
      case 'textarea': return <textarea className="input min-h-[110px]" value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'date': return <input type="date" className="input input-sm" value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'datetime': return <input type="datetime-local" className="input input-sm" value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'number': return <input type="number" min={0} step="any" className="input input-sm" value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} />;
      case 'image': return <UploadButton value={v[f.name] || null} onChange={set} folder="event"/>;
      case 'file': return <UploadButton value={v[f.name] || null} onChange={set} kind="file" folder="event" label="Upload PDF"/>;
      case 'bool': return <label className="flex items-center gap-2 pt-1 text-sm"><input type="checkbox" className="h-4 w-4 rounded" checked={!!v[f.name]} onChange={(e) => set(e.target.checked)} />{f.hint}</label>;
      default: return <input className="input input-sm" value={v[f.name] ?? ''} onChange={(e) => set(e.target.value)} />;
    }
  };
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.title} className="card p-6">
          <h2 className="mb-4 font-semibold">{g.title}</h2>
          <div className="grid gap-4 md:grid-cols-2">{g.fields.map((f) => <Field key={f.name} label={f.label} hint={f.type === 'bool'? undefined : f.hint} className={f.span || f.type === 'textarea'? 'md:col-span-2': ''}>{input(f)}</Field>)}</div>
        </section>
      ))}
      <div className="sticky bottom-4 z-10 flex items-center justify-end gap-3 rounded-2xl border border-[#B537FF]/45 bg-[#0D0924]/95 p-3 backdrop-blur-xl">
        <span className="text-sm text-slate-400">{dirty.length ? `${dirty.length} unsaved change(s)`: 'All changes saved'}</span>
        <button className="btn-primary" disabled={!dirty.length || busy} onClick={save}>{busy ? <Spinner /> : <Save className="h-4 w-4"/>}Save changes</button>
      </div>
    </div>
  );
}
