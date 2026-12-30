import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, PDFFont, PDFPage, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import { formatINR, fmtDate, fmtDateTime, fmtTime, PAYMENT_MODE_LABEL, PAYMENT_STATUS_LABEL } from './format';
import type { EventRow } from './event';

const NAVY = rgb(8 / 255, 24 / 255, 46 / 255);
const ROYAL = rgb(23 / 255, 70 / 255, 162 / 255);
const GOLD = rgb(212 / 255, 175 / 255, 114 / 255);
const MUTED = rgb(0.36, 0.42, 0.51);
const LINE = rgb(0.88, 0.9, 0.93);
const A4: [number, number] = [595.28, 841.89];

async function fonts(doc: PDFDocument) {
  doc.registerFontkit(fontkit);
  const dir = path.resolve(process.cwd(), 'assets/fonts');
  const [reg, bold, semi] = await Promise.all(['Inter-Regular.ttf', 'Inter-Bold.ttf', 'Inter-SemiBold.ttf'].map((f) => fs.readFile(path.join(dir, f))));
  return {
    reg: await doc.embedFont(reg, { subset: true }),
    bold: await doc.embedFont(bold, { subset: true }),
    semi: await doc.embedFont(semi, { subset: true }),
  };
}

type F = Awaited<ReturnType<typeof fonts>>;

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) > width && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

function header(page: PDFPage, f: F, ev: EventRow, docTitle: string) {
  const [w, h] = A4;
  page.drawRectangle({ x: 0, y: h - 110, width: w, height: 110, color: NAVY });
  page.drawRectangle({ x: 0, y: h - 113, width: w, height: 3, color: GOLD });
  page.drawText(ev.name, { x: 40, y: h - 52, size: 20, font: f.bold, color: rgb(1, 1, 1) });
  page.drawText(ev.institution_name ?? '', { x: 40, y: h - 72, size: 10, font: f.reg, color: rgb(0.82, 0.87, 0.95) });
  page.drawText(`${fmtDate(ev.start_date)} – ${fmtDate(ev.end_date)}  ·  ${ev.venue_name ?? ''}`, { x: 40, y: h - 90, size: 9, font: f.reg, color: rgb(0.82, 0.87, 0.95) });
  const tw = f.semi.widthOfTextAtSize(docTitle.toUpperCase(), 10);
  page.drawText(docTitle.toUpperCase(), { x: w - 40 - tw, y: h - 52, size: 10, font: f.semi, color: GOLD });
  return h - 145;
}

function footer(page: PDFPage, f: F, ev: EventRow, note: string) {
  const [w] = A4;
  page.drawLine({ start: { x: 40, y: 60 }, end: { x: w - 40, y: 60 }, thickness: 0.6, color: LINE });
  page.drawText(note, { x: 40, y: 44, size: 8, font: f.reg, color: MUTED });
  const c = [ev.contact_email, ev.contact_phone].filter(Boolean).join('  ·  ');
  page.drawText(c, { x: 40, y: 32, size: 8, font: f.reg, color: MUTED });
  page.drawText(`Generated ${fmtDateTime(new Date())} IST`, { x: w - 40 - f.reg.widthOfTextAtSize(`Generated ${fmtDateTime(new Date())} IST`, 8), y: 32, size: 8, font: f.reg, color: MUTED });
}

function kv(page: PDFPage, f: F, x: number, y: number, label: string, value: string, width = 240) {
  page.drawText(label.toUpperCase(), { x, y, size: 7.5, font: f.semi, color: MUTED });
  const lines = wrap(value || '—', f.reg, 10.5, width);
  lines.forEach((l, i) => page.drawText(l, { x, y: y - 14 - i * 13, size: 10.5, font: f.reg, color: NAVY }));
  return y - 14 - lines.length * 13 - 10;
}

function table(page: PDFPage, f: F, y: number, cols: { label: string; w: number; align?: 'right' }[], rows: string[][], x0 = 40) {
  const totalW = cols.reduce((s, c) => s + c.w, 0);
  page.drawRectangle({ x: x0, y: y - 6, width: totalW, height: 22, color: rgb(0.95, 0.96, 0.98) });
  let x = x0;
  for (const c of cols) {
    const tx = c.align === 'right' ? x + c.w - 8 - f.semi.widthOfTextAtSize(c.label, 8.5) : x + 8;
    page.drawText(c.label, { x: tx, y: y + 1, size: 8.5, font: f.semi, color: MUTED });
    x += c.w;
  }
  y -= 24;
  for (const r of rows) {
    x = x0;
    let maxLines = 1;
    const cells = r.map((v, i) => {
      const ls = wrap(v, f.reg, 9.5, cols[i].w - 16);
      maxLines = Math.max(maxLines, ls.length);
      return ls;
    });
    cells.forEach((ls, i) => {
      ls.forEach((l, j) => {
        const tx = cols[i].align === 'right' ? x + cols[i].w - 8 - f.reg.widthOfTextAtSize(l, 9.5) : x + 8;
        page.drawText(l, { x: tx, y: y - j * 12, size: 9.5, font: f.reg, color: NAVY });
      });
      x += cols[i].w;
    });
    const sep = y - (maxLines - 1) * 12 - 7;
    page.drawLine({ start: { x: x0, y: sep }, end: { x: x0 + totalW, y: sep }, thickness: 0.5, color: LINE });
    y = sep - 15;
  }
  return y - 4;
}

export async function registrationAcknowledgementPdf(reg: any, ev: EventRow, appUrl: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Registration ${reg.reg_code}`);
  const f = await fonts(doc);
  const page = doc.addPage(A4);
  let y = header(page, f, ev, 'Registration Acknowledgement');

  const qrPng = await QRCode.toBuffer(`${appUrl}/checkin/r/${reg.checkin_token}`, { margin: 1, width: 360, color: { dark: '#08182E', light: '#FFFFFF' } });
  const qr = await doc.embedPng(qrPng);
  page.drawImage(qr, { x: A4[0] - 40 - 130, y: y - 130, width: 130, height: 130 });
  page.drawText('Check-in QR code', { x: A4[0] - 40 - 130 + 22, y: y - 144, size: 8, font: f.reg, color: MUTED });

  page.drawText(reg.reg_code, { x: 40, y: y - 6, size: 24, font: f.bold, color: ROYAL });
  page.drawText(`Status: ${reg.status === 'confirmed' ? 'Confirmed' : reg.status === 'cancelled' ? 'Cancelled' : 'Pending confirmation'}   ·   Payment: ${PAYMENT_STATUS_LABEL[reg.payment_status] ?? reg.payment_status}`, { x: 40, y: y - 26, size: 10, font: f.semi, color: NAVY });
  y -= 56;
  let yl = kv(page, f, 40, y, 'Delegate', `${reg.title ?? ''} ${reg.full_name}`.trim(), 300);
  yl = kv(page, f, 40, yl, 'Category', reg.category_name ?? '—', 300);
  yl = kv(page, f, 40, yl, 'Institution', [reg.institution, reg.department, reg.designation].filter(Boolean).join(', '), 300);
  yl = kv(page, f, 40, yl, 'Contact', `${reg.email}  ·  ${reg.mobile}`, 300);
  yl = kv(page, f, 40, yl, 'Registered on', fmtDateTime(reg.created_at), 300);
  y = Math.min(yl, y - 170);

  page.drawText('Registration items', { x: 40, y, size: 12, font: f.bold, color: NAVY });
  y -= 22;
  const rows: string[][] = [];
  if (reg.include_conference) rows.push(['Conference registration', `${fmtDate(ev.start_date)} – ${fmtDate(ev.end_date)}`, ev.venue_name ?? '', formatINR(reg.conference_fee)]);
  for (const w of reg.workshops.filter((w: any) => w.status !== 'cancelled'))
    rows.push([`${w.title}${w.status === 'waitlisted' ? ' (waiting list)' : ''}`, `${fmtDate(w.starts_at)}, ${fmtTime(w.starts_at)}–${fmtTime(w.ends_at)}`, w.venue ?? '', w.status === 'waitlisted' ? '—' : formatINR(w.fee)]);
  y = table(page, f, y, [{ label: 'Item', w: 190 }, { label: 'Date & time', w: 140 }, { label: 'Venue', w: 110 }, { label: 'Amount', w: 75, align: 'right' }], rows);

  const sums: [string, string][] = [];
  if (Number(reg.auto_discount)) sums.push(['Discount', `– ${formatINR(reg.auto_discount)}`]);
  if (Number(reg.coupon_discount)) sums.push([`Coupon ${reg.coupon_code ?? ''}`, `– ${formatINR(reg.coupon_discount)}`]);
  if (Number(reg.waiver_amount)) sums.push(['Complimentary waiver', `– ${formatINR(reg.waiver_amount)}`]);
  if (Number(reg.tax_amount)) sums.push([`${ev.tax_label ?? 'Tax'}`, formatINR(reg.tax_amount)]);
  sums.push(['Total payable', formatINR(reg.total_payable)], ['Amount received (verified)', formatINR(reg.net_paid)], ['Balance due', formatINR(reg.balance_due)]);
  for (const [k, v] of sums) {
    const bold = k === 'Total payable' || k === 'Balance due';
    page.drawText(k, { x: 330, y, size: 10, font: bold ? f.semi : f.reg, color: NAVY });
    page.drawText(v, { x: A4[0] - 48 - (bold ? f.semi : f.reg).widthOfTextAtSize(v, 10), y, size: 10, font: bold ? f.semi : f.reg, color: NAVY });
    y -= 16;
  }
  y -= 14;
  const note = 'Please present this acknowledgement or the QR code with a valid photo ID at the registration desk. This acknowledgement is not a payment receipt; the payment receipt is issued after payment verification.';
  wrap(note, f.reg, 9, A4[0] - 80).forEach((l, i) => page.drawText(l, { x: 40, y: y - i * 12, size: 9, font: f.reg, color: MUTED }));
  footer(page, f, ev, `Registration ${reg.reg_code}`);
  return Buffer.from(await doc.save());
}

export async function paymentReceiptPdf(reg: any, ev: EventRow) {
  const verified = reg.payments.filter((p: any) => p.status === 'verified' && (Number(p.amount) > 0 || p.mode === 'complimentary'));
  const doc = await PDFDocument.create();
  doc.setTitle(`Receipt ${reg.reg_code}`);
  const f = await fonts(doc);
  const page = doc.addPage(A4);
  let y = header(page, f, ev, 'Payment Receipt');
  const receiptNo = `RCPT-${reg.reg_code}`;
  page.drawText(receiptNo, { x: 40, y: y - 6, size: 20, font: f.bold, color: ROYAL });
  page.drawText(`Issued ${fmtDateTime(new Date())}`, { x: 40, y: y - 24, size: 9.5, font: f.reg, color: MUTED });
  y -= 52;
  let yl = kv(page, f, 40, y, 'Received from', `${reg.title ?? ''} ${reg.full_name}`.trim());
  yl = kv(page, f, 40, yl, 'Institution', reg.institution ?? '—');
  let yr = kv(page, f, 320, y, 'Registration ID', reg.reg_code, 220);
  yr = kv(page, f, 320, yr, 'Category', reg.category_name ?? '—', 220);
  y = Math.min(yl, yr) - 6;
  page.drawText('Payments received', { x: 40, y, size: 12, font: f.bold, color: NAVY });
  y -= 22;
  y = table(
    page, f, y,
    [{ label: 'Transaction', w: 95 }, { label: 'Date', w: 85 }, { label: 'Mode', w: 105 }, { label: 'Reference', w: 155 }, { label: 'Amount', w: 75, align: 'right' }],
    verified.map((p: any) => [p.txn_code, fmtDate(p.paid_at ?? p.verified_at ?? p.created_at), PAYMENT_MODE_LABEL[p.mode] ?? p.mode, p.gateway_payment_id ?? p.reference ?? '—', formatINR(p.amount, true)]),
  );
  if (reg.refunds?.length) {
    page.drawText('Refunds', { x: 40, y, size: 12, font: f.bold, color: NAVY });
    y -= 22;
    y = table(page, f, y, [{ label: 'Refund', w: 95 }, { label: 'Date', w: 85 }, { label: 'Status', w: 105 }, { label: 'Reason', w: 155 }, { label: 'Amount', w: 75, align: 'right' }],
      reg.refunds.map((r: any) => [r.refund_code, fmtDate(r.processed_at ?? r.created_at), r.status, r.reason ?? '—', `– ${formatINR(r.amount, true)}`]));
  }
  const sums: [string, string][] = [
    ['Total payable', formatINR(reg.total_payable, true)],
    ['Total received', formatINR(reg.amount_received, true)],
    ...(Number(reg.amount_refunded) ? ([['Refunded', `– ${formatINR(reg.amount_refunded, true)}`]] as [string, string][]) : []),
    ['Balance due', formatINR(reg.balance_due, true)],
  ];
  for (const [k, v] of sums) {
    page.drawText(k, { x: 330, y, size: 10.5, font: f.semi, color: NAVY });
    page.drawText(v, { x: A4[0] - 48 - f.semi.widthOfTextAtSize(v, 10.5), y, size: 10.5, font: f.semi, color: NAVY });
    y -= 17;
  }
  y -= 10;
  page.drawText(`Payment status: ${PAYMENT_STATUS_LABEL[reg.payment_status] ?? reg.payment_status}`, { x: 40, y, size: 10, font: f.semi, color: ROYAL });
  y -= 18;
  page.drawText('This is a computer-generated receipt for amounts verified by the organising committee.', { x: 40, y, size: 8.5, font: f.reg, color: MUTED });
  footer(page, f, ev, receiptNo);
  return Buffer.from(await doc.save());
}

export async function programmePdf(ev: EventRow, sessions: any[]) {
  const doc = await PDFDocument.create();
  doc.setTitle(`${ev.name} — Scientific Programme`);
  const f = await fonts(doc);
  let page = doc.addPage(A4);
  let y = header(page, f, ev, 'Scientific Programme');
  const days = [...new Set(sessions.map((s) => s.session_date))];
  days.forEach((d, di) => {
    if (y < 160) {
      footer(page, f, ev, 'Scientific Programme');
      page = doc.addPage(A4);
      y = header(page, f, ev, 'Scientific Programme');
    }
    page.drawText(`Day ${di + 1} — ${fmtDate(d, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}`, { x: 40, y, size: 13, font: f.bold, color: ROYAL });
    y -= 24;
    const rows = sessions.filter((s) => s.session_date === d).map((s) => [`${fmtTime(s.start_time)} – ${fmtTime(s.end_time)}`, s.title, s.speaker ?? '', s.venue ?? '']);
    y = table(page, f, y, [{ label: 'Time', w: 110 }, { label: 'Session', w: 195 }, { label: 'Speaker', w: 110 }, { label: 'Venue', w: 100 }], rows);
    y -= 10;
  });
  footer(page, f, ev, 'Scientific Programme');
  return Buffer.from(await doc.save());
}
