import { round2 } from './format';

export interface PricingInput {
  includeConference: boolean;
  category: { conference_fee: number; early_bird_fee: number | null; early_bird_until: string | null } | null;
  workshops: { id: string; title: string; fee: number; waitlisted?: boolean }[];
  coupon: {
    id: string;
    code: string;
    discount_type: 'percent' | 'flat';
    value: number;
    applies_to: 'all' | 'conference' | 'workshops';
  } | null;
  rules: { name: string; rule_type: string; min_workshops: number; value: number; is_active: boolean }[];
  tax: { enabled: boolean; percent: number; label: string | null };
  complimentary?: boolean;
  now?: Date;
}

export interface Quote {
  conferenceFee: number;
  workshopTotal: number;
  waitlistedTotal: number;
  autoDiscount: number;
  autoDiscountLabel: string | null;
  couponDiscount: number;
  waiver: number;
  taxable: number;
  tax: number;
  taxLabel: string;
  total: number;
  lines: { label: string; amount: number; note?: string }[];
}

export function conferenceFeeFor(cat: PricingInput['category'], now = new Date()) {
  if (!cat) return 0;
  if (cat.early_bird_fee != null && cat.early_bird_until && now <= new Date(cat.early_bird_until)) return Number(cat.early_bird_fee);
  return Number(cat.conference_fee);
}

/** Single source of truth for fee calculation (used by the quote API, registration creation and edits). */
export function computeQuote(i: PricingInput): Quote {
  const conferenceFee = i.includeConference ? round2(conferenceFeeFor(i.category, i.now)) : 0;
  const booked = i.workshops.filter((w) => !w.waitlisted);
  const workshopTotal = round2(booked.reduce((s, w) => s + Number(w.fee), 0));
  const waitlistedTotal = round2(i.workshops.filter((w) => w.waitlisted).reduce((s, w) => s + Number(w.fee), 0));

  // automatic workshop bundle discount: best single active rule
  let autoDiscount = 0;
  let autoDiscountLabel: string | null = null;
  for (const r of i.rules.filter((r) => r.is_active && booked.length >= r.min_workshops)) {
    const d = r.rule_type === 'min_workshops_percent' ? (workshopTotal * Number(r.value)) / 100 : Number(r.value);
    if (d > autoDiscount) {
      autoDiscount = Math.min(d, workshopTotal);
      autoDiscountLabel = r.name;
    }
  }
  autoDiscount = round2(autoDiscount);

  let couponDiscount = 0;
  if (i.coupon) {
    const base =
      i.coupon.applies_to === 'conference' ? conferenceFee
      : i.coupon.applies_to === 'workshops' ? workshopTotal - autoDiscount
      : conferenceFee + workshopTotal - autoDiscount;
    couponDiscount = i.coupon.discount_type === 'percent' ? (base * Number(i.coupon.value)) / 100 : Number(i.coupon.value);
    couponDiscount = round2(Math.max(0, Math.min(couponDiscount, base)));
  }

  const subtotal = conferenceFee + workshopTotal - autoDiscount - couponDiscount;
  const waiver = i.complimentary ? round2(subtotal) : 0;
  const taxable = round2(Math.max(0, subtotal - waiver));
  const tax = i.tax.enabled ? round2((taxable * Number(i.tax.percent)) / 100) : 0;
  const total = round2(taxable + tax);
  const taxLabel = `${i.tax.label || 'Tax'} (${Number(i.tax.percent)}%)`;

  const lines: Quote['lines'] = [];
  if (i.includeConference) lines.push({ label: 'Conference registration', amount: conferenceFee });
  for (const w of i.workshops)
    lines.push({ label: w.title, amount: w.waitlisted ? 0 : Number(w.fee), note: w.waitlisted ? 'Waiting list — payable only if a seat is allotted' : undefined });
  if (autoDiscount) lines.push({ label: autoDiscountLabel ?? 'Discount', amount: -autoDiscount });
  if (couponDiscount) lines.push({ label: `Coupon ${i.coupon!.code}`, amount: -couponDiscount });
  if (waiver) lines.push({ label: 'Complimentary waiver', amount: -waiver });
  if (tax) lines.push({ label: taxLabel, amount: tax });

  return { conferenceFee, workshopTotal, waitlistedTotal, autoDiscount, autoDiscountLabel, couponDiscount, waiver, taxable, tax, taxLabel, total, lines };
}

export function couponProblem(
  c: { is_active: boolean; max_uses: number | null; used_count: number; valid_from: string | null; valid_until: string | null } | null,
  now = new Date(),
): string | null {
  if (!c) return 'This coupon code is not valid.';
  if (!c.is_active) return 'This coupon is no longer active.';
  if (c.valid_from && now < new Date(c.valid_from)) return 'This coupon is not active yet.';
  if (c.valid_until && now > new Date(c.valid_until)) return 'This coupon has expired.';
  if (c.max_uses != null && c.used_count >= c.max_uses) return 'This coupon has reached its usage limit.';
  return null;
}
