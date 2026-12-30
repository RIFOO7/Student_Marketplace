import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  CheckCheck,
  CheckCircle2,
  Clock,
  Megaphone,
  MessageSquare,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import type { AppNotification } from '../types/domain';
import { NotificationIcon } from './TopBarIcons';

type NotifFilter = 'all' | 'unread' | 'tasks';

function toDateObj(value: unknown): Date | null {
  if (!value) return null;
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
    return (value as { toDate: () => Date }).toDate();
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

function formatRelativeTime(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return 'Just now';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function getDateBucket(value: unknown): 'Today' | 'Yesterday' | 'Earlier' {
  const d = toDateObj(value);
  if (!d) return 'Today';
  const now = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (isSameDay(d, now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Yesterday';
  return 'Earlier';
}

function getTypeMeta(type: AppNotification['type']) {
  switch (type) {
    case 'message':
      return {
        icon: MessageSquare,
        tone: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
        category: 'messages' as const,
      };
    case 'application':
      return {
        icon: Briefcase,
        tone: 'bg-[#E6E2CE] text-[#2F3E32] dark:bg-[#273028] dark:text-[#C2CCB9]',
        category: 'tasks' as const,
      };
    case 'accepted':
    case 'approved':
      return {
        icon: CheckCircle2,
        tone: 'bg-[#E6E2CE] text-[#5E7361] dark:bg-[#2F3E32] dark:text-[#D4C4A8]',
        category: 'tasks' as const,
      };
    case 'assigned':
      return {
        icon: UserCheck,
        tone: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
        category: 'tasks' as const,
      };
    case 'submitted':
      return {
        icon: Send,
        tone: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
        category: 'tasks' as const,
      };
    case 'deadline':
      return {
        icon: Clock,
        tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
        category: 'tasks' as const,
      };
    case 'admin_notice':
      return {
        icon: Megaphone,
        tone: 'bg-[#F4F1DE] text-[#2F3E32] dark:bg-[#323D34] dark:text-white',
        category: 'tasks' as const,
      };
    default:
      return {
        icon: Bell,
        tone: 'bg-[#F4F1DE] text-[#5E7361] dark:bg-[#323D34] dark:text-[#D4C4A8]',
        category: 'tasks' as const,
      };
  }
}

export function NotificationList({
  notifications,
  loading = false,
  compact = false,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}: {
  notifications: AppNotification[];
  loading?: boolean;
  compact?: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<NotifFilter>('all');

  const nonMessageNotifications = useMemo(
    () => notifications.filter((n) => n.type !== 'message'),
    [notifications],
  );

  const unreadCount = useMemo(
    () => nonMessageNotifications.filter((n) => !n.read).length,
    [nonMessageNotifications],
  );

  const filtered = useMemo(() => {
    return nonMessageNotifications.filter((n) => {
      if (filter === 'unread') return !n.read;
      if (filter === 'tasks') return getTypeMeta(n.type).category === 'tasks';
      return true;
    });
  }, [nonMessageNotifications, filter]);

  const grouped = useMemo(() => {
    const order: Array<'Today' | 'Yesterday' | 'Earlier'> = ['Today', 'Yesterday', 'Earlier'];
    const map: Record<string, AppNotification[]> = { Today: [], Yesterday: [], Earlier: [] };
    for (const item of filtered) {
      map[getDateBucket(item.createdAt)].push(item);
    }
    return order.filter((label) => map[label].length > 0).map((label) => ({
      label,
      items: map[label],
    }));
  }, [filtered]);

  const handleOpenItem = (item: AppNotification) => {
    if (!item.read) {
      onMarkRead(item.id);
    }
    onNavigate?.();
    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <div className="flex flex-col min-h-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#D4C4A8] dark:border-[#4A564A] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold text-[#2F3E32] dark:text-white truncate">
            Notifications
          </h2>
          {unreadCount > 0 && (
            <span className="text-[11px] font-semibold text-[#5E7361] dark:text-[#D4C4A8] tabular-nums">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5E7361] dark:text-[#D4C4A8] hover:underline cursor-pointer shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      {nonMessageNotifications.length > 0 && (
        <div className="px-3 py-2 border-b border-[#D4C4A8]/70 dark:border-[#4A564A]/70 flex items-center gap-1 shrink-0 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unread', label: unreadCount > 0 ? `Unread (${unreadCount})` : 'Unread' },
              { id: 'tasks', label: 'Activity' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2F3E32] text-white dark:bg-[#778D7A] dark:text-[#1D261F]'
                    : 'text-[#5E6B5F] dark:text-[#C0BDA8] hover:bg-[#F4F1DE] dark:hover:bg-[#323D34]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* List Body */}
      <div className={`overflow-y-auto ${compact ? 'max-h-[380px]' : 'max-h-[460px]'}`}>
        {loading ? (
          <div className="p-4 space-y-3 animate-pulse">
            {[1, 2, 3].map((k) => (
              <div key={k} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#D4C4A8] dark:bg-[#5E7361] shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/3 rounded bg-[#D4C4A8] dark:bg-[#5E7361]" />
                  <div className="h-3 w-full rounded bg-[#F4F1DE] dark:bg-[#323D34]" />
                </div>
              </div>
            ))}
          </div>
        ) : nonMessageNotifications.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <div className="mx-auto w-10 h-10 rounded-full bg-[#F4F1DE] dark:bg-[#323D34] text-[#5E7361] dark:text-[#D4C4A8] flex items-center justify-center">
              <NotificationIcon className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#2F3E32] dark:text-white">
              You&apos;re all caught up
            </p>
            <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              Updates on requests, proposals, and account activity will appear here.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-8 text-center space-y-1">
            <p className="text-sm font-medium text-[#2F3E32] dark:text-white">
              No matching notifications
            </p>
            <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              Try switching back to All.
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label}>
              <div className="px-4 py-1.5 bg-[#F4F1DE] dark:bg-[#273028] border-y border-[#D4C4A8]/60 dark:border-[#4A564A]/60 text-[11px] font-semibold uppercase tracking-wider text-[#5E6B5F] dark:text-[#C0BDA8]">
                {group.label}
              </div>
              <div className="divide-y divide-[#D4C4A8]/60 dark:divide-[#4A564A]/60">
                {group.items.map((item) => {
                  const meta = getTypeMeta(item.type);
                  const Icon = meta.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        item.read
                          ? 'bg-[#FCFBF4] dark:bg-[#273028] hover:bg-[#F4F1DE] dark:hover:bg-[#323D34]/60'
                          : 'bg-[#F4F1DE] dark:bg-[#2B362D] hover:bg-[#E6E2CE] dark:hover:bg-[#344036]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 mt-0.5 ${meta.tone}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>

                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-sm leading-snug ${
                              item.read
                                ? 'font-medium text-[#2F3E32]/85 dark:text-[#C0BDA8]'
                                : 'font-semibold text-[#2F3E32] dark:text-white'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0 mt-0.5">
                            <span className="text-[11px] text-[#5E6B5F] dark:text-[#C0BDA8] whitespace-nowrap">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                            {!item.read && (
                              <span
                                className="w-2 h-2 rounded-full bg-[#5E7361] dark:bg-[#778D7A]"
                                aria-label="Unread"
                              />
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8] line-clamp-2 leading-relaxed">
                          {item.body}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function NotificationBellPopover() {
  const { firebaseUser, unreadNotifications } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadItems = useCallback(async () => {
    if (!firebaseUser?.uid) return;
    setLoading(true);
    try {
      const list = await fetchNotifications(firebaseUser.uid);
      const nonMessage = list.filter((n) => n.type !== 'message');
      setItems(nonMessage);
      if (nonMessage.some((n) => !n.read)) {
        void markAllNotificationsRead(firebaseUser.uid);
      }
    } finally {
      setLoading(false);
    }
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (open) {
      void loadItems();
    }
  }, [open, loadItems]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleMarkRead = (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void markNotificationRead(id);
  };

  const handleMarkAllRead = () => {
    if (!firebaseUser?.uid) return;
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    void markAllNotificationsRead(firebaseUser.uid);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        title="Notifications"
        aria-expanded={open}
        className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border ${
          open
            ? 'bg-[#5E7361] text-white border-[#5E7361] dark:bg-[#778D7A] dark:text-[#1D261F] dark:border-[#D4C4A8] shadow-xs'
            : 'bg-[#F4F1DE] text-[#2F3E32] border-[#D4C4A8] hover:bg-[#E6E2CE]/70 hover:border-[#5E7361]/35 dark:bg-[#273028] dark:text-white dark:border-[#4A564A] dark:hover:bg-[#323D34]'
        }`}
      >
        <NotificationIcon
          active={open}
          hasUnread={unreadNotifications > 0}
          className="w-[19px] h-[19px]"
        />
        {unreadNotifications > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full ring-2 ring-[#F4F1DE] dark:ring-[#1E251F] bg-[#5E7361] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadNotifications > 9 ? '9+' : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto top-[68px] sm:top-auto sm:mt-2 sm:w-[390px] rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] shadow-xl overflow-hidden z-50">
          <NotificationList
            notifications={items}
            loading={loading}
            compact
            onMarkRead={handleMarkRead}
            onMarkAllRead={handleMarkAllRead}
            onNavigate={() => setOpen(false)}
          />
          <div className="px-4 py-2.5 border-t border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028] text-center">
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[#5E7361] dark:text-[#D4C4A8] hover:underline"
            >
              Open Profile &amp; all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
