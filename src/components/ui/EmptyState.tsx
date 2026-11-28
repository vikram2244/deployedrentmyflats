import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="bg-[var(--paper-elevated)] border border-[var(--stone)] rounded-[4px] px-6 py-12 text-center max-w-xl mx-auto">
      <div className="w-12 h-12 mx-auto rounded-[4px] border border-[var(--stone)] bg-[var(--paper)] flex items-center justify-center text-[var(--muted)]">
        {icon}
      </div>
      <h3 className="mt-4 font-display text-xl font-medium text-[var(--ink)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--muted)] max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
