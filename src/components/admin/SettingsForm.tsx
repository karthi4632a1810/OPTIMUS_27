'use client';
import { EventForm } from './EventForm';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, Spinner, useToast, UploadButton } from './kit';
const MODES = [['gateway', 'Online payment gateway (Razorpay)'], ['upi', 'UPI'], ['qr', 'QR code payment'], ['bank', 'Bank transfer'], ['cash', 'Cash (admin desk only)'], ['complimentary', 'Complimentary registration (admin only)']] as const;
export function SettingsForm({ event }: { event: any }) {
  const t = useToast(); const router = useRouter();
  const [m, setM] = useState<Record<string, boolean>>(event.payment_modes ?? {});
  const [upi, setUpi] = useState({ upi_id: event.upi_id ?? '', upi_payee_name: event.upi_payee_name ?? '', upi_qr_url: event.upi_qr_url ?? '', bank_details: event.bank_details ?? ''});
  const [busy, setBusy] = useState(false);
  const savePay = async () => { setBusy(true); try { await api('/api/admin/event', { method: 'PATCH', json: { payment_modes: m, ...upi } }); t.ok('Payment settings saved'); router.refresh(); } catch (e: any) { t.err(e.message); } finally { setBusy(false); } };
  return (
    <>
      <section className="card p-6">
        <h2 className="mb-4 font-semibold">Payment modes</h2>
        <div className="grid gap-2 sm:grid-cols-2">{MODES.map(([k, l]) => <label key={k} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2.5 text-sm text-white"><input type="checkbox" className="h-4 w-4 rounded" checked={!!m[k]} onChange={(e) => setM({ ...m, [k]: e.target.checked })} />{l}</label>)}</div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block"><span className="label">UPI ID</span><input className="input input-sm" value={upi.upi_id} onChange={(e) => setUpi({ ...upi, upi_id: e.target.value })} /></label>
          <label className="block"><span className="label">UPI payee name</span><input className="input input-sm" value={upi.upi_payee_name} onChange={(e) => setUpi({ ...upi, upi_payee_name: e.target.value })} /></label>
          <div><span className="label">Static UPI QR image (optional)</span><UploadButton value={upi.upi_qr_url || null} onChange={(v) => setUpi({ ...upi, upi_qr_url: v ?? ''})} folder="payments"/><span className="help block">If empty, a QR with the exact amount is generated from the UPI ID.</span></div>
          <label className="block md:col-span-2"><span className="label">Bank transfer details</span><textarea className="input min-h-[100px]" value={upi.bank_details} onChange={(e) => setUpi({ ...upi, bank_details: e.target.value })} /></label>
        </div>
        <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={savePay} disabled={busy}>{busy && <Spinner />}Save payment settings</button></div>
      </section>
      <EventForm event={event} groups={[
        { title: 'Registration rules', fields: [
          { name: 'conference_mandatory_for_workshops', label: 'Conference registration', type: 'bool', hint: 'Conference registration is mandatory for workshop registration'},
          { name: 'waitlist_enabled', label: 'Waiting list', type: 'bool', hint: 'Enable waiting lists for sold-out workshops (also configurable per workshop)'},
          { name: 'few_seats_threshold', label: '“Few seats remaining” threshold', type: 'number', hint: 'Seats left at or below which the badge shows'},
          { name: 'reg_id_prefix', label: 'Registration ID prefix', hint: 'e.g. OPT27 → OPT27-00001 (applies to new registrations)'},
          { name: 'certificate_min_attendance', label: 'Minimum check-ins for certificate eligibility', type: 'number'},
        ] },
        { title: 'Taxes', fields: [
          { name: 'tax_enabled', label: 'Apply tax', type: 'bool', hint: 'Add tax on top of fees (new registrations only)'},
          { name: 'tax_label', label: 'Tax label', hint: 'e.g. GST'}, { name: 'tax_percent', label: 'Tax percent', type: 'number'},
        ] },
        { title: 'Notifications', fields: [
          { name: 'notify_email', label: 'Email', type: 'bool', hint: 'Send email notifications (requires email provider)'},
          { name: 'notify_whatsapp', label: 'WhatsApp', type: 'bool', hint: 'Send WhatsApp notifications (requires WhatsApp Cloud API + approved templates)'},
        ] },
      ]} />
    </>
  );
}
