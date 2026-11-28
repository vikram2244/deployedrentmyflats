import type { EnquiryStatus, FormAccessLevel, ListingStatus, UserRole } from '../../types';

const listingStatusMeta: Record<ListingStatus, { label: string; colorClass: string; dotColor: string }> = {
  draft: {
    label: 'Draft',
    colorClass: 'text-[var(--ink-soft)] border-[var(--stone)] bg-[var(--paper-elevated)]',
    dotColor: 'bg-[var(--stone-deep)]',
  },
  pending_review: {
    label: 'Pending review',
    colorClass: 'text-[var(--warn)] border-[var(--warn)]/30 bg-[var(--warn-soft)]/70',
    dotColor: 'bg-[var(--warn)]',
  },
  published: {
    label: 'Published',
    colorClass: 'text-[var(--success)] border-[var(--success)]/30 bg-[var(--success-soft)]/70',
    dotColor: 'bg-[var(--success)]',
  },
  rejected: {
    label: 'Rejected',
    colorClass: 'text-[var(--danger)] border-[var(--danger)]/30 bg-[var(--danger-soft)]/70',
    dotColor: 'bg-[var(--danger)]',
  },
  sold: {
    label: 'Sold',
    colorClass: 'text-[var(--paper)] border-[var(--ink)] bg-[var(--ink)]',
    dotColor: 'bg-[var(--paper)]',
  },
  rented: {
    label: 'Rented',
    colorClass: 'text-[var(--paper)] border-[var(--accent)] bg-[var(--accent)]',
    dotColor: 'bg-[var(--paper)]',
  },
  archived: {
    label: 'Archived',
    colorClass: 'text-[var(--muted)] border-[var(--stone)] bg-[var(--paper)]',
    dotColor: 'bg-[var(--muted)]',
  },
};

export function StatusBadge({ status, title }: { status: ListingStatus; title?: string }) {
  const meta = listingStatusMeta[status] || listingStatusMeta.draft;
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded-[4px] border whitespace-nowrap ${meta.colorClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

const enquiryStatusMeta: Record<EnquiryStatus, { label: string; colorClass: string; dotColor: string }> = {
  new: {
    label: 'New',
    colorClass: 'text-[var(--warn)] border-[var(--warn)]/30 bg-[var(--warn-soft)]/70',
    dotColor: 'bg-[var(--warn)]',
  },
  contacted: {
    label: 'Contacted',
    colorClass: 'text-[var(--accent)] border-[var(--accent)]/30 bg-[var(--accent-soft)]/70',
    dotColor: 'bg-[var(--accent)]',
  },
  resolved: {
    label: 'Resolved',
    colorClass: 'text-[var(--success)] border-[var(--success)]/30 bg-[var(--success-soft)]/70',
    dotColor: 'bg-[var(--success)]',
  },
  spam: {
    label: 'Spam',
    colorClass: 'text-[var(--danger)] border-[var(--danger)]/30 bg-[var(--danger-soft)]/70',
    dotColor: 'bg-[var(--danger)]',
  },
};

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  const meta = enquiryStatusMeta[status] || enquiryStatusMeta.new;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded-[4px] border whitespace-nowrap ${meta.colorClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function FeaturedBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-[0.06em] uppercase rounded-[4px] bg-[var(--copper)] text-white whitespace-nowrap">
      Featured
    </span>
  );
}

export function NewBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-[0.06em] uppercase rounded-[4px] bg-[var(--ink)] text-[var(--paper)] whitespace-nowrap">
      New
    </span>
  );
}

export function SampleBadge({ label = 'Sample' }: { label?: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-[0.05em] uppercase rounded-[4px] border border-[var(--stone-deep)] bg-[var(--paper)] text-[var(--muted)] whitespace-nowrap">
      {label}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const label =
    role === 'admin'
      ? 'Admin'
      : role === 'staff'
        ? 'Staff'
        : role === 'owner'
          ? 'Owner'
          : 'Buyer';
  const style =
    role === 'admin'
      ? 'text-[var(--accent)] border-[var(--accent)]/40 bg-[var(--accent-soft)]/60'
      : role === 'staff'
        ? 'text-[var(--success)] border-[var(--success)]/40 bg-[var(--success-soft)]/60'
        : role === 'owner'
          ? 'text-[var(--copper)] border-[var(--copper)]/40 bg-[var(--copper-soft)]/60'
          : 'text-[var(--ink-soft)] border-[var(--stone)] bg-[var(--paper-elevated)]';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-[4px] border whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}

export function AccessLevelBadge({ level }: { level: FormAccessLevel }) {
  const labels: Record<FormAccessLevel, string> = {
    public: 'Public',
    signed_in: 'Signed-in',
    owner: 'Owner',
    staff: 'Staff only',
    admin: 'Admin only',
  };
  const styles: Record<FormAccessLevel, string> = {
    public: 'text-[var(--success)] border-[var(--success)]/35 bg-[var(--success-soft)]/60',
    signed_in: 'text-[var(--accent)] border-[var(--accent)]/35 bg-[var(--accent-soft)]/60',
    owner: 'text-[var(--copper)] border-[var(--copper)]/35 bg-[var(--copper-soft)]/60',
    staff: 'text-[var(--warn)] border-[var(--warn)]/35 bg-[var(--warn-soft)]/60',
    admin: 'text-[var(--danger)] border-[var(--danger)]/35 bg-[var(--danger-soft)]/60',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em] rounded-[4px] border whitespace-nowrap ${styles[level]}`}>
      {labels[level]}
    </span>
  );
}
