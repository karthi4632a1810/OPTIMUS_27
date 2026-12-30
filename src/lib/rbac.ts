export type Role =
  | 'super_admin'
  | 'event_coordinator'
  | 'finance_admin'
  | 'workshop_coordinator'
  | 'checkin_staff'
  | 'management_viewer';

export const PERMISSIONS = [
  'dashboard.view',
  'registrations.view',
  'registrations.create',
  'registrations.edit',
  'registrations.cancel',
  'registrations.approve',
  'workshops.view',
  'workshops.manage',
  'payments.view',
  'payments.verify',
  'payments.record',
  'refunds.manage',
  'finance.view',
  'income.manage',
  'expenses.view',
  'expenses.manage',
  'expenses.approve',
  'attendance.view',
  'checkin.perform',
  'faculty.manage',
  'programme.manage',
  'content.manage',
  'reports.participants',
  'reports.finance',
  'users.manage',
  'settings.manage',
  'audit.view',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ALL = [...PERMISSIONS] as Permission[];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: ALL,
  event_coordinator: [
    'dashboard.view', 'registrations.view', 'registrations.create', 'registrations.edit', 'registrations.cancel', 'registrations.approve',
    'workshops.view', 'workshops.manage', 'payments.view', 'attendance.view', 'checkin.perform',
    'faculty.manage', 'programme.manage', 'content.manage', 'reports.participants',
  ],
  finance_admin: [
    'dashboard.view', 'registrations.view', 'workshops.view', 'payments.view', 'payments.verify', 'payments.record', 'refunds.manage',
    'finance.view', 'income.manage', 'expenses.view', 'expenses.manage', 'expenses.approve', 'reports.finance', 'reports.participants', 'audit.view',
  ],
  workshop_coordinator: ['workshops.view', 'attendance.view', 'checkin.perform'],
  checkin_staff: ['checkin.perform'],
  management_viewer: [
    'dashboard.view', 'registrations.view', 'workshops.view', 'payments.view', 'finance.view', 'expenses.view', 'attendance.view',
    'reports.participants', 'reports.finance',
  ],
};

/** Roles whose workshop visibility is limited to assigned workshops. */
export const WORKSHOP_SCOPED_ROLES: Role[] = ['workshop_coordinator'];

export function can(role: Role | undefined | null, perm: Permission) {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false;
}

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  perm: Permission;
}
export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard Overview', icon: 'LayoutDashboard', perm: 'dashboard.view' },
  { href: '/admin/registrations', label: 'All Registrations', icon: 'ClipboardList', perm: 'registrations.view' },
  { href: '/admin/workshops', label: 'Workshop Management', icon: 'FlaskConical', perm: 'workshops.view' },
  { href: '/admin/participants', label: 'Participants', icon: 'Users', perm: 'registrations.view' },
  { href: '/admin/payments', label: 'Payments', icon: 'CreditCard', perm: 'payments.view' },
  { href: '/admin/finance', label: 'Finance Dashboard', icon: 'Landmark', perm: 'finance.view' },
  { href: '/admin/expenses', label: 'Expense Management', icon: 'Receipt', perm: 'expenses.view' },
  { href: '/admin/attendance', label: 'Attendance', icon: 'ScanLine', perm: 'attendance.view' },
  { href: '/admin/faculty', label: 'Faculty Management', icon: 'GraduationCap', perm: 'faculty.manage' },
  { href: '/admin/programme', label: 'Scientific Programme', icon: 'CalendarDays', perm: 'programme.manage' },
  { href: '/admin/content', label: 'Event Content', icon: 'PanelsTopLeft', perm: 'content.manage' },
  { href: '/admin/reports', label: 'Reports & Excel Export', icon: 'FileSpreadsheet', perm: 'reports.participants' },
  { href: '/admin/users', label: 'User Management', icon: 'ShieldCheck', perm: 'users.manage' },
  { href: '/admin/settings', label: 'Settings', icon: 'Settings', perm: 'settings.manage' },
];

export function firstAllowedPath(role: Role) {
  if (role === 'checkin_staff') return '/checkin';
  return ADMIN_NAV.find((n) => can(role, n.perm))?.href ?? '/checkin';
}
