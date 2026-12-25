import { useId } from 'react';
import { usePreferences } from '../lib/preferences';

export function NirvorMark({ size = 30, className = '' }: { size?: number; className?: string }) {
  const wingGrad = useId();
  const baseGrad = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={baseGrad} x1="6" y1="34" x2="22" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#064E3B" />
          <stop offset="100%" stopColor="#087F5B" />
        </linearGradient>
        <linearGradient id={wingGrad} x1="16" y1="6" x2="35" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#087F5B" />
        </linearGradient>
      </defs>

      {/* Outer crisp compass-shield ring */}
      <path
        d="M20 2.5L35 11.15V28.85L20 37.5L5 28.85V11.15L20 2.5Z"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
        className="text-[#087F5B] dark:text-[#34D399]"
      />

      {/* Left rising ribbon (Requester) */}
      <path
        d="M11.5 29V12.5C11.5 11.35 12.88 10.76 13.71 11.56L22.6 20.1L18.1 24.45L16.3 22.7V29C16.3 30.2 15.32 31.18 14.12 31.18H13.68C12.48 31.18 11.5 30.2 11.5 29Z"
        fill={`url(#${baseGrad})`}
      />

      {/* Right interlocking ribbon lifting forward (Solver) */}
      <path
        d="M28.5 11V27.5C28.5 28.65 27.12 29.24 26.29 28.44L17.4 19.9L21.9 15.55L23.7 17.3V11C23.7 9.8 24.68 8.82 25.88 8.82H26.32C27.52 8.82 28.5 9.8 28.5 11Z"
        fill={`url(#${wingGrad})`}
      />

      {/* Center keystone diamond — point of trust */}
      <rect
        x="17.7"
        y="17.7"
        width="4.6"
        height="4.6"
        rx="1"
        transform="rotate(45 20 20)"
        className="fill-[#F8FAF8] dark:fill-[#111C19]"
      />
    </svg>
  );
}

export function NirvorLogo({
  size = 'md',
  showSubtitle = false,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
}) {
  const { language, t } = usePreferences();
  const markPx = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const wordCls =
    size === 'sm'
      ? 'text-[17px]'
      : size === 'lg'
      ? 'text-[22px]'
      : 'text-[19px]';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${className}`}>
      <NirvorMark size={markPx} className="transition-transform duration-200 group-hover:scale-105" />
      <span className="flex flex-col leading-none">
        <span
          className={`${wordCls} font-extrabold ${
            language === 'en' ? 'tracking-[-0.04em]' : 'tracking-normal'
          } text-[#064E3B] dark:text-[#ECFDF5]`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {t.brand}
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-[#64748B] dark:text-[#A7B9B0] tracking-normal mt-1">
            {language === 'bn' ? 'বিশ্বস্ত টাস্ক মার্কেটপ্লেস' : 'Campus task marketplace'}
          </span>
        )}
      </span>
    </span>
  );
}
