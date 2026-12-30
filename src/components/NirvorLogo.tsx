import { useId } from 'react';
import { usePreferences } from '../lib/preferences';

export function NirvorMark({ size = 34, className = '' }: { size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const leftGrad = `${uid}-left`;
  const rightGrad = `${uid}-right`;
  const frontGrad = `${uid}-front`;
  const foldTopGrad = `${uid}-fold-top`;
  const foldBotGrad = `${uid}-fold-bot`;

  const height = Math.round((size * 52) / 60);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 60 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        {/* Left vertical pillar (behind the top-left arch) */}
        <linearGradient id={leftGrad} x1="11" y1="10" x2="11" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#043A2B" />
          <stop offset="28%" stopColor="#065F46" />
          <stop offset="72%" stopColor="#087F5B" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>

        {/* Right vertical pillar (behind the bottom-right loop) */}
        <linearGradient id={rightGrad} x1="49" y1="6" x2="49" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="45%" stopColor="#10B981" />
          <stop offset="85%" stopColor="#065F46" />
          <stop offset="100%" stopColor="#032B20" />
        </linearGradient>

        {/* Sweeping front diagonal ribbon */}
        <linearGradient id={frontGrad} x1="9" y1="7" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="22%" stopColor="#6EE7B7" />
          <stop offset="56%" stopColor="#10B981" />
          <stop offset="84%" stopColor="#087F5B" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>

        {/* Inner top-left curl highlight */}
        <linearGradient id={foldTopGrad} x1="6" y1="18" x2="18" y2="9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#064E3B" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#087F5B" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0" />
        </linearGradient>

        {/* Inner bottom-right fold shadow */}
        <linearGradient id={foldBotGrad} x1="40" y1="31" x2="54" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#022C22" stopOpacity="0.88" />
          <stop offset="65%" stopColor="#064E3B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#087F5B" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Left vertical leg */}
      <path
        d="M5 17C5 10.2 9.5 6 15.2 6H17.2V41.2C17.2 44.7 15.1 47 11.4 47H10.8C7.1 47 5 44.7 5 41.2V17Z"
        fill={`url(#${leftGrad})`}
      />

      {/* Right vertical leg */}
      <path
        d="M42.8 10.8C42.8 7.3 44.9 5 48.6 5H49.2C52.9 5 55 7.3 55 10.8V35C55 41.8 50.5 46 44.8 46H42.8V10.8Z"
        fill={`url(#${rightGrad})`}
      />

      {/* Main sweeping diagonal folded ribbon */}
      <path
        d="M5 18.2C5 9.8 10.6 5 17.8 5C21.8 5 25.1 6.7 28 9.6L46.7 28.4C50.9 32.6 55 32.4 55 34.8C55 42.2 49.4 47 42.2 47C38.2 47 34.9 45.3 32 42.4L13.3 23.6C9.1 19.4 5 19.6 5 18.2Z"
        fill={`url(#${frontGrad})`}
      />

      {/* Soft curl shadow under top-left arch fold */}
      <path
        d="M5 18.2C5 13.8 8.3 10.2 13 9.7C15.8 9.4 18.1 10.4 19.4 12.1C16.2 12.3 13.8 14.3 13.1 17.6C12.7 19.5 13.2 21.6 13.8 23.8L13.3 23.6C9.1 19.4 5 19.6 5 18.2Z"
        fill={`url(#${foldTopGrad})`}
      />

      {/* Subtle top-left ribbon sheen */}
      <path
        d="M6.4 16.2C7.4 10.4 12 6.8 17.5 6.8C20.9 6.8 23.9 8.1 26.6 10.8L38.6 22.9C33.4 19.2 27.6 14 21.8 9.8C17.1 6.4 10.5 7.4 6.4 16.2Z"
        fill="#D1FAE5"
        fillOpacity="0.42"
      />

      {/* Deep crease shadow tucking into the bottom-right loop */}
      <path
        d="M42.8 24.5L51.9 33.6C53.9 35.6 55 37.6 55 39.2C55 34.8 52.8 31.8 49.4 29.6L42.8 24.5Z"
        fill="#022C22"
        fillOpacity="0.58"
      />
      <path
        d="M36.5 29.2L45.4 38.1C48.1 40.8 50.8 41.9 53.3 41.2C52.2 43.3 49.9 45.2 46.9 46.1C43.1 47.2 38.6 46 35.1 42.5L29.6 37L36.5 29.2Z"
        fill={`url(#${foldBotGrad})`}
      />
    </svg>
  );
}

export function NirvorLogo({
  size = 'md',
  showSubtitle = false,
  tone = 'default',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  tone?: 'default' | 'sage';
  className?: string;
}) {
  const { language, t } = usePreferences();
  const markPx = size === 'sm' ? 30 : size === 'lg' ? 42 : 35;
  const wordCls =
    size === 'sm'
      ? 'text-[18px]'
      : size === 'lg'
      ? 'text-[24px]'
      : 'text-[20px]';

  const wordColor =
    tone === 'sage'
      ? 'text-[#2F3E32] dark:text-white'
      : 'text-[#1F2937] dark:text-white';
  const subColor =
    tone === 'sage'
      ? 'text-[#5E6B5F] dark:text-[#C0BDA8]'
      : 'text-[#64748B] dark:text-[#A7B9B0]';

  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none ${className}`}>
      <NirvorMark size={markPx} className="transition-transform duration-200 group-hover:scale-105" />
      <span className="flex flex-col leading-none">
        <span
          className={`${wordCls} font-bold ${
            language === 'en' ? 'tracking-[-0.025em]' : 'tracking-normal'
          } ${wordColor}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {language === 'en' ? 'Nirvor' : t.brand}
        </span>
        {showSubtitle && (
          <span className={`text-[11px] font-medium ${subColor} tracking-normal mt-1`}>
            {language === 'bn' ? 'কাজ পোস্ট করুন। সাহায্য পান।' : 'Post tasks. Get help.'}
          </span>
        )}
      </span>
    </span>
  );
}
