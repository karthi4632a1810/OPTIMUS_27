# Medical Conference & Workshop Registration Platform

A complete conference website, delegate registration system, payment ledger, finance dashboard, attendance/check-in portal and administrator console, built for the annual undergraduate medical conference at **Sri Ramachandra Medical College, Chennai** (seeded as *OPTIMUS '27*; every value is editable from the admin portal and the system is reusable for future editions).

**Stack:** Next.js 15 (App Router) · TypeScript · React 19 · Tailwind CSS · Lucide icons · Recharts · Supabase PostgreSQL · Supabase Storage · Razorpay · ExcelJS · pdf-lib · qrcode / html5-qrcode · Zod.

> **Two run modes**
> * **Test mode** (no `DATABASE_URL`): an embedded PostgreSQL (PGlite) in `./data/pglite`, files on local disk. Starts with zero setup and is marked **TEST MODE** in the admin portal. Use it for evaluation and training only.
> * **Production**: Supabase PostgreSQL + Supabase Storage + Razorpay. The same SQL migrations run in both modes.

---

## 1. Quick start (test mode)

```bash
npm install
npm run dev            # http://localhost:3000
```

On first request the database is created, migrated and seeded with an editable starter event (22 workshop sessions modelled on the previous edition's structure, 8 delegate categories, programme, FAQs, expense budgets).

* Admin: `http://localhost:3000/admin/login` → `admin@example.com` / `ChangeMe@2027` (or `SEED_ADMIN_PASSWORD`). You must set a new password at first sign-in.
* Online card/UPI gateway is hidden until Razorpay keys are configured — **no payment is ever simulated**. UPI, QR and bank-transfer submissions work and stay *Awaiting Verification* until a finance admin verifies them.

## 2. Production deployment (Supabase + Vercel/any Node host)

1. **Create a Supabase project** (Mumbai region recommended).
2. **Database:** copy the connection string (Project Settings › Database › URI, session pooler or direct, port 5432) into `DATABASE_URL`, then:
   ```bash
   DATABASE_URL="postgresql://..." npm run seed     # migrations + starter event + first super admin
   # later schema updates:  npm run migrate
   ```
   Alternatively paste `supabase/migrations/*.sql` into the SQL editor in order. Row Level Security is enabled on every table with no public policies — the anon/public API cannot read data; the app connects server-side only.
3. **Storage:** run `supabase/storage-setup.sql` in the SQL editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Public images (logos, banners, faculty photos) go to `public-assets`; payment screenshots and invoices go to the private `private-docs` bucket and are streamed only to authorised admins.
4. **Razorpay:** set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (start with `rzp_test_…` keys; the payment page shows a TEST MODE banner), and add a webhook at `{APP_URL}/api/webhooks/razorpay` for `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`; put its secret in `RAZORPAY_WEBHOOK_SECRET`. Switch to live keys after a full test.
5. **Email/WhatsApp (optional):** `RESEND_API_KEY` + `EMAIL_FROM`; WhatsApp Cloud API token, phone number ID and approved template names. Until configured, every notification is logged as *skipped* on the registration.
6. **Deploy:** `npm run build && npm start`, the included `Dockerfile`, or Vercel (set all variables in the project settings). On serverless hosts a `DATABASE_URL` and Supabase Storage are **required** (the embedded DB and local disk are not persistent there).
7. Sign in, change the password, then go to **Event Content** (name, dates, logos, banner, brochure, policies) → **Settings** (payment modes, UPI/bank details, tax, waiting list, conference-mandatory rule) → **Workshop Management** → **User Management** to create staff accounts.

See `.env.example` for every variable.

## 3. What's included

### Public website
Home (hero with live countdown, stats, about, welcome message, workshops with live seats, tabbed programme, faculty, fee table, gallery, sponsors, FAQ, venue map, contact), About, Workshops (filters by day/type/availability, detail pages), Scientific Programme (date tabs, PDF generated from the database), Speakers & Faculty, Organising Committee, Venue, Contact, Privacy and Cancellation policies. Fully responsive; navigation collapses to a drawer on tablets/phones.

### Six-step registration
1. Personal details (title, name, email, mobile, WhatsApp, city, state, institution, department, designation, medical reg. no.)
2. Delegate category (admin-configurable categories, fees and early-bird fees)
3. Workshops — multiple selection, live seat counts, overlapping sessions disabled automatically, waiting-list opt-in for sold-out sessions, conference-mandatory rule
4. Payment summary — server-calculated conference fee, workshop charges, automatic bundle discounts, coupon, tax, total, paid, pending
5. Payment — Razorpay (server-side order, signature verification, server fetch of the payment, idempotent webhooks), UPI, dynamic UPI QR, bank transfer with UTR + screenshot (pending until verified)
6. Confirmation — registration ID, private self-service page, workshop details, payment summary, acknowledgement PDF, receipt PDF (after verification), check-in QR code, email/WhatsApp notifications

### Admin portal (`/admin`)
Dashboard Overview (12 KPIs + 7 charts, date/category/workshop filters) · All Registrations (search, advanced filters, sorting, pagination, selection, filtered/selected Excel export, duplicate detection) · registration detail (edit, change workshops with re-pricing, approve, cancel with automatic waiting-list promotion, complimentary, record payment, verify, refund, re-send confirmation, downloads, full change history) · Manual registration · Participants · Workshop Management (create/edit, images, faculty, timings, fees, venue, capacity, open/close, waiting list, publish, participant lists, attendance, revenue) · Payments ledger (verify with screenshot preview, partial payments, manual payments, refunds) · Finance Dashboard (12 financial KPIs + 11 reports) · Expense Management (approval workflow, attachments, vendor-wise and budget-vs-actual) · Attendance · Faculty · Scientific Programme · Event Content · Reports & Excel Export · User Management · Settings (integrations status, payment modes, tax, rules, audit log) · mobile Check-in portal (`/checkin`, QR scanning + manual search, per-workshop sessions, duplicate prevention, live counts).

### Excel
18 report types plus **DOWNLOAD ALL EVENT DATA – EXCEL** (one multi-sheet workbook). Institution/event headers, navy headings with white bold text, alternating rows, borders, auto widths, frozen headers, auto-filters, date formats, Indian Rupee format (`₹1,25,000.00`), grand-total `SUBTOTAL` formulas, live formulas in Budget vs Actual and Reconciliation, A4 print setup, generation timestamp. IDs, mobile numbers and references are stored as text. Formula-injection characters are neutralised. Exports are permission-checked and audit-logged; no credentials are ever exported.

## 4. Data integrity & finance rules

* **No overbooking:** seat allocation locks the workshop rows (`SELECT … FOR UPDATE`) inside a transaction; concurrent registrations are serialised. Verified in testing with 8 simultaneous registrations for a 3-seat workshop → 3 booked, 5 waitlisted.
* **Seats are held** for pending registrations; cancelling frees them and promotes the waiting list (FIFO) automatically, re-pricing the promoted delegate's balance.
* **Ledger is append-only:** payments, refunds, income, expenses and audit logs cannot be deleted (database triggers). Corrections are made by rejecting, refunding or adding entries; every change is in the audit log and the registration history.
* **Separate measures, no double counting:**
  * *Billed revenue* = price snapshot of non-cancelled registrations (conference fees, workshop fees, discounts, waivers, tax)
  * *Verified collections* = payments with status `verified` only
  * *Refunds* = processed refunds (separate table)
  * *Gateway charges* = fee + GST reported by Razorpay
  * *Other income* = received sponsorship/other income entries
  * *Expenditure* = approved expenses; *paid* = amounts actually paid to vendors
  * **Net income** = collections + other income − refunds − gateway charges − approved expenses
  * **Available balance** = collections + other income − refunds − gateway charges − expenses actually paid
  * **Outstanding** = Σ max(total payable − (verified − refunded), 0)
* A registration is **confirmed** when fully paid, complimentary, zero-fee, or manually approved. A refund that reopens a balance returns it to *pending*.

## 5. Security

Server-side authorisation on every page and API (hidden menu items are not relied upon); bcrypt (cost 12) passwords, forced change on first login, lockout after 5 failures, hashed session tokens in HttpOnly SameSite cookies, rate limiting on login/registration/payment endpoints, same-origin checks, strict upload validation (type by magic bytes, 5 MB), private storage for payment proofs, security headers, RLS on all tables, secrets only in environment variables.

**Roles:** Super Admin · Event Coordinator · Finance Admin · Workshop Coordinator (assigned workshops only) · Check-in Staff (check-in only) · Management Viewer (read-only). The matrix lives in `src/lib/rbac.ts`.

## 6. Before going live — checklist

- [ ] Replace sample content (event name/dates, workshop fees/seats/faculty, committee names, policies) — sample values are marked in the seed descriptions
- [ ] Upload **official, authorised** event and institution logos and real campus/conference photographs (no logos or institutional artwork are bundled)
- [ ] Have the organisers/finance team approve the cancellation & refund policy and the tax setting
- [ ] Configure UPI ID, payee name, bank details; complete a Razorpay test-mode payment, refund and webhook delivery
- [ ] Create individual staff accounts (avoid sharing the super admin)
- [ ] Set `APP_URL` so QR codes and emails point to the live domain
- [ ] Enable Supabase backups (Point-in-Time Recovery recommended)

## 7. Project structure

```
src/app/(public)/…          public pages + registration wizard + delegate page
src/app/admin/(auth)/…      login, change password
src/app/admin/(portal)/…    admin modules
src/app/checkin             mobile check-in portal
src/app/api/…               public, admin, check-in, webhook routes
src/components/{public,register,admin}
src/lib/                    db, auth, rbac, pricing, registrations, payments, razorpay,
                            finance, excel, pdf, storage, notify, checkin, seed
supabase/migrations         SQL schema (runs on Supabase and the embedded DB)
supabase/storage-setup.sql  bucket creation (Supabase only)
scripts/                    migrate / seed / create-admin
```

Useful commands: `npm run dev`, `npm run build`, `npm start`, `npm run migrate`, `npm run seed`, `npm run create-admin -- email@x.in "Full Name" finance_admin 'StrongPassw0rd'`, `npm run typecheck`.

Fonts: Inter (SIL Open Font License), self-hosted in `public/fonts` and `assets/fonts` (PDFs) — no external font requests.
