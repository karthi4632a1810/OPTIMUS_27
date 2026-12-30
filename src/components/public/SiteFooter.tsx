import Link from 'next/link';
import { ArrowRight, AtSign as Instagram, Building2, CalendarDays, ChevronRight, Mail, MapPin, Phone } from 'lucide-react';
import type { EventRow } from '@/lib/event';
import { fmtDate } from '@/lib/format';
import { BRAND_MARK } from '@/lib/brand';

export function SiteFooter({ ev }: { ev: EventRow }) {
  return (
    <footer className="relative mt-6 overflow-hidden bg-[linear-gradient(180deg,rgba(8,5,24,.88),#050312)] no-print">
      <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#FDCD0D,#FC2C9C,#9946FD,#02B7FD,transparent)]"/>
      {/* Flowing corner silk neon curves */}
      <svg className="pointer-events-none absolute bottom-0 left-0 h-44 w-72 opacity-65" viewBox="0 0 300 180" preserveAspectRatio="none" aria-hidden>
        <path d="M-10 40 C60 110, 140 120, 260 190" fill="none" stroke="#9946FD" strokeWidth="1.6"/>
        <path d="M-10 85 C70 140, 150 150, 230 190" fill="none" stroke="#FC2C9C" strokeWidth="1" opacity="0.6"/>
      </svg>
      <svg className="pointer-events-none absolute bottom-0 right-0 h-44 w-72 opacity-65" viewBox="0 0 300 180" preserveAspectRatio="none" aria-hidden>
        <path d="M310 55 C230 110, 160 135, 50 190" fill="none" stroke="#02B7FD" strokeWidth="1.8"/>
        <path d="M310 95 C240 135, 180 160, 110 190" fill="none" stroke="#218EFD" strokeWidth="1" opacity="0.6"/>
      </svg>

      <div className="container-x relative grid gap-9 py-12 sm:py-16 md:grid-cols-12 md:gap-0">
        {/* Brand column */}
        <div className="md:col-span-5 md:border-r md:border-white/10 md:pr-10">
          <Link href="/" className="group inline-flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND_MARK} alt={`${ev.name} logo`} className="logo-glow h-14 w-auto shrink-0 object-contain" loading="lazy"/>
            <div className="font-display text-2xl font-extrabold tracking-wide text-white transition-colors duration-300 group-hover:text-[#00F0FF]">{ev.name}</div>
          </Link>
          <div className="mt-2 font-display text-sm font-bold tracking-wide">
            <span className="text-[#FFE600]">Learn. </span>
            <span className="text-[#FF4FD8]">Grow. </span>
            <span className="text-[#00F0FF]">Transform.</span>
          </div>
          <div className="my-4 h-[2px] w-10 bg-[linear-gradient(90deg,#FDCD0D,#FC2C9C,#02B7FD)]"/>
          <ul className="grid gap-2 text-sm text-slate-500">
            {ev.institution_name && <li className="flex items-start gap-2.5"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7CBCE0]"/><span className="font-semibold text-white/90">{ev.institution_name}</span></li>}
            <li className="flex items-center gap-2.5"><CalendarDays className="h-4 w-4 shrink-0 text-[#C084FC]"/><span>{fmtDate(ev.start_date)} – {fmtDate(ev.end_date)}</span></li>
            {ev.venue_name && <li className="flex items-center gap-2.5"><MapPin className="h-4 w-4 shrink-0 text-[#FF85DC]"/><span>{ev.venue_name}, Chennai</span></li>}
          </ul>
          <Link href="/register" className="btn-primary mt-6 w-full sm:w-auto">Register Now <ArrowRight className="h-4 w-4"/></Link>
        </div>

        {/* Explore column */}
        <div className="md:col-span-3 md:border-r md:border-white/10 md:px-8">
          <div className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-white">Explore</div>
          <div className="mb-5 mt-2 h-[2px] w-8 bg-[linear-gradient(90deg,#FC2C9C,#02B7FD)]"/>
          <ul className="grid gap-2.5 text-sm">
            {[['About the event', '/about'], ['Workshops', '/workshops'], ['Scientific programme', '/programme'], ['Events', '/events'], ['Speakers & faculty', '/speakers'], ['Organising committee', '/committee'], ['Venue', '/venue']].map(([l, h]) => (
              <li key={h}>
                <Link className="group inline-flex items-center gap-2 text-slate-500 transition-colors duration-300 ease-premium hover:text-white" href={h}>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#7CBCE0] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-[#00F0FF]"/>
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact column */}
        <div className="md:col-span-4 md:pl-10">
          <div className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-white">Contact</div>
          <div className="mb-5 mt-2 h-[2px] w-8 bg-[linear-gradient(90deg,#02B7FD,#FC2C9C)]"/>
          <ul className="grid gap-3.5 text-sm text-slate-500">
            {ev.contact_email && <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#02B7FD]"/><a className="break-all transition hover:text-white" href={`mailto:${ev.contact_email}`}>{ev.contact_email}</a></li>}
            {ev.contact_phone && <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#69D8FF]"/><a className="transition hover:text-white" href={`tel:${ev.contact_phone.replace(/\s/g, '')}`}>{ev.contact_phone}</a></li>}
            {ev.venue_address && <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00F0FF]"/><span>{ev.venue_address}</span></li>}
            {ev.instagram_url && <li className="flex gap-3"><Instagram className="mt-0.5 h-4 w-4 shrink-0 text-[#FF85DC]"/><a className="transition hover:text-white" href={ev.instagram_url} target="_blank" rel="noreferrer">Instagram</a></li>}
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <div>© {ev.year} {ev.institution_name}. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link className="transition hover:text-white" href="/policies/privacy">Privacy policy</Link>
            <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden/>
            <Link className="transition hover:text-white" href="/policies/cancellation">Registration & cancellation policy</Link>
            <span className="hidden h-3 w-px bg-white/20 sm:inline-block" aria-hidden/>
            <Link className="transition hover:text-white" href="/contact">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
