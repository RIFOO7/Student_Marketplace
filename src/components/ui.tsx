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
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#778D7A] disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-gradient-to-r from-[#677D6A] to-[#526655] text-[#F4F1DE] shadow-[0_6px_18px_rgba(47,62,50,0.16)] hover:from-[#5A6F5D] hover:to-[#455747] hover:shadow-[0_8px_22px_rgba(47,62,50,0.22)] dark:from-[#D4C4A8] dark:to-[#E8DFC8] dark:text-[#1D261F] dark:shadow-[0_6px_18px_rgba(0,0,0,0.28)] dark:hover:from-[#DFD1B8] dark:hover:to-[#F4F1DE]',
    secondary:
      'bg-[#FCFBF4] text-[#2F3E32] border border-[#D4C4A8] hover:bg-[#ECE6D1]/70 hover:border-[#778D7A]/70 dark:bg-[#273028] dark:text-white dark:border-[#4A564A] dark:hover:bg-[#323D34]',
    ghost:
      'bg-transparent text-[#5E6B5F] hover:text-[#2F3E32] hover:bg-[#E6E2CE]/65 dark:text-[#C0BDA8] dark:hover:text-white dark:hover:bg-[#323D34]',
    danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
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
      className={`w-full rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] px-3.5 py-2.5 text-sm text-[#2F3E32] dark:text-white placeholder:text-[#5E6B5F]/70 dark:placeholder:text-[#C0BDA8]/60 focus:outline-none focus:ring-2 focus:ring-[#778D7A]/30 dark:focus:ring-[#D4C4A8]/25 focus:border-[#778D7A] dark:focus:border-[#D4C4A8] transition-colors ${className}`}
      {...rest}
    />
  );
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] px-3.5 py-2.5 text-sm text-[#2F3E32] dark:text-white placeholder:text-[#5E6B5F]/70 dark:placeholder:text-[#C0BDA8]/60 focus:outline-none focus:ring-2 focus:ring-[#778D7A]/30 dark:focus:ring-[#D4C4A8]/25 focus:border-[#778D7A] dark:focus:border-[#D4C4A8] transition-colors resize-y ${className}`}
      {...rest}
    />
  );
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] px-3.5 py-2.5 text-sm text-[#2F3E32] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#778D7A]/30 dark:focus:ring-[#D4C4A8]/25 focus:border-[#778D7A] dark:focus:border-[#D4C4A8] transition-colors ${className}`}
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
      <label className="block text-sm font-medium text-[#2F3E32] dark:text-white">{label}</label>
      {children}
      {error ? (
        <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">{hint}</p>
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
        className={`${sizes[size]} rounded-full object-cover bg-[#E6E2CE] dark:bg-[#273028] shrink-0`}
      />
    );
  }
  return (
    <span
      className={`${sizes[size]} rounded-full bg-[#E6E2CE] dark:bg-[#273028] text-[#2F3E32] dark:text-white font-semibold inline-flex items-center justify-center shrink-0`}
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
      ? 'text-[#5E7361] dark:text-[#D4C4A8]'
      : status === 'disputed' || status === 'rejected' || status === 'cancelled'
      ? 'text-[#DC2626] dark:text-[#FCA5A5]'
      : status === 'pending' || status === 'submitted' || status === 'investigating'
      ? 'text-[#B45309] dark:text-[#FCD34D]'
      : 'text-[#5E6B5F] dark:text-[#C0BDA8]';
  return <span className={`text-xs font-medium capitalize ${tone}`}>{label}</span>;
}

export function VerifiedLabel({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium text-[#5E7361] dark:text-[#D4C4A8]"
      title="Email confirmed"
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      {!compact && <span>Verified</span>}
    </span>
  );
}

export function RatingInline({ avg, count }: { avg: number; count?: number }) {
  if (!avg && !count) {
    return <span className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">New</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[#2F3E32] dark:text-white tabular-nums">
      <Star className="w-3.5 h-3.5 fill-[#5E7361] text-[#5E7361] dark:fill-[#D4C4A8] dark:text-[#D4C4A8]" />
      <span>{avg.toFixed(1)}</span>
      {count !== undefined && count > 0 && (
        <span className="text-[#5E6B5F] dark:text-[#C0BDA8]">({count})</span>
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
    <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8]/85 dark:border-[#4A564A] rounded-2xl px-6 py-12 text-center shadow-[0_12px_32px_rgba(47,62,50,0.06)]">
      <div className="mx-auto w-11 h-11 rounded-xl bg-[#E6E2CE] dark:bg-[#323D34] text-[#5E7361] dark:text-[#D4C4A8] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#2F3E32] dark:text-white mb-1.5">{title}</h3>
      <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-xl p-5 animate-pulse space-y-4">
      <div className="h-3 w-28 rounded bg-[#D4C4A8] dark:bg-[#5E7361]" />
      <div className="h-5 w-4/5 rounded bg-[#D4C4A8] dark:bg-[#5E7361]" />
      <div className="h-4 w-full rounded bg-[#F4F1DE] dark:bg-[#323D34]" />
      <div className="pt-3 border-t border-[#D4C4A8] dark:border-[#4A564A] flex justify-between">
        <div className="h-4 w-24 rounded bg-[#D4C4A8] dark:bg-[#5E7361]" />
        <div className="h-4 w-16 rounded bg-[#D4C4A8] dark:bg-[#5E7361]" />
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
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A] rounded-2xl p-6 shadow-[0_28px_72px_rgba(30,37,31,0.28)]">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-[#2F3E32] dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#5E6B5F] hover:text-[#2F3E32] dark:text-[#C0BDA8] dark:hover:text-white px-2 py-1 rounded-md cursor-pointer"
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
          : 'bg-[#FCFBF4] border-[#D4C4A8] text-[#2F3E32] dark:bg-[#273028] dark:border-[#4A564A] dark:text-white'
      }`}
    >
      <span className="flex-1">{message}</span>
      <button type="button" onClick={onClose} className="text-xs opacity-70 hover:opacity-100 cursor-pointer">
        Dismiss
      </button>
    </div>
  );
}
