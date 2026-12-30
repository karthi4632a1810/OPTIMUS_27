import { getActiveEvent } from '@/lib/event';
import { SiteHeader } from '@/components/public/SiteHeader';
import { SiteFooter } from '@/components/public/SiteFooter';
import { BookmarkProvider, PageTransition } from '@/components/motion';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const ev = await getActiveEvent();
  return (
    <BookmarkProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#9946FD] focus:px-5 focus:py-2 focus:text-white">Skip to content</a>
      <SiteHeader name={ev.name} logo={ev.logo_url} edition={ev.edition_label} overHero />
      <main id="main"><PageTransition>{children}</PageTransition></main>
      <SiteFooter ev={ev} />
    </BookmarkProvider>
  );
}
