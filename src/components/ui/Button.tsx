import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 border border-[var(--ink)]',
  accent:
    'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] border border-[var(--accent)]',
  secondary:
    'bg-[var(--paper-elevated)] text-[var(--ink)] border border-[var(--stone)] hover:border-[var(--ink)]',
  ghost:
    'bg-transparent text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--stone)]/40 border border-transparent',
  danger:
    'bg-[var(--danger)] text-white hover:opacity-90 border border-[var(--danger)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold rounded-[4px] whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
