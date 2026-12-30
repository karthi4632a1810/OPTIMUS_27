'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import * as Icons from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn, ROLE_LABEL } from '@/lib/format';
import { ToastProvider } from './kit';
import { BRAND_MARK } from '@/lib/brand';

type Nav = { href: string; label: string; icon: string };

export function AdminShell({ nav, user, eventName, testMode, children }: { nav: Nav[]; user: { name: string; email: string; role: string }; eventName: string; testMode: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const logout = async () => { await fetch('/api/admin/logout', { method: 'POST'}); router.push('/admin/login'); router.refresh(); };
  const Side = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_MARK} alt="" className="logo-glow h-9 w-auto shrink-0 object-contain"/>
        <div className="min-w-0 leading-tight"><div className="truncate text-sm font-bold text-white">{eventName}</div><div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FDBA45]">Admin portal</div></div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Admin">
        {nav.map((n) => {
          const I = (Icons as any)[n.icon] ?? Icons.Circle;
          const active = n.href === '/admin'? path === '/admin': path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className={cn('neon-outline group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-[background-color,color] duration-300 ease-premium', active ? 'border border-[rgba(2,183,253,.45)] bg-[linear-gradient(100deg,rgba(153,70,253,.28),rgba(252,44,156,.18),transparent)] text-white': 'text-slate-400 hover:bg-white/[0.05] hover:text-white')}>
              <I className={cn('h-[18px] w-[18px]', active ? 'text-[#69D8FF]': 'text-slate-500 group-hover:text-slate-300')} />{n.label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#02B7FD]"/>}
            </Link>
          );
        })}
        <Link href="/checkin" className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2.5 text-[13px] font-medium text-slate-300 hover:bg-white/5 hover:text-white"><Icons.QrCode className="h-[18px] w-[18px] text-[#FDBA45]"/>Check-in portal</Link>
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-400 hover:bg-white/5 hover:text-white"><Icons.ExternalLink className="h-[18px] w-[18px] text-slate-500"/>View website</Link>
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#9946FD,#02B7FD)] text-xs font-bold text-[#0D0417]">{user.name.split(' ').map((s) => s[0]).slice(0, 2).join('')}</div>
          <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-sm font-semibold text-white">{user.name}</div><div className="truncate text-[11px] text-slate-400">{ROLE_LABEL[user.role]}</div></div>
        </div>
        <button onClick={logout} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-400 hover:bg-white/5 hover:text-white"><Icons.LogOut className="h-[18px] w-[18px]"/>Logout</button>
      </div>
    </div>
  );
  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#0D0417] text-slate-200">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-[#160726]/95 lg:block">{Side}</aside>
        {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-[#0D0417]/80 backdrop-blur-sm" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 border-r border-white/10 bg-[#160726]">{Side}</aside></div>}
        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/10 bg-[#0D0417]/80 px-4 backdrop-blur-2xl sm:px-6">
            <button className="grid h-9 w-9 place-items-center rounded-lg text-white transition hover:bg-white/10 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icons.Menu className="h-5 w-5"/></button>
            <div className="min-w-0 flex-1 truncate text-sm font-medium text-white">{nav.find((n) => (n.href === '/admin'? path === '/admin': path.startsWith(n.href)))?.label ?? 'Admin'}</div>
            {testMode && <span className=" badge border-[rgba(251,191,36,.4)] bg-[rgba(245,158,11,.15)] text-[#FCD34D]" title="Embedded test database in use; configure DATABASE_URL for production">TEST MODE</span>}
            <span className="hidden text-xs text-slate-500 sm:inline">{user.email}</span>
          </header>
          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
