import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { ArrowUpRight, Ban, MessageSquare, Phone, Send } from 'lucide-react';
import { db } from '../lib/firebase';
import { formatShortDate } from '../lib/constants';
import { blockUser, fetchBlockedUserIds, sendChatMessage, unblockUser } from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import type { ChatMessage, Conversation } from '../types/domain';
import { Button, EmptyState, Input, Toast } from '../components/ui';

export function MessagesPage() {
  const { firebaseUser, isGuest, profile, privateInfo, openSignInModal, signInGoogle } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeConvId = searchParams.get('conv') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });
  const endRef = useRef<HTMLDivElement>(null);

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
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }));
        list.sort((a, b) => {
          const ta = (a.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
          const tb = (b.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
          return tb - ta;
        });
        setConversations(list);
      },
      (err) => {
        console.warn('Conversations listener:', err.message);
        setLoadError('Could not load conversations. Check that your email is verified and try refreshing.');
      },
    );
    return unsub;
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setSearchParams({ conv: conversations[0].id }, { replace: true });
    }
  }, [activeConvId, conversations, setSearchParams]);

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
        setMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })));
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      },
      (err) => {
        console.warn('Messages listener:', err.message);
        setToast({ message: 'Could not load messages for this chat.', type: 'error' });
      },
    );
    return unsub;
  }, [activeConvId, firebaseUser?.uid]);

  if (!firebaseUser) {
    if (isGuest) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-4">
          <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
          <div className="border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] p-8 text-center space-y-3">
            <div className="mx-auto w-11 h-11 rounded-xl bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
              Private task chats
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] max-w-md mx-auto">
              Private conversations open automatically when a requester assigns a solver. Sign in to message participants safely.
            </p>
            <Button size="sm" onClick={() => openSignInModal('/messages')}>
              Sign in to chat
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Sign in to chat privately with assigned customers or workers and voluntarily share contact details.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;
  const activeOtherId = activeConv ? activeConv.participantIds.find((id) => id !== firebaseUser.uid) || '' : '';
  const activeOtherName = activeConv ? activeConv.participantNames?.[activeOtherId] || 'SEU Student' : '';
  const activeOtherBlocked = Boolean(activeOtherId && blockedIds.has(activeOtherId));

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

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim() || activeOtherBlocked) return;
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Student',
        text: draft,
      });
      setDraft('');
    } catch (err) {
      setToast({ message: formatSendError(err, 'Failed to send message.'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleSharePhone = async () => {
    if (!activeConv) return;
    if (!privateInfo?.phone) {
      setToast({ message: 'Add your phone number in Profile first before sharing it.', type: 'error' });
      return;
    }
    setSending(true);
    try {
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Student',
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
    for (const conv of conversations) {
      const sec = (conv.lastMessageAt as { seconds?: number } | null)?.seconds ?? 0;
      const existing = map.get(conv.taskId);
      if (existing) {
        existing.threads.push(conv);
        if (sec > existing.latestSec) existing.latestSec = sec;
      } else {
        map.set(conv.taskId, {
          taskId: conv.taskId,
          taskTitle: conv.taskTitle || 'Untitled task',
          isRequesterPost: conv.customerId === firebaseUser.uid,
          latestSec: sec,
          threads: [conv],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.latestSec - a.latestSec);
  }, [conversations, firebaseUser.uid]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Messages</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
            Each post has its own message box so you can track every solver separately.
          </p>
        </div>
        {postGroups.length > 0 && (
          <span className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
            {postGroups.length} {postGroups.length === 1 ? 'post box' : 'post boxes'} · {conversations.length}{' '}
            {conversations.length === 1 ? 'thread' : 'threads'}
          </span>
        )}
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {loadError}
        </div>
      )}

      {conversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-5 h-5" />}
          title="No messages yet"
          description="After a solver sends a request and the requester picks them, a private message box for that post unlocks here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Separate Box per Post */}
          <aside className="lg:col-span-5 space-y-4 lg:max-h-[680px] lg:overflow-y-auto lg:pr-1">
            {postGroups.map((group) => (
              <div
                key={group.taskId}
                className="border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/tasks/${group.taskId}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399] max-w-full"
                    >
                      <span className="truncate">{group.taskTitle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                    <div className="text-[11px] text-[#64748B] dark:text-[#A7B9B0] mt-0.5 tabular-nums">
                      {group.isRequesterPost ? 'Your post' : 'Task you applied to'} · {group.threads.length}{' '}
                      {group.isRequesterPost
                        ? group.threads.length === 1
                          ? 'solver'
                          : 'solvers'
                        : group.threads.length === 1
                          ? 'chat'
                          : 'chats'}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {group.threads.map((conv) => {
                    const otherId = conv.participantIds.find((id) => id !== firebaseUser.uid) || '';
                    const otherName = conv.participantNames?.[otherId] || 'SEU Student';
                    const active = conv.id === activeConvId;
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => setSearchParams({ conv: conv.id })}
                        className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D1FAE5]/50 dark:bg-[#064E3B]/55'
                            : 'hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/60'
                        }`}
                      >
                        <div className="flex justify-between gap-2">
                          <span className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5] truncate">
                            {otherName}
                          </span>
                          <span className="text-[11px] text-[#64748B] dark:text-[#A7B9B0] shrink-0">
                            {formatShortDate(conv.lastMessageAt)}
                          </span>
                        </div>
                        <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] truncate mt-1">
                          {conv.lastMessage}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </aside>

          {/* Active Chat Pane */}
          <section className="lg:col-span-7 lg:sticky lg:top-20 border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] flex flex-col justify-between h-[540px] lg:h-[640px] overflow-hidden">
            {activeConv ? (
              <>
                <div className="px-5 py-3.5 border-b border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/tasks/${activeConv.taskId}`}
                      className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399] truncate block"
                    >
                      {activeConv.taskTitle}
                    </Link>
                    <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] truncate">
                      Chatting with <strong className="text-[#1F2937] dark:text-[#ECFDF5]">{activeOtherName}</strong> · Phone sharing is optional
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" onClick={() => void handleSharePhone()} disabled={sending || activeOtherBlocked}>
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share Phone</span>
                    </Button>
                    {activeOtherId && (
                      <Button
                        variant={activeOtherBlocked ? 'secondary' : 'danger'}
                        size="sm"
                        onClick={() => void handleToggleBlock()}
                        title={activeOtherBlocked ? 'Unblock user' : 'Block user'}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{activeOtherBlocked ? 'Unblock' : 'Block'}</span>
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {messages.map((msg) => {
                    const mine = msg.senderId === firebaseUser.uid;
                    return (
                      <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                            mine
                              ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                              : 'bg-[#F1F5F2] text-[#1F2937] dark:bg-[#243831] dark:text-[#ECFDF5]'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[11px] text-[#64748B] dark:text-[#A7B9B0] mt-1">
                          {msg.senderName} · {formatShortDate(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                {activeOtherBlocked ? (
                  <div className="p-4 border-t border-[#E2E8E5] dark:border-[#344A40] bg-[#FEF2F2] dark:bg-[#3A1E1E]/40 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
                    <span>You have blocked {activeOtherName}. Unblock them to continue messaging.</span>
                    <Button type="button" variant="secondary" size="sm" onClick={() => void handleToggleBlock()}>
                      Unblock
                    </Button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSend}
                    className="p-4 border-t border-[#E2E8E5] dark:border-[#344A40] flex gap-2"
                  >
                    <Input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a message..."
                      maxLength={2000}
                    />
                    <Button type="submit" disabled={sending || !draft.trim()}>
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-[#64748B] dark:text-[#A7B9B0]">
                Select a conversation to view messages.
              </div>
            )}
          </section>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
