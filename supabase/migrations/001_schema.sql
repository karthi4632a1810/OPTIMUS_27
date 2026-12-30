-- =====================================================================
-- Medical Conference & Workshop Platform — core schema
-- Runs on Supabase PostgreSQL (and on the embedded PGlite test database).
-- Money is stored as numeric(12,2) in Indian Rupees.
-- =====================================================================

create table if not exists schema_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
);

-- ---------- Events (one row per annual edition; reusable) -------------
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_name text,
  edition_label text,
  year int not null,
  theme text,
  tagline text,
  start_date date,
  end_date date,
  venue_name text,
  venue_address text,
  map_url text,
  map_embed_url text,
  institution_name text,
  organising_department text,
  overview text,
  objectives text,            -- one per line
  target_audience text,       -- one per line
  highlights text,            -- one per line
  welcome_message text,
  welcome_by text,
  welcome_by_designation text,
  logo_url text,
  institution_logo_url text,
  banner_url text,
  brochure_url text,
  programme_pdf_url text,
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  contact_email text,
  contact_phone text,
  contact_whatsapp text,
  contact_address text,
  instagram_url text,
  privacy_policy text,
  cancellation_policy text,
  terms text,
  -- configuration
  is_active boolean not null default false,
  conference_mandatory_for_workshops boolean not null default true,
  waitlist_enabled boolean not null default true,
  few_seats_threshold int not null default 5,
  tax_enabled boolean not null default false,
  tax_label text default 'GST',
  tax_percent numeric(5,2) not null default 0,
  reg_id_prefix text not null default 'EVT',
  payment_modes jsonb not null default '{"upi":true,"qr":true,"gateway":true,"bank":true,"cash":false,"complimentary":false}',
  upi_id text,
  upi_payee_name text,
  upi_qr_url text,
  bank_details text,
  notify_email boolean not null default true,
  notify_whatsapp boolean not null default false,
  certificate_min_attendance int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists one_active_event on events ((is_active)) where is_active;

-- ---------- Admin users & sessions (RBAC) ------------------------------
create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('super_admin','event_coordinator','finance_admin','workshop_coordinator','checkin_staff','management_viewer')),
  assigned_workshop_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  must_change_password boolean not null default false,
  last_login_at timestamptz,
  failed_logins int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists admin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references admin_users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  user_agent text,
  ip text
);

-- ---------- Configurable catalogues ------------------------------------
create table if not exists delegate_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  description text,
  conference_fee numeric(12,2) not null default 0,
  early_bird_fee numeric(12,2),
  early_bird_until timestamptz,
  requires_medical_reg boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists faculty (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  title text,
  name text not null,
  designation text,
  department text,
  institution text,
  bio text,
  photo_url text,
  email text,
  phone text,
  kind text not null default 'faculty' check (kind in ('speaker','faculty','both')),
  is_featured boolean not null default false,
  honorarium numeric(12,2) default 0,
  travel_required boolean default false,
  accommodation_required boolean default false,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists workshops (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  code text,
  title text not null,
  speciality text,
  tier text not null default 'minor' check (tier in ('major','minor')),
  slug text not null,
  summary text,
  description text,
  image_url text,
  faculty_names text,
  coordinator_names text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text,
  fee numeric(12,2) not null default 0,
  capacity int not null check (capacity >= 0),
  is_open boolean not null default true,
  waitlist_enabled boolean not null default true,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (event_id, slug)
);

create table if not exists workshop_faculty (
  workshop_id uuid not null references workshops(id) on delete cascade,
  faculty_id uuid not null references faculty(id) on delete cascade,
  primary key (workshop_id, faculty_id)
);

create table if not exists programme_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  title text not null,
  speaker text,
  venue text,
  session_type text not null default 'talk' check (session_type in ('talk','keynote','panel','workshop','competition','ceremony','break','other')),
  description text,
  workshop_id uuid references workshops(id) on delete set null,
  sort_order int not null default 0
);

create table if not exists committee_members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  role text not null,
  designation text,
  group_name text default 'Organising Committee',
  photo_url text,
  sort_order int not null default 0
);

create table if not exists sponsors (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  tier text default 'Partner',
  logo_url text,
  website text,
  contact_person text,
  committed_amount numeric(12,2) default 0,
  is_published boolean not null default true,
  sort_order int not null default 0
);

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  question text not null,
  answer text not null,
  sort_order int not null default 0
);

create table if not exists gallery_images (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order int not null default 0
);

create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  code text not null,
  description text,
  discount_type text not null check (discount_type in ('percent','flat')),
  value numeric(12,2) not null check (value >= 0),
  applies_to text not null default 'all' check (applies_to in ('all','conference','workshops')),
  max_uses int,
  used_count int not null default 0,
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (event_id, code)
);

-- Automatic (non-coupon) discounts, e.g. multi-workshop bundles
create table if not exists discount_rules (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  rule_type text not null check (rule_type in ('min_workshops_percent','min_workshops_flat')),
  min_workshops int not null default 2,
  value numeric(12,2) not null,
  is_active boolean not null default true
);

-- ---------- Registrations ----------------------------------------------
create sequence if not exists registration_seq start 1;

create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete restrict,
  reg_code text not null unique,
  access_token text not null,          -- secret for delegate self-service links
  checkin_token text not null unique,  -- encoded in the QR code
  title text,
  full_name text not null,
  email text not null,
  mobile text not null,
  whatsapp text,
  city text,
  state text,
  institution text,
  department text,
  designation text,
  medical_reg_no text,
  category_id uuid references delegate_categories(id),
  include_conference boolean not null default true,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  -- frozen price snapshot (billed amounts)
  conference_fee numeric(12,2) not null default 0,
  workshop_total numeric(12,2) not null default 0,
  auto_discount numeric(12,2) not null default 0,
  coupon_id uuid references coupons(id),
  coupon_code text,
  coupon_discount numeric(12,2) not null default 0,
  waiver_amount numeric(12,2) not null default 0,  -- complimentary / admin waivers
  tax_amount numeric(12,2) not null default 0,
  total_payable numeric(12,2) not null default 0,
  is_complimentary boolean not null default false,
  source text not null default 'online' check (source in ('online','manual')),
  duplicate_flag boolean not null default false,
  approved_manually boolean not null default false,
  approved_by uuid references admin_users(id),
  admin_notes text,
  consent_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reg_event_idx on registrations(event_id, created_at);
create index if not exists reg_mobile_idx on registrations(mobile);
create index if not exists reg_email_idx on registrations(lower(email));

create table if not exists registration_workshops (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references registrations(id) on delete cascade,
  workshop_id uuid not null references workshops(id) on delete restrict,
  fee numeric(12,2) not null default 0,
  status text not null default 'booked' check (status in ('booked','waitlisted','cancelled')),
  waitlist_position int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (registration_id, workshop_id)
);
create index if not exists rw_workshop_idx on registration_workshops(workshop_id, status);

create table if not exists registration_history (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references registrations(id) on delete cascade,
  action text not null,
  details jsonb,
  actor_id uuid references admin_users(id),
  actor_label text,
  created_at timestamptz not null default now()
);

-- ---------- Payments ledger (append-only; corrections via new rows) ----
create sequence if not exists payment_seq start 1;

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  txn_code text not null unique,
  registration_id uuid not null references registrations(id) on delete restrict,
  mode text not null check (mode in ('upi','qr','gateway','bank','cash','complimentary')),
  amount numeric(12,2) not null check (amount >= 0),
  reference text,
  screenshot_url text,
  status text not null check (status in ('created','awaiting_verification','verified','rejected','failed')),
  gateway text,
  gateway_order_id text unique,
  gateway_payment_id text unique,
  gateway_fee numeric(12,2) not null default 0,
  gateway_tax numeric(12,2) not null default 0,
  paid_at timestamptz,
  verified_by uuid references admin_users(id),
  verified_at timestamptz,
  remarks text,
  submitted_by text not null default 'delegate',   -- 'delegate' | 'admin' | 'gateway'
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pay_reg_idx on payments(registration_id);

create table if not exists refunds (
  id uuid primary key default gen_random_uuid(),
  refund_code text not null unique,
  payment_id uuid not null references payments(id) on delete restrict,
  registration_id uuid not null references registrations(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  reason text,
  method text not null default 'manual' check (method in ('manual','gateway')),
  gateway_refund_id text,
  status text not null default 'processed' check (status in ('initiated','processed','failed')),
  processed_at timestamptz default now(),
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now()
);

create table if not exists webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ---------- Other income (sponsorship etc.) ----------------------------
create table if not exists income_entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  income_code text not null unique,
  source_type text not null check (source_type in ('sponsorship','grant','stall','other')),
  sponsor_id uuid references sponsors(id) on delete set null,
  received_from text not null,
  description text,
  amount numeric(12,2) not null check (amount >= 0),
  received_date date not null default current_date,
  payment_mode text,
  reference text,
  status text not null default 'received' check (status in ('expected','received','cancelled')),
  attachment_url text,
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now()
);

-- ---------- Expenses ----------------------------------------------------
create table if not exists expense_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  budget_amount numeric(12,2) not null default 0,
  sort_order int not null default 0,
  unique (event_id, name)
);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  expense_code text not null unique,
  expense_date date not null default current_date,
  category_id uuid not null references expense_categories(id) on delete restrict,
  vendor_name text not null,
  description text,
  invoice_number text,
  budget_allocation numeric(12,2) default 0,
  amount numeric(12,2) not null check (amount >= 0),
  amount_paid numeric(12,2) not null default 0 check (amount_paid >= 0),
  payment_mode text,
  attachment_url text,
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  approved_by uuid references admin_users(id),
  approved_at timestamptz,
  remarks text,
  created_by uuid references admin_users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Attendance --------------------------------------------------
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references registrations(id) on delete cascade,
  workshop_id uuid references workshops(id) on delete cascade,  -- null = conference
  checked_in_at timestamptz not null default now(),
  checked_in_by uuid references admin_users(id),
  method text not null default 'qr' check (method in ('qr','manual'))
);
create unique index if not exists attendance_unique on attendance (registration_id, coalesce(workshop_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ---------- Notifications & audit ---------------------------------------
create table if not exists notification_log (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid references registrations(id) on delete cascade,
  channel text not null check (channel in ('email','whatsapp')),
  template text not null,
  recipient text not null,
  status text not null check (status in ('sent','failed','skipped')),
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id bigserial primary key,
  actor_id uuid references admin_users(id) on delete set null,
  actor_label text,
  entity text not null,
  entity_id text,
  action text not null,
  before_data jsonb,
  after_data jsonb,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists audit_entity_idx on audit_logs(entity, entity_id);

-- Financial rows are never deleted: block DELETE on ledger tables.
create or replace function forbid_delete() returns trigger language plpgsql as $$
begin
  raise exception 'Deleting % rows is not permitted; record a reversal instead', tg_table_name;
end $$;

drop trigger if exists payments_no_delete on payments;
create trigger payments_no_delete before delete on payments for each row execute function forbid_delete();
drop trigger if exists refunds_no_delete on refunds;
create trigger refunds_no_delete before delete on refunds for each row execute function forbid_delete();
drop trigger if exists income_no_delete on income_entries;
create trigger income_no_delete before delete on income_entries for each row execute function forbid_delete();
drop trigger if exists expenses_no_delete on expenses;
create trigger expenses_no_delete before delete on expenses for each row execute function forbid_delete();
drop trigger if exists audit_no_delete on audit_logs;
create trigger audit_no_delete before delete on audit_logs for each row execute function forbid_delete();

-- ---------- Reporting view: live payment position per registration -----
create or replace view registration_balances as
select
  r.id as registration_id,
  r.total_payable,
  coalesce(p.verified_amount, 0) as amount_received,
  coalesce(rf.refunded_amount, 0) as amount_refunded,
  coalesce(p.verified_amount, 0) - coalesce(rf.refunded_amount, 0) as net_paid,
  greatest(r.total_payable - (coalesce(p.verified_amount, 0) - coalesce(rf.refunded_amount, 0)), 0) as balance_due,
  coalesce(p.awaiting_count, 0) as awaiting_count,
  coalesce(p.failed_count, 0) as failed_count,
  case
    when r.is_complimentary then 'complimentary'
    when coalesce(rf.refunded_amount,0) > 0 and coalesce(rf.refunded_amount,0) >= coalesce(p.verified_amount,0) then 'refunded'
    when coalesce(rf.refunded_amount,0) > 0 then 'partially_refunded'
    when r.total_payable <= 0 then 'paid'
    when coalesce(p.verified_amount,0) >= r.total_payable then 'paid'
    when coalesce(p.verified_amount,0) > 0 then 'partially_paid'
    when coalesce(p.awaiting_count,0) > 0 then 'awaiting_verification'
    when coalesce(p.failed_count,0) > 0 then 'failed'
    else 'pending'
  end as payment_status
from registrations r
left join (
  select registration_id,
    sum(amount) filter (where status = 'verified') as verified_amount,
    count(*) filter (where status = 'awaiting_verification') as awaiting_count,
    count(*) filter (where status = 'failed') as failed_count
  from payments group by registration_id
) p on p.registration_id = r.id
left join (
  select registration_id, sum(amount) as refunded_amount
  from refunds where status = 'processed' group by registration_id
) rf on rf.registration_id = r.id;
