import { db, Queryable } from './db';

export interface EventRow {
  id: string;
  slug: string;
  name: string;
  short_name: string | null;
  edition_label: string | null;
  year: number;
  theme: string | null;
  tagline: string | null;
  start_date: string | null;
  end_date: string | null;
  venue_name: string | null;
  venue_address: string | null;
  map_url: string | null;
  map_embed_url: string | null;
  institution_name: string | null;
  organising_department: string | null;
  overview: string | null;
  objectives: string | null;
  target_audience: string | null;
  highlights: string | null;
  welcome_message: string | null;
  welcome_by: string | null;
  welcome_by_designation: string | null;
  logo_url: string | null;
  institution_logo_url: string | null;
  banner_url: string | null;
  brochure_url: string | null;
  programme_pdf_url: string | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_whatsapp: string | null;
  contact_address: string | null;
  instagram_url: string | null;
  privacy_policy: string | null;
  cancellation_policy: string | null;
  terms: string | null;
  is_active: boolean;
  conference_mandatory_for_workshops: boolean;
  waitlist_enabled: boolean;
  few_seats_threshold: number;
  tax_enabled: boolean;
  tax_label: string | null;
  tax_percent: number;
  reg_id_prefix: string;
  payment_modes: Record<string, boolean>;
  upi_id: string | null;
  upi_payee_name: string | null;
  upi_qr_url: string | null;
  bank_details: string | null;
  notify_email: boolean;
  notify_whatsapp: boolean;
  certificate_min_attendance: number;
}

export async function getActiveEvent(q?: Queryable): Promise<EventRow> {
  const runner = q ?? db;
  const rows = await runner.query<EventRow>(`select * from events where is_active order by year desc limit 1`);
  if (rows[0]) return rows[0];
  const any = await runner.query<EventRow>(`select * from events order by year desc limit 1`);
  if (!any[0]) throw new Error('No event configured. Run the seed or create an event in Admin › Settings.');
  return any[0];
}

export function registrationWindow(ev: EventRow, now = new Date()) {
  const opens = ev.registration_opens_at ? new Date(ev.registration_opens_at) : null;
  const closes = ev.registration_closes_at ? new Date(ev.registration_closes_at) : null;
  if (opens && now < opens) return { open: false, reason: 'Registration has not opened yet.', opens, closes };
  if (closes && now > closes) return { open: false, reason: 'Registration is closed.', opens, closes };
  return { open: true, reason: null as string | null, opens, closes };
}

export function enabledPaymentModes(ev: EventRow): string[] {
  const m = ev.payment_modes ?? {};
  const gatewayReady = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  return (['gateway', 'upi', 'qr', 'bank', 'cash'] as const).filter((k) => m[k] && (k !== 'gateway' || gatewayReady));
}
