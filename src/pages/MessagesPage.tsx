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
  FileText,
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

function formatDayHeading(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return 'Today';
  const now = new Date();
  if (isSameDay(d, now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

function formatCompactDate(value: unknown): string {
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

function formatEntryTime(value: unknown): string {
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

function SquareMonogram({
  name,
  isSelf = false,
}: {
  name: string;
  isSelf?: boolean;
}) {
  return (
    <span
      className={`w-8 h-8 rounded-md inline-flex items-center justify-center text-[11px] font-bold tracking-tight shrink-0 select-none ${
        isSelf
          ? 'bg-[#064E3B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
          : 'bg-[#D1FAE5] text-[#064E3B] dark:bg-[#243831] dark:text-[#ECFDF5]'
      }`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

const STARTER_PROMPTS = [
  'Hello — I would like to confirm the requirements and timeline for this request.',
  'Could you share any additional details or preferred schedule?',
  'When would be the best time to begin?',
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
          'Could not load message threads right now. Please check your connection and refresh.',
        );
      },
    );
    return unsub;
  }, [firebaseUser?.uid]);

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
        setToast({ message: 'Could not load messages for this thread.', type: 'error' });
      },
    );
    return unsub;
  }, [activeConvId, firebaseUser?.uid]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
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

  const counts = useMemo(() => {
    let posts = 0;
    let applied = 0;
    for (const conv of conversations) {
      if (conv.customerId === firebaseUser?.uid) posts += 1;
      else applied += 1;
    }
    return { all: conversations.length, posts, applied };
  }, [conversations, firebaseUser?.uid]);

  const handleFeedScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setShowScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 180);
  };

  if (!firebaseUser) {
    if (isGuest) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <div className="border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] p-8 sm:p-10 space-y-4">
            <div className="w-11 h-11 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              Service Correspondence
            </h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] max-w-lg leading-relaxed">
              Every accepted service request gets a dedicated project thread so seekers and
              providers can agree on requirements, schedule, and contact info in one record.
            </p>
            <Button size="md" onClick={() => openSignInModal('/messages')}>
              Sign in to access Messages
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Sign in to open your project threads and coordinate directly with seekers and providers.
        </p>
        <Button onClick={() => void signInGoogle()}>Continue with Google</Button>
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
      setToast({ message: formatSendError(err, 'Failed to send reply.'), type: 'error' });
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
      setToast({ message: 'Phone number shared in this thread.', type: 'success' });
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

  const mobileShowThread = Boolean(activeConvId && activeConv);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Top Editorial Inbox Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8E5] dark:border-[#344A40] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] text-[#064E3B] dark:text-[#ECFDF5]">
            Messages
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
            Structured work threads for your service requests and applications.
          </p>
        </div>

        {conversations.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={inboxSearch}
              onChange={(e) => setInboxSearch(e.target.value)}
              placeholder="Filter by request or person..."
              aria-label="Filter threads"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/70 dark:placeholder:text-[#A7B9B0]/60 focus:outline-none focus:border-[#087F5B] dark:focus:border-[#34D399]"
            />
            {inboxSearch && (
              <button
                type="button"
                onClick={() => setInboxSearch('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {loadError && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {conversations.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-10 sm:p-14 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              No active service threads
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              When a seeker selects a provider for a request, a private correspondence thread opens
              here automatically.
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
        /* Structured Workroom Split (Gmail / Linear / Upwork style — no chat bubbles) */
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] overflow-hidden min-h-[580px] lg:h-[calc(100vh-13.5rem)] lg:max-h-[780px]">
          {/* LEFT: THREAD DIRECTORY */}
          <aside
            className={`lg:col-span-4 border-r border-[#E2E8E5] dark:border-[#344A40] flex flex-col min-h-0 bg-[#F8FAF8] dark:bg-[#16241F] ${
              mobileShowThread ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Underline Tabs */}
            <div className="flex items-center border-b border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] px-2 shrink-0">
              {(
                [
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'posts', label: 'My Requests', count: counts.posts },
                  { id: 'applied', label: 'Applied', count: counts.applied },
                ] as const
              ).map((tab) => {
                const selected = inboxFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInboxFilter(tab.id)}
                    className={`relative px-3 py-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      selected
                        ? 'text-[#064E3B] dark:text-[#ECFDF5]'
                        : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[10px] opacity-65 tabular-nums">{tab.count}</span>
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2 bottom-0 h-0.5 bg-[#087F5B] dark:bg-[#34D399]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Flat Hairline Thread Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {filteredConversations.length === 0 ? (
                <div className="py-12 px-5 text-center space-y-1">
                  <p className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                    No threads match
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    Try a different keyword or tab.
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const otherId = conv.participantIds.find((id) => id !== firebaseUser.uid) || '';
                  const otherName = conv.participantNames?.[otherId] || 'Nirvor User';
                  const isRequester = conv.customerId === firebaseUser.uid;
                  const active = conv.id === activeConvId;
                  const isBlocked = Boolean(otherId && blockedIds.has(otherId));

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSearchParams({ conv: conv.id })}
                      className={`relative w-full text-left px-4 py-3.5 transition-colors cursor-pointer block ${
                        active
                          ? 'bg-white dark:bg-[#1C2C26]'
                          : 'hover:bg-white/70 dark:hover:bg-[#1C2C26]/60'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 inset-y-0 w-[3px] bg-[#087F5B] dark:bg-[#34D399]"
                        />
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-sm leading-snug truncate ${
                            active
                              ? 'font-bold text-[#064E3B] dark:text-[#ECFDF5]'
                              : 'font-semibold text-[#1F2937] dark:text-[#ECFDF5]'
                          }`}
                        >
                          {conv.taskTitle || 'Untitled Request'}
                        </span>
                        <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A7B9B0] shrink-0 tabular-nums mt-0.5">
                          {formatCompactDate(conv.lastMessageAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[#087F5B] dark:text-[#34D399] font-medium">
                        <span className="truncate">{otherName}</span>
                        <span className="text-[#64748B] dark:text-[#A7B9B0] font-normal">
                          · {isRequester ? 'Provider' : 'Seeker'}
                        </span>
                        {isBlocked && (
                          <Ban className="w-3 h-3 text-red-500 shrink-0 ml-auto" aria-label="Blocked" />
                        )}
                      </div>

                      <p className="mt-1 text-xs text-[#64748B] dark:text-[#A7B9B0] truncate">
                        {conv.lastMessage || 'No messages yet'}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: DOCUMENT / FEED-STYLE WORK THREAD */}
          <section
            className={`lg:col-span-8 flex flex-col min-h-0 relative bg-white dark:bg-[#1C2C26] ${
              mobileShowThread ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {activeConv ? (
              <>
                {/* Structured Work-Order Header */}
                <header className="px-4 sm:px-6 py-4 border-b border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] shrink-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSearchParams({})}
                        aria-label="Back to thread list"
                        className="lg:hidden mt-0.5 p-1.5 -ml-1.5 rounded-lg text-[#064E3B] dark:text-[#ECFDF5] hover:bg-[#F1F5F2] dark:hover:bg-[#243831] cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <Link
                          to={`/tasks/${activeConv.taskId}`}
                          className="group inline-flex items-center gap-1.5 text-base sm:text-lg font-bold text-[#064E3B] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399] max-w-full"
                        >
                          <span className="truncate">{activeConv.taskTitle}</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0 opacity-60 group-hover:opacity-100" />
                        </Link>
                        <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>
                            With{' '}
                            <strong className="font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                              {activeOtherName}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{activeIsRequester ? 'Provider' : 'Seeker'}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {messages.length} {messages.length === 1 ? 'entry' : 'entries'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleSharePhone()}
                        disabled={sending || activeOtherBlocked}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] text-xs font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:border-[#087F5B] dark:hover:border-[#34D399] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                        <span className="hidden sm:inline">Share Phone</span>
                      </button>
                      {activeOtherId && (
                        <button
                          type="button"
                          onClick={() => void handleToggleBlock()}
                          title={activeOtherBlocked ? 'Unblock user' : 'Block user'}
                          className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                            activeOtherBlocked
                              ? 'border-[#087F5B] bg-[#D1FAE5]/50 text-[#064E3B] dark:border-[#34D399] dark:bg-[#064E3B] dark:text-[#ECFDF5]'
                              : 'border-[#E2E8E5] dark:border-[#344A40] text-[#64748B] dark:text-[#A7B9B0] hover:border-red-300 dark:hover:border-red-800 hover:text-red-600 dark:hover:text-red-400'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">
                            {activeOtherBlocked ? 'Unblock' : 'Block'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </header>

                {/* Flat Editorial Activity / Correspondence Feed */}
                <div
                  ref={scrollContainerRef}
                  onScroll={handleFeedScroll}
                  className="flex-1 overflow-y-auto px-4 sm:px-6 py-4"
                >
                  {messages.length === 0 ? (
                    <div className="py-10 space-y-5 max-w-xl">
                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                          Start this work thread
                        </h3>
                        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                          Send the first update to {activeOtherName} to align on requirements,
                          delivery schedule, and agreed compensation.
                        </p>
                      </div>
                      <div className="border-t border-[#E2E8E5] dark:border-[#344A40] divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                        {STARTER_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => {
                              setDraft(prompt);
                              textareaRef.current?.focus();
                            }}
                            className="w-full py-3 text-left text-sm text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                          >
                            <span>{prompt}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-50" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {messages.map((msg, idx) => {
                        const mine = msg.senderId === firebaseUser.uid;
                        const prev = messages[idx - 1];
                        const curDate = toDateObj(msg.createdAt);
                        const prevDate = prev ? toDateObj(prev.createdAt) : null;
                        const showDayHeading =
                          idx === 0 || (curDate && (!prevDate || !isSameDay(curDate, prevDate)));

                        const extractedPhone =
                          msg.sharedPhone ||
                          (msg.text.startsWith('Shared phone number: ')
                            ? msg.text.replace('Shared phone number: ', '').trim()
                            : '');

                        return (
                          <div key={msg.id}>
                            {showDayHeading && (
                              <div className="flex items-center gap-3 pt-5 pb-2.5 first:pt-1">
                                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B] dark:text-[#A7B9B0] shrink-0">
                                  {formatDayHeading(msg.createdAt)}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#344A40]"
                                />
                              </div>
                            )}

                            <article
                              className={`flex items-start gap-3 py-3.5 px-3 -mx-3 border-l-2 transition-colors ${
                                mine
                                  ? 'border-l-[#087F5B] dark:border-l-[#34D399] bg-[#F8FAF8]/80 dark:bg-[#16241F]/65'
                                  : 'border-l-transparent hover:bg-[#F8FAF8]/60 dark:hover:bg-[#16241F]/40'
                              }`}
                            >
                              <SquareMonogram
                                name={msg.senderName || (mine ? 'You' : activeOtherName)}
                                isSelf={mine}
                              />

                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-baseline gap-2 flex-wrap">
                                  <span className="text-sm font-bold text-[#1F2937] dark:text-[#ECFDF5]">
                                    {msg.senderName || (mine ? 'You' : activeOtherName)}
                                  </span>
                                  {mine && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#087F5B] dark:text-[#34D399]">
                                      You
                                    </span>
                                  )}
                                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
                                    {formatEntryTime(msg.createdAt)}
                                  </span>
                                </div>

                                {extractedPhone ? (
                                  <div className="mt-1 inline-flex flex-wrap items-center gap-3 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] px-3.5 py-2.5">
                                    <PhoneCall className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
                                    <div className="text-xs">
                                      <span className="text-[#64748B] dark:text-[#A7B9B0] mr-2">
                                        Phone contact:
                                      </span>
                                      <a
                                        href={`tel:${extractedPhone}`}
                                        className="font-mono font-bold text-sm text-[#064E3B] dark:text-[#ECFDF5] hover:underline tabular-nums"
                                      >
                                        {extractedPhone}
                                      </a>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyPhone(msg.id, extractedPhone)}
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#087F5B] dark:text-[#34D399] hover:underline cursor-pointer"
                                    >
                                      {copiedPhoneId === msg.id ? (
                                        <>
                                          <Check className="w-3.5 h-3.5" />
                                          <span>Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" />
                                          <span>Copy</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                ) : (
                                  <p className="text-sm text-[#1F2937] dark:text-[#ECFDF5]/95 leading-relaxed whitespace-pre-wrap break-words">
                                    {msg.text}
                                  </p>
                                )}
                              </div>
                            </article>
                          </div>
                        );
                      })}
                      <div ref={endRef} />
                    </div>
                  )}
                </div>

                {showScrollDown && (
                  <button
                    type="button"
                    onClick={() => endRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    aria-label="Jump to latest reply"
                    className="absolute right-6 bottom-36 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] text-xs font-semibold text-[#064E3B] dark:text-[#ECFDF5] shadow-sm hover:border-[#087F5B] cursor-pointer z-10"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Latest</span>
                  </button>
                )}

                {/* Ticket / Workroom Style Reply Box */}
                {activeOtherBlocked ? (
                  <div className="px-4 sm:px-6 py-4 border-t border-[#E2E8E5] dark:border-[#344A40] bg-red-50 dark:bg-[#2E1A1A] flex items-center justify-between gap-3 shrink-0">
                    <span className="text-xs sm:text-sm text-red-700 dark:text-red-300">
                      You have blocked <strong>{activeOtherName}</strong>. Unblock them to post
                      replies in this thread.
                    </span>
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
                    className="p-4 sm:px-6 border-t border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] shrink-0"
                  >
                    <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] overflow-hidden focus-within:border-[#087F5B] dark:focus-within:border-[#34D399] transition-colors">
                      <textarea
                        ref={textareaRef}
                        rows={2}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleComposerKeyDown}
                        placeholder={`Write a reply to ${activeOtherName}...`}
                        maxLength={2000}
                        className="w-full max-h-36 resize-none bg-transparent px-4 pt-3 pb-2 text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/70 dark:placeholder:text-[#A7B9B0]/60 focus:outline-none leading-relaxed"
                      />
                      <div className="px-3 py-2 border-t border-[#E2E8E5]/70 dark:border-[#344A40]/70 bg-[#F8FAF8]/60 dark:bg-[#16241F]/60 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => void handleSharePhone()}
                            disabled={sending}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#A7B9B0] hover:text-[#087F5B] dark:hover:text-[#34D399] disabled:opacity-45 cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Attach phone</span>
                          </button>
                          <span className="hidden sm:inline text-[11px] text-[#64748B]/80 dark:text-[#A7B9B0]/70">
                            Enter to send · Shift+Enter newline
                          </span>
                          {draft.length > 1600 && (
                            <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                              {draft.length}/2000
                            </span>
                          )}
                        </div>
                        <Button type="submit" size="sm" disabled={sending || !draft.trim()}>
                          <span>{sending ? 'Sending…' : 'Send Reply'}</span>
                          <Send className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </form>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                <FileText className="w-8 h-8 text-[#64748B]/50 dark:text-[#A7B9B0]/50" />
                <p className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  Select a thread from the left
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] max-w-xs">
                  Open any service request to review correspondence and send replies.
                </p>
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
