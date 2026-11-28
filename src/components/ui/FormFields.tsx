import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

interface BaseFieldProps {
  label: string;
  helperText?: string;
  error?: string;
  required?: boolean;
}

type InputProps = BaseFieldProps & React.InputHTMLAttributes<HTMLInputElement>;
type TextareaProps = BaseFieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;
type SelectProps = BaseFieldProps &
  React.SelectHTMLAttributes<HTMLSelectElement> & {
    children: React.ReactNode;
  };

const baseControlClass =
  'w-full rounded-[4px] bg-[var(--paper-elevated)] text-[var(--ink)] border px-3.5 py-2.5 text-[15px] transition-colors placeholder:text-[var(--muted)]/70 disabled:opacity-60';

export function Input({
  label,
  helperText,
  error,
  required,
  id,
  className = '',
  ...rest
}: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-err`;
  const helpId = `${fieldId}-help`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--ink)]">
        {label}
        {required && <span className="text-[var(--danger)] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <input
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : helperText ? helpId : undefined}
        className={`${baseControlClass} min-h-[44px] ${
          error
            ? 'border-[var(--danger)] focus:border-[var(--danger)]'
            : 'border-[var(--stone)] hover:border-[var(--stone-deep)] focus:border-[var(--accent)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={errId} role="alert" className="text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : helperText ? (
        <p id={helpId} className="text-xs text-[var(--muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export function FloatingInput({
  label,
  helperText,
  error,
  required,
  id,
  className = '',
  ...rest
}: InputProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-err`;

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <input
          id={fieldId}
          required={required}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
          className={`peer w-full rounded-[4px] bg-[var(--paper-elevated)] text-[var(--ink)] border px-3.5 pt-5 pb-2 text-[15px] min-h-[52px] transition-colors ${
            error
              ? 'border-[var(--danger)]'
              : 'border-[var(--stone)] hover:border-[var(--stone-deep)] focus:border-[var(--accent)]'
          } ${className}`}
          {...rest}
        />
        <label
          htmlFor={fieldId}
          className="pointer-events-none absolute left-3.5 top-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)] transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-[15px] peer-placeholder-shown:font-normal peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-2 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-[0.04em] peer-focus:text-[var(--accent)]"
        >
          {label}
          {required && <span className="text-[var(--danger)] ml-0.5">*</span>}
        </label>
      </div>
      {error ? (
        <p id={errId} role="alert" className="text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  helperText,
  error,
  required,
  id,
  className = '',
  rows = 4,
  ...rest
}: TextareaProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-err`;
  const helpId = `${fieldId}-help`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--ink)]">
        {label}
        {required && <span className="text-[var(--danger)] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : helperText ? helpId : undefined}
        className={`${baseControlClass} resize-y ${
          error
            ? 'border-[var(--danger)]'
            : 'border-[var(--stone)] hover:border-[var(--stone-deep)] focus:border-[var(--accent)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={errId} role="alert" className="text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : helperText ? (
        <p id={helpId} className="text-xs text-[var(--muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  helperText,
  error,
  required,
  id,
  className = '',
  children,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = `${fieldId}-err`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-medium text-[var(--ink)]">
        {label}
        {required && <span className="text-[var(--danger)] ml-0.5" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
          className={`${baseControlClass} min-h-[44px] pr-10 appearance-none cursor-pointer ${
            error
              ? 'border-[var(--danger)]'
              : 'border-[var(--stone)] hover:border-[var(--stone-deep)] focus:border-[var(--accent)]'
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-[var(--muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
      {error ? (
        <p id={errId} role="alert" className="text-xs font-medium text-[var(--danger)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}
