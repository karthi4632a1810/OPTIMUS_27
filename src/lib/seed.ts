import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

interface Q {
  query<T = any>(text: string, params?: unknown[]): Promise<T[]>;
}

/**
 * Seeds an editable starter event so the site is usable immediately.
 * Every value here is ordinary database content and can be changed from
 * Admin → Event Content / Workshops / Settings. Nothing is hardcoded in pages.
 */
export async function ensureSeed(d: Q) {
  const [{ n }] = await d.query<{ n: number }>('select count(*)::int as n from events');
  if (n === 0) await seedEvent(d);
  await ensureAdmin(d);
}

async function ensureAdmin(d: Q) {
  const [{ n }] = await d.query<{ n: number }>('select count(*)::int as n from admin_users');
  if (n > 0) return;
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe@2027';
  const hash = await bcrypt.hash(password, 12);
  await d.query(
    `insert into admin_users(email,name,password_hash,role,must_change_password) values ($1,$2,$3,'super_admin',true)`,
    [email, 'Super Administrator', hash],
  );
  console.log(`[seed] created super admin ${email} (password must be changed on first login)`);
}

const t = (date: string, time: string) => `${date} ${time}:00+05:30`;

async function seedEvent(d: Q) {
  const D1 = '2027-02-25', D2 = '2027-02-26', D3 = '2027-02-27';
  const [ev] = await d.query<{ id: string }>(
    `insert into events (slug,name,short_name,edition_label,year,theme,tagline,start_date,end_date,venue_name,venue_address,map_url,map_embed_url,
      institution_name,organising_department,overview,objectives,target_audience,highlights,welcome_message,welcome_by,welcome_by_designation,
      registration_opens_at,registration_closes_at,contact_email,contact_phone,contact_whatsapp,contact_address,instagram_url,
      privacy_policy,cancellation_policy,terms,is_active,reg_id_prefix,upi_id,upi_payee_name,bank_details,payment_modes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,true,$33,$34,$35,$36,$37)
     returning id`,
    [
      'optimus-27',
      "OPTIMUS '27",
      'OPTIMUS',
      'Tenth Edition',
      2027,
      'Learn. Grow. Transform.',
      'A three-day undergraduate medical conference of hands-on workshops, scientific sessions and academic competition.',
      D1,
      D3,
      'Sri Ramachandra Medical College',
      'Sri Ramachandra Institute of Higher Education and Research, No. 1, Mount Poonamallee Road, Porur, Chennai, Tamil Nadu 600116',
      'https://maps.google.com/?q=Sri+Ramachandra+Institute+of+Higher+Education+and+Research+Porur+Chennai',
      'https://maps.google.com/maps?q=Sri%20Ramachandra%20Institute%20of%20Higher%20Education%20and%20Research%20Porur&output=embed',
      'Sri Ramachandra Medical College & Research Institute',
      'Organising Committee — update from Admin › Event Content',
      'A three-day academic meeting that brings undergraduate students, interns and young doctors together with experienced faculty across specialities. The programme combines structured hands-on workshops, scientific paper and poster sessions, and interactive academic competitions designed to take learning beyond the lecture hall.',
      'Build practical, simulation-based clinical skills under expert supervision\nProvide a platform for student research, case presentations and posters\nEncourage interdisciplinary learning across pre-clinical, para-clinical and clinical subjects\nConnect students with mentors, faculty and peers from institutions across India',
      'Undergraduate medical students (MBBS)\nInterns\nPostgraduate students and resident doctors\nFaculty and practising clinicians',
      'Hands-on major and minor workshops across 20+ specialities\nScientific paper, poster and case presentation sessions\nKeynote lectures by senior faculty\nCertificates of participation for attended workshops',
      'It is our privilege to welcome you to this year\'s conference. Over three days we have tried to build a programme that is practical, rigorous and genuinely enjoyable — one where you leave with skills you have performed yourself, not only watched. We look forward to hosting you on campus.',
      'Organising Chairperson',
      'Name and designation to be updated from Admin › Event Content',
      new Date().toISOString(),
      '2027-02-20T23:59:00+05:30',
      'optimus@sriramachandra.edu.in',
      '+91 91507 54978',
      '+91 91507 54978',
      'Organising Committee, Sri Ramachandra Medical College, Porur, Chennai 600116',
      'https://www.instagram.com/optimus_srmc',
      PRIVACY,
      CANCELLATION,
      TERMS,
      'OPT27',
      'organisers@upi',
      'Conference Organising Committee',
      'Account name: [update]\nBank: [update]\nAccount number: [update]\nIFSC: [update]\nBranch: [update]',
      JSON.stringify({ upi: true, qr: true, gateway: true, bank: true, cash: false, complimentary: false }),
    ],
  );
  const E = ev.id;

  const cats: [string, number, string, boolean][] = [
    ['Undergraduate Student', 1200, 'MBBS students currently enrolled', false],
    ['Intern', 1500, 'Compulsory rotatory residential internship', false],
    ['Postgraduate Student', 1800, 'MD / MS / DNB postgraduates', true],
    ['Resident Doctor', 2000, 'Junior and senior residents', true],
    ['Consultant', 3000, 'Practising consultants', true],
    ['Faculty', 2500, 'Teaching faculty from medical colleges', true],
    ['Medical Practitioner', 3000, 'General practitioners and other practising doctors', true],
    ['Other', 1500, 'Allied health and other delegates', false],
  ];
  for (const [i, c] of cats.entries())
    await d.query(
      'insert into delegate_categories(event_id,name,conference_fee,description,requires_medical_reg,sort_order) values ($1,$2,$3,$4,$5,$6)',
      [E, c[0], c[1], c[2], c[3], i],
    );

  type W = [string, string, 'major' | 'minor', string, string, string, string, number, number, string];
  const AM = ['09:00', '12:00'], PM = ['13:00', '16:00'], FULL = ['09:00', '16:00'];
  const ws: [string, string, 'major' | 'minor', string, string[], number, number, string, string][] = [
    ['Heartbeat — Basic Life Support', 'Emergency Medicine', 'major', D1, FULL, 1500, 40, 'Skills Lab, Ground Floor', 'Full-day certified BLS course: high-quality CPR, choking management and AED use, with assessment.'],
    ['Heartbeat — Basic Life Support', 'Emergency Medicine', 'major', D2, FULL, 1500, 40, 'Skills Lab, Ground Floor', 'Full-day certified BLS course: high-quality CPR, choking management and AED use, with assessment.'],
    ['Veritas Mortis', 'Forensic Medicine', 'major', D1, AM, 900, 35, 'Forensic Medicine Department', 'Simulated crime-scene investigation, evidence collection and DNA sampling with forensic experts.'],
    ['Routes to Rescue', 'Pharmacology', 'major', D1, AM, 700, 40, 'Pharmacology Demo Hall', 'Practise IM, SC, IV and ID routes and learn crash-cart essentials for emergency pharmacology.'],
    ['Routes to Rescue', 'Pharmacology', 'major', D1, PM, 700, 40, 'Pharmacology Demo Hall', 'Practise IM, SC, IV and ID routes and learn crash-cart essentials for emergency pharmacology.'],
    ['Bonecraft', 'Orthopaedics', 'major', D2, AM, 700, 40, 'Orthopaedics Skills Room', 'Plaster of Paris application and long-bone plating with real orthopaedic instruments.'],
    ['Bonecraft', 'Orthopaedics', 'major', D2, PM, 700, 40, 'Orthopaedics Skills Room', 'Plaster of Paris application and long-bone plating with real orthopaedic instruments.'],
    ['Tying the Tides', 'General Surgery', 'major', D2, AM, 900, 40, 'Surgical Skills Centre', 'Knot-tying, suturing techniques and simulated laparotomy for surgical fundamentals.'],
    ['Tying the Tides', 'General Surgery', 'major', D3, PM, 900, 40, 'Surgical Skills Centre', 'Knot-tying, suturing techniques and simulated laparotomy for surgical fundamentals.'],
    ['Cradles', 'Obstetrics & Gynaecology', 'major', D3, AM, 800, 40, 'OBG Simulation Lab', 'IUD insertion, simulated deliveries on mannequins, Pap smear technique and PPH management.'],
    ['Cerebral Pillars', 'Neurosurgery', 'minor', D1, PM, 950, 40, 'G Block — Link Room, 3rd Floor', 'Craniotomy practice with Gigli saws, burr holes with Hudson braces and a high-speed drill demonstration.'],
    ['Breaths and Beyond', 'Respiratory Medicine', 'minor', D1, AM, 600, 35, 'Pulmonology Seminar Hall', 'Bronchoscope handling, breath-sound interpretation and oxygen delivery devices.'],
    ['Fort St. Larynx', 'ENT', 'minor', D1, PM, 750, 35, 'ENT Demo Hall, 4th Floor, G Block', 'Tracheostomy on an animal larynx, foreign-body removal, epistaxis control and live nasal endoscopy.'],
    ['Grey Lines', 'Radiology', 'minor', D1, PM, 650, 35, 'Radiology Training Room', 'Ultrasound-guided biopsy on tissue phantoms: probe control, needle tracking and precision.'],
    ['Molecular Mastery', 'Biochemistry', 'minor', D2, AM, 500, 40, 'Biochemistry Demo Room, 3rd Floor', 'Hands-on DNA extraction and real diagnostic and research laboratory workflows.'],
    ['Rhythm', 'General Medicine', 'minor', D2, AM, 500, 60, 'Lecture Hall 2', 'A structured approach to ECG interpretation, rhythms and critical abnormalities.'],
    ['Marina to Retina', 'Ophthalmology', 'minor', D2, PM, 700, 35, 'Ophthalmology OPD Seminar Room', 'Fundoscopy, suturing on animal eyes and intraocular lens handling.'],
    ['Gymkhana Express', 'Sports Medicine', 'minor', D2, PM, 600, 40, 'Sports Medicine Centre', 'On-field emergencies: AED use, concussion assessment and spinal immobilisation.'],
    ['Research Unplugged', 'Community Medicine', 'minor', D3, AM, 500, 80, 'Lecture Hall 1', 'Study design, protocols, ethical AI use, data collection and analysis, and writing for publication.'],
    ['Sea, Scope, Secure', 'Urology', 'minor', D3, AM, 650, 40, 'Demo Hall, Anatomy Department', 'Cystoscope handling and mannequin-based urinary catheterisation.'],
    ['Knockout Science', 'Anaesthesiology', 'minor', D3, PM, 700, 40, 'Anaesthesia Simulation Lab', 'Endotracheal intubation and supraglottic airway insertion on airway simulators.'],
    ['GeneXplore', 'Microbiology', 'minor', D3, PM, 600, 40, 'Microbiology Laboratory', 'DNA/RNA extraction, PCR interpretation and a MALDI-TOF demonstration.'],
  ];
  const ids: string[] = [];
  for (const [i, w] of ws.entries()) {
    const slot = w[4] === AM ? 'morning' : w[4] === PM ? 'afternoon' : 'full-day';
    const day = w[3] === D1 ? 1 : w[3] === D2 ? 2 : 3;
    const slug = `${w[0]}-day${day}-${slot}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const [r] = await d.query<{ id: string }>(
      `insert into workshops(event_id,code,title,speciality,tier,slug,summary,description,faculty_names,starts_at,ends_at,venue,fee,capacity,sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
      [E, `W${String(i + 1).padStart(2, '0')}`, w[0], w[1], w[2], slug, w[8],
        `${w[8]}\n\nSession: Day ${day} (${slot}). Workshop content, faculty and fees are sample values carried over from the previous edition's structure — confirm and edit them in Admin › Workshop Management before opening registrations.`,
        'Faculty to be announced', t(w[3], w[4][0]), t(w[3], w[4][1]), w[7], w[5], w[6], i],
    );
    ids.push(r.id);
  }

  const sessions: [string, string, string, string, string, string, string][] = [
    [D1, '08:00', '09:00', 'Registration & kit collection', '', 'Main Foyer', 'other'],
    [D1, '09:00', '16:00', 'Hands-on workshops — Day 1', 'Workshop faculty', 'Various halls', 'workshop'],
    [D1, '16:30', '17:30', 'Inaugural ceremony', 'Chief guest to be announced', 'Main Auditorium', 'ceremony'],
    [D2, '09:00', '12:00', 'Hands-on workshops — Day 2 (morning)', 'Workshop faculty', 'Various halls', 'workshop'],
    [D2, '12:00', '13:00', 'Lunch break', '', 'Dining Hall', 'break'],
    [D2, '13:00', '16:00', 'Scientific paper presentations', 'Judging panel', 'Seminar Halls 1–3', 'competition'],
    [D2, '16:15', '17:15', 'Keynote lecture', 'Speaker to be announced', 'Main Auditorium', 'keynote'],
    [D3, '09:00', '12:00', 'Hands-on workshops — Day 3 (morning)', 'Workshop faculty', 'Various halls', 'workshop'],
    [D3, '09:30', '12:30', 'Poster and case presentations', 'Judging panel', 'Exhibition Hall', 'competition'],
    [D3, '13:00', '16:00', 'Hands-on workshops — Day 3 (afternoon)', 'Workshop faculty', 'Various halls', 'workshop'],
    [D3, '16:30', '17:30', 'Valedictory & prize distribution', '', 'Main Auditorium', 'ceremony'],
  ];
  for (const [i, s] of sessions.entries())
    await d.query(
      'insert into programme_sessions(event_id,session_date,start_time,end_time,title,speaker,venue,session_type,sort_order) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [E, s[0], s[1], s[2], s[3], s[4] || null, s[5], s[6], i],
    );

  const committee: [string, string, string][] = [
    ['Chief Patron', 'Name to be updated', 'Patrons'],
    ['Patron', 'Name to be updated', 'Patrons'],
    ['Organising Chairperson', 'Name to be updated', 'Organising Committee'],
    ['Organising Secretary', 'Name to be updated', 'Organising Committee'],
    ['Joint Secretary', 'Name to be updated', 'Organising Committee'],
    ['Treasurer', 'Name to be updated', 'Organising Committee'],
    ['Scientific Committee Lead', 'Name to be updated', 'Scientific Committee'],
    ['Workshop Coordinator', 'Name to be updated', 'Workshop Committee'],
  ];
  for (const [i, c] of committee.entries())
    await d.query('insert into committee_members(event_id,role,name,group_name,sort_order) values ($1,$2,$3,$4,$5)', [E, c[0], c[1], c[2], i]);

  const faqs: [string, string][] = [
    ['Who can register?', 'Undergraduate medical students, interns, postgraduates, resident doctors, faculty and practising clinicians. Choose the delegate category that matches your current status; you may be asked for proof at the venue.'],
    ['Is conference registration required to book a workshop?', 'This is set by the organisers each year. When it applies, the registration form automatically includes the conference fee whenever you select a workshop.'],
    ['Can I attend more than one workshop?', 'Yes. You can select several workshops as long as their timings do not overlap. The form blocks clashing sessions automatically.'],
    ['What happens if a workshop is full?', 'If the waiting list is enabled you can join it. You will be notified and asked to pay the workshop fee only if a seat becomes available.'],
    ['How do I pay?', 'You can pay online through the secure payment gateway, or by UPI / QR code / bank transfer and upload the transaction reference and a screenshot. Manual payments are confirmed after verification by the finance team.'],
    ['When will my registration be confirmed?', 'Immediately after a successful online payment, or once the finance team verifies your manual payment. You will receive your registration ID and check-in QR code by email.'],
    ['Will I receive a certificate?', 'Certificates are issued for workshops and sessions where your attendance is recorded at check-in.'],
  ];
  for (const [i, f] of faqs.entries()) await d.query('insert into faqs(event_id,question,answer,sort_order) values ($1,$2,$3,$4)', [E, f[0], f[1], i]);

  const expenseCats: [string, number][] = [
    ['Venue', 150000], ['Catering', 400000], ['Workshop materials', 250000], ['Faculty honorarium', 200000], ['Accommodation', 120000],
    ['Transportation', 60000], ['Event branding', 80000], ['Printing', 50000], ['Photography and videography', 60000],
    ['Audio and video equipment', 70000], ['Certificates', 25000], ['Delegate kits', 150000], ['Marketing', 40000], ['Miscellaneous', 50000],
  ];
  for (const [i, c] of expenseCats.entries())
    await d.query('insert into expense_categories(event_id,name,budget_amount,sort_order) values ($1,$2,$3,$4)', [E, c[0], c[1], i]);

  await d.query(
    `insert into coupons(event_id,code,description,discount_type,value,applies_to,max_uses) values ($1,'WELCOME10','Sample coupon — 10% off conference fee','percent',10,'conference',200)`,
    [E],
  );
  await d.query(
    `insert into discount_rules(event_id,name,rule_type,min_workshops,value) values ($1,'Workshop bundle — 10% off workshop fees for 3 or more workshops','min_workshops_percent',3,10)`,
    [E],
  );
  console.log(`[seed] created starter event with ${ids.length} workshop sessions`);
}

export const PRIVACY = `We collect the personal details you enter on the registration form (name, contact details, institution, professional details and payment information) only to process your registration, issue receipts and certificates, manage attendance and communicate with you about this event.

Payment card and bank credentials are handled directly by our payment gateway and are never stored on our servers. Payment screenshots you upload are visible only to authorised finance administrators.

Your data is accessible only to authorised organising-committee members according to their role, is not sold or shared with third parties for marketing, and is retained only as long as needed for academic, accounting and statutory purposes. To request correction or deletion of your data, contact the organising committee using the details on the Contact page.`;

export const CANCELLATION = `Cancellation requests must be emailed to the organising committee with your registration ID.

• Cancellations received up to 15 days before the event: refund of the amount paid, less payment-gateway charges and a processing fee, if any.
• Cancellations received within 15 days of the event: no refund, but the registration may be transferred to another delegate of the same category with prior approval.
• Workshop seats are limited. Workshop changes are subject to availability.
• If the organisers cancel a workshop, you may choose another available workshop or receive a full refund of that workshop's fee.

Refunds are processed to the original payment method. The organisers' decision on cancellations and refunds is final. Review and edit this policy from Admin › Event Content before publishing.`;

export const TERMS = `By registering you confirm that the details provided are accurate and that you belong to the delegate category selected. Registration is confirmed only after payment is received and verified. Delegates must carry their registration QR code and a valid photo ID for check-in. Workshop certificates are issued only on recorded attendance.`;

export function randomToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString('base64url');
}
