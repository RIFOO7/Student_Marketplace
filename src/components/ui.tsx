import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { ShieldCheck, Star, User } from 'lucide-react';
import { STATUS_LABELS } from '../lib/constants';
import { usePreferences } from '../lib/preferences';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C7657] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-[#1C7657] text-white hover:bg-[#123C32] dark:bg-[#22936B] dark:text-[#0D1916] dark:hover:bg-[#5EC29B]',
    secondary:
      'bg-white text-[#13251F] border border-[#DCE5DF] hover:bg-[#D9EFE3]/45 dark:bg-[#142621] dark:text-[#EBF5F0] dark:border-[#264138] dark:hover:bg-[#1C352E]',
    ghost:
      'bg-transparent text-[#52675F] hover:text-[#123C32] hover:bg-[#D9EFE3]/45 dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] dark:hover:bg-[#1C352E]',
    danger:
      'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2 min-h-[40px]',
    lg: 'text-sm px-6 py-3 min-h-[46px]',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-lg border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C] px-3.5 py-2.5 text-sm text-[#13251F] dark:text-[#EBF5F0] placeholder:text-[#52675F]/70 dark:placeholder:text-[#9BB5AA]/60 focus:outline-none focus:ring-2 focus:ring-[#1C7657]/25 dark:focus:ring-[#5EC29B]/30 focus:border-[#1C7657] dark:focus:border-[#5EC29B] transition-colors ${className}`}
      {...rest}
    />
  );
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-lg border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C] px-3.5 py-2.5 text-sm text-[#13251F] dark:text-[#EBF5F0] placeholder:text-[#52675F]/70 dark:placeholder:text-[#9BB5AA]/60 focus:outline-none focus:ring-2 focus:ring-[#1C7657]/25 dark:focus:ring-[#5EC29B]/30 focus:border-[#1C7657] dark:focus:border-[#5EC29B] transition-colors resize-y ${className}`}
      {...rest}
    />
  );
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-lg border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C] px-3.5 py-2.5 text-sm text-[#13251F] dark:text-[#EBF5F0] focus:outline-none focus:ring-2 focus:ring-[#1C7657]/25 dark:focus:ring-[#5EC29B]/30 focus:border-[#1C7657] dark:focus:border-[#5EC29B] transition-colors ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#13251F] dark:text-[#EBF5F0]">{label}</label>
      {children}
      {error ? (
        <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#52675F] dark:text-[#9BB5AA]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Avatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizes = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-sm',
    lg: 'w-16 h-16 text-xl',
  };
  const initials = (name || 'N')
    .replace(/^@+/, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizes[size]} rounded-full object-cover bg-[#D9EFE3] dark:bg-[#1C352E] shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${sizes[size]} rounded-full bg-[#D9EFE3] dark:bg-[#123C32] text-[#123C32] dark:text-[#D9EFE3] font-semibold inline-flex items-center justify-center shrink-0`}
    >
      {initials || <User className="w-4 h-4" />}
    </span>
  );
}

export function StatusText({ status }: { status: string }) {
  const { language } = usePreferences();
  const label = STATUS_LABELS[status]?.[language] || status.replace(/_/g, ' ');
  const tone =
    status === 'completed' || status === 'verified' || status === 'approved' || status === 'accepted'
      ? 'text-[#1C7657] dark:text-[#5EC29B]'
      : status === 'disputed' || status === 'rejected' || status === 'cancelled'
      ? 'text-[#DC2626] dark:text-[#FCA5A5]'
      : status === 'pending' || status === 'submitted' || status === 'investigating'
      ? 'text-[#B45309] dark:text-[#FCD34D]'
      : 'text-[#52675F] dark:text-[#9BB5AA]';
  return <span className={`text-xs font-medium capitalize ${tone}`}>{label}</span>;
}

export function VerifiedLabel({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-[#1C7657] dark:text-[#5EC29B]"
      title="Email confirmed"
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span>Verified</span>}
    </span>
  );
}

export function RatingInline({ avg, count }: { avg: number; count?: number }) {
  if (!avg && !count) {
    return <span className="text-xs text-[#52675F] dark:text-[#9BB5AA]">New</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#13251F] dark:text-[#EBF5F0] tabular-nums">
      <Star className="w-3.5 h-3.5 fill-[#1C7657] text-[#1C7657] dark:fill-[#5EC29B] dark:text-[#5EC29B]" />
      <span>{avg.toFixed(1)}</span>
      {count !== undefined && count > 0 && (
        <span className="text-[#52675F] dark:text-[#9BB5AA]">({count})</span>
      )}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-[#142621] border border-[#DCE5DF] dark:border-[#264138] rounded-xl px-6 py-12 text-center">
      <div className="mx-auto w-11 h-11 rounded-xl bg-[#D9EFE3] dark:bg-[#123C32] text-[#1C7657] dark:text-[#5EC29B] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#13251F] dark:text-[#EBF5F0] mb-1.5">{title}</h3>
      <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-[#142621] border border-[#DCE5DF] dark:border-[#264138] rounded-xl p-5 animate-pulse space-y-4">
      <div className="h-3 w-28 rounded bg-[#DCE5DF] dark:bg-[#264138]" />
      <div className="h-5 w-4/5 rounded bg-[#DCE5DF] dark:bg-[#264138]" />
      <div className="h-4 w-full rounded bg-[#EDF2EE] dark:bg-[#1C352E]" />
      <div className="pt-3 border-t border-[#DCE5DF] dark:border-[#264138] flex justify-between">
        <div className="h-4 w-24 rounded bg-[#DCE5DF] dark:bg-[#264138]" />
        <div className="h-4 w-16 rounded bg-[#DCE5DF] dark:bg-[#264138]" />
      </div>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#142621] border border-[#DCE5DF] dark:border-[#264138] rounded-xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-[#13251F] dark:text-[#EBF5F0]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#52675F] hover:text-[#123C32] dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] px-2 py-1 rounded-md cursor-pointer"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toast({ message, type = 'success', onClose }: { message: string; type?: 'success' | 'error'; onClose: () => void }) {
  if (!message) return null;
  return (
    <div
      className={`fixed bottom-20 md:bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-lg flex items-center gap-3 ${
        type === 'error'
          ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] dark:bg-[#3A1B1B] dark:border-[#7F1D1D] dark:text-[#FECACA]'
          : 'bg-white border-[#DCE5DF] text-[#13251F] dark:bg-[#142621] dark:border-[#264138] dark:text-[#EBF5F0]'
      }`}
    >
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} className="text-xs opacity-70 hover:opacity-100 cursor-pointer">
        Dismiss
      </button>
    </div>
  );
}
