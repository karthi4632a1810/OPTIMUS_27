import { handle } from '@/lib/api';
import { requireApi, HttpError, AdminUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { getActiveEvent } from '@/lib/event';
import { REPORTS, allowedReports, workbook, ReportFilters, addSheet } from '@/lib/excel';
import { assertWorkshopScope, workshopParticipants } from '@/lib/workshop-admin';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit';
import ExcelJS from 'exceljs';
import { PAYMENT_STATUS_LABEL } from '@/lib/format';
export const dynamic = 'force-dynamic';

function filtersFrom(sp: URLSearchParams, ids?: string[]): ReportFilters {
  const clean = (v: string | null) => (v && v.trim() ? v.trim() : null);
  const uuid = (v: string | null) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
  const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  return { from: date(sp.get('from')), to: date(sp.get('to')), categoryId: uuid(sp.get('category_id')), workshopId: uuid(sp.get('workshop_id')),
    status: clean(sp.get('status')), paymentStatus: clean(sp.get('payment_status')), q: clean(sp.get('q')), ids: ids?.length ? ids : null };
}

function xlsx(buf: Buffer, name: string) {
  return new Response(new Uint8Array(buf), { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'no-store' } });
}

async function run(req: Request, key: string, ids?: string[]) {
  const u: AdminUser = await requireApi();
  const sp = new URL(req.url).searchParams;
  const ev = await getActiveEvent();
  const stamp = new Date().toISOString().slice(0, 10);
  const slug = ev.slug.replace(/[^a-z0-9-]/gi, '');
  const f = filtersFrom(sp, ids);

  if (key === 'workshop_participants') {
    if (!can(u.role, 'workshops.view')) throw new HttpError(403, 'Not permitted');
    if (!f.workshopId) throw new HttpError(422, 'workshop_id is required');
    assertWorkshopScope(u, f.workshopId);
    const w = await db.one<any>('select * from workshops where id = $1', [f.workshopId]);
    const rows = await workshopParticipants(f.workshopId);
    const wb = new ExcelJS.Workbook();
    addSheet(wb, 'Participants', `Participants — ${w.title}`, ev, [
      { header: 'Registration ID', key: 'reg_code', type: 'id' }, { header: 'Name', key: 'name' }, { header: 'Mobile', key: 'mobile', type: 'id' },
      { header: 'Email', key: 'email' }, { header: 'Institution', key: 'institution', type: 'text' }, { header: 'Category', key: 'category' },
      { header: 'Booking', key: 'booking' }, { header: 'Payment', key: 'pay' }, { header: 'Checked in', key: 'checked_in_at', type: 'datetime' }, { header: 'Signature', key: 'sig', width: 18 },
    ], rows.map((r) => ({ ...r, name: `${r.title ?? ''} ${r.full_name}`.trim(), booking: r.status === 'waitlisted' ? `Waitlist #${r.waitlist_position}` : 'Booked', pay: PAYMENT_STATUS_LABEL[r.payment_status], sig: '' })),
      `${w.venue ?? ''} · ${new Date(w.starts_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`);
    await audit(null, u, 'report', key, 'export', undefined, { workshop: w.title, rows: rows.length });
    return xlsx(Buffer.from(await wb.xlsx.writeBuffer()), `${slug}-${w.slug}-participants-${stamp}.xlsx`);
  }

  let defs;
  if (key === 'all') {
    defs = allowedReports(u);
    if (!defs.length) throw new HttpError(403, 'Not permitted');
  } else {
    const d = REPORTS.find((r) => r.key === key);
    if (!d) throw new HttpError(404, 'Unknown report');
    if (!can(u.role, d.perm)) throw new HttpError(403, 'You do not have permission to download this report');
    defs = [d];
  }
  const buf = await workbook(ev, defs, f);
  await audit(null, u, 'report', key, 'export', undefined, { filters: f, sheets: defs.map((d) => d.key) });
  return xlsx(buf, key === 'all' ? `${slug}-all-event-data-${stamp}.xlsx` : `${slug}-${key.replace(/_/g, '-')}-${stamp}.xlsx`);
}

type P = { params: Promise<{ key: string }> };
export const GET = handle(async (req: Request, { params }: P) => run(req, (await params).key));
export const POST = handle(async (req: Request, { params }: P) => {
  const b = await req.json().catch(() => ({}));
  const ids = Array.isArray(b.ids) ? b.ids.filter((x: unknown) => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 5000) : [];
  return run(req, (await params).key, ids);
});
