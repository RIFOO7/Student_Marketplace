export function NotificationIcon({
  active = false,
  hasUnread = false,
  className = 'w-[19px] h-[19px]',
}: {
  active?: boolean;
  hasUnread?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Subtle sound arcs when unread */}
      {hasUnread && (
        <>
          <path
            d="M4.2 8.2C4.7 6.3 5.8 4.7 7.3 3.6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M19.8 8.2C19.3 6.3 18.2 4.7 16.7 3.6"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            opacity="0.6"
          />
        </>
      )}
      {/* Rounded modern bell dome */}
      <path
        d="M12 3.2C8.65 3.2 6.2 5.75 6.2 9.1V12.5C6.2 13.45 5.85 14.37 5.22 15.08L4.18 16.25C3.6 16.9 4.06 17.92 4.93 17.92H19.07C19.94 17.92 20.4 16.9 19.82 16.25L18.78 15.08C18.15 14.37 17.8 13.45 17.8 12.5V9.1C17.8 5.75 15.35 3.2 12 3.2Z"
        fill="currentColor"
        fillOpacity={active ? '0.96' : '0.16'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Top crown pin */}
      <path
        d="M12 2.2V3.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Bottom clapper arc */}
      <path
        d="M9.6 18.4C9.95 19.9 10.88 20.9 12 20.9C13.12 20.9 14.05 19.9 14.4 18.4"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MessageIcon({
  active = false,
  hasUnread = false,
  cutout = false,
  className = 'w-[19px] h-[19px]',
}: {
  active?: boolean;
  hasUnread?: boolean;
  cutout?: boolean;
  className?: string;
}) {
  const lineCls = cutout
    ? 'stroke-[#087F5B] dark:stroke-[#10B981]'
    : 'stroke-current';
  const dotCls = cutout
    ? 'fill-[#087F5B] dark:fill-[#10B981]'
    : 'fill-current';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Rounded geometric chat bubble */}
      <path
        d="M12 3.6C7.15 3.6 3.3 7.08 3.3 11.4C3.3 13.18 3.96 14.84 5.08 16.17C5.3 16.43 5.38 16.78 5.29 17.11L4.48 20.02C4.34 20.54 4.86 20.99 5.36 20.77L8.46 19.41C8.72 19.29 9.02 19.27 9.29 19.34C10.16 19.58 11.07 19.7 12 19.7C16.85 19.7 20.7 16.22 20.7 11.9C20.7 7.58 16.85 3.6 12 3.6Z"
        fill="currentColor"
        fillOpacity={active ? '0.96' : '0.16'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Crisp message lines inside bubble */}
      <path
        d="M8.5 10.3H15.5"
        strokeWidth="1.85"
        strokeLinecap="round"
        className={lineCls}
      />
      <path
        d={hasUnread ? 'M8.5 13.5H13' : 'M8.5 13.5H12.8'}
        strokeWidth="1.85"
        strokeLinecap="round"
        className={lineCls}
        opacity={cutout ? '0.92' : '0.82'}
      />
      {/* Small live dot inside bubble when unread */}
      {hasUnread && (
        <circle cx="15.1" cy="13.5" r="1.05" className={dotCls} />
      )}
    </svg>
  );
}
