/** Shared (client + server) definitions for the generic admin data managers. */
import type { Permission } from './rbac';

export type FieldType = 'text' | 'textarea' | 'number' | 'money' | 'date' | 'datetime' | 'time' | 'bool' | 'select' | 'image' | 'file' | 'email' | 'url';

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  optionsFrom?: 'workshops' | 'expense_categories' | 'sponsors';
  help?: string;
  list?: boolean; // show in table
  span?: 2;
  default?: unknown;
  readOnlyOnEdit?: boolean;
  max?: number;
}

export interface EntityConfig {
  key: string;
  table: string;
  title: string;
  singular: string;
  perm: Permission;
  viewPerm?: Permission;
  fields: Field[];
  orderBy: string;
  search?: string[];
  deletable: boolean;
  codeField?: { name: string; prefix: string };
  actions?: { key: string; label: string; perm: Permission; when?: Record<string, unknown>; confirm?: string; tone?: 'danger' | 'primary' }[];
  filters?: { name: string; label: string; options: { value: string; label: string }[] }[];
}

const yesNo = (name: string, label: string, def = true, list = true): Field => ({ name, label, type: 'bool', default: def, list });

export const ENTITIES: Record<string, EntityConfig> = {
  categories: {
    key: 'categories', table: 'delegate_categories', title: 'Delegate categories & fees', singular: 'category', perm: 'content.manage',
    orderBy: 'sort_order, name', search: ['name'], deletable: true,
    fields: [
      { name: 'name', label: 'Category name', type: 'text', required: true, list: true },
      { name: 'conference_fee', label: 'Conference fee', type: 'money', required: true, list: true },
      { name: 'early_bird_fee', label: 'Early-bird fee (optional)', type: 'money', list: true },
      { name: 'early_bird_until', label: 'Early-bird ends', type: 'datetime' },
      { name: 'description', label: 'Description', type: 'text', span: 2 },
      yesNo('requires_medical_reg', 'Medical registration number required', false),
      yesNo('is_active', 'Active (visible on form)'),
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0 },
    ],
  },
  coupons: {
    key: 'coupons', table: 'coupons', title: 'Coupon codes', singular: 'coupon', perm: 'content.manage', orderBy: 'created_at desc', search: ['code', 'description'], deletable: false,
    fields: [
      { name: 'code', label: 'Code', type: 'text', required: true, list: true, help: 'Letters and numbers, e.g. EARLY10' },
      { name: 'discount_type', label: 'Discount type', type: 'select', required: true, list: true, options: [{ value: 'percent', label: 'Percentage' }, { value: 'flat', label: 'Flat amount (₹)' }] },
      { name: 'value', label: 'Value', type: 'number', required: true, list: true },
      { name: 'applies_to', label: 'Applies to', type: 'select', required: true, list: true, options: [{ value: 'all', label: 'Whole registration' }, { value: 'conference', label: 'Conference fee only' }, { value: 'workshops', label: 'Workshop fees only' }] },
      { name: 'max_uses', label: 'Maximum uses', type: 'number' },
      { name: 'used_count', label: 'Used', type: 'number', list: true, readOnlyOnEdit: true, default: 0 },
      { name: 'valid_from', label: 'Valid from', type: 'datetime' },
      { name: 'valid_until', label: 'Valid until', type: 'datetime', list: true },
      { name: 'description', label: 'Internal note', type: 'text', span: 2 },
      yesNo('is_active', 'Active'),
    ],
  },
  discount_rules: {
    key: 'discount_rules', table: 'discount_rules', title: 'Automatic discounts', singular: 'discount rule', perm: 'content.manage', orderBy: 'min_workshops', deletable: true,
    fields: [
      { name: 'name', label: 'Label shown to delegates', type: 'text', required: true, list: true, span: 2 },
      { name: 'rule_type', label: 'Rule', type: 'select', required: true, list: true, options: [{ value: 'min_workshops_percent', label: '% off workshop fees' }, { value: 'min_workshops_flat', label: 'Flat ₹ off workshop fees' }] },
      { name: 'min_workshops', label: 'Minimum workshops booked', type: 'number', required: true, list: true, default: 2 },
      { name: 'value', label: 'Value', type: 'number', required: true, list: true },
      yesNo('is_active', 'Active'),
    ],
  },
  faculty: {
    key: 'faculty', table: 'faculty', title: 'Faculty & speakers', singular: 'faculty member', perm: 'faculty.manage', orderBy: 'sort_order, name', search: ['name', 'institution', 'department'], deletable: true,
    fields: [
      { name: 'photo_url', label: 'Photograph', type: 'image', list: true },
      { name: 'title', label: 'Title', type: 'select', options: ['Dr.', 'Prof.', 'Mr.', 'Ms.'].map((v) => ({ value: v, label: v })), default: 'Dr.' },
      { name: 'name', label: 'Full name', type: 'text', required: true, list: true },
      { name: 'kind', label: 'Role', type: 'select', required: true, list: true, default: 'faculty', options: [{ value: 'speaker', label: 'Speaker' }, { value: 'faculty', label: 'Workshop faculty' }, { value: 'both', label: 'Speaker & faculty' }] },
      { name: 'designation', label: 'Designation', type: 'text', list: true },
      { name: 'department', label: 'Department', type: 'text', list: true },
      { name: 'institution', label: 'Institution', type: 'text', list: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'phone', label: 'Phone', type: 'text' },
      { name: 'bio', label: 'Short biography', type: 'textarea', span: 2 },
      { name: 'honorarium', label: 'Honorarium', type: 'money', default: 0 },
      yesNo('travel_required', 'Travel arranged', false, false),
      yesNo('accommodation_required', 'Accommodation arranged', false, false),
      yesNo('is_featured', 'Featured on homepage', false),
      yesNo('is_published', 'Published'),
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0 },
    ],
  },
  programme: {
    key: 'programme', table: 'programme_sessions', title: 'Programme sessions', singular: 'session', perm: 'programme.manage', orderBy: 'session_date, start_time, sort_order', search: ['title', 'speaker', 'venue'], deletable: true,
    fields: [
      { name: 'session_date', label: 'Date', type: 'date', required: true, list: true },
      { name: 'start_time', label: 'Start', type: 'time', required: true, list: true },
      { name: 'end_time', label: 'End', type: 'time', required: true, list: true },
      { name: 'title', label: 'Session title', type: 'text', required: true, list: true, span: 2 },
      { name: 'session_type', label: 'Type', type: 'select', required: true, list: true, default: 'talk', options: ['talk', 'keynote', 'panel', 'workshop', 'competition', 'ceremony', 'break', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) },
      { name: 'speaker', label: 'Speaker(s)', type: 'text', list: true },
      { name: 'venue', label: 'Venue / hall', type: 'text', list: true },
      { name: 'workshop_id', label: 'Linked workshop (optional)', type: 'select', optionsFrom: 'workshops' },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'sort_order', label: 'Order within slot', type: 'number', default: 0 },
    ],
  },
  committee: {
    key: 'committee', table: 'committee_members', title: 'Organising committee', singular: 'member', perm: 'content.manage', orderBy: 'sort_order, name', search: ['name', 'role'], deletable: true,
    fields: [
      { name: 'photo_url', label: 'Photograph', type: 'image', list: true },
      { name: 'name', label: 'Name', type: 'text', required: true, list: true },
      { name: 'role', label: 'Committee role', type: 'text', required: true, list: true },
      { name: 'designation', label: 'Designation', type: 'text', list: true },
      { name: 'group_name', label: 'Group', type: 'text', list: true, default: 'Organising Committee' },
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0 },
    ],
  },
  sponsors: {
    key: 'sponsors', table: 'sponsors', title: 'Sponsors & partners', singular: 'sponsor', perm: 'content.manage', orderBy: 'sort_order, name', search: ['name'], deletable: true,
    fields: [
      { name: 'logo_url', label: 'Logo', type: 'image', list: true },
      { name: 'name', label: 'Name', type: 'text', required: true, list: true },
      { name: 'tier', label: 'Tier', type: 'text', list: true, default: 'Partner', help: 'e.g. Platinum, Gold, Academic Partner' },
      { name: 'website', label: 'Website', type: 'url' },
      { name: 'contact_person', label: 'Contact person', type: 'text' },
      { name: 'committed_amount', label: 'Committed amount', type: 'money', list: true, default: 0 },
      yesNo('is_published', 'Show on website'),
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0 },
    ],
  },
  faqs: {
    key: 'faqs', table: 'faqs', title: 'Frequently asked questions', singular: 'FAQ', perm: 'content.manage', orderBy: 'sort_order', search: ['question'], deletable: true,
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true, list: true, span: 2 },
      { name: 'answer', label: 'Answer', type: 'textarea', required: true, span: 2 },
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0, list: true },
    ],
  },
  gallery: {
    key: 'gallery', table: 'gallery_images', title: 'Previous event gallery', singular: 'image', perm: 'content.manage', orderBy: 'sort_order', deletable: true,
    fields: [
      { name: 'image_url', label: 'Image', type: 'image', required: true, list: true },
      { name: 'caption', label: 'Caption', type: 'text', list: true },
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0, list: true },
    ],
  },
  expense_categories: {
    key: 'expense_categories', table: 'expense_categories', title: 'Expense categories & budgets', singular: 'expense category', perm: 'expenses.manage', viewPerm: 'expenses.view', orderBy: 'sort_order, name', deletable: true,
    fields: [
      { name: 'name', label: 'Category', type: 'text', required: true, list: true },
      { name: 'budget_amount', label: 'Budget', type: 'money', required: true, list: true, default: 0 },
      { name: 'sort_order', label: 'Display order', type: 'number', default: 0 },
    ],
  },
  income: {
    key: 'income', table: 'income_entries', title: 'Sponsorship & other income', singular: 'income entry', perm: 'income.manage', viewPerm: 'finance.view', orderBy: 'received_date desc, created_at desc',
    search: ['received_from', 'description', 'reference', 'income_code'], deletable: false, codeField: { name: 'income_code', prefix: 'INC' },
    filters: [{ name: 'source_type', label: 'Type', options: [{ value: 'sponsorship', label: 'Sponsorship' }, { value: 'grant', label: 'Grant' }, { value: 'stall', label: 'Stall / exhibition' }, { value: 'other', label: 'Other' }] }],
    fields: [
      { name: 'income_code', label: 'Income ID', type: 'text', list: true, readOnlyOnEdit: true },
      { name: 'received_date', label: 'Date', type: 'date', required: true, list: true },
      { name: 'source_type', label: 'Type', type: 'select', required: true, list: true, default: 'sponsorship', options: [{ value: 'sponsorship', label: 'Sponsorship' }, { value: 'grant', label: 'Grant' }, { value: 'stall', label: 'Stall / exhibition' }, { value: 'other', label: 'Other' }] },
      { name: 'sponsor_id', label: 'Sponsor (optional)', type: 'select', optionsFrom: 'sponsors' },
      { name: 'received_from', label: 'Received from', type: 'text', required: true, list: true },
      { name: 'amount', label: 'Amount', type: 'money', required: true, list: true },
      { name: 'status', label: 'Status', type: 'select', required: true, list: true, default: 'received', options: [{ value: 'expected', label: 'Expected' }, { value: 'received', label: 'Received' }, { value: 'cancelled', label: 'Cancelled' }] },
      { name: 'payment_mode', label: 'Payment mode', type: 'select', options: ['Bank transfer', 'Cheque', 'UPI', 'Cash', 'Other'].map((v) => ({ value: v, label: v })) },
      { name: 'reference', label: 'Reference', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'attachment_url', label: 'Attachment (PDF/image)', type: 'file' },
    ],
  },
  expenses: {
    key: 'expenses', table: 'expenses', title: 'Expense register', singular: 'expense', perm: 'expenses.manage', viewPerm: 'expenses.view', orderBy: 'expense_date desc, created_at desc',
    search: ['vendor_name', 'description', 'invoice_number', 'expense_code'], deletable: false, codeField: { name: 'expense_code', prefix: 'EXP' },
    filters: [{ name: 'approval_status', label: 'Approval', options: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }] }],
    actions: [
      { key: 'approve', label: 'Approve', perm: 'expenses.approve', when: { approval_status: 'pending' }, tone: 'primary' },
      { key: 'reject', label: 'Reject', perm: 'expenses.approve', when: { approval_status: 'pending' }, tone: 'danger', confirm: 'Reject this expense?' },
    ],
    fields: [
      { name: 'expense_code', label: 'Expense ID', type: 'text', list: true, readOnlyOnEdit: true },
      { name: 'expense_date', label: 'Date', type: 'date', required: true, list: true },
      { name: 'category_id', label: 'Category', type: 'select', required: true, list: true, optionsFrom: 'expense_categories' },
      { name: 'vendor_name', label: 'Vendor', type: 'text', required: true, list: true },
      { name: 'description', label: 'Description', type: 'textarea', span: 2 },
      { name: 'invoice_number', label: 'Invoice number', type: 'text', list: true },
      { name: 'budget_allocation', label: 'Budget allocation', type: 'money', default: 0 },
      { name: 'amount', label: 'Expense amount', type: 'money', required: true, list: true },
      { name: 'amount_paid', label: 'Amount paid', type: 'money', required: true, list: true, default: 0 },
      { name: 'payment_mode', label: 'Payment mode', type: 'select', options: ['Bank transfer', 'Cheque', 'UPI', 'Cash', 'Card', 'Other'].map((v) => ({ value: v, label: v })) },
      { name: 'attachment_url', label: 'Invoice / bill (PDF or image)', type: 'file' },
      { name: 'approval_status', label: 'Approval', type: 'select', list: true, readOnlyOnEdit: true, default: 'pending', options: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }] },
      { name: 'remarks', label: 'Remarks', type: 'textarea', span: 2 },
    ],
  },
};
