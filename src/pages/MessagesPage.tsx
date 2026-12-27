import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Check,
  CheckCheck,
  Copy,
  MessageSquare,
  Phone,
  Search,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import {
  blockUser,
  fetchBlockedUserIds,
  markConversationRead,
  markMessageNotificationsRead,
  sendChatMessage,
  unblockUser,
} from '../lib/firestore-api';
import { getPresenceInfo } from '../lib/presence';
import { useAuth } from '../lib/auth';
import type { ChatMessage, Conversation } from '../types/domain';
import { Button, Toast } from '../components/ui';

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

function formatTime(value: unknown): string {
  const d = toDateObj(value);
  if (!d) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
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

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MessagesPage() {
  const {
    firebaseUser,
    isGuest,
    profile,
    privateInfo,
    unreadMessageConvIds,
    openSignInModal,
    signInGoogle,
  } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeConvId = searchParams.get('conv') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState('');
  const [presenceMap, setPresenceMap] = useState<
    Record<string, { isOnline?: boolean; lastActiveAt?: unknown }>
  >({});
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({
    message: '',
    type: 'success',
  });

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastMarkedKeyRef = useRef<string>('');
  const fetchedPresenceIdsRef = useRef<Set<string>>(new Set());

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  // Refresh relative "Active Xm ago" text locally every 30s (zero Firestore reads)
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
        setLoadError('Could not load messages. Please refresh and try again.');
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
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      },
      (err) => {
        console.warn('Messages listener:', err.message);
        setToast({ message: 'Could not load this conversation.', type: 'error' });
      },
    );
    return unsub;
  }, [activeConvId, firebaseUser?.uid]);

  // Clear unread message notifications for the currently open conversation
  useEffect(() => {
    if (!activeConvId || !firebaseUser?.uid) return;
    if (!unreadMessageConvIds.includes(activeConvId)) return;
    void markMessageNotificationsRead(firebaseUser.uid, activeConvId);
  }, [activeConvId, firebaseUser?.uid, unreadMessageConvIds]);

  // One-time presence fetch for chat list participants (no listener per row)
  useEffect(() => {
    if (!firebaseUser?.uid || conversations.length === 0) return;
    const idsToFetch: string[] = [];
    for (const conv of conversations) {
      const otherId = conv.participantIds.find((id) => id !== firebaseUser.uid);
      if (otherId && !fetchedPresenceIdsRef.current.has(otherId)) {
        fetchedPresenceIdsRef.current.add(otherId);
        idsToFetch.push(otherId);
      }
    }
    if (idsToFetch.length === 0) return;
    let active = true;
    void Promise.all(
      idsToFetch.map(async (uid) => {
        try {
          const snap = await getDoc(doc(db, 'users', uid));
          if (snap.exists()) {
            const d = snap.data() as { isOnline?: boolean; lastActiveAt?: unknown };
            return [uid, { isOnline: d.isOnline, lastActiveAt: d.lastActiveAt }] as const;
          }
        } catch {
          // ignore
        }
        return null;
      }),
    ).then((results) => {
      if (!active) return;
      const updates: Record<string, { isOnline?: boolean; lastActiveAt?: unknown }> = {};
      for (const r of results) {
        if (r) updates[r[0]] = r[1];
      }
      if (Object.keys(updates).length > 0) {
        setPresenceMap((prev) => ({ ...prev, ...updates }));
      }
    });
    return () => {
      active = false;
    };
  }, [conversations, firebaseUser?.uid]);

  const activeConvForEffects = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId],
  );
  const activeOtherIdForEffects = useMemo(
    () =>
      activeConvForEffects && firebaseUser?.uid
        ? activeConvForEffects.participantIds.find((id) => id !== firebaseUser.uid) || ''
        : '',
    [activeConvForEffects, firebaseUser?.uid],
  );

  // Single live presence listener for the currently open chat partner
  useEffect(() => {
    if (!activeOtherIdForEffects || !firebaseUser?.uid) return;
    const unsub = onSnapshot(
      doc(db, 'users', activeOtherIdForEffects),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as { isOnline?: boolean; lastActiveAt?: unknown };
          setPresenceMap((prev) => ({
            ...prev,
            [activeOtherIdForEffects]: { isOnline: d.isOnline, lastActiveAt: d.lastActiveAt },
          }));
        }
      },
      () => {
        // ignore listener notice
      },
    );
    return unsub;
  }, [activeOtherIdForEffects, firebaseUser?.uid]);

  // Mark conversation as seen/read by me when open and tab is visible
  useEffect(() => {
    if (!activeConvForEffects || !firebaseUser?.uid) return;
    const myLastRead = toDateObj(activeConvForEffects.lastReadAt?.[firebaseUser.uid]);
    const lastIncoming = [...messages].reverse().find((m) => m.senderId !== firebaseUser.uid);
    const lastIncomingDate = lastIncoming ? toDateObj(lastIncoming.createdAt) : null;

    const needsMark =
      (!myLastRead && (messages.length > 0 || activeConvForEffects.lastSenderId !== firebaseUser.uid)) ||
      (lastIncomingDate && (!myLastRead || lastIncomingDate.getTime() > myLastRead.getTime()));

    if (!needsMark) return;

    const markKey = `${activeConvForEffects.id}_${lastIncoming?.id || 'init'}`;
    const performMark = () => {
      if (document.visibilityState !== 'visible') return;
      if (lastMarkedKeyRef.current === markKey) return;
      lastMarkedKeyRef.current = markKey;
      void markConversationRead(activeConvForEffects.id, firebaseUser.uid);
    };

    performMark();
    document.addEventListener('visibilitychange', performMark);
    return () => document.removeEventListener('visibilitychange', performMark);
  }, [activeConvForEffects, messages, firebaseUser?.uid]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const otherId = conv.participantIds.find((id) => id !== firebaseUser?.uid) || '';
      const otherName = (conv.participantNames?.[otherId] || '').toLowerCase();
      return (
        otherName.includes(q) ||
        (conv.taskTitle || '').toLowerCase().includes(q) ||
        (conv.lastMessage || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, search, firebaseUser?.uid]);

  if (!firebaseUser) {
    if (isGuest) {
      return (
        <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Private chats open automatically when a seeker selects a provider for a request. Sign in
            to read and send messages.
          </p>
          <Button onClick={() => openSignInModal('/messages')}>Sign in</Button>
        </div>
      );
    }
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Sign in to chat privately with seekers and providers.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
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
  const activeOtherLastRead = activeConv && activeOtherId
    ? toDateObj(activeConv.lastReadAt?.[activeOtherId])
    : null;
  const activeOtherPresence = activeOtherId
    ? getPresenceInfo(presenceMap[activeOtherId], nowTick)
    : null;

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
        // ignore
      }
    }
    return err.message || fallback;
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!activeConv || !text || activeOtherBlocked || sending) return;
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Nirvor User',
        text,
      });
      setDraft('');
      inputRef.current?.focus();
    } catch (err) {
      setToast({ message: formatSendError(err, 'Failed to send message.'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleSharePhone = async () => {
    if (!activeConv || activeOtherBlocked) return;
    if (!privateInfo?.phone) {
      setToast({ message: 'Add your phone number in Profile first.', type: 'error' });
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
      setToast({ message: 'Phone number shared.', type: 'success' });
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
        setCopiedId(msgId);
        setToast({ message: 'Phone number copied.', type: 'success' });
        setTimeout(() => setCopiedId(''), 1800);
      })
      .catch(() => {
        setToast({ message: 'Could not copy phone number.', type: 'error' });
      });
  };

  const mobileShowChat = Boolean(activeConvId && activeConv);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {loadError && (
        <div className="mb-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {conversations.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">No messages yet</h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] max-w-sm mx-auto">
              Once a seeker selects a provider for a request, your chat will appear here.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/explore">
              <Button size="sm">Explore Services</Button>
            </Link>
            <Link to="/post-task">
              <Button variant="secondary" size="sm">Post a Request</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-7.5rem)] min-h-[520px] max-h-[760px] shadow-xs">
          {/* LEFT: SIMPLE CHAT LIST */}
          <aside
            className={`md:col-span-4 border-r border-[#E2E8E5] dark:border-[#344A40] flex flex-col min-h-0 ${
              mobileShowChat ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-4 border-b border-[#E2E8E5] dark:border-[#344A40] space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
                <span className="text-xs text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
                  {conversations.length}
                </span>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chats..."
                  aria-label="Search chats"
                  className="w-full h-9 pl-9 pr-8 rounded-lg bg-[#F1F5F2] dark:bg-[#16241F] text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/75 dark:placeholder:text-[#A7B9B0]/65 focus:outline-none focus:ring-2 focus:ring-[#087F5B]/25"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1F2937] dark:text-[#A7B9B0] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8E5]/70 dark:divide-[#344A40]/70">
              {filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  No chats found.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const otherId = conv.participantIds.find((id) => id !== firebaseUser.uid) || '';
                  const otherName = conv.participantNames?.[otherId] || 'Nirvor User';
                  const active = conv.id === activeConvId;
                  const blocked = Boolean(otherId && blockedIds.has(otherId));
                  const hasUnread = unreadMessageConvIds.includes(conv.id);
                  const rowPresence = getPresenceInfo(presenceMap[otherId], nowTick);
                  const rowLastMine = conv.lastSenderId === firebaseUser.uid;
                  const rowOtherRead = otherId ? toDateObj(conv.lastReadAt?.[otherId]) : null;
                  const rowLastMsgDate = toDateObj(conv.lastMessageAt);
                  const rowLastSeen = Boolean(
                    rowLastMine &&
                      rowOtherRead &&
                      rowLastMsgDate &&
                      rowLastMsgDate.getTime() <= rowOtherRead.getTime(),
                  );

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSearchParams({ conv: conv.id })}
                      className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E8F5EE] dark:bg-[#243831]'
                          : hasUnread
                            ? 'bg-[#F0FAF5] dark:bg-[#193026] hover:bg-[#E4F6EC] dark:hover:bg-[#203D31]'
                            : 'hover:bg-[#F8FAF8] dark:hover:bg-[#16241F]'
                      }`}
                    >
                      <span className="relative w-10 h-10 shrink-0 inline-flex">
                        <span className="w-10 h-10 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#064E3B] dark:text-[#ECFDF5] text-xs font-bold inline-flex items-center justify-center">
                          {getInitials(otherName)}
                        </span>
                        {rowPresence.label && (
                          <span
                            title={rowPresence.label}
                            aria-label={rowPresence.label}
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#1C2C26] ${
                              rowPresence.isActive ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                            }`}
                          />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm truncate flex items-center gap-1.5 ${hasUnread ? 'font-bold text-[#064E3B] dark:text-[#ECFDF5]' : 'font-semibold text-[#1F2937] dark:text-[#ECFDF5]'}`}>
                            <span className="truncate">{otherName}</span>
                            {blocked && <Ban className="w-3 h-3 text-red-500 shrink-0" />}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[11px] ${hasUnread ? 'font-semibold text-[#087F5B] dark:text-[#34D399]' : 'text-[#64748B] dark:text-[#A7B9B0]'}`}>
                              {formatListTime(conv.lastMessageAt)}
                            </span>
                            {hasUnread && (
                              <span
                                className="w-2.5 h-2.5 rounded-full bg-[#087F5B] dark:bg-[#34D399] shrink-0"
                                aria-label="Unread message"
                              />
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#087F5B] dark:text-[#34D399] truncate">
                            {conv.taskTitle}
                          </span>
                          {rowPresence.shortLabel && (
                            <span
                              className={`shrink-0 ${
                                rowPresence.isActive
                                  ? 'font-semibold text-[#10B981]'
                                  : 'text-[#64748B] dark:text-[#A7B9B0]'
                              }`}
                            >
                              {rowPresence.shortLabel}
                            </span>
                          )}
                        </div>
                        <div className={`text-xs truncate mt-0.5 flex items-center gap-1 ${hasUnread ? 'font-semibold text-[#1F2937] dark:text-[#ECFDF5]' : 'text-[#64748B] dark:text-[#A7B9B0]'}`}>
                          {rowLastMine && (
                            rowLastSeen ? (
                              <CheckCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399] shrink-0" aria-label="Seen" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7B9B0] shrink-0" aria-label="Sent" />
                            )
                          )}
                          <span className="truncate">{conv.lastMessage || 'No messages yet'}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: CLEAR TWO-SIDED CONVERSATION */}
          <section
            className={`md:col-span-8 flex flex-col min-h-0 bg-[#F8FAF8] dark:bg-[#0F1A16] ${
              mobileShowChat ? 'flex' : 'hidden md:flex'
            }`}
          >
            {activeConv ? (
              <>
                {/* Simple Header */}
                <header className="px-4 py-3 bg-white dark:bg-[#1C2C26] border-b border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSearchParams({})}
                      aria-label="Back to chats"
                      className="md:hidden p-1.5 -ml-1.5 rounded-lg text-[#064E3B] dark:text-[#ECFDF5] hover:bg-[#F1F5F2] dark:hover:bg-[#243831] cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <span className="relative w-9 h-9 shrink-0 inline-flex">
                      <span className="w-9 h-9 rounded-full bg-[#D1FAE5] dark:bg-[#064E3B] text-[#064E3B] dark:text-[#ECFDF5] text-xs font-bold inline-flex items-center justify-center">
                        {getInitials(activeOtherName)}
                      </span>
                      {activeOtherPresence?.label && (
                        <span
                          title={activeOtherPresence.label}
                          aria-label={activeOtherPresence.label}
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#1C2C26] ${
                            activeOtherPresence.isActive ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                          }`}
                        />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-sm font-bold text-[#1F2937] dark:text-[#ECFDF5] truncate">
                          {activeOtherName}
                        </h2>
                        {activeOtherPresence?.label && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                              activeOtherPresence.isActive
                                ? 'text-[#087F5B] dark:text-[#34D399]'
                                : 'text-[#64748B] dark:text-[#A7B9B0]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                activeOtherPresence.isActive ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                              }`}
                            />
                            {activeOtherPresence.label}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/tasks/${activeConv.taskId}`}
                        className="inline-flex items-center gap-1 text-xs text-[#087F5B] dark:text-[#34D399] hover:underline max-w-full"
                      >
                        <span className="truncate">{activeConv.taskTitle}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0" />
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleSharePhone()}
                      disabled={sending || activeOtherBlocked}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Phone</span>
                    </Button>
                    {activeOtherId && (
                      <Button
                        variant={activeOtherBlocked ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => void handleToggleBlock()}
                        className={activeOtherBlocked ? '' : 'text-[#64748B] hover:text-red-600'}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {activeOtherBlocked ? 'Unblock' : 'Block'}
                        </span>
                      </Button>
                    )}
                  </div>
                </header>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-2.5">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-8">
                      <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                        Say hello to <strong className="text-[#1F2937] dark:text-[#ECFDF5]">{activeOtherName}</strong> to start discussing this task.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {['Hi! Are you available?', 'Let’s discuss the details.', 'When can we start?'].map(
                          (q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                setDraft(q);
                                inputRef.current?.focus();
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] text-xs font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:border-[#087F5B] cursor-pointer"
                            >
                              {q}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const mine = msg.senderId === firebaseUser.uid;
                      const prev = messages[idx - 1];
                      const curDate = toDateObj(msg.createdAt);
                      const prevDate = prev ? toDateObj(prev.createdAt) : null;
                      const showDay =
                        idx === 0 || (curDate && (!prevDate || !isSameDay(curDate, prevDate)));

                      const phone =
                        msg.sharedPhone ||
                        (msg.text.startsWith('Shared phone number: ')
                          ? msg.text.replace('Shared phone number: ', '').trim()
                          : '');

                      return (
                        <div key={msg.id}>
                          {showDay && (
                            <div className="text-center my-3">
                              <span className="text-[11px] font-medium text-[#64748B] dark:text-[#A7B9B0]">
                                {formatDayLabel(msg.createdAt)}
                              </span>
                            </div>
                          )}

                          <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                            {phone ? (
                              <div
                                className={`max-w-[80%] sm:max-w-[68%] rounded-xl px-3.5 py-2.5 flex items-center gap-3 border ${
                                  mine
                                    ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#10B981]'
                                    : 'bg-white text-[#1F2937] border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                }`}
                              >
                                <Phone className="w-4 h-4 shrink-0" />
                                <a href={`tel:${phone}`} className="text-sm font-semibold hover:underline">
                                  {phone}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhone(msg.id, phone)}
                                  aria-label="Copy phone number"
                                  className="p-1 rounded hover:bg-black/10 cursor-pointer"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div
                                className={`max-w-[80%] sm:max-w-[68%] px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                  mine
                                    ? 'rounded-2xl rounded-tr-sm bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                                    : 'rounded-2xl rounded-tl-sm bg-white text-[#1F2937] border border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                }`}
                              >
                                {msg.text}
                              </div>
                            )}
                            <span className="inline-flex items-center gap-1 text-[10px] text-[#64748B] dark:text-[#A7B9B0] mt-1 px-1">
                              <span>{formatTime(msg.createdAt) || 'Sending…'}</span>
                              {mine && curDate && (
                                activeOtherLastRead && curDate.getTime() <= activeOtherLastRead.getTime() ? (
                                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#087F5B] dark:text-[#34D399]">
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    <span>Seen</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Check className="w-3 h-3" />
                                    <span>Sent</span>
                                  </span>
                                )
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                {/* Simple Input Bar */}
                {activeOtherBlocked ? (
                  <div className="p-3.5 bg-red-50 dark:bg-[#2E1A1A] border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300 shrink-0">
                    <span>You blocked {activeOtherName}.</span>
                    <Button variant="secondary" size="sm" onClick={() => void handleToggleBlock()}>
                      Unblock
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSend}
                    className="p-3 bg-white dark:bg-[#1C2C26] border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center gap-2 shrink-0"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Type a message..."
                      maxLength={2000}
                      className="flex-1 min-w-0 h-10 px-4 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/75 dark:placeholder:text-[#A7B9B0]/65 focus:outline-none focus:border-[#087F5B] dark:focus:border-[#34D399]"
                    />
                    <Button type="submit" disabled={sending || !draft.trim()} className="h-10 px-4">
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </Button>
                  </form>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-[#64748B] dark:text-[#A7B9B0]">
                Select a chat to view messages.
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
