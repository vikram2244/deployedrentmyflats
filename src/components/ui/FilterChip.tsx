import { X } from 'lucide-react';

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

export function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[4px] bg-[var(--accent-soft)] text-[var(--ink)] dark:text-white border border-[var(--accent)]/25 hover:border-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
    >
      <span>{label}</span>
      <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    </button>
  );
}
