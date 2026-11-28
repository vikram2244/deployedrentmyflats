import React from 'react';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  detail?: string;
}

export function StatCard({ icon, label, value, detail }: StatCardProps) {
  return (
    <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
        <p className="mt-2 text-2xl font-bold text-[var(--ink)] tabular-nums">{value}</p>
        {detail && <p className="mt-1 text-xs text-[var(--muted)]">{detail}</p>}
      </div>
      <div className="w-10 h-10 rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] flex items-center justify-center text-[var(--accent)] shrink-0">
        {icon}
      </div>
    </div>
  );
}
