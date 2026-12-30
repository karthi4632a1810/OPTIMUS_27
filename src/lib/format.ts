export const TZ = 'Asia/Kolkata';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 2 });
const num = new Intl.NumberFormat('en-IN');

/** ₹1,25,000 (Indian digit grouping). */
export function formatINR(v: number | string | null | undefined, decimals = false) {
  const n = Number(v ?? 0);
  return (decimals ? inr2 : inr).format(Number.isFinite(n) ? n : 0);
}
export function formatNumber(v: number | string | null | undefined) {
  return num.format(Number(v ?? 0));
}
export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function toDate(v: string | Date | null | undefined) {
  if (!v) return null;
  if (v instanceof Date) return v;
  // plain YYYY-MM-DD dates are calendar dates: anchor at IST noon to avoid day shifts
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T12:00:00+05:30`);
  return new Date(v);
}
export function fmtDate(v: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) {
  const d = toDate(v);
  return d ? new Intl.DateTimeFormat('en-IN', { timeZone: TZ, ...opts }).format(d) : '—';
}
export function fmtDateTime(v: string | Date | null | undefined) {
  return fmtDate(v, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}
export function fmtTime(v: string | Date | null | undefined) {
  if (typeof v === 'string' && /^\d{2}:\d{2}/.test(v)) {
    const [h, m] = v.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
  }
  return fmtDate(v, { hour: '2-digit', minute: '2-digit', hour12: true });
}
export function fmtDay(v: string | Date | null | undefined) {
  return fmtDate(v, { weekday: 'short', day: '2-digit', month: 'short' });
}
/** YYYY-MM-DD in IST */
export function istDateKey(v: string | Date) {
  const d = toDate(v)!;
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return p;
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  paid: 'Paid',
  partially_paid: 'Partially Paid',
  pending: 'Pending',
  awaiting_verification: 'Awaiting Verification',
  failed: 'Failed',
  refunded: 'Refunded',
  partially_refunded: 'Partially Refunded',
  complimentary: 'Complimentary',
};
export const PAYMENT_MODE_LABEL: Record<string, string> = {
  upi: 'UPI',
  qr: 'QR Code',
  gateway: 'Online (Razorpay)',
  bank: 'Bank Transfer',
  cash: 'Cash',
  complimentary: 'Complimentary',
};
export const LEDGER_STATUS_LABEL: Record<string, string> = {
  created: 'Initiated',
  awaiting_verification: 'Awaiting Verification',
  verified: 'Verified',
  rejected: 'Rejected',
  failed: 'Failed',
};
export const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  event_coordinator: 'Event Coordinator',
  finance_admin: 'Finance Admin',
  workshop_coordinator: 'Workshop Coordinator',
  checkin_staff: 'Check-in Staff',
  management_viewer: 'Management Viewer',
};

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ');
}

export function lines(v: string | null | undefined) {
  return (v ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
}
