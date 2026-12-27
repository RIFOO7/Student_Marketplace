export const ACTIVE_WINDOW_MS = 3 * 60 * 1000;

export function toTimestampDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    const d = (value as { toDate: () => Date }).toDate();
    return isNaN(d.getTime()) ? null : d;
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof (value as { seconds: number }).seconds === 'number'
  ) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

export interface PresenceInfo {
  isActive: boolean;
  label: string;
  shortLabel: string;
  lastActiveDate: Date | null;
}

export function getPresenceInfo(
  user: { isOnline?: boolean; lastActiveAt?: unknown } | null | undefined,
  nowMs: number = Date.now(),
): PresenceInfo {
  const lastActiveDate = toTimestampDate(user?.lastActiveAt);
  if (!lastActiveDate) {
    return {
      isActive: false,
      label: '',
      shortLabel: '',
      lastActiveDate: null,
    };
  }

  const diffMs = Math.max(0, nowMs - lastActiveDate.getTime());
  const isActive = user?.isOnline !== false && diffMs <= ACTIVE_WINDOW_MS;

  if (isActive) {
    return {
      isActive: true,
      label: 'Active now',
      shortLabel: 'Active',
      lastActiveDate,
    };
  }

  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) {
    return {
      isActive: false,
      label: 'Active just now',
      shortLabel: 'Just now',
      lastActiveDate,
    };
  }

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return {
      isActive: false,
      label: `Active ${diffMin}m ago`,
      shortLabel: `${diffMin}m ago`,
      lastActiveDate,
    };
  }

  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) {
    return {
      isActive: false,
      label: `Active ${diffHrs}h ago`,
      shortLabel: `${diffHrs}h ago`,
      lastActiveDate,
    };
  }

  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) {
    return {
      isActive: false,
      label: 'Active yesterday',
      shortLabel: '1d ago',
      lastActiveDate,
    };
  }
  if (diffDays < 7) {
    return {
      isActive: false,
      label: `Active ${diffDays}d ago`,
      shortLabel: `${diffDays}d ago`,
      lastActiveDate,
    };
  }

  const formatted = lastActiveDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  return {
    isActive: false,
    label: `Active ${formatted}`,
    shortLabel: formatted,
    lastActiveDate,
  };
}
