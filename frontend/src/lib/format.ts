export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value).getTime();
  const diff = Math.max(0, Date.now() - d);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name?: string | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function formatPercent(value?: number | null, digits = 0): string {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(digits)}%`;
}

export function formatNumber(value?: number | null): string {
  if (value === null || value === undefined) return '0';
  return new Intl.NumberFormat('en-US').format(Number(value));
}

export const ROLE_LABELS: Record<string, string> = {
  guest: 'Guest',
  housekeeping: 'Housekeeping',
  admin: 'Lost & Found Admin',
  global_manager: 'Global Manager',
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  matching: 'Matching in progress',
  match_found: 'Match found',
  claim_pending: 'Claim pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const FOUND_STATUS_LABELS: Record<string, string> = {
  stored: 'Stored',
  matched: 'Matched',
  claim_pending: 'Claim pending',
  approved: 'Claim approved',
  returned: 'Returned',
  unclaimed: 'Unclaimed',
};

export const CLAIM_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending Verification',
  approved: 'Claim Approved',
  rejected: 'Claim Rejected',
};

export const RETURN_STATUS_LABELS: Record<string, string> = {
  claim_approved: 'Claim Approved',
  claim_rejected: 'Claim Rejected',
  preparing_for_return: 'Preparing for Return',
  ready_for_collection: 'Ready for Collection',
  shipped: 'Shipped',
  returned_to_guest: 'Returned to Guest',
  closed: 'Closed',
};

// Alur pengembalian ringkas: tahap persiapan opsional, "Returned to Guest" langsung menutup kasus.
export const RETURN_FLOW: Record<string, string[]> = {
  claim_approved: ['ready_for_collection', 'shipped', 'returned_to_guest', 'preparing_for_return'],
  preparing_for_return: ['ready_for_collection', 'shipped', 'returned_to_guest'],
  ready_for_collection: ['returned_to_guest'],
  shipped: ['returned_to_guest'],
  returned_to_guest: [],
  closed: [],
};

export const MATCH_LEVEL_LABELS: Record<string, string> = {
  high: 'High Match',
  medium: 'Medium Match',
  low: 'Low Match',
};

export const REVIEW_LABELS: Record<string, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const CATEGORIES = [
  'Electronics',
  'Bag & Luggage',
  'Clothing',
  'Jewelry & Watches',
  'Documents',
  'Wallet & Purse',
  'Eyewear',
  'Accessories',
  'Other',
];

export type BadgeTone = 'navy' | 'gold' | 'green' | 'red' | 'slate' | 'blue' | 'amber';

export function reportStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'submitted': return 'navy';
    case 'matching': return 'blue';
    case 'match_found': return 'gold';
    case 'claim_pending': return 'amber';
    case 'resolved': return 'green';
    case 'closed': return 'slate';
    default: return 'slate';
  }
}

export function foundStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'stored': return 'navy';
    case 'matched': return 'gold';
    case 'claim_pending': return 'amber';
    case 'approved': return 'green';
    case 'returned': return 'slate';
    case 'unclaimed': return 'red';
    default: return 'slate';
  }
}

export function claimStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'pending': return 'amber';
    case 'approved': return 'green';
    case 'rejected': return 'red';
    default: return 'slate';
  }
}

export function returnStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'claim_approved':
    case 'preparing_for_return': return 'blue';
    case 'ready_for_collection':
    case 'shipped': return 'gold';
    case 'returned_to_guest': return 'green';
    case 'closed': return 'slate';
    case 'claim_rejected': return 'red';
    default: return 'slate';
  }
}

export function matchLevelTone(level: string): BadgeTone {
  if (level === 'high') return 'green';
  if (level === 'medium') return 'gold';
  return 'slate';
}

export function reviewTone(status: string): BadgeTone {
  if (status === 'approved') return 'green';
  if (status === 'rejected') return 'red';
  return 'amber';
}
