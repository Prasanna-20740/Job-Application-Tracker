const ENUM_LABELS = {
  ADMIN: 'System Admin',
  HR: 'HR Recruiter',
  USER: 'Job Seeker',
  PENDING: 'Awaiting Review',
  APPROVED: 'Verified',
  REJECTED: 'Declined',
  ACTIVE: 'Active',
  DRAFT: 'Draft',
  PUBLISHED: 'Live',
  CLOSED: 'Closed',
  ARCHIVED: 'Archived',
  APPLIED: 'New Applied',
  PHONE_SCREEN: 'Screening',
  INTERVIEW: 'Interviewing',
  OFFER: 'Offer Extended',
};

const STATUS_BADGE_CLASSES = {
  ADMIN: 'border-purple-500/25 bg-purple-500/10 text-purple-700 dark:text-purple-300',
  HR: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  USER: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  PENDING: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  APPROVED: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  ACTIVE: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  PUBLISHED: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  REJECTED: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  CLOSED: 'border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300',
  ARCHIVED: 'border-slate-500/25 bg-slate-500/10 text-slate-600 dark:text-slate-400',
  DRAFT: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  APPLIED: 'border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300',
  PHONE_SCREEN: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  INTERVIEW: 'border-purple-500/25 bg-purple-500/10 text-purple-700 dark:text-purple-300',
  OFFER: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

const STATUS_DOT_CLASSES = {
  ADMIN: 'bg-purple-500',
  HR: 'bg-indigo-500',
  USER: 'bg-sky-500',
  PENDING: 'bg-amber-500',
  APPROVED: 'bg-emerald-500',
  ACTIVE: 'bg-emerald-500',
  PUBLISHED: 'bg-emerald-500',
  REJECTED: 'bg-rose-500',
  CLOSED: 'bg-slate-400',
  ARCHIVED: 'bg-slate-400',
  DRAFT: 'bg-amber-500',
  APPLIED: 'bg-blue-500',
  PHONE_SCREEN: 'bg-amber-500',
  INTERVIEW: 'bg-purple-500',
  OFFER: 'bg-emerald-500',
};

export function formatEnumLabel(value) {
  if (!value) return '-';
  const key = String(value).trim().toUpperCase();
  if (ENUM_LABELS[key]) return ENUM_LABELS[key];
  return key
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getStatusBadgeClass(value) {
  const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide shadow-2xs';
  if (!value) return `${base} border-border bg-muted text-foreground`;
  const key = String(value).trim().toUpperCase();
  return `${base} ${STATUS_BADGE_CLASSES[key] || 'border-border bg-muted text-foreground'}`;
}

export function getStatusDotClass(value) {
  if (!value) return 'bg-muted-foreground';
  const key = String(value).trim().toUpperCase();
  return STATUS_DOT_CLASSES[key] || 'bg-muted-foreground';
}
