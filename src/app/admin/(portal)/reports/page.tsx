import { Suspense } from 'react';
import { FileSpreadsheet, Lock } from 'lucide-react';
import { requirePage } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { REPORTS } from '@/lib/excel';
import { XlsxButton, FinanceFilters } from '@/components/admin/FinanceFilters';
export default async function Reports() {
  const u = await requirePage('reports.participants');
  const allowed = REPORTS.filter((r) => can(u.role, r.perm));
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">Reports & Excel export</h1><p className="mt-1 text-sm text-slate-500">Genuine .xlsx workbooks generated from live database records: navy headers, frozen header rows, filters, Indian Rupee formats, grand totals and A4 print layout.</p></div>
        <Suspense><FinanceFilters /></Suspense>
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-midnight to-royal p-6 text-white sm:p-8">
        <div className="hero-grid absolute inset-0"/>
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div><div className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Master workbook</div><div className="mt-1 text-xl font-bold">All event data in one multi-sheet Excel file</div><p className="mt-1 max-w-xl text-sm text-slate-300">{allowed.length} sheets you are permitted to see. The date range above applies to date-based sheets.</p></div>
          <Suspense><XlsxButton report="all"label="DOWNLOAD ALL EVENT DATA – EXCEL"primary /></Suspense>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((r) => { const ok = can(u.role, r.perm); return (
          <div key={r.key} className={`card flex items-center justify-between gap-3 p-4 ${ok ? '': 'opacity-50'}`}>
            <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><FileSpreadsheet className="h-5 w-5"/></div><div><div className="text-sm font-semibold">{r.title}</div><div className="text-xs text-slate-500">{r.perm === 'reports.finance'? 'Finance': 'Participants'}{r.filtered ? '· honours date range': ''}</div></div></div>
            {ok ? <Suspense><XlsxButton report={r.key} /></Suspense> : <Lock className="h-4 w-4 text-slate-400"/>}
          </div>); })}
      </div>
      <p className="text-xs text-slate-500">Mobile numbers, registration IDs and transaction references are stored as text. Cell values beginning with formula characters are neutralised. Passwords, tokens and keys are never exported. Every export is recorded in the audit log.</p>
    </div>
  );
}
