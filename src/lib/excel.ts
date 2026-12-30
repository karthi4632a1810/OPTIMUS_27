import ExcelJS from 'exceljs';
import { db } from './db';
import { EventRow } from './event';
import { financeSummary } from './finance';
import { fmtDateTime, PAYMENT_MODE_LABEL, PAYMENT_STATUS_LABEL, LEDGER_STATUS_LABEL } from './format';
import type { AdminUser } from './auth';
import { can, Permission } from './rbac';

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */
const NAVY = 'FF08182E';
const ALT = 'FFF5F7FA';
const BORDER = { style: 'thin' as const, color: { argb: 'FFD5DCE6' } };
// Indian digit grouping: ₹1,25,000.00 / ₹1,25,00,000.00
export const INR_FMT = '[>=10000000]"₹"##\\,##\\,##\\,##0.00;[>=100000]"₹"##\\,##\\,##0.00;"₹"##,##0.00';
const DATE_FMT = 'dd-mmm-yyyy';
const DT_FMT = 'dd-mmm-yyyy hh:mm AM/PM';

type ColType = 'text' | 'id' | 'money' | 'int' | 'date' | 'datetime';
export interface Col { header: string; key: string; type?: ColType; total?: boolean; width?: number }

/** Neutralise spreadsheet formula injection (OWASP CSV/formula injection guidance). */
export function safeText(v: unknown): string {
  if (v == null) return '';
  const s = String(v);
  if (/^[=@\t\r]/.test(s) || /^[+-][^0-9\s]/.test(s)) return `'${s}`;
  return s;
}

function toDate(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date) return new Date(v.getTime() + 330 * 60000); // render in IST wall time
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T00:00:00Z`);
  const d = new Date(v);
  return isNaN(+d) ? null : new Date(d.getTime() + 330 * 60000);
}

export function addSheet(wb: ExcelJS.Workbook, name: string, title: string, ev: EventRow, cols: Col[], rows: Record<string, any>[], subtitle?: string) {
  const ws = wb.addWorksheet(name.slice(0, 31), {
    pageSetup: { paperSize: 9, orientation: cols.length > 7 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 } },
    headerFooter: { oddFooter: `&L${safeText(ev.name)}&CPage &P of &N&R${title}` },
  });
  const allCols: Col[] = [{ header: 'S.No', key: '__sn', type: 'int', width: 7 }, ...cols];
  const last = allCols.length;
  ws.mergeCells(1, 1, 1, last);
  ws.getCell(1, 1).value = safeText(ev.institution_name ?? '');
  ws.getCell(1, 1).font = { bold: true, size: 13, color: { argb: NAVY } };
  ws.mergeCells(2, 1, 2, last);
  ws.getCell(2, 1).value = `${safeText(ev.name)} — ${title}`;
  ws.getCell(2, 1).font = { bold: true, size: 12, color: { argb: 'FF1746A2' } };
  ws.mergeCells(3, 1, 3, last);
  ws.getCell(3, 1).value = `Generated ${fmtDateTime(new Date())} IST${subtitle ? '  ·  ' + subtitle : ''}`;
  ws.getCell(3, 1).font = { italic: true, size: 9, color: { argb: 'FF5B6B82' } };

  const HR = 5;
  const header = ws.getRow(HR);
  allCols.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.value = c.header;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.alignment = { vertical: 'middle', horizontal: c.type === 'money' || c.type === 'int' ? 'right' : 'left', wrapText: true };
    cell.border = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
  });
  header.height = 22;

  rows.forEach((r, ri) => {
    const row = ws.getRow(HR + 1 + ri);
    allCols.forEach((c, ci) => {
      const cell = row.getCell(ci + 1);
      const v = c.key === '__sn' ? ri + 1 : r[c.key];
      switch (c.type) {
        case 'money': cell.value = v == null || v === '' ? null : Number(v); cell.numFmt = INR_FMT; break;
        case 'int': cell.value = v == null || v === '' ? null : Number(v); break;
        case 'date': cell.value = toDate(v); cell.numFmt = DATE_FMT; break;
        case 'datetime': cell.value = toDate(v); cell.numFmt = DT_FMT; break;
        case 'id': cell.value = v == null ? '' : safeText(v); cell.numFmt = '@'; break;
        default: cell.value = safeText(v);
      }
      cell.border = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };
      cell.alignment = { vertical: 'top', wrapText: c.type === 'text' };
      if (ri % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ALT } };
    });
  });

  const firstData = HR + 1, lastData = HR + rows.length;
  if (allCols.some((c) => c.total)) {
    const tr = ws.getRow(lastData + 1);
    tr.getCell(1).value = 'Grand total';
    allCols.forEach((c, ci) => {
      const cell = tr.getCell(ci + 1);
      cell.font = { bold: true };
      cell.border = { top: { style: 'medium', color: { argb: NAVY } }, bottom: BORDER };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE3EBFA' } };
      if (c.total) {
        const col = ws.getColumn(ci + 1).letter;
        const sum = rows.reduce((s, r) => s + Number(r[c.key] ?? 0), 0);
        cell.value = rows.length ? { formula: `SUBTOTAL(9,${col}${firstData}:${col}${lastData})`, result: sum } : 0;
        if (c.type === 'money') cell.numFmt = INR_FMT;
      }
    });
  }

  allCols.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    if (c.width) { col.width = c.width; return; }
    let max = c.header.length;
    for (const r of rows.slice(0, 500)) {
      const v = r[c.key];
      const len = c.type === 'money' ? 14 : c.type === 'datetime' ? 20 : c.type === 'date' ? 12 : String(v ?? '').length;
      if (len > max) max = len;
    }
    col.width = Math.min(Math.max(max + 2, 8), c.type === 'text' ? 48 : 30);
  });
  ws.views = [{ state: 'frozen', ySplit: HR, xSplit: 0 }];
  ws.autoFilter = { from: { row: HR, column: 1 }, to: { row: Math.max(HR, lastData), column: last } };
  ws.pageSetup.printTitlesRow = `${HR}:${HR}`;
  return ws;
}

/* ------------------------------------------------------------------ */
/* Report definitions                                                  */
/* ------------------------------------------------------------------ */
export interface ReportFilters {
  from?: string | null;
  to?: string | null;
  categoryId?: string | null;
  workshopId?: string | null;
  status?: string | null;
  paymentStatus?: string | null;
  q?: string | null;
  ids?: string[] | null;
}

function regWhere(ev: EventRow, f: ReportFilters, params: unknown[], extra = '') {
  params.push(ev.id);
  const w = [`r.event_id = $${params.length}`];
  if (f.from) { params.push(f.from); w.push(`r.created_at >= (($${params.length})::date)::timestamp at time zone 'Asia/Kolkata'`); }
  if (f.to) { params.push(f.to); w.push(`r.created_at < ((($${params.length})::date)+1)::timestamp at time zone 'Asia/Kolkata'`); }
  if (f.categoryId) { params.push(f.categoryId); w.push(`r.category_id = $${params.length}`); }
  if (f.status) { params.push(f.status); w.push(`r.status = $${params.length}`); }
  if (f.paymentStatus) { params.push(f.paymentStatus); w.push(`b.payment_status = $${params.length}`); }
  if (f.workshopId) { params.push(f.workshopId); w.push(`exists(select 1 from registration_workshops x where x.registration_id = r.id and x.workshop_id = $${params.length} and x.status <> 'cancelled')`); }
  if (f.q) { params.push(`%${f.q}%`); w.push(`(r.full_name ilike $${params.length} or r.reg_code ilike $${params.length} or r.mobile ilike $${params.length} or r.email ilike $${params.length})`); }
  if (f.ids?.length) { params.push(f.ids); w.push(`r.id = any($${params.length}::uuid[])`); }
  return w.join(' and ') + extra;
}

async function registrationRows(ev: EventRow, f: ReportFilters, extra = '') {
  const params: unknown[] = [];
  const rows = await db.query<any>(
    `select r.*, c.name as category, b.net_paid, b.balance_due, b.payment_status,
            (select string_agg(w.title || ' (' || to_char(w.starts_at at time zone 'Asia/Kolkata','DD Mon HH12:MI AM') || ')' || case when rw.status='waitlisted' then ' [waitlist]' else '' end, '; ' order by w.starts_at)
               from registration_workshops rw join workshops w on w.id = rw.workshop_id where rw.registration_id = r.id and rw.status <> 'cancelled') as workshops,
            exists(select 1 from attendance a where a.registration_id = r.id) as attended
       from registrations r join registration_balances b on b.registration_id = r.id left join delegate_categories c on c.id = r.category_id
      where ${regWhere(ev, f, params, extra)} order by r.created_at`,
    params,
  );
  return rows.map((r) => ({
    ...r,
    status_label: r.status[0].toUpperCase() + r.status.slice(1),
    payment_label: PAYMENT_STATUS_LABEL[r.payment_status] ?? r.payment_status,
    attendance_label: r.attended ? 'Checked in' : 'Not checked in',
    name: `${r.title ?? ''} ${r.full_name}`.trim(),
  }));
}

const REG_COLS: Col[] = [
  { header: 'Registration ID', key: 'reg_code', type: 'id' },
  { header: 'Registered on', key: 'created_at', type: 'datetime' },
  { header: 'Name', key: 'name' },
  { header: 'Mobile', key: 'mobile', type: 'id' },
  { header: 'WhatsApp', key: 'whatsapp', type: 'id' },
  { header: 'Email', key: 'email' },
  { header: 'City', key: 'city' },
  { header: 'State', key: 'state' },
  { header: 'Institution', key: 'institution', type: 'text' },
  { header: 'Department', key: 'department' },
  { header: 'Designation', key: 'designation' },
  { header: 'Medical Reg. No.', key: 'medical_reg_no', type: 'id' },
  { header: 'Category', key: 'category' },
  { header: 'Workshops', key: 'workshops', type: 'text', width: 50 },
  { header: 'Total fee', key: 'total_payable', type: 'money', total: true },
  { header: 'Amount paid', key: 'net_paid', type: 'money', total: true },
  { header: 'Pending', key: 'balance_due', type: 'money', total: true },
  { header: 'Payment status', key: 'payment_label' },
  { header: 'Registration status', key: 'status_label' },
  { header: 'Attendance', key: 'attendance_label' },
];

export interface ReportDef {
  key: string;
  title: string;
  sheet: string;
  perm: Permission;
  filtered: boolean; // honours table filters
  build: (wb: ExcelJS.Workbook, ev: EventRow, f: ReportFilters) => Promise<void>;
}

export const REPORTS: ReportDef[] = [
  {
    key: 'event_summary', title: 'Event Summary', sheet: 'Event Summary', perm: 'reports.participants', filtered: false,
    async build(wb, ev) {
      const s = await db.one<any>(
        `select count(*)::int as total, count(*) filter (where status='confirmed')::int as confirmed, count(*) filter (where status='pending')::int as pending,
                count(*) filter (where status='cancelled')::int as cancelled from registrations where event_id = $1`, [ev.id]);
      const w = await db.one<any>(
        `select count(*)::int as workshops, coalesce(sum(capacity),0)::int as capacity,
                (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where r.event_id = $1 and rw.status='booked' and r.status<>'cancelled')::int as booked
           from workshops where event_id = $1 and is_published`, [ev.id]);
      const a = await db.one<any>(`select count(distinct registration_id)::int as n from attendance a join registrations r on r.id = a.registration_id where r.event_id = $1`, [ev.id]);
      const rows = [
        { k: 'Event', v: ev.name }, { k: 'Theme', v: ev.theme }, { k: 'Dates', v: `${ev.start_date} to ${ev.end_date}` }, { k: 'Venue', v: ev.venue_name },
        { k: 'Total registrations', n: s!.total }, { k: 'Confirmed', n: s!.confirmed }, { k: 'Pending', n: s!.pending }, { k: 'Cancelled', n: s!.cancelled },
        { k: 'Workshop sessions', n: w!.workshops }, { k: 'Workshop capacity', n: w!.capacity }, { k: 'Workshop seats booked', n: w!.booked },
        { k: 'Seats available', n: w!.capacity - w!.booked }, { k: 'Delegates checked in', n: a!.n },
      ];
      addSheet(wb, this.sheet, this.title, ev, [{ header: 'Measure', key: 'k', width: 34 }, { header: 'Value', key: 'v', width: 50 }, { header: 'Count', key: 'n', type: 'int', width: 14 }], rows);
    },
  },
  {
    key: 'all_registrations', title: 'All Registrations', sheet: 'All Registrations', perm: 'reports.participants', filtered: true,
    async build(wb, ev, f) { addSheet(wb, this.sheet, this.title, ev, REG_COLS, await registrationRows(ev, f)); },
  },
  {
    key: 'confirmed_participants', title: 'Confirmed Participants', sheet: 'Confirmed Participants', perm: 'reports.participants', filtered: true,
    async build(wb, ev, f) { addSheet(wb, this.sheet, this.title, ev, REG_COLS, await registrationRows(ev, { ...f, status: 'confirmed' })); },
  },
  {
    key: 'pending_registrations', title: 'Pending Registrations', sheet: 'Pending Registrations', perm: 'reports.participants', filtered: true,
    async build(wb, ev, f) { addSheet(wb, this.sheet, this.title, ev, REG_COLS, await registrationRows(ev, { ...f, status: 'pending' })); },
  },
  {
    key: 'workshop_registrations', title: 'Workshop Registrations', sheet: 'Workshop Registrations', perm: 'reports.participants', filtered: true,
    async build(wb, ev, f) {
      const params: unknown[] = [];
      const rows = await db.query<any>(
        `select w.code, w.title, w.speciality, w.starts_at, w.venue, r.reg_code, r.title as t, r.full_name, r.mobile, r.email, r.institution, c.name as category,
                rw.status, rw.waitlist_position, rw.fee, b.payment_status,
                exists(select 1 from attendance a where a.registration_id = r.id and a.workshop_id = w.id) as attended
           from registration_workshops rw join registrations r on r.id = rw.registration_id join workshops w on w.id = rw.workshop_id
           join registration_balances b on b.registration_id = r.id left join delegate_categories c on c.id = r.category_id
          where ${regWhere(ev, { ...f, workshopId: null }, params)} and rw.status <> 'cancelled' and r.status <> 'cancelled'
            ${f.workshopId ? `and w.id = '${f.workshopId.replace(/[^0-9a-f-]/gi, '')}'` : ''}
          order by w.starts_at, w.title, rw.status, r.full_name`, params);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Code', key: 'code', type: 'id' }, { header: 'Workshop', key: 'title' }, { header: 'Speciality', key: 'speciality' }, { header: 'Starts', key: 'starts_at', type: 'datetime' },
        { header: 'Venue', key: 'venue' }, { header: 'Registration ID', key: 'reg_code', type: 'id' }, { header: 'Name', key: 'name' }, { header: 'Mobile', key: 'mobile', type: 'id' },
        { header: 'Email', key: 'email' }, { header: 'Institution', key: 'institution', type: 'text' }, { header: 'Category', key: 'category' },
        { header: 'Booking', key: 'booking' }, { header: 'Fee', key: 'fee', type: 'money', total: true }, { header: 'Payment status', key: 'pay' }, { header: 'Attendance', key: 'att' },
      ], rows.map((r) => ({ ...r, name: `${r.t ?? ''} ${r.full_name}`.trim(), booking: r.status === 'waitlisted' ? `Waitlist #${r.waitlist_position}` : 'Booked',
        fee: r.status === 'booked' ? r.fee : 0, pay: PAYMENT_STATUS_LABEL[r.payment_status], att: r.attended ? 'Present' : '' })));
    },
  },
  {
    key: 'seat_availability', title: 'Workshop Seat Availability', sheet: 'Workshop Seat Availability', perm: 'reports.participants', filtered: false,
    async build(wb, ev) {
      const rows = await db.query<any>(
        `select w.code, w.title, w.speciality, w.tier, w.starts_at, w.ends_at, w.venue, w.fee, w.capacity, w.is_open,
                (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status='booked' and r.status<>'cancelled')::int as booked,
                (select count(*) from registration_workshops rw join registrations r on r.id = rw.registration_id where rw.workshop_id = w.id and rw.status='waitlisted' and r.status<>'cancelled')::int as waitlisted
           from workshops w where w.event_id = $1 order by w.starts_at, w.title`, [ev.id]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Code', key: 'code', type: 'id' }, { header: 'Workshop', key: 'title' }, { header: 'Speciality', key: 'speciality' }, { header: 'Type', key: 'tier' },
        { header: 'Starts', key: 'starts_at', type: 'datetime' }, { header: 'Ends', key: 'ends_at', type: 'datetime' }, { header: 'Venue', key: 'venue' }, { header: 'Fee', key: 'fee', type: 'money' },
        { header: 'Capacity', key: 'capacity', type: 'int', total: true }, { header: 'Booked', key: 'booked', type: 'int', total: true }, { header: 'Available', key: 'available', type: 'int', total: true },
        { header: 'Waiting list', key: 'waitlisted', type: 'int', total: true }, { header: 'Registration', key: 'open' },
      ], rows.map((r) => ({ ...r, available: Math.max(0, r.capacity - r.booked), open: r.is_open ? 'Open' : 'Closed' })));
    },
  },
  {
    key: 'payment_transactions', title: 'Payment Transactions', sheet: 'Payment Transactions', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const params: unknown[] = [];
      const rows = await db.query<any>(
        `select p.*, r.reg_code, r.full_name, r.total_payable, b.balance_due, u.name as verifier
           from payments p join registrations r on r.id = p.registration_id join registration_balances b on b.registration_id = r.id
           left join admin_users u on u.id = p.verified_by
          where ${regWhere(ev, { ...f, from: null, to: null }, params)}
            ${f.from ? `and p.created_at >= ('${f.from.replace(/[^0-9-]/g, '')}'::date)::timestamp at time zone 'Asia/Kolkata'` : ''}
            ${f.to ? `and p.created_at < ('${f.to.replace(/[^0-9-]/g, '')}'::date + 1)::timestamp at time zone 'Asia/Kolkata'` : ''}
            and p.status <> 'created'
          order by p.created_at`, params);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Transaction ID', key: 'txn_code', type: 'id' }, { header: 'Registration ID', key: 'reg_code', type: 'id' }, { header: 'Participant', key: 'full_name' },
        { header: 'Payment date', key: 'pdate', type: 'datetime' }, { header: 'Mode', key: 'mode_l' }, { header: 'Reference', key: 'ref', type: 'id' },
        { header: 'Total payable', key: 'total_payable', type: 'money' }, { header: 'Amount', key: 'amount', type: 'money' },
        { header: 'Received (verified)', key: 'received', type: 'money', total: true }, { header: 'Gateway charges', key: 'gw', type: 'money', total: true },
        { header: 'Balance (registration)', key: 'balance_due', type: 'money' }, { header: 'Verification', key: 'status_l' }, { header: 'Verified by', key: 'verifier' },
        { header: 'Verified on', key: 'verified_at', type: 'datetime' }, { header: 'Remarks', key: 'remarks', type: 'text' },
      ], rows.map((p) => ({ ...p, pdate: p.paid_at ?? p.created_at, mode_l: PAYMENT_MODE_LABEL[p.mode], ref: p.gateway_payment_id ?? p.reference,
        received: p.status === 'verified' ? p.amount : 0, gw: Number(p.gateway_fee) + Number(p.gateway_tax), status_l: LEDGER_STATUS_LABEL[p.status] })));
    },
  },
  {
    key: 'pending_payments', title: 'Pending Payments', sheet: 'Pending Payments', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const rows = (await registrationRows(ev, f, ` and r.status <> 'cancelled' and b.balance_due > 0`));
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Registration ID', key: 'reg_code', type: 'id' }, { header: 'Name', key: 'name' }, { header: 'Mobile', key: 'mobile', type: 'id' }, { header: 'Email', key: 'email' },
        { header: 'Institution', key: 'institution', type: 'text' }, { header: 'Category', key: 'category' }, { header: 'Registered on', key: 'created_at', type: 'datetime' },
        { header: 'Total fee', key: 'total_payable', type: 'money', total: true }, { header: 'Paid', key: 'net_paid', type: 'money', total: true },
        { header: 'Pending', key: 'balance_due', type: 'money', total: true }, { header: 'Payment status', key: 'payment_label' },
      ], rows);
    },
  },
  {
    key: 'daily_collections', title: 'Daily Collections', sheet: 'Daily Collections', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const rows = await db.query<any>(
        `select (coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date::text as day, count(*)::int as n,
                sum(p.amount) filter (where p.mode='gateway') as gateway, sum(p.amount) filter (where p.mode in ('upi','qr')) as upi,
                sum(p.amount) filter (where p.mode='bank') as bank, sum(p.amount) filter (where p.mode='cash') as cash,
                sum(p.amount) as total, sum(p.gateway_fee + p.gateway_tax) as charges
           from payments p join registrations r on r.id = p.registration_id
          where r.event_id = $1 and p.status = 'verified' and p.amount > 0
            and ($2::date is null or (coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date >= $2::date)
            and ($3::date is null or (coalesce(p.paid_at,p.verified_at,p.created_at) at time zone 'Asia/Kolkata')::date <= $3::date)
          group by 1 order by 1`, [ev.id, f.from ?? null, f.to ?? null]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Date', key: 'day', type: 'date' }, { header: 'Transactions', key: 'n', type: 'int', total: true }, { header: 'Online gateway', key: 'gateway', type: 'money', total: true },
        { header: 'UPI / QR', key: 'upi', type: 'money', total: true }, { header: 'Bank transfer', key: 'bank', type: 'money', total: true }, { header: 'Cash', key: 'cash', type: 'money', total: true },
        { header: 'Total collected', key: 'total', type: 'money', total: true }, { header: 'Gateway charges', key: 'charges', type: 'money', total: true }, { header: 'Net of charges', key: 'net', type: 'money', total: true },
      ], rows.map((r) => ({ ...r, net: Number(r.total) - Number(r.charges ?? 0) })));
    },
  },
  {
    key: 'workshop_revenue', title: 'Workshop-wise Revenue', sheet: 'Workshop-wise Revenue', perm: 'reports.finance', filtered: false,
    async build(wb, ev) {
      const rows = await db.query<any>(
        `select w.code, w.title, w.starts_at, w.fee, w.capacity,
                count(rw.id) filter (where rw.status='booked' and r.status<>'cancelled')::int as booked,
                coalesce(sum(rw.fee) filter (where rw.status='booked' and r.status<>'cancelled'),0) as billed,
                coalesce(sum(rw.fee) filter (where rw.status='booked' and r.status<>'cancelled' and b.payment_status in ('paid','complimentary')),0) as fully_paid
           from workshops w left join registration_workshops rw on rw.workshop_id = w.id left join registrations r on r.id = rw.registration_id
           left join registration_balances b on b.registration_id = r.id
          where w.event_id = $1 group by w.id order by w.starts_at, w.title`, [ev.id]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Code', key: 'code', type: 'id' }, { header: 'Workshop', key: 'title' }, { header: 'Starts', key: 'starts_at', type: 'datetime' }, { header: 'Fee', key: 'fee', type: 'money' },
        { header: 'Capacity', key: 'capacity', type: 'int', total: true }, { header: 'Booked', key: 'booked', type: 'int', total: true },
        { header: 'Billed revenue (gross of discounts)', key: 'billed', type: 'money', total: true }, { header: 'From fully-paid registrations', key: 'fully_paid', type: 'money', total: true },
        { header: 'Occupancy %', key: 'occ', type: 'int' },
      ], rows.map((r) => ({ ...r, occ: r.capacity ? Math.round((r.booked / r.capacity) * 100) : 0 })));
    },
  },
  {
    key: 'expense_register', title: 'Expense Register', sheet: 'Expense Register', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) { addSheet(wb, this.sheet, this.title, ev, EXPENSE_COLS, await expenseRows(ev, f)); },
  },
  {
    key: 'sponsorship_income', title: 'Sponsorship & Other Income', sheet: 'Sponsorship Income', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const rows = await db.query<any>(
        `select i.*, s.name as sponsor, s.tier from income_entries i left join sponsors s on s.id = i.sponsor_id
          where i.event_id = $1 and ($2::date is null or i.received_date >= $2::date) and ($3::date is null or i.received_date <= $3::date) order by i.received_date`,
        [ev.id, f.from ?? null, f.to ?? null]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Income ID', key: 'income_code', type: 'id' }, { header: 'Date', key: 'received_date', type: 'date' }, { header: 'Type', key: 'source_type' },
        { header: 'Received from', key: 'received_from' }, { header: 'Sponsor tier', key: 'tier' }, { header: 'Description', key: 'description', type: 'text' },
        { header: 'Mode', key: 'payment_mode' }, { header: 'Reference', key: 'reference', type: 'id' }, { header: 'Status', key: 'status' },
        { header: 'Amount (received)', key: 'amt', type: 'money', total: true }, { header: 'Amount (expected)', key: 'exp', type: 'money', total: true },
      ], rows.map((r) => ({ ...r, amt: r.status === 'received' ? r.amount : 0, exp: r.status === 'expected' ? r.amount : 0 })));
    },
  },
  {
    key: 'refund_details', title: 'Refund Details', sheet: 'Refund Details', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const rows = await db.query<any>(
        `select rf.*, p.txn_code, p.mode, r.reg_code, r.full_name, u.name as by_name from refunds rf join payments p on p.id = rf.payment_id
           join registrations r on r.id = rf.registration_id left join admin_users u on u.id = rf.created_by
          where r.event_id = $1 and ($2::date is null or (rf.created_at at time zone 'Asia/Kolkata')::date >= $2::date)
            and ($3::date is null or (rf.created_at at time zone 'Asia/Kolkata')::date <= $3::date) order by rf.created_at`, [ev.id, f.from ?? null, f.to ?? null]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Refund ID', key: 'refund_code', type: 'id' }, { header: 'Date', key: 'created_at', type: 'datetime' }, { header: 'Registration ID', key: 'reg_code', type: 'id' },
        { header: 'Participant', key: 'full_name' }, { header: 'Original transaction', key: 'txn_code', type: 'id' }, { header: 'Mode', key: 'mode_l' },
        { header: 'Method', key: 'method' }, { header: 'Gateway refund ID', key: 'gateway_refund_id', type: 'id' }, { header: 'Status', key: 'status' },
        { header: 'Reason', key: 'reason', type: 'text' }, { header: 'Recorded by', key: 'by_name' }, { header: 'Amount', key: 'amount', type: 'money', total: true },
      ], rows.map((r) => ({ ...r, mode_l: PAYMENT_MODE_LABEL[r.mode] })));
    },
  },
  {
    key: 'financial_summary', title: 'Financial Summary', sheet: 'Financial Summary', perm: 'reports.finance', filtered: true,
    async build(wb, ev, f) {
      const s = await financeSummary({ eventId: ev.id, from: f.from, to: f.to });
      const ws = addSheet(wb, this.sheet, this.title, ev, [{ header: 'Line', key: 'k', width: 46 }, { header: 'Basis', key: 'basis', width: 30 }, { header: 'Amount', key: 'v', type: 'money', width: 20 }], [
        { k: 'Conference registration revenue', basis: 'Billed', v: s.registrationRevenue },
        { k: 'Workshop revenue', basis: 'Billed', v: s.workshopRevenue },
        { k: 'Less: discounts & coupons', basis: 'Billed', v: -s.discounts },
        { k: 'Less: complimentary waivers', basis: 'Billed', v: -s.waivers },
        { k: 'Tax billed', basis: 'Billed', v: s.taxBilled },
        { k: 'Net billed revenue', basis: 'Billed', v: s.netBilled },
        { k: 'Verified registration collections', basis: 'Cash received', v: s.verifiedCollections },
        { k: 'Sponsorship revenue', basis: 'Cash received', v: s.sponsorship },
        { k: 'Other income', basis: 'Cash received', v: s.otherIncome },
        { k: 'Gross amount collected', basis: 'Cash received', v: s.grossCollected },
        { k: 'Less: refunds', basis: 'Cash paid out', v: -s.refunds },
        { k: 'Less: payment gateway charges', basis: 'Deducted by gateway', v: -s.gatewayCharges },
        { k: 'Less: approved expenses', basis: 'Approved', v: -s.approvedExpenses },
        { k: 'Net income', basis: 'Collected − refunds − charges − expenses', v: s.netIncome },
        { k: 'Expenses actually paid', basis: 'Cash paid out', v: s.expensesPaid },
        { k: 'Available balance', basis: 'Collected − refunds − charges − paid', v: s.availableBalance },
        { k: 'Outstanding from delegates', basis: 'Receivable (now)', v: s.outstanding },
      ]);
      ws.getRow(11).font = { bold: true }; ws.getRow(15).font = { bold: true }; ws.getRow(19).font = { bold: true }; ws.getRow(21).font = { bold: true };
    },
  },
  {
    key: 'attendance_report', title: 'Attendance Report', sheet: 'Attendance Report', perm: 'reports.participants', filtered: true,
    async build(wb, ev, f) {
      const params: unknown[] = [];
      const rows = await db.query<any>(
        `select a.checked_in_at, a.method, coalesce(w.title, 'Conference') as session, r.reg_code, r.title as t, r.full_name, r.mobile, r.institution, c.name as category, u.name as staff
           from attendance a join registrations r on r.id = a.registration_id left join workshops w on w.id = a.workshop_id
           left join delegate_categories c on c.id = r.category_id left join admin_users u on u.id = a.checked_in_by join registration_balances b on b.registration_id = r.id
          where ${regWhere(ev, { ...f, from: null, to: null, workshopId: null }, params)} ${f.workshopId ? `and a.workshop_id = '${f.workshopId.replace(/[^0-9a-f-]/gi, '')}'` : ''}
          order by a.checked_in_at`, params);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Checked in at', key: 'checked_in_at', type: 'datetime' }, { header: 'Session', key: 'session' }, { header: 'Registration ID', key: 'reg_code', type: 'id' },
        { header: 'Name', key: 'name' }, { header: 'Mobile', key: 'mobile', type: 'id' }, { header: 'Institution', key: 'institution', type: 'text' },
        { header: 'Category', key: 'category' }, { header: 'Method', key: 'method' }, { header: 'Checked in by', key: 'staff' },
      ], rows.map((r) => ({ ...r, name: `${r.t ?? ''} ${r.full_name}`.trim() })));
    },
  },
  {
    key: 'faculty_details', title: 'Faculty Details', sheet: 'Faculty Details', perm: 'reports.participants', filtered: false,
    async build(wb, ev) {
      const rows = await db.query<any>(
        `select f.*, (select string_agg(w.title, '; ') from workshop_faculty wf join workshops w on w.id = wf.workshop_id where wf.faculty_id = f.id) as workshops
           from faculty f where f.event_id = $1 order by f.sort_order, f.name`, [ev.id]);
      addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Name', key: 'name2' }, { header: 'Role', key: 'kind' }, { header: 'Designation', key: 'designation' }, { header: 'Department', key: 'department' },
        { header: 'Institution', key: 'institution', type: 'text' }, { header: 'Email', key: 'email' }, { header: 'Phone', key: 'phone', type: 'id' },
        { header: 'Workshops', key: 'workshops', type: 'text' }, { header: 'Travel', key: 'travel' }, { header: 'Accommodation', key: 'acc' },
        { header: 'Honorarium', key: 'honorarium', type: 'money', total: true },
      ], rows.map((r) => ({ ...r, name2: `${r.title ?? ''} ${r.name}`.trim(), travel: r.travel_required ? 'Yes' : 'No', acc: r.accommodation_required ? 'Yes' : 'No' })));
    },
  },
  {
    key: 'budget_vs_actual', title: 'Budget vs Actual', sheet: 'Budget vs Actual', perm: 'reports.finance', filtered: false,
    async build(wb, ev) {
      const rows = await budgetRows(ev.id);
      const ws = addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Category', key: 'name' }, { header: 'Budget', key: 'budget_amount', type: 'money', total: true }, { header: 'Approved spend', key: 'approved', type: 'money', total: true },
        { header: 'Paid', key: 'paid', type: 'money', total: true }, { header: 'Pending approval', key: 'pending', type: 'money', total: true },
        { header: 'Variance (budget − approved)', key: 'variance', type: 'money', total: true }, { header: 'Utilisation %', key: 'util', type: 'int' },
      ], rows);
      // live formulas for variance and utilisation
      rows.forEach((_, i) => {
        const r = 6 + i;
        ws.getCell(`G${r}`).value = { formula: `C${r}-D${r}`, result: rows[i].variance };
        ws.getCell(`G${r}`).numFmt = INR_FMT;
        ws.getCell(`H${r}`).value = { formula: `IF(C${r}=0,0,ROUND(D${r}/C${r}*100,0))`, result: rows[i].util };
      });
    },
  },
  {
    key: 'reconciliation', title: 'Financial Reconciliation', sheet: 'Financial Reconciliation', perm: 'reports.finance', filtered: false,
    async build(wb, ev) {
      const rows = await db.query<any>(
        `select r.reg_code, r.full_name, r.status, r.total_payable, b.amount_received, b.amount_refunded, b.net_paid, b.balance_due, b.payment_status,
                (select coalesce(sum(amount),0) from payments p where p.registration_id = r.id and p.status = 'awaiting_verification') as awaiting
           from registrations r join registration_balances b on b.registration_id = r.id where r.event_id = $1 order by r.created_at`, [ev.id]);
      const ws = addSheet(wb, this.sheet, this.title, ev, [
        { header: 'Registration ID', key: 'reg_code', type: 'id' }, { header: 'Participant', key: 'full_name' }, { header: 'Status', key: 'status' },
        { header: 'Billed (A)', key: 'billed', type: 'money', total: true }, { header: 'Verified receipts (B)', key: 'amount_received', type: 'money', total: true },
        { header: 'Refunds (C)', key: 'amount_refunded', type: 'money', total: true }, { header: 'Net paid (B − C)', key: 'net_paid', type: 'money', total: true },
        { header: 'Balance (A − net)', key: 'bal', type: 'money', total: true }, { header: 'Awaiting verification', key: 'awaiting', type: 'money', total: true },
        { header: 'Check', key: 'check' },
      ], rows.map((r) => {
        const billed = r.status === 'cancelled' ? 0 : Number(r.total_payable);
        const bal = billed - Number(r.net_paid);
        return { ...r, billed, bal, check: bal < -0.01 ? 'OVERPAID – refund due' : r.status === 'cancelled' && Number(r.net_paid) > 0 ? 'Cancelled with funds held' : 'OK' };
      }));
      rows.forEach((_, i) => {
        const r = 6 + i;
        ws.getCell(`H${r}`).value = { formula: `F${r}-G${r}`, result: Number(rows[i].net_paid) };
        ws.getCell(`H${r}`).numFmt = INR_FMT;
        ws.getCell(`I${r}`).value = { formula: `E${r}-H${r}`, result: (rows[i].status === 'cancelled' ? 0 : Number(rows[i].total_payable)) - Number(rows[i].net_paid) };
        ws.getCell(`I${r}`).numFmt = INR_FMT;
      });
    },
  },
];

export const EXPENSE_COLS: Col[] = [
  { header: 'Expense ID', key: 'expense_code', type: 'id' }, { header: 'Date', key: 'expense_date', type: 'date' }, { header: 'Category', key: 'category' },
  { header: 'Vendor', key: 'vendor_name' }, { header: 'Description', key: 'description', type: 'text' }, { header: 'Invoice no.', key: 'invoice_number', type: 'id' },
  { header: 'Budget allocation', key: 'budget_allocation', type: 'money' }, { header: 'Amount', key: 'amount', type: 'money', total: true },
  { header: 'Paid', key: 'amount_paid', type: 'money', total: true }, { header: 'Pending', key: 'pending', type: 'money', total: true },
  { header: 'Mode', key: 'payment_mode' }, { header: 'Approval', key: 'approval_status' }, { header: 'Approved by', key: 'approver' }, { header: 'Remarks', key: 'remarks', type: 'text' },
];

export async function expenseRows(ev: EventRow, f: ReportFilters) {
  const rows = await db.query<any>(
    `select e.*, c.name as category, u.name as approver from expenses e join expense_categories c on c.id = e.category_id left join admin_users u on u.id = e.approved_by
      where e.event_id = $1 and ($2::date is null or e.expense_date >= $2::date) and ($3::date is null or e.expense_date <= $3::date)
        and ($4::uuid is null or e.category_id = $4::uuid) and ($5::text is null or e.approval_status = $5)
        and ($6::text is null or e.vendor_name ilike $6 or e.description ilike $6 or e.invoice_number ilike $6)
      order by e.expense_date, e.expense_code`,
    [ev.id, f.from ?? null, f.to ?? null, f.categoryId ?? null, f.status ?? null, f.q ? `%${f.q}%` : null],
  );
  return rows.map((r) => ({ ...r, pending: Math.max(0, Number(r.amount) - Number(r.amount_paid)) }));
}

export async function budgetRows(eventId: string) {
  const rows = await db.query<any>(
    `select c.id, c.name, c.budget_amount,
            coalesce(sum(e.amount) filter (where e.approval_status='approved'),0) as approved,
            coalesce(sum(e.amount_paid) filter (where e.approval_status='approved'),0) as paid,
            coalesce(sum(e.amount) filter (where e.approval_status='pending'),0) as pending
       from expense_categories c left join expenses e on e.category_id = c.id where c.event_id = $1 group by c.id order by c.sort_order, c.name`, [eventId]);
  return rows.map((r) => ({ ...r, variance: Number(r.budget_amount) - Number(r.approved), util: Number(r.budget_amount) ? Math.round((Number(r.approved) / Number(r.budget_amount)) * 100) : 0 }));
}

export function allowedReports(user: AdminUser) {
  return REPORTS.filter((r) => can(user.role, r.perm));
}

export async function workbook(ev: EventRow, defs: ReportDef[], f: ReportFilters) {
  const wb = new ExcelJS.Workbook();
  wb.creator = ev.name;
  wb.created = new Date();
  wb.title = `${ev.name} — data export`;
  wb.calcProperties.fullCalcOnLoad = true;
  for (const d of defs) await d.build(wb, ev, d.filtered ? f : {});
  return Buffer.from(await wb.xlsx.writeBuffer());
}
