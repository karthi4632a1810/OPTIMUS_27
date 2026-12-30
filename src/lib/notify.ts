import { db } from './db';
import { formatINR, fmtDate } from './format';
import { getActiveEvent } from './event';

/**
 * Optional notifications. Nothing is sent unless the provider is configured:
 *  - Email: RESEND_API_KEY + EMAIL_FROM (Resend HTTP API)
 *  - WhatsApp: WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID (+ approved template names) via Meta WhatsApp Cloud API
 * Every attempt (sent / failed / skipped) is written to notification_log.
 */

type Template = 'registration_received' | 'payment_submitted' | 'registration_confirmed' | 'waitlist_promoted' | 'resend_confirmation';

const appUrl = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export async function notifyRegistration(registrationId: string, template: Template) {
  const r = await db.one<any>(
    `select r.*, b.balance_due, b.payment_status from registrations r join registration_balances b on b.registration_id = r.id where r.id = $1`,
    [registrationId],
  );
  if (!r) return;
  const ev = await getActiveEvent();
  const link = `${appUrl()}/registration/${r.reg_code}?t=${r.access_token}`;
  const subject = {
    registration_received: `Registration received — ${r.reg_code}`,
    payment_submitted: `Payment submitted for verification — ${r.reg_code}`,
    registration_confirmed: `Registration confirmed — ${r.reg_code}`,
    waitlist_promoted: `A workshop seat is now available — ${r.reg_code}`,
    resend_confirmation: `Your registration details — ${r.reg_code}`,
  }[template];
  const intro = {
    registration_received: 'Thank you for registering. Your registration has been received.',
    payment_submitted: 'We have received your payment details. The finance team will verify them shortly.',
    registration_confirmed: 'Your registration is confirmed. Please carry the QR code from your confirmation page for check-in.',
    waitlist_promoted: 'Good news — a seat has been allotted to you from the waiting list. Please pay the balance to secure it.',
    resend_confirmation: 'As requested, here are your registration details.',
  }[template];
  const html = `<div style="font-family:Arial,sans-serif;color:#08182E;max-width:560px">
    <h2 style="color:#1746A2;margin:0 0 8px">${escapeHtml(ev.name)}</h2>
    <p>Dear ${escapeHtml(r.title ?? '')} ${escapeHtml(r.full_name)},</p><p>${intro}</p>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
      <tr><td style="padding:6px 0;color:#5b6b82">Registration ID</td><td><b>${r.reg_code}</b></td></tr>
      <tr><td style="padding:6px 0;color:#5b6b82">Total payable</td><td>${formatINR(r.total_payable)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6b82">Balance due</td><td>${formatINR(r.balance_due)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6b82">Event dates</td><td>${fmtDate(ev.start_date)} – ${fmtDate(ev.end_date)}</td></tr>
    </table>
    <p><a href="${link}" style="background:#1746A2;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">View registration</a></p>
    <p style="font-size:12px;color:#5b6b82">Keep this link private — it gives access to your registration, receipt and check-in QR code.</p></div>`;

  if (ev.notify_email) await sendEmail(r.id, template, r.email, subject, html);
  if (ev.notify_whatsapp) await sendWhatsApp(r.id, template, r.whatsapp || r.mobile, [r.full_name, r.reg_code, link]);
}

async function log(regId: string, channel: 'email' | 'whatsapp', template: string, recipient: string, status: 'sent' | 'failed' | 'skipped', detail: string) {
  await db.query(
    `insert into notification_log(registration_id, channel, template, recipient, status, detail) values ($1,$2,$3,$4,$5,$6)`,
    [regId, channel, template, recipient, status, detail.slice(0, 500)],
  );
}

async function sendEmail(regId: string, template: string, to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) return log(regId, 'email', template, to, 'skipped', 'Email provider not configured (RESEND_API_KEY / EMAIL_FROM)');
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    await log(regId, 'email', template, to, res.ok ? 'sent' : 'failed', res.ok ? 'ok' : await res.text());
  } catch (e: any) {
    await log(regId, 'email', template, to, 'failed', String(e?.message ?? e));
  }
}

async function sendWhatsApp(regId: string, template: string, to: string, params: string[]) {
  const token = process.env.WHATSAPP_TOKEN, phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const tplName = process.env[`WHATSAPP_TEMPLATE_${template.toUpperCase()}`] ?? process.env.WHATSAPP_TEMPLATE_DEFAULT;
  const msisdn = `91${to.replace(/\D/g, '').slice(-10)}`;
  if (!token || !phoneId || !tplName) return log(regId, 'whatsapp', template, msisdn, 'skipped', 'WhatsApp Cloud API not configured');
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: msisdn, type: 'template',
        template: { name: tplName, language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? 'en' }, components: [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: p })) }] },
      }),
    });
    await log(regId, 'whatsapp', template, msisdn, res.ok ? 'sent' : 'failed', res.ok ? 'ok' : await res.text());
  } catch (e: any) {
    await log(regId, 'whatsapp', template, msisdn, 'failed', String(e?.message ?? e));
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Fire-and-forget wrapper so a provider outage never breaks a registration. */
export function notifySafe(registrationId: string, template: Template) {
  notifyRegistration(registrationId, template).catch((e) => console.error('[notify]', e));
}
