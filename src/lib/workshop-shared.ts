/** Client-safe workshop helpers (no database imports). */
export type WorkshopStatus = 'open' | 'few' | 'sold_out' | 'closed';
export const WORKSHOP_STATUS_LABEL: Record<WorkshopStatus, string> = {
  open: 'Registration Open',
  few: 'Few Seats Remaining',
  sold_out: 'Sold Out',
  closed: 'Registration Closed',
};
export function overlaps(a: { starts_at: string; ends_at: string }, b: { starts_at: string; ends_at: string }) {
  return new Date(a.starts_at) < new Date(b.ends_at) && new Date(b.starts_at) < new Date(a.ends_at);
}
export function findConflicts<T extends { id: string; title: string; starts_at: string; ends_at: string }>(list: T[]) {
  const out: [T, T][] = [];
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) if (overlaps(list[i], list[j])) out.push([list[i], list[j]]);
  return out;
}
