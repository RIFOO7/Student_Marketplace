import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Check,
  Copy,
  MessageSquare,
  Phone,
  PhoneCall,
  Search,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { blockUser, fetchBlockedUserIds, sendChatMessage, unblockUser } from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import type { ChatMessage, Conversation } from '../types/domain';
import { Button, Toast } from '../components/ui';

type InboxFilter = 'all' | 'posts' | 'applied';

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

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDayLabel(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return 'Today';
  const now = new Date();
  if (isSameDay(d, now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

function formatListTime(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return '';
  const now = new Date();
  if (isSameDay(d, now)) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function formatBubbleTime(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return 'Sending…';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_TONES = [
  'bg-[#D9EFE3] text-[#123C32] dark:bg-[#1C3B31] dark:text-[#7AD5B2]',
  'bg-[#E1ECE8] text-[#1C7657] dark:bg-[#18332B] dark:text-[#5EC29B]',
  'bg-[#DCE7E4] text-[#13251F] dark:bg-[#223B35] dark:text-[#B9E2D2]',
  'bg-[#E7F0EA] text-[#1E5643] dark:bg-[#1A352C] dark:text-[#8CD9B9]',
];

function getAvatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function UserAvatar({
  name,
  seed,
  size = 'md',
}: {
  name: string;
  seed: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-[10px]'
      : size === 'lg'
        ? 'w-11 h-11 text-sm'
        : 'w-9 h-9 text-xs';
  return (
    <span
      className={`${sizeClass} ${getAvatarTone(seed || name)} rounded-full inline-flex items-center justify-center font-bold tracking-tight shrink-0 select-none ring-1 ring-[#123C32]/10 dark:ring-white/10`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

const QUICK_STARTERS = [
  'Hi! Are you available to discuss the details?',
  'When would be a good time to get started?',
  'Could you share a bit more about your requirements?',
];

export function MessagesPage() {
  const { firebaseUser, isGuest, profile, privateInfo, openSignInModal, signInGoogle } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeConvId = searchParams.get('conv') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [copiedPhoneId, setCopiedPhoneId] = useState('');
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({
    message: '',
    type: 'success',
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync mobile/desktop selection
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!firebaseUser?.uid) return;
    let active = true;
    void fetchBlockedUserIds(firebaseUser.uid).then((ids) => {
      if (active) setBlockedIds(new Set(ids));
    });
    return () => {
      active = false;
    };
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser?.uid) return;
    const q = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', firebaseUser.uid),
      limit(50),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setLoadError('');
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Conversation, 'id'>),
        }));
        list.sort((a, b) => {
          const ta = (a.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
          const tb = (b.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
          return tb - ta;
        });
        setConversations(list);
      },
      (err) => {
        console.warn('Conversations listener:', err.message);
        setLoadError(
          'Could not load conversations right now. Please check your connection and try refreshing.',
        );
      },
    );
    return unsub;
  }, [firebaseUser?.uid]);

  // Auto-select first thread on desktop only so mobile shows inbox first
  useEffect(() => {
    if (isDesktop && !activeConvId && conversations.length > 0) {
      setSearchParams({ conv: conversations[0].id }, { replace: true });
    }
  }, [isDesktop, activeConvId, conversations, setSearchParams]);

  useEffect(() => {
    if (!activeConvId || !firebaseUser?.uid) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'conversations', activeConvId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })),
        );
        setTimeout(() => {
          endRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      },
      (err) => {
        console.warn('Messages listener:', err.message);
        setToast({ message: 'Could not load messages for this chat.', type: 'error' });
      },
    );
    return unsub;
  }, [activeConvId, firebaseUser?.uid]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [draft]);

  const filteredConversations = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (inboxFilter === 'posts' && conv.customerId !== firebaseUser?.uid) return false;
      if (inboxFilter === 'applied' && conv.customerId === firebaseUser?.uid) return false;
      if (!q) return true;
      const otherId = conv.participantIds.find((id) => id !== firebaseUser?.uid) || '';
      const otherName = (conv.participantNames?.[otherId] || '').toLowerCase();
      return (
        otherName.includes(q) ||
        (conv.taskTitle || '').toLowerCase().includes(q) ||
        (conv.lastMessage || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, inboxFilter, inboxSearch, firebaseUser?.uid]);

  const postGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        taskId: string;
        taskTitle: string;
        isRequesterPost: boolean;
        latestSec: number;
        threads: Conversation[];
      }
    >();
    for (const conv of filteredConversations) {
      const sec = (conv.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
      const existing = map.get(conv.taskId);
      if (existing) {
        existing.threads.push(conv);
        if (sec > existing.latestSec) existing.latestSec = sec;
      } else {
        map.set(conv.taskId, {
          taskId: conv.taskId,
          taskTitle: conv.taskTitle || 'Untitled service request',
          isRequesterPost: conv.customerId === firebaseUser?.uid,
          latestSec: sec,
          threads: [conv],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.latestSec - a.latestSec);
  }, [filteredConversations, firebaseUser?.uid]);

  const counts = useMemo(() => {
    let posts = 0;
    let applied = 0;
    for (const conv of conversations) {
      if (conv.customerId === firebaseUser?.uid) posts += 1;
      else applied += 1;
    }
    return { all: conversations.length, posts, applied };
  }, [conversations, firebaseUser?.uid]);

  const handleChatScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollDown(distanceFromBottom > 180);
  };

  if (!firebaseUser) {
    if (isGuest) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="rounded-3xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-8 sm:p-12 text-center space-y-5 shadow-xs">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123C32] dark:text-[#EBF5F0]">
                Private Messages
              </h1>
              <p className="text-sm sm:text-base text-[#52675F] dark:text-[#9BB5AA] max-w-md mx-auto leading-relaxed">
                Dedicated chat rooms open automatically when a seeker selects a provider for a
                request. Sign in to coordinate requirements and share contact details safely.
              </p>
            </div>
            <div className="pt-1">
              <Button size="lg" onClick={() => openSignInModal('/messages')}>
                Sign in to open Messages
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] flex items-center justify-center">
          <MessageSquare className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#123C32] dark:text-[#EBF5F0]">
            Messages
          </h1>
          <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
            Sign in to chat privately with service seekers and providers and optionally share your
            phone number.
          </p>
        </div>
        <Button size="lg" onClick={() => void signInGoogle()}>
          Continue with Google
        </Button>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  const activeOtherId = activeConv
    ? activeConv.participantIds.find((id) => id !== firebaseUser.uid) || ''
    : '';
  const activeOtherName = activeConv
    ? activeConv.participantNames?.[activeOtherId] || 'Nirvor User'
    : '';
  const activeOtherBlocked = Boolean(activeOtherId && blockedIds.has(activeOtherId));
  const activeIsRequester = Boolean(activeConv && activeConv.customerId === firebaseUser.uid);

  const handleToggleBlock = async () => {
    if (!activeOtherId) return;
    try {
      if (blockedIds.has(activeOtherId)) {
        await unblockUser(firebaseUser.uid, activeOtherId);
        setBlockedIds((prev) => {
          const next = new Set(prev);
          next.delete(activeOtherId);
          return next;
        });
        setToast({ message: `${activeOtherName} unblocked.`, type: 'success' });
      } else {
        await blockUser(firebaseUser.uid, activeOtherId, activeOtherName);
        setBlockedIds((prev) => new Set(prev).add(activeOtherId));
        setToast({ message: `${activeOtherName} blocked.`, type: 'success' });
      }
    } catch {
      setToast({ message: 'Could not update block status.', type: 'error' });
    }
  };

  const formatSendError = (err: unknown, fallback: string) => {
    if (!(err instanceof Error)) return fallback;
    if (err.message.startsWith('{')) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (parsed.error) return parsed.error;
      } catch {
        // ignore parse failure
      }
    }
    return err.message || fallback;
  };

  const submitMessage = async () => {
    if (!activeConv || !draft.trim() || activeOtherBlocked || sending) return;
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Nirvor User',
        text: draft.trim(),
      });
      setDraft('');
      textareaRef.current?.focus();
    } catch (err) {
      setToast({ message: formatSendError(err, 'Failed to send message.'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const handleSharePhone = async () => {
    if (!activeConv || activeOtherBlocked) return;
    if (!privateInfo?.phone) {
      setToast({
        message: 'Add your phone number in Profile first before sharing it.',
        type: 'error',
      });
      return;
    }
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Nirvor User',
        text: `Shared phone number: ${privateInfo.phone}`,
        sharedPhone: privateInfo.phone,
      });
      setToast({ message: 'Phone number shared privately in this chat.', type: 'success' });
    } catch (err) {
      setToast({ message: formatSendError(err, 'Could not share phone number.'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleCopyPhone = (msgId: string, phone: string) => {
    void navigator.clipboard
      ?.writeText(phone)
      .then(() => {
        setCopiedPhoneId(msgId);
        setToast({ message: 'Phone number copied.', type: 'success' });
        setTimeout(() => setCopiedPhoneId(''), 1800);
      })
      .catch(() => {
        setToast({ message: 'Could not copy phone number.', type: 'error' });
      });
  };

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const mobileShowChat = Boolean(activeConvId && activeConv);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {loadError && (
        <div className="mb-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {conversations.length === 0 ? (
        <div className="rounded-3xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-10 sm:p-16 text-center space-y-5 shadow-xs">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h1 className="text-2xl font-extrabold text-[#123C32] dark:text-[#EBF5F0]">
              No conversations yet
            </h1>
            <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
              Once a provider applies and the seeker selects them, a private chat thread opens here
              automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link to="/explore">
              <Button size="md">Explore Services</Button>
            </Link>
            <Link to="/post-task">
              <Button variant="secondary" size="md">
                Post a Request
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        /* Unified Modern Split Messenger Workspace */
        <div className="rounded-3xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] shadow-[0_8px_30px_rgba(18,60,50,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.35)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-8.5rem)] min-h-[560px] max-h-[820px]">
          {/* LEFT: MODERN INBOX SIDEBAR */}
          <aside
            className={`lg:col-span-4 xl:col-span-4 flex flex-col border-r border-[#DCE5DF] dark:border-[#264138] bg-[#FCFDFC] dark:bg-[#10201C] min-h-0 ${
              mobileShowChat ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Inbox Header + Search + Filters */}
            <div className="p-4 sm:p-5 pb-3 border-b border-[#DCE5DF]/80 dark:border-[#264138] space-y-3.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h1 className="text-xl font-extrabold tracking-[-0.02em] text-[#123C32] dark:text-[#EBF5F0]">
                    Messages
                  </h1>
                  <span className="text-xs font-mono font-semibold text-[#1C7657] dark:text-[#5EC29B] bg-[#D9EFE3]/70 dark:bg-[#1C3B31] px-2 py-0.5 rounded-md tabular-nums">
                    {conversations.length}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#52675F] dark:text-[#9BB5AA] tabular-nums">
                  {postGroups.length} {postGroups.length === 1 ? 'request' : 'requests'}
                </span>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#52675F] dark:text-[#9BB5AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="Search people or requests..."
                  aria-label="Search conversations"
                  className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] text-sm text-[#13251F] dark:text-[#EBF5F0] placeholder:text-[#52675F]/70 dark:placeholder:text-[#9BB5AA]/60 focus:outline-none focus:border-[#1C7657] dark:focus:border-[#5EC29B] transition-colors"
                />
                {inboxSearch && (
                  <button
                    type="button"
                    onClick={() => setInboxSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52675F] hover:text-[#123C32] dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Segment */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF3EF] dark:bg-[#162924]">
                {(
                  [
                    { id: 'all', label: 'All', count: counts.all },
                    { id: 'posts', label: 'My Posts', count: counts.posts },
                    { id: 'applied', label: 'Applied', count: counts.applied },
                  ] as const
                ).map((tab) => {
                  const selected = inboxFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInboxFilter(tab.id)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        selected
                          ? 'bg-white dark:bg-[#1F3A32] text-[#123C32] dark:text-[#EBF5F0] shadow-xs'
                          : 'text-[#52675F] dark:text-[#9BB5AA] hover:text-[#123C32] dark:hover:text-[#EBF5F0]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="text-[10px] opacity-70 tabular-nums">{tab.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thread List Grouped by Request */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {postGroups.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#123C32] dark:text-[#EBF5F0]">
                    No matching chats
                  </p>
                  <p className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
                    Try clearing your search or switching filters.
                  </p>
                </div>
              ) : (
                postGroups.map((group) => (
                  <div key={group.taskId} className="space-y-1.5">
                    <div className="px-2 flex items-center justify-between gap-2">
                      <Link
                        to={`/tasks/${group.taskId}`}
                        className="group/link inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[#52675F] dark:text-[#9BB5AA] hover:text-[#1C7657] dark:hover:text-[#5EC29B] min-w-0"
                        title={group.taskTitle}
                      >
                        <span className="truncate">{group.taskTitle}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0 opacity-60 group-hover/link:opacity-100" />
                      </Link>
                      <span className="text-[10px] font-medium text-[#52675F]/80 dark:text-[#9BB5AA]/70 shrink-0">
                        {group.isRequesterPost ? 'Seeker' : 'Provider'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {group.threads.map((conv) => {
                        const otherId =
                          conv.participantIds.find((id) => id !== firebaseUser.uid) || '';
                        const otherName = conv.participantNames?.[otherId] || 'Nirvor User';
                        const active = conv.id === activeConvId;
                        const isBlocked = Boolean(otherId && blockedIds.has(otherId));
                        return (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={() => setSearchParams({ conv: conv.id })}
                            className={`relative w-full text-left px-3 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-3 ${
                              active
                                ? 'bg-[#D9EFE3]/70 dark:bg-[#1C3B31]/85 shadow-[inset_0_0_0_1px_rgba(28,118,87,0.22)] dark:shadow-[inset_0_0_0_1px_rgba(94,194,155,0.25)]'
                                : 'hover:bg-[#F1F5F2] dark:hover:bg-[#172B25]'
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-[#1C7657] dark:bg-[#5EC29B]"
                              />
                            )}
                            <UserAvatar name={otherName} seed={otherId} size="md" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-sm truncate flex items-center gap-1.5 ${
                                    active
                                      ? 'font-bold text-[#123C32] dark:text-[#EBF5F0]'
                                      : 'font-semibold text-[#13251F] dark:text-[#EBF5F0]'
                                  }`}
                                >
                                  <span className="truncate">{otherName}</span>
                                  {isBlocked && (
                                    <Ban className="w-3 h-3 text-red-500 shrink-0" aria-label="Blocked" />
                                  )}
                                </span>
                                <span className="text-[11px] text-[#52675F] dark:text-[#9BB5AA] shrink-0 tabular-nums">
                                  {formatListTime(conv.lastMessageAt)}
                                </span>
                              </div>
                              <p
                                className={`text-xs truncate mt-0.5 ${
                                  active
                                    ? 'text-[#123C32]/80 dark:text-[#D9EFE3]/85 font-medium'
                                    : 'text-[#52675F] dark:text-[#9BB5AA]'
                                }`}
                              >
                                {conv.lastMessage || 'No messages yet'}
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
          </aside>

          {/* RIGHT: MODERN ACTIVE CHAT PANE */}
          <section
            className={`lg:col-span-8 xl:col-span-8 flex flex-col bg-[#F7F9F7] dark:bg-[#0D1916] min-h-0 relative ${
              mobileShowChat ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {activeConv ? (
              <>
                {/* Elevated Chat Header */}
                <header className="px-4 sm:px-6 py-3.5 bg-white/95 dark:bg-[#142621]/95 backdrop-blur-sm border-b border-[#DCE5DF] dark:border-[#264138] flex items-center justify-between gap-3 shrink-0 z-10">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSearchParams({})}
                      aria-label="Back to conversations"
                      className="lg:hidden w-9 h-9 -ml-1 rounded-xl inline-flex items-center justify-center text-[#123C32] dark:text-[#EBF5F0] hover:bg-[#EEF3EF] dark:hover:bg-[#1C352E] cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-4.5 h-4.5" />
                    </button>
                    <UserAvatar name={activeOtherName} seed={activeOtherId} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-[#123C32] dark:text-[#EBF5F0] truncate">
                          {activeOtherName}
                        </h2>
                        <span className="hidden sm:inline text-[11px] font-medium text-[#52675F] dark:text-[#9BB5AA]">
                          · {activeIsRequester ? 'Provider' : 'Seeker'}
                        </span>
                      </div>
                      <Link
                        to={`/tasks/${activeConv.taskId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1C7657] dark:text-[#5EC29B] hover:underline max-w-full"
                      >
                        <span className="truncate">{activeConv.taskTitle}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0" />
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSharePhone()}
                      disabled={sending || activeOtherBlocked}
                      title="Share your phone number privately"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C] text-xs font-semibold text-[#123C32] dark:text-[#D9EFE3] hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:text-[#1C7657] dark:hover:text-[#5EC29B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share Phone</span>
                    </button>
                    {activeOtherId && (
                      <button
                        type="button"
                        onClick={() => void handleToggleBlock()}
                        title={activeOtherBlocked ? 'Unblock user' : 'Block user'}
                        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          activeOtherBlocked
                            ? 'border-[#1C7657] bg-[#D9EFE3]/60 text-[#123C32] dark:border-[#5EC29B] dark:bg-[#1C3B31] dark:text-[#EBF5F0]'
                            : 'border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] text-[#52675F] dark:text-[#9BB5AA] hover:border-red-300 dark:hover:border-red-800 hover:text-red-600 dark:hover:text-red-400'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {activeOtherBlocked ? 'Unblock' : 'Block'}
                        </span>
                      </button>
                    )}
                  </div>
                </header>

                {/* Scrollable Message Stream */}
                <div
                  ref={scrollContainerRef}
                  onScroll={handleChatScroll}
                  className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-1.5 [background-image:radial-gradient(rgba(28,118,87,0.09)_0.85px,transparent_0.85px)] dark:[background-image:radial-gradient(rgba(94,194,155,0.06)_0.85px,transparent_0.85px)] [background-size:22px_22px]"
                >
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-4">
                      <UserAvatar name={activeOtherName} seed={activeOtherId} size="lg" />
                      <div className="space-y-1 max-w-sm">
                        <h3 className="text-base font-bold text-[#123C32] dark:text-[#EBF5F0]">
                          Start chatting with {activeOtherName}
                        </h3>
                        <p className="text-xs text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
                          Discuss scope, timeline, and terms directly for{' '}
                          <span className="font-medium text-[#123C32] dark:text-[#D9EFE3]">
                            {activeConv.taskTitle}
                          </span>
                          .
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg pt-1">
                        {QUICK_STARTERS.map((starter) => (
                          <button
                            key={starter}
                            type="button"
                            onClick={() => {
                              setDraft(starter);
                              textareaRef.current?.focus();
                            }}
                            className="px-3.5 py-2 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] text-xs font-medium text-[#123C32] dark:text-[#D9EFE3] hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:bg-[#D9EFE3]/30 dark:hover:bg-[#1C3B31]/50 transition-colors cursor-pointer"
                          >
                            {starter}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const mine = msg.senderId === firebaseUser.uid;
                      const prev = messages[idx - 1];
                      const next = messages[idx + 1];

                      const curDate = toDateObj(msg.createdAt);
                      const prevDate = prev ? toDateObj(prev.createdAt) : null;
                      const showDayDivider =
                        idx === 0 ||
                        (curDate && (!prevDate || !isSameDay(curDate, prevDate)));

                      const sameAsPrev =
                        !showDayDivider && Boolean(prev && prev.senderId === msg.senderId);
                      const nextDate = next ? toDateObj(next.createdAt) : null;
                      const nextBreaksDay =
                        Boolean(next && curDate && nextDate && !isSameDay(curDate, nextDate));
                      const sameAsNext =
                        !nextBreaksDay && Boolean(next && next.senderId === msg.senderId);

                      const extractedPhone =
                        msg.sharedPhone ||
                        (msg.text.startsWith('Shared phone number: ')
                          ? msg.text.replace('Shared phone number: ', '').trim()
                          : '');

                      const bubbleShape = mine
                        ? `${sameAsPrev ? 'rounded-tr-md' : 'rounded-tr-2xl'} ${
                            sameAsNext ? 'rounded-br-md' : 'rounded-br-sm'
                          } rounded-l-2xl`
                        : `${sameAsPrev ? 'rounded-tl-md' : 'rounded-tl-2xl'} ${
                            sameAsNext ? 'rounded-bl-md' : 'rounded-bl-sm'
                          } rounded-r-2xl`;

                      return (
                        <div key={msg.id}>
                          {showDayDivider && (
                            <div className="flex items-center justify-center my-4">
                              <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-[#142621]/90 border border-[#DCE5DF] dark:border-[#264138] text-[11px] font-semibold text-[#52675F] dark:text-[#9BB5AA] shadow-2xs">
                                {formatDayLabel(msg.createdAt)}
                              </span>
                            </div>
                          )}

                          <div
                            className={`flex items-end gap-2 ${
                              mine ? 'justify-end' : 'justify-start'
                            } ${sameAsPrev ? 'mt-0.5' : 'mt-3'}`}
                          >
                            {!mine && (
                              <div className="w-7 shrink-0">
                                {!sameAsNext && (
                                  <UserAvatar
                                    name={msg.senderName || activeOtherName}
                                    seed={msg.senderId}
                                    size="sm"
                                  />
                                )}
                              </div>
                            )}

                            <div
                              className={`flex flex-col max-w-[82%] sm:max-w-[70%] ${
                                mine ? 'items-end' : 'items-start'
                              }`}
                            >
                              {extractedPhone ? (
                                <div
                                  className={`${bubbleShape} px-4 py-3 shadow-xs border ${
                                    mine
                                      ? 'bg-[#123C32] text-white border-[#123C32] dark:bg-[#1C7657] dark:border-[#1C7657]'
                                      : 'bg-white text-[#13251F] border-[#DCE5DF] dark:bg-[#142621] dark:text-[#EBF5F0] dark:border-[#264138]'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 ${
                                        mine
                                          ? 'bg-white/15 text-[#D9EFE3]'
                                          : 'bg-[#D9EFE3] text-[#123C32] dark:bg-[#1C3B31] dark:text-[#5EC29B]'
                                      }`}
                                    >
                                      <PhoneCall className="w-4 h-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <div
                                        className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
                                          mine ? 'text-[#D9EFE3]/85' : 'text-[#52675F] dark:text-[#9BB5AA]'
                                        }`}
                                      >
                                        Shared contact
                                      </div>
                                      <a
                                        href={`tel:${extractedPhone}`}
                                        className="text-sm font-mono font-bold hover:underline tabular-nums"
                                      >
                                        {extractedPhone}
                                      </a>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyPhone(msg.id, extractedPhone)}
                                      aria-label="Copy phone number"
                                      className={`ml-1 w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                                        mine
                                          ? 'hover:bg-white/15 text-[#D9EFE3]'
                                          : 'hover:bg-[#EEF3EF] dark:hover:bg-[#1C352E] text-[#52675F] dark:text-[#9BB5AA]'
                                      }`}
                                    >
                                      {copiedPhoneId === msg.id ? (
                                        <Check className="w-3.5 h-3.5" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className={`${bubbleShape} px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                                    mine
                                      ? 'bg-gradient-to-br from-[#123C32] to-[#1C7657] text-white'
                                      : 'bg-white text-[#13251F] border border-[#DCE5DF]/80 dark:bg-[#142621] dark:text-[#EBF5F0] dark:border-[#264138]'
                                  }`}
                                >
                                  {msg.text}
                                </div>
                              )}

                              {!sameAsNext && (
                                <span className="text-[10px] font-medium text-[#52675F]/85 dark:text-[#9BB5AA]/80 mt-1 px-1 tabular-nums">
                                  {formatBubbleTime(msg.createdAt)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                {/* Floating Scroll-to-Bottom Button */}
                {showScrollDown && (
                  <button
                    type="button"
                    onClick={scrollToBottom}
                    aria-label="Scroll to latest message"
                    className="absolute right-5 bottom-24 w-9 h-9 rounded-full bg-white dark:bg-[#1C352E] border border-[#DCE5DF] dark:border-[#264138] text-[#123C32] dark:text-[#EBF5F0] shadow-md hover:border-[#1C7657] dark:hover:border-[#5EC29B] flex items-center justify-center transition-all cursor-pointer z-10"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                )}

                {/* Modern Composer Bar */}
                {activeOtherBlocked ? (
                  <div className="px-4 sm:px-6 py-4 border-t border-[#DCE5DF] dark:border-[#264138] bg-red-50/90 dark:bg-[#2E1A1A] flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300">
                      <Ban className="w-4 h-4 shrink-0" />
                      <span>
                        You blocked <strong>{activeOtherName}</strong>. Unblock to continue this
                        conversation.
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleToggleBlock()}
                    >
                      Unblock
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSend}
                    className="p-3 sm:p-4 bg-white dark:bg-[#142621] border-t border-[#DCE5DF] dark:border-[#264138] shrink-0"
                  >
                    <div className="flex items-end gap-2 rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C] px-2.5 py-2 focus-within:border-[#1C7657] dark:focus-within:border-[#5EC29B] focus-within:bg-white dark:focus-within:bg-[#0D1916] focus-within:shadow-[0_0_0_3px_rgba(28,118,87,0.08)] transition-all">
                      <button
                        type="button"
                        onClick={() => void handleSharePhone()}
                        disabled={sending}
                        title="Share phone number"
                        aria-label="Share phone number"
                        className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#52675F] dark:text-[#9BB5AA] hover:text-[#1C7657] dark:hover:text-[#5EC29B] hover:bg-[#D9EFE3]/50 dark:hover:bg-[#1C3B31] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                      >
                        <Phone className="w-4 h-4" />
                      </button>

                      <textarea
                        ref={textareaRef}
                        rows={1}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleComposerKeyDown}
                        placeholder={`Message ${activeOtherName}...`}
                        maxLength={2000}
                        className="flex-1 min-w-0 max-h-32 resize-none bg-transparent py-2 px-1 text-sm text-[#13251F] dark:text-[#EBF5F0] placeholder:text-[#52675F]/70 dark:placeholder:text-[#9BB5AA]/60 focus:outline-none leading-relaxed"
                      />

                      <button
                        type="submit"
                        disabled={sending || !draft.trim()}
                        aria-label="Send message"
                        className="w-9 h-9 rounded-xl inline-flex items-center justify-center bg-[#123C32] hover:bg-[#1C7657] dark:bg-[#22936B] dark:hover:bg-[#5EC29B] text-white dark:text-[#0D1916] disabled:opacity-35 disabled:hover:bg-[#123C32] dark:disabled:hover:bg-[#22936B] disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-2 pt-1.5 text-[10px] text-[#52675F]/75 dark:text-[#9BB5AA]/70">
                      <span>Enter to send · Shift + Enter for new line</span>
                      {draft.length > 1600 && (
                        <span className="tabular-nums font-medium">{draft.length}/2000</span>
                      )}
                    </div>
                  </form>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] flex items-center justify-center">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#123C32] dark:text-[#EBF5F0]">
                    Select a conversation
                  </h3>
                  <p className="text-xs text-[#52675F] dark:text-[#9BB5AA] max-w-xs">
                    Pick any thread from the left to read messages, coordinate work, or share your
                    contact number.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />
    </div>
  );
}
