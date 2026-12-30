import { requirePage } from '@/lib/auth';
import { getActiveEvent } from '@/lib/event';
import { isTestDatabase } from '@/lib/db';
import { razorpayConfigured, razorpayIsTestKey } from '@/lib/razorpay';
import { storageMode } from '@/lib/storage';
import { PageHeader, Badge } from '@/components/ui';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { AuditLog } from '@/components/admin/AuditLog';
export default async function Settings() {
  await requirePage('settings.manage');
  const ev = await getActiveEvent();
  const integ = [
    ['Database', isTestDatabase() ? 'Embedded test database (data/pglite)': 'PostgreSQL (DATABASE_URL)', !isTestDatabase()],
    ['File storage', storageMode() === 'supabase'? 'Supabase Storage': 'Local disk (data/uploads)', storageMode() === 'supabase'],
    ['Razorpay', razorpayConfigured() ? (razorpayIsTestKey() ? 'Configured — TEST keys': 'Configured — LIVE keys') : 'Not configured (online payments hidden)', razorpayConfigured() && !razorpayIsTestKey()],
    ['Razorpay webhook', process.env.RAZORPAY_WEBHOOK_SECRET ? 'Secret configured': 'Not configured', !!process.env.RAZORPAY_WEBHOOK_SECRET],
    ['Email (Resend)', process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? `Configured · ${process.env.EMAIL_FROM}`: 'Not configured — emails are logged as skipped', !!process.env.RESEND_API_KEY],
    ['WhatsApp Cloud API', process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID ? 'Configured': 'Not configured — messages are logged as skipped', !!process.env.WHATSAPP_TOKEN],
    ['Public URL', process.env.APP_URL ?? 'APP_URL not set (links use http://localhost:3000)', !!process.env.APP_URL],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Registration rules, payment configuration and integrations."/>
      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Integrations</h2>
        <p className="mb-4 text-xs text-slate-500">Credentials are read from server environment variables only — they are never stored in the database or shown here. See README › Configuration.</p>
        <ul className="divide-y divide-slate-100">{integ.map(([k, v, ok]) => <li key={k} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="font-medium">{k}</span><span className="flex items-center gap-2 text-right text-slate-600">{v}<Badge tone={ok ? 'green': 'amber'}>{ok ? 'Ready': 'Action needed'}</Badge></span></li>)}</ul>
      </section>
      <SettingsForm event={ev} />
      <AuditLog />
    </div>
  );
}
