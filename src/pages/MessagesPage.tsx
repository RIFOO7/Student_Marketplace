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
  Clock,
  Copy,
  Download,
  FileText,
  Loader2,
  MessageSquare,
  Mic,
  Paperclip,
  Pause,
  Phone,
  Play,
  Reply,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SmilePlus,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import {
  approveSolverFromChat,
  blockUser,
  downloadChatFileBlob,
  fetchBlockedUserIds,
  markConversationDelivered,
  markConversationRead,
  markMessageNotificationsRead,
  sendChatMessage,
  setTypingStatus,
  toggleMessageReaction,
  unblockUser,
  uploadChatFileChunks,
} from '../lib/firestore-api';
import {
  INLINE_ATTACHMENT_MAX_BYTES,
  MAX_VOICE_SECONDS,
  blobToDataUrl,
  checkChatImageSafety,
  compressChatImage,
  formatDuration,
  isSupportedImageFile,
  pickSupportedAudioMime,
  readChatDocument,
  type ModerationResult,
} from '../lib/chat-media';
import { getPresenceInfo } from '../lib/presence';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type {
  ChatAttachment,
  ChatMessage,
  Conversation,
  MessageReplyRef,
  TaskItem,
  VoiceNote,
} from '../types/domain';
import { Button, Toast } from '../components/ui';

const TYPING_WINDOW_MS = 6500;
const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '🙏'] as const;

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

const BLOCK_CATEGORY_LABELS: Record<ModerationResult['category'], string> = {
  safe: '',
  nudity_or_explicit: 'Explicit or nude content detected',
  personal_sensitive_info: 'Personal or sensitive info detected',
  violence_or_harm: 'Violent or harmful content detected',
  harassment_or_hate: 'Harassment or hateful content detected',
};

function normalizeBaseAudioMime(mime: string): string {
  const base = mime.split(';')[0].trim().toLowerCase();
  if (
    base === 'audio/webm' ||
    base === 'audio/mp4' ||
    base === 'audio/ogg' ||
    base === 'audio/mpeg'
  ) {
    return base;
  }
  return 'audio/webm';
}

function VoiceMessagePlayer({
  voiceNote,
  mine,
}: {
  voiceNote: VoiceNote;
  mine: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(voiceNote.durationSec || 1);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime);
    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
    };
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
    } else {
      void audio.play().catch(() => {
        setPlaying(false);
      });
    }
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="flex items-center gap-2.5 min-w-[200px] sm:min-w-[230px]"
      onClick={(e) => e.stopPropagation()}
    >
      <audio ref={audioRef} src={voiceNote.url} preload="metadata" className="hidden" />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          mine
            ? 'bg-white/20 hover:bg-white/30 text-white dark:bg-[#1C2C26]/20 dark:hover:bg-[#064E3B]/30 dark:text-[#06281E]'
            : 'bg-[#D1FAE5] hover:bg-[#E2E8E5] text-[#064E3B] dark:bg-[#1C2C26] dark:hover:bg-[#087F5B] dark:text-[#ECFDF5]'
        }`}
      >
        {playing ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div
          className={`relative h-1.5 rounded-full overflow-hidden ${
            mine
              ? 'bg-white/30 dark:bg-[#1C2C26]/25'
              : 'bg-[#E2E8E5] dark:bg-[#087F5B]'
          }`}
        >
          <div
            className={`absolute inset-y-0 left-0 rounded-full transition-all ${
              mine
                ? 'bg-white dark:bg-[#1C2C26]'
                : 'bg-[#087F5B] dark:bg-[#10B981]'
            }`}
            style={{ width: `${progress}%` }}
          />
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            step={0.1}
            value={currentTime}
            aria-label="Seek voice message"
            onChange={(e) => {
              const val = Number(e.target.value);
              setCurrentTime(val);
              if (audioRef.current) audioRef.current.currentTime = val;
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
        <div
          className={`flex items-center justify-between text-[10px] tabular-nums ${
            mine
              ? 'text-white/85 dark:text-[#06281E]/80'
              : 'text-[#64748B] dark:text-[#A7B9B0]'
          }`}
        >
          <span>{formatDuration(playing ? currentTime : 0)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  );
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
  const { activeRole } = usePreferences();
  const isSolverMode = Boolean(firebaseUser && activeRole === 'solver');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeConvId = searchParams.get('conv') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [approvingSolver, setApprovingSolver] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState('');
  const [replyingTo, setReplyingTo] = useState<MessageReplyRef | null>(null);
  const [reactionPickerMsgId, setReactionPickerMsgId] = useState('');
  const [expandedTimeMsgId, setExpandedTimeMsgId] = useState('');
  const [presenceMap, setPresenceMap] = useState<
    Record<string, { isOnline?: boolean; lastActiveAt?: unknown }>
  >({});
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({
    message: '',
    type: 'success',
  });
  const [pendingAttachment, setPendingAttachment] = useState<ChatAttachment | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState('');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [checkingImage, setCheckingImage] = useState(false);
  const [pendingImageScanned, setPendingImageScanned] = useState(false);
  const [safetyError, setSafetyError] = useState('');
  const [lightboxImage, setLightboxImage] = useState<ChatAttachment | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [sendingVoice, setSendingVoice] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const lastScrolledConvRef = useRef<string>('');
  const lastMsgCountRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordCancelledRef = useRef(false);
  const recordDurationRef = useRef(0);
  const lastMarkedKeyRef = useRef<string>('');
  const deliveredKeysRef = useRef<Set<string>>(new Set());
  const fetchedPresenceIdsRef = useRef<Set<string>>(new Set());
  const lastTypingPingRef = useRef<number>(0);
  const typingClearTimerRef = useRef<number | null>(null);
  const typingConvRef = useRef<string>('');

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  const anyPartnerTyping = useMemo(() => {
    if (!firebaseUser?.uid) return false;
    return conversations.some((c) => {
      const otherId = c.participantIds.find((id) => id !== firebaseUser.uid);
      if (!otherId) return false;
      const tDate = toDateObj(c.typingAt?.[otherId]);
      return Boolean(tDate && nowTick - tDate.getTime() < TYPING_WINDOW_MS);
    });
  }, [conversations, firebaseUser?.uid, nowTick]);

  // Refresh relative "Active Xm ago" (every 30s) or typing expiration (every 2s while someone types)
  useEffect(() => {
    const id = window.setInterval(
      () => setNowTick(Date.now()),
      anyPartnerTyping ? 2_000 : 30_000,
    );
    return () => window.clearInterval(id);
  }, [anyPartnerTyping]);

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
        const nextList = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        const convChanged = lastScrolledConvRef.current !== activeConvId;
        const addedNew = nextList.length > lastMsgCountRef.current;
        const latest = nextList[nextList.length - 1];
        const sentByMe = Boolean(latest && latest.senderId === firebaseUser.uid);

        lastScrolledConvRef.current = activeConvId;
        lastMsgCountRef.current = nextList.length;
        setMessages(nextList);

        // Scroll ONLY the inner messages box (never the browser window)
        if (convChanged || addedNew) {
          window.requestAnimationFrame(() => {
            const el = messagesContainerRef.current;
            if (!el) return;
            const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
            if (convChanged || sentByMe || distanceFromBottom < 140) {
              el.scrollTop = el.scrollHeight;
            }
          });
        }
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

  // Live subscription to the task linked to this conversation (for Approve Solver / already picked notice)
  const activeTaskIdForListener = activeConvForEffects?.taskId || '';
  useEffect(() => {
    if (!activeTaskIdForListener || !firebaseUser?.uid) {
      setActiveTask(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'tasks', activeTaskIdForListener),
      (snap) => {
        if (snap.exists()) {
          setActiveTask({ id: snap.id, ...(snap.data() as Omit<TaskItem, 'id'>) });
        } else {
          setActiveTask(null);
        }
      },
      () => {
        setActiveTask(null);
      },
    );
    return unsub;
  }, [activeTaskIdForListener, firebaseUser?.uid]);

  const handleApproveSolver = async () => {
    if (!activeConvForEffects || !activeTask || !firebaseUser?.uid) return;
    if (activeTask.customerId !== firebaseUser.uid) return;
    if (activeTask.assignedWorkerId && activeTask.assignedWorkerId !== activeConvForEffects.workerId) {
      setToast({ message: 'A solver has already been picked for this task.', type: 'error' });
      return;
    }
    const targetWorkerName =
      activeConvForEffects.participantNames?.[activeConvForEffects.workerId] || 'Solver';
    setApprovingSolver(true);
    try {
      await approveSolverFromChat(activeTask, activeConvForEffects.workerId, targetWorkerName);
      setToast({ message: `${targetWorkerName} approved for this task.`, type: 'success' });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : 'Could not approve solver right now.',
        type: 'error',
      });
    } finally {
      setApprovingSolver(false);
    }
  };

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

  // Mark incoming conversations as Delivered when MessagesPage receives them
  useEffect(() => {
    if (!firebaseUser?.uid || conversations.length === 0) return;
    for (const conv of conversations) {
      if (!conv.lastSenderId || conv.lastSenderId === firebaseUser.uid) continue;
      const lastMsgDate = toDateObj(conv.lastMessageAt);
      const myDelivered = toDateObj(conv.lastDeliveredAt?.[firebaseUser.uid]);
      if (!lastMsgDate) continue;
      if (myDelivered && lastMsgDate.getTime() <= myDelivered.getTime()) continue;
      const key = `${conv.id}:${lastMsgDate.getTime()}`;
      if (deliveredKeysRef.current.has(key)) continue;
      deliveredKeysRef.current.add(key);
      void markConversationDelivered(conv.id, firebaseUser.uid);
    }
  }, [conversations, firebaseUser?.uid]);

  const cleanupRecordingResources = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  };

  const cancelRecording = () => {
    recordCancelledRef.current = true;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        cleanupRecordingResources();
      }
    } else {
      cleanupRecordingResources();
    }
    setIsRecording(false);
    setRecordSec(0);
    recordDurationRef.current = 0;
  };

  // Clear typing status, reply/reaction popovers, pending attachment, and active recording when switching conversations or unmounting
  useEffect(() => {
    setReplyingTo(null);
    setReactionPickerMsgId('');
    setExpandedTimeMsgId('');
    setPendingAttachment(null);
    setPendingFile(null);
    setUploadProgress(null);
    setPendingImageScanned(false);
    setSafetyError('');
    setCheckingImage(false);
    setLightboxImage(null);
    cancelRecording();
    const prevConvId = typingConvRef.current;
    if (prevConvId && prevConvId !== activeConvId && firebaseUser?.uid) {
      void setTypingStatus(prevConvId, firebaseUser.uid, false);
    }
    typingConvRef.current = activeConvId;
    lastTypingPingRef.current = 0;
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
  }, [activeConvId, firebaseUser?.uid]);

  useEffect(() => {
    const uid = firebaseUser?.uid;
    return () => {
      recordCancelledRef.current = true;
      const rec = mediaRecorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
      cleanupRecordingResources();
      if (typingClearTimerRef.current) {
        window.clearTimeout(typingClearTimerRef.current);
      }
      if (typingConvRef.current && uid) {
        void setTypingStatus(typingConvRef.current, uid, false);
      }
    };
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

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

  const activeOtherIdForMemo = useMemo(
    () =>
      activeConvForEffects && firebaseUser?.uid
        ? activeConvForEffects.participantIds.find((id) => id !== firebaseUser.uid) || ''
        : '',
    [activeConvForEffects, firebaseUser?.uid],
  );
  const activeOtherLastReadForMemo =
    activeConvForEffects && activeOtherIdForMemo
      ? toDateObj(activeConvForEffects.lastReadAt?.[activeOtherIdForMemo])
      : null;

  const lastMyMessageId = useMemo(() => {
    if (!firebaseUser?.uid) return '';
    const mineMsgs = messages.filter((m) => m.senderId === firebaseUser.uid);
    return mineMsgs.length > 0 ? mineMsgs[mineMsgs.length - 1].id : '';
  }, [messages, firebaseUser?.uid]);

  const lastSeenMyMessageId = useMemo(() => {
    if (!firebaseUser?.uid || !activeOtherLastReadForMemo) return '';
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const m = messages[i];
      if (m.senderId !== firebaseUser.uid) continue;
      const d = toDateObj(m.createdAt);
      if (d && d.getTime() <= activeOtherLastReadForMemo.getTime()) {
        return m.id;
      }
    }
    return '';
  }, [messages, firebaseUser?.uid, activeOtherLastReadForMemo]);

  if (!firebaseUser) {
    if (isGuest) {
      return (
        <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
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
  const activeOtherLastDelivered = activeConv && activeOtherId
    ? toDateObj(activeConv.lastDeliveredAt?.[activeOtherId])
    : null;
  const activeOtherTypingDate = activeConv && activeOtherId
    ? toDateObj(activeConv.typingAt?.[activeOtherId])
    : null;
  const activeOtherTyping = Boolean(
    activeOtherTypingDate && nowTick - activeOtherTypingDate.getTime() < TYPING_WINDOW_MS,
  );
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

  const stopTypingNow = () => {
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    if (activeConv && lastTypingPingRef.current > 0) {
      lastTypingPingRef.current = 0;
      void setTypingStatus(activeConv.id, firebaseUser.uid, false);
    }
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (!activeConv || activeOtherBlocked) return;
    if (!val.trim()) {
      stopTypingNow();
      return;
    }
    const now = Date.now();
    if (now - lastTypingPingRef.current > 3_000) {
      lastTypingPingRef.current = now;
      void setTypingStatus(activeConv.id, firebaseUser.uid, true);
    }
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
    }
    typingClearTimerRef.current = window.setTimeout(() => {
      stopTypingNow();
    }, 3_500);
  };

  const sendTextMessage = async (rawText: string, attachmentToSend?: ChatAttachment | null) => {
    const att = attachmentToSend ?? null;
    const text =
      rawText.trim() ||
      (att ? (att.type === 'image' ? 'Photo' : `File: ${att.name}`) : '');
    if (!activeConv || !text || activeOtherBlocked || sending || checkingImage) return;
    setSending(true);
    if (typingClearTimerRef.current) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
    lastTypingPingRef.current = 0;
    try {
      let finalAttachment: ChatAttachment | null = att;
      if (att && pendingFile) {
        setUploadProgress(1);
        const uploaded = await uploadChatFileChunks({
          convId: activeConv.id,
          uploaderId: firebaseUser.uid,
          file: pendingFile,
          type: att.type,
          mimeType: att.mimeType,
          onProgress: (pct) => setUploadProgress(pct),
        });
        finalAttachment = {
          ...att,
          fileId: uploaded.fileId,
          sizeBytes: uploaded.sizeBytes,
          sizeLabel: uploaded.sizeLabel,
          chunkCount: uploaded.chunkCount,
        };
      }
      await sendChatMessage({
        conversation: activeConv,
        senderId: firebaseUser.uid,
        senderName: profile?.displayName || firebaseUser.displayName || 'Nirvor User',
        text,
        ...(finalAttachment ? { attachment: finalAttachment } : {}),
        ...(replyingTo ? { replyTo: replyingTo } : {}),
      });
      setDraft('');
      setPendingAttachment(null);
      setPendingFile(null);
      setPendingImageScanned(false);
      setUploadProgress(null);
      setSafetyError('');
      setReplyingTo(null);
      inputRef.current?.focus();
    } catch (err) {
      setUploadProgress(null);
      setToast({ message: formatSendError(err, 'Failed to send message.'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    await sendTextMessage(draft, pendingAttachment);
  };

  const handleDownloadAttachment = async (att: ChatAttachment) => {
    if (!activeConv) return;
    if (!att.fileId) {
      const a = document.createElement('a');
      a.href = att.url;
      a.download = att.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    if (downloadingFileId) return;
    setDownloadingFileId(att.fileId);
    setDownloadProgress(5);
    try {
      const blob = await downloadChatFileBlob({
        convId: activeConv.id,
        fileId: att.fileId,
        mimeType: att.mimeType,
        chunkCount: att.chunkCount,
        onProgress: (pct) => setDownloadProgress(pct),
      });
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = att.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
    } catch (err) {
      setToast({
        message: formatSendError(err, 'Could not download file right now.'),
        type: 'error',
      });
    } finally {
      setDownloadingFileId('');
      setDownloadProgress(0);
    }
  };

  const handleFileSelected = async (file: File | null) => {
    if (!file || !activeConv || activeOtherBlocked) return;
    setSafetyError('');
    setPendingAttachment(null);
    setPendingFile(null);
    setPendingImageScanned(false);
    setUploadProgress(null);

    if (isSupportedImageFile(file)) {
      let compressed: ChatAttachment;
      try {
        compressed = await compressChatImage(file);
      } catch (err) {
        setSafetyError(err instanceof Error ? err.message : 'Could not process image.');
        return;
      }
      setCheckingImage(true);
      try {
        const verdict = await checkChatImageSafety(compressed);
        if (!verdict.allowed) {
          const catLabel = BLOCK_CATEGORY_LABELS[verdict.category] || 'Image blocked by safety check';
          const detail = verdict.reason ? ` — ${verdict.reason}` : '';
          setSafetyError(`${catLabel}${detail}. This image was not sent.`);
          setPendingAttachment(null);
          setPendingFile(null);
          return;
        }
        setPendingAttachment(compressed);
        setPendingImageScanned(verdict.scanned);
        setPendingFile(file.size > INLINE_ATTACHMENT_MAX_BYTES ? file : null);
      } catch {
        setPendingAttachment(compressed);
        setPendingImageScanned(false);
        setPendingFile(file.size > INLINE_ATTACHMENT_MAX_BYTES ? file : null);
      } finally {
        setCheckingImage(false);
      }
      return;
    }

    try {
      const { attachment, needsChunkUpload } = await readChatDocument(file);
      setPendingAttachment(attachment);
      setPendingFile(needsChunkUpload ? file : null);
    } catch (err) {
      setSafetyError(err instanceof Error ? err.message : 'Unsupported or oversized file.');
    }
  };

  const startRecording = async () => {
    if (!activeConv || activeOtherBlocked || isRecording || sending || sendingVoice || checkingImage) {
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setToast({
        message: 'Voice recording is not supported in this browser.',
        type: 'error',
      });
      return;
    }

    setSafetyError('');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setToast({
        message: 'Microphone permission denied. Please allow access to record voice messages.',
        type: 'error',
      });
      return;
    }

    const pickedMime = pickSupportedAudioMime();
    const convSnapshot = activeConv;
    const replySnapshot = replyingTo;
    const senderName = profile?.displayName || firebaseUser.displayName || 'Nirvor User';

    let recorder: MediaRecorder;
    try {
      recorder = pickedMime
        ? new MediaRecorder(stream, { mimeType: pickedMime, audioBitsPerSecond: 24_000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    mediaStreamRef.current = stream;
    mediaRecorderRef.current = recorder;
    audioChunksRef.current = [];
    recordCancelledRef.current = false;
    recordDurationRef.current = 0;
    setRecordSec(0);
    setIsRecording(true);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        audioChunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = () => {
      const wasCancelled = recordCancelledRef.current;
      const recordedSec = Math.max(1, Math.min(120, Math.round(recordDurationRef.current || 1)));
      const chunks = audioChunksRef.current;
      const rawMime = recorder.mimeType || pickedMime || 'audio/webm';
      const baseMime = normalizeBaseAudioMime(rawMime);

      cleanupRecordingResources();
      setIsRecording(false);
      setRecordSec(0);
      recordDurationRef.current = 0;

      if (wasCancelled || chunks.length === 0) return;

      void (async () => {
        setSendingVoice(true);
        try {
          const blob = new Blob(chunks, { type: baseMime });
          const dataUrl = await blobToDataUrl(blob);
          if (dataUrl.length > 680_000) {
            setToast({
              message: 'Voice message is too large to send. Please record a shorter clip.',
              type: 'error',
            });
            return;
          }
          await sendChatMessage({
            conversation: convSnapshot,
            senderId: firebaseUser.uid,
            senderName,
            text: `Voice message (${formatDuration(recordedSec)})`,
            voiceNote: {
              mimeType: baseMime,
              durationSec: recordedSec,
              url: dataUrl,
            },
            ...(replySnapshot ? { replyTo: replySnapshot } : {}),
          });
          setReplyingTo(null);
        } catch (err) {
          setToast({
            message: formatSendError(err, 'Failed to send voice message.'),
            type: 'error',
          });
        } finally {
          setSendingVoice(false);
        }
      })();
    };

    recorder.start(250);
    recordTimerRef.current = window.setInterval(() => {
      recordDurationRef.current += 1;
      setRecordSec(recordDurationRef.current);
      if (recordDurationRef.current >= MAX_VOICE_SECONDS) {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      }
    }, 1000);
  };

  const stopAndSendRecording = () => {
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state === 'inactive') return;
    recordCancelledRef.current = false;
    rec.stop();
  };

  const handleReact = (msg: ChatMessage, emoji: string) => {
    if (!activeConv) return;
    const current = msg.reactions?.[firebaseUser.uid];
    const nextEmoji = current === emoji ? null : emoji;
    setReactionPickerMsgId('');
    void toggleMessageReaction(activeConv.id, msg.id, firebaseUser.uid, nextEmoji);
  };

  const handleStartReply = (msg: ChatMessage) => {
    setReactionPickerMsgId('');
    setReplyingTo({
      id: msg.id,
      senderName: msg.senderId === firebaseUser.uid ? 'yourself' : activeOtherName,
      text: msg.text.slice(0, 140),
    });
    inputRef.current?.focus();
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
          <div className="mx-auto w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">No messages yet</h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] max-w-sm mx-auto">
              When a Solver sends a request on a task, your private chat appears here so you can talk and approve.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/explore">
              <Button size="sm">Browse Tasks</Button>
            </Link>
            {!isSolverMode && (
              <Link to="/post-task">
                <Button variant="secondary" size="sm">Post a Task</Button>
              </Link>
            )}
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
                  className="w-full h-9 pl-9 pr-8 rounded-lg bg-[#F8FAF8] dark:bg-[#1C2C26] text-sm text-[#064E3B] dark:text-[#ECFDF5] placeholder:text-[#64748B]/75 dark:placeholder:text-[#A7B9B0]/65 focus:outline-none focus:ring-2 focus:ring-[#087F5B]/25"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] cursor-pointer"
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
                  const rowTypingDate = otherId ? toDateObj(conv.typingAt?.[otherId]) : null;
                  const rowTyping = Boolean(
                    rowTypingDate && nowTick - rowTypingDate.getTime() < TYPING_WINDOW_MS,
                  );
                  const rowLastMine = conv.lastSenderId === firebaseUser.uid;
                  const rowOtherRead = otherId ? toDateObj(conv.lastReadAt?.[otherId]) : null;
                  const rowOtherDelivered = otherId
                    ? toDateObj(conv.lastDeliveredAt?.[otherId])
                    : null;
                  const rowLastMsgDate = toDateObj(conv.lastMessageAt);
                  const rowLastSeen = Boolean(
                    rowLastMine &&
                      rowOtherRead &&
                      rowLastMsgDate &&
                      rowLastMsgDate.getTime() <= rowOtherRead.getTime(),
                  );
                  const rowLastDelivered = Boolean(
                    rowLastMine &&
                      !rowLastSeen &&
                      (rowPresence.isActive ||
                        (rowOtherDelivered &&
                          rowLastMsgDate &&
                          rowLastMsgDate.getTime() <= rowOtherDelivered.getTime())),
                  );

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSearchParams({ conv: conv.id })}
                      className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D1FAE5] dark:bg-[#243831]'
                          : hasUnread
                            ? 'bg-[#F8FAF8] dark:bg-[#193026] hover:bg-[#D1FAE5] dark:hover:bg-[#203D31]'
                            : 'hover:bg-[#F8FAF8] dark:hover:bg-[#064E3B]'
                      }`}
                    >
                      <span className="relative w-10 h-10 shrink-0 inline-flex">
                        <span className="w-10 h-10 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-xs font-bold inline-flex items-center justify-center">
                          {getInitials(otherName)}
                        </span>
                        {rowPresence.label && (
                          <span
                            title={rowPresence.label}
                            aria-label={rowPresence.label}
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#064E3B] ${
                              rowPresence.isActive ? 'bg-[#34D399]' : 'bg-[#34D399]'
                            }`}
                          />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm truncate flex items-center gap-1.5 ${hasUnread ? 'font-bold text-[#064E3B] dark:text-[#ECFDF5]' : 'font-semibold text-[#064E3B] dark:text-[#ECFDF5]'}`}>
                            <span className="truncate">{otherName}</span>
                            {blocked && <Ban className="w-3 h-3 text-red-500 shrink-0" />}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[11px] ${hasUnread ? 'font-semibold text-[#087F5B] dark:text-[#34D399]' : 'text-[#64748B] dark:text-[#A7B9B0]'}`}>
                              {formatListTime(conv.lastMessageAt)}
                            </span>
                            {hasUnread && (
                              <span
                                className="w-2.5 h-2.5 rounded-full bg-[#087F5B] dark:bg-[#10B981] shrink-0"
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
                                  ? 'font-semibold text-[#34D399]'
                                  : 'text-[#64748B] dark:text-[#A7B9B0]'
                              }`}
                            >
                              {rowPresence.shortLabel}
                            </span>
                          )}
                        </div>
                        {rowTyping ? (
                          <div className="text-xs font-medium italic text-[#087F5B] dark:text-[#34D399] mt-0.5 flex items-center gap-1.5">
                            <span>Typing</span>
                            <span className="inline-flex items-center gap-0.5">
                              <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:0ms]" />
                              <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:120ms]" />
                              <span className="w-1 h-1 rounded-full bg-current animate-bounce [animation-delay:240ms]" />
                            </span>
                          </div>
                        ) : (
                          <div className={`text-xs truncate mt-0.5 flex items-center gap-1 ${hasUnread ? 'font-semibold text-[#064E3B] dark:text-[#ECFDF5]' : 'text-[#64748B] dark:text-[#A7B9B0]'}`}>
                            {rowLastMine && (
                              rowLastSeen ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399] shrink-0" aria-label="Seen" />
                              ) : rowLastDelivered ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7B9B0] shrink-0" aria-label="Delivered" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7B9B0] shrink-0" aria-label="Sent" />
                              )
                            )}
                            <span className="truncate">{conv.lastMessage || 'No messages yet'}</span>
                          </div>
                        )}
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
                      className="md:hidden p-1.5 -ml-1.5 rounded-lg text-[#064E3B] dark:text-[#ECFDF5] hover:bg-[#F8FAF8] dark:hover:bg-[#243831] cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <span className="relative w-9 h-9 shrink-0 inline-flex">
                      <span className="w-9 h-9 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-xs font-bold inline-flex items-center justify-center">
                        {getInitials(activeOtherName)}
                      </span>
                      {activeOtherPresence?.label && (
                        <span
                          title={activeOtherPresence.label}
                          aria-label={activeOtherPresence.label}
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#064E3B] ${
                            activeOtherPresence.isActive ? 'bg-[#34D399]' : 'bg-[#34D399]'
                          }`}
                        />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-sm font-bold text-[#064E3B] dark:text-[#ECFDF5] truncate">
                          {activeOtherName}
                        </h2>
                        {activeOtherTyping ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium italic text-[#087F5B] dark:text-[#34D399] shrink-0">
                            Typing…
                          </span>
                        ) : activeOtherPresence?.label ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium shrink-0 ${
                              activeOtherPresence.isActive
                                ? 'text-[#087F5B] dark:text-[#34D399]'
                                : 'text-[#64748B] dark:text-[#A7B9B0]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                activeOtherPresence.isActive ? 'bg-[#34D399]' : 'bg-[#34D399]'
                              }`}
                            />
                            {activeOtherPresence.label}
                          </span>
                        ) : null}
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
                        className={activeOtherBlocked ? '' : 'text-[#087F5B] hover:text-red-600'}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">
                          {activeOtherBlocked ? 'Unblock' : 'Block'}
                        </span>
                      </Button>
                    )}
                  </div>
                </header>

                {/* Live Task Solver Approval / Already Picked Banner */}
                {activeTask && firebaseUser && (() => {
                  const isTaskSeeker = activeTask.customerId === firebaseUser.uid;
                  const pickedWorkerId = activeTask.assignedWorkerId || '';
                  const isThisSolverPicked = Boolean(pickedWorkerId && pickedWorkerId === activeConv.workerId);
                  const isAnotherSolverPicked = Boolean(pickedWorkerId && pickedWorkerId !== activeConv.workerId);
                  const isOpenForSelection = !pickedWorkerId && ['open', 'in_review'].includes(activeTask.status);

                  if (isThisSolverPicked) {
                    return (
                      <div className="px-4 py-2.5 bg-[#D1FAE5]/45 dark:bg-[#064E3B]/45 border-b border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between gap-3 shrink-0">
                        <div className="flex items-center gap-2 text-xs text-[#064E3B] dark:text-[#ECFDF5] min-w-0">
                          <ShieldCheck className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
                          <span className="truncate">
                            <strong>{isTaskSeeker ? 'Solver approved' : 'Approved — you were picked'}</strong>
                            {' · '}
                            {isTaskSeeker
                              ? `${activeTask.assignedWorkerName || activeOtherName} is assigned to this task.`
                              : 'You are assigned to this task.'}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  if (isAnotherSolverPicked) {
                    return (
                      <div className="px-4 py-2.5 bg-[#FEF3C7]/65 dark:bg-[#451A03]/45 border-b border-[#FCD34D]/50 dark:border-[#92400E]/50 flex items-center justify-between gap-3 shrink-0">
                        <div className="flex items-center gap-2 text-xs text-[#92400E] dark:text-[#FCD34D] min-w-0">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span className="truncate">
                            <strong>A solver has already been picked</strong> for this task.
                          </span>
                        </div>
                      </div>
                    );
                  }

                  if (isOpenForSelection && isTaskSeeker) {
                    return (
                      <div className="px-4 py-2.5 bg-white dark:bg-[#1C2C26] border-b border-[#E2E8E5] dark:border-[#344A40] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                        <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0] min-w-0">
                          <Clock className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
                          <span>
                            <strong className="text-[#064E3B] dark:text-[#ECFDF5]">Pending request</strong> — not approved yet.
                          </span>
                        </div>
                        <Button
                          size="sm"
                          disabled={approvingSolver}
                          onClick={() => void handleApproveSolver()}
                        >
                          {approvingSolver ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>{approvingSolver ? 'Approving...' : 'Approve Solver'}</span>
                        </Button>
                      </div>
                    );
                  }

                  if (isOpenForSelection && !isTaskSeeker) {
                    return (
                      <div className="px-4 py-2.5 bg-[#F8FAF8] dark:bg-[#16241F] border-b border-[#E2E8E5] dark:border-[#344A40] flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0] shrink-0">
                        <Clock className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
                        <span>
                          <strong className="text-[#064E3B] dark:text-[#ECFDF5]">Pending approval</strong> — your request is sent, not approved until the seeker picks you.
                        </span>
                      </div>
                    );
                  }

                  return null;
                })()}

                {/* Messages */}
                <div
                  ref={messagesContainerRef}
                  className="flex-1 overflow-y-auto px-4 sm:px-5 py-4"
                  onClick={() => {
                    if (reactionPickerMsgId) setReactionPickerMsgId('');
                  }}
                >
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-8">
                      <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                        Say hello to <strong className="text-[#064E3B] dark:text-[#ECFDF5]">{activeOtherName}</strong> to start discussing this task.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {['Hi! Are you available?', 'Let’s discuss the details.', 'When can we start?'].map(
                          (q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                handleDraftChange(q);
                                inputRef.current?.focus();
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] text-xs font-medium text-[#064E3B] dark:text-[#ECFDF5] hover:border-[#087F5B] cursor-pointer"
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
                      const next = messages[idx + 1];
                      const curDate = toDateObj(msg.createdAt);
                      const prevDate = prev ? toDateObj(prev.createdAt) : null;
                      const nextDate = next ? toDateObj(next.createdAt) : null;
                      const showDay =
                        idx === 0 || (curDate && (!prevDate || !isSameDay(curDate, prevDate)));

                      const groupedWithPrev = Boolean(
                        !showDay &&
                          prev &&
                          prev.senderId === msg.senderId &&
                          curDate &&
                          prevDate &&
                          curDate.getTime() - prevDate.getTime() < 3 * 60_000,
                      );
                      const groupedWithNext = Boolean(
                        next &&
                          next.senderId === msg.senderId &&
                          curDate &&
                          nextDate &&
                          isSameDay(curDate, nextDate) &&
                          nextDate.getTime() - curDate.getTime() < 3 * 60_000,
                      );

                      const phone =
                        msg.sharedPhone ||
                        (msg.text.startsWith('Shared phone number: ')
                          ? msg.text.replace('Shared phone number: ', '').trim()
                          : '');

                      const reactionEntries = Object.entries(msg.reactions || {}).filter(
                        ([, val]) => Boolean(val),
                      );
                      const isSeen = Boolean(
                        mine &&
                          curDate &&
                          activeOtherLastRead &&
                          curDate.getTime() <= activeOtherLastRead.getTime(),
                      );
                      const isDelivered = Boolean(
                        mine &&
                          curDate &&
                          !isSeen &&
                          (activeOtherPresence?.isActive ||
                            (activeOtherLastDelivered &&
                              curDate.getTime() <= activeOtherLastDelivered.getTime())),
                      );
                      const showStatusLine =
                        mine && (msg.id === lastMyMessageId || expandedTimeMsgId === msg.id);
                      const showIncomingTime =
                        !mine && (!groupedWithNext || expandedTimeMsgId === msg.id);
                      const showSeenMiniAvatar =
                        mine && msg.id === lastSeenMyMessageId && msg.id !== lastMyMessageId;
                      const isPickerOpen = reactionPickerMsgId === msg.id;

                      const bubbleRadius = mine
                        ? `${groupedWithPrev ? 'rounded-tr-md' : 'rounded-tr-2xl'} ${groupedWithNext ? 'rounded-br-md' : 'rounded-br-2xl'} rounded-l-2xl`
                        : `${groupedWithPrev ? 'rounded-tl-md' : 'rounded-tl-2xl'} ${groupedWithNext ? 'rounded-bl-md' : 'rounded-bl-2xl'} rounded-r-2xl`;

                      const hasMedia = Boolean(msg.attachment || msg.voiceNote);
                      const isEmojiOnly = msg.text.trim() === '👍' && !phone && !hasMedia;

                      return (
                        <div key={msg.id} className={groupedWithPrev ? 'mt-0.5' : 'mt-2.5'}>
                          {showDay && (
                            <div className="text-center my-3">
                              <span className="text-[11px] font-medium text-[#64748B] dark:text-[#A7B9B0]">
                                {formatDayLabel(msg.createdAt)}
                              </span>
                            </div>
                          )}

                          <div
                            className={`group flex flex-col ${mine ? 'items-end' : 'items-start'} ${
                              reactionEntries.length > 0 ? 'mb-3' : ''
                            }`}
                          >
                            {/* Reply quote */}
                            {msg.replyTo && (
                              <div
                                className={`mb-1 max-w-[76%] px-3 py-1.5 rounded-xl bg-[#D1FAE5] dark:bg-[#192822] border border-[#E2E8E5] dark:border-[#344A40] text-[11px] text-[#64748B] dark:text-[#A7B9B0] ${
                                  mine ? 'mr-0' : 'ml-8'
                                }`}
                              >
                                <div className="font-semibold text-[#064E3B]/80 dark:text-[#A7B9B0]">
                                  Replied to {msg.replyTo.senderName}
                                </div>
                                <div className="truncate">{msg.replyTo.text}</div>
                              </div>
                            )}

                            <div
                              className={`flex items-end gap-1.5 max-w-full ${
                                mine ? 'flex-row-reverse' : 'flex-row'
                              }`}
                            >
                              {/* Incoming mini avatar on last message of a group */}
                              {!mine && (
                                <span className="w-6 h-6 shrink-0 inline-flex items-center justify-center">
                                  {!groupedWithNext && (
                                    <span className="w-6 h-6 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-[9px] font-bold inline-flex items-center justify-center">
                                      {getInitials(activeOtherName)}
                                    </span>
                                  )}
                                </span>
                              )}

                              {/* Message bubble wrapper */}
                              <div
                                className="relative max-w-[76%] sm:max-w-[66%] cursor-pointer"
                                onClick={() =>
                                  setExpandedTimeMsgId((prevId) =>
                                    prevId === msg.id ? '' : msg.id,
                                  )
                                }
                              >
                                {phone ? (
                                  <div
                                    className={`px-3.5 py-2.5 flex items-center gap-3 border ${bubbleRadius} ${
                                      mine
                                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#34D399]'
                                        : 'bg-white text-[#064E3B] border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                    }`}
                                  >
                                    <Phone className="w-4 h-4 shrink-0" />
                                    <a
                                      href={`tel:${phone}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-sm font-semibold hover:underline"
                                    >
                                      {phone}
                                    </a>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleCopyPhone(msg.id, phone);
                                      }}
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
                                ) : msg.attachment?.type === 'image' ? (
                                  <div
                                    className={`overflow-hidden border ${bubbleRadius} ${
                                      mine
                                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#34D399]'
                                        : 'bg-white text-[#064E3B] border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setLightboxImage(msg.attachment!);
                                      }}
                                      aria-label={`View image ${msg.attachment.name}`}
                                      className="block w-full cursor-pointer"
                                    >
                                      <img
                                        src={msg.attachment.url}
                                        alt={msg.attachment.name}
                                        className="block max-w-[260px] sm:max-w-[300px] max-h-[280px] w-full object-cover"
                                      />
                                    </button>
                                    {msg.text && msg.text !== 'Photo' && (
                                      <div className="px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words">
                                        {msg.text}
                                      </div>
                                    )}
                                  </div>
                                ) : msg.attachment?.type === 'file' ? (
                                  <div
                                    className={`px-3.5 py-2.5 space-y-2 border ${bubbleRadius} ${
                                      mine
                                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#34D399]'
                                        : 'bg-white text-[#064E3B] border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <span
                                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                          mine
                                            ? 'bg-white/20 dark:bg-[#1C2C26]/15'
                                            : 'bg-[#D1FAE5] text-[#064E3B] dark:bg-[#1C2C26] dark:text-[#34D399]'
                                        }`}
                                      >
                                        <FileText className="w-4 h-4" />
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium truncate max-w-[180px] sm:max-w-[220px]">
                                          {msg.attachment.name}
                                        </div>
                                        <div
                                          className={`text-[11px] ${
                                            mine
                                              ? 'text-white/80 dark:text-[#06281E]/75'
                                              : 'text-[#64748B] dark:text-[#A7B9B0]'
                                          }`}
                                        >
                                          {msg.attachment.sizeLabel}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={Boolean(downloadingFileId)}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          void handleDownloadAttachment(msg.attachment!);
                                        }}
                                        aria-label={`Download ${msg.attachment.name}`}
                                        className={`inline-flex items-center gap-1 p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${
                                          mine
                                            ? 'hover:bg-white/20 dark:hover:bg-[#064E3B]/15'
                                            : 'hover:bg-[#F8FAF8] dark:hover:bg-[#243831]'
                                        }`}
                                      >
                                        {downloadingFileId && downloadingFileId === msg.attachment.fileId ? (
                                          <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span className="text-[10px] font-semibold tabular-nums">
                                              {downloadProgress}%
                                            </span>
                                          </>
                                        ) : (
                                          <Download className="w-4 h-4" />
                                        )}
                                      </button>
                                    </div>
                                    {msg.text && msg.text !== `File: ${msg.attachment.name}` && (
                                      <div className="text-sm leading-relaxed whitespace-pre-wrap break-words pt-1 border-t border-current/15">
                                        {msg.text}
                                      </div>
                                    )}
                                  </div>
                                ) : msg.voiceNote ? (
                                  <div
                                    className={`px-3 py-2.5 border ${bubbleRadius} ${
                                      mine
                                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#34D399]'
                                        : 'bg-white text-[#064E3B] border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                    }`}
                                  >
                                    <VoiceMessagePlayer voiceNote={msg.voiceNote} mine={mine} />
                                  </div>
                                ) : isEmojiOnly ? (
                                  <div className="text-3xl leading-none py-1 px-1 select-none">
                                    {msg.text}
                                  </div>
                                ) : (
                                  <div
                                    className={`px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words ${bubbleRadius} ${
                                      mine
                                        ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                                        : 'bg-white text-[#064E3B] border border-[#E2E8E5] dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40]'
                                    }`}
                                  >
                                    {msg.text}
                                  </div>
                                )}

                                {/* Reactions pill */}
                                {reactionEntries.length > 0 && (
                                  <div
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const myReact = msg.reactions?.[firebaseUser.uid];
                                      if (myReact) handleReact(msg, myReact);
                                    }}
                                    title="Click to remove your reaction"
                                    className={`absolute -bottom-3 ${
                                      mine ? 'left-2' : 'right-2'
                                    } inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] shadow-xs text-[11px] leading-none`}
                                  >
                                    {Array.from(new Set(reactionEntries.map(([, e]) => e))).map(
                                      (em) => (
                                        <span key={em}>{em}</span>
                                      ),
                                    )}
                                    {reactionEntries.length > 1 && (
                                      <span className="text-[10px] font-semibold text-[#64748B] dark:text-[#A7B9B0] pl-0.5">
                                        {reactionEntries.length}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Floating quick reaction picker */}
                                {isPickerOpen && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className={`absolute -top-10 z-20 ${
                                      mine ? 'right-0' : 'left-0'
                                    } inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] shadow-lg`}
                                  >
                                    {QUICK_REACTIONS.map((emoji) => {
                                      const picked = msg.reactions?.[firebaseUser.uid] === emoji;
                                      return (
                                        <button
                                          key={emoji}
                                          type="button"
                                          onClick={() => handleReact(msg, emoji)}
                                          className={`w-7 h-7 rounded-full flex items-center justify-center text-base hover:scale-125 transition-transform cursor-pointer ${
                                            picked ? 'bg-[#D1FAE5] dark:bg-[#1C2C26]' : ''
                                          }`}
                                          aria-label={`React with ${emoji}`}
                                        >
                                          {emoji}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Hover / focus message actions (React & Reply) */}
                              <div
                                className={`flex items-center gap-0.5 self-center transition-opacity ${
                                  isPickerOpen
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReactionPickerMsgId((id) => (id === msg.id ? '' : msg.id));
                                  }}
                                  aria-label="React to message"
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#087F5B] hover:text-[#087F5B] hover:bg-[#E2E8E5]/60 dark:text-[#A7B9B0] dark:hover:bg-[#243831] cursor-pointer"
                                >
                                  <SmilePlus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartReply(msg);
                                  }}
                                  aria-label="Reply to message"
                                  className="w-6 h-6 rounded-full flex items-center justify-center text-[#087F5B] hover:text-[#087F5B] hover:bg-[#E2E8E5]/60 dark:text-[#A7B9B0] dark:hover:bg-[#243831] cursor-pointer"
                                >
                                  <Reply className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Status & timestamp line */}
                            {showStatusLine && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#64748B] dark:text-[#A7B9B0] mt-1 px-1">
                                <span>{formatTime(msg.createdAt) || 'Sending'}</span>
                                {!curDate ? (
                                  <Clock className="w-3 h-3" />
                                ) : isSeen ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#087F5B] dark:text-[#34D399]">
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    <span>Seen</span>
                                    {msg.id === lastSeenMyMessageId && (
                                      <span
                                        title={`Seen by ${activeOtherName}`}
                                        className="w-3.5 h-3.5 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-[7px] font-bold inline-flex items-center justify-center"
                                      >
                                        {getInitials(activeOtherName).slice(0, 1)}
                                      </span>
                                    )}
                                  </span>
                                ) : isDelivered ? (
                                  <span className="inline-flex items-center gap-0.5 font-medium">
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    <span>Delivered</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Check className="w-3 h-3" />
                                    <span>Sent</span>
                                  </span>
                                )}
                              </span>
                            )}
                            {showSeenMiniAvatar && (
                              <span
                                title={`Seen by ${activeOtherName}`}
                                className="mt-1 mr-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#087F5B] dark:text-[#34D399]"
                              >
                                <span>Seen</span>
                                <span className="w-3.5 h-3.5 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-[7px] font-bold inline-flex items-center justify-center">
                                  {getInitials(activeOtherName).slice(0, 1)}
                                </span>
                              </span>
                            )}
                            {showIncomingTime && (
                              <span className="text-[10px] text-[#64748B] dark:text-[#A7B9B0] mt-1 ml-8 px-1">
                                {formatTime(msg.createdAt)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Live typing indicator bubble */}
                  {activeOtherTyping && (
                    <div className="mt-2.5 flex items-end gap-1.5">
                      <span className="w-6 h-6 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#ECFDF5] text-[9px] font-bold inline-flex items-center justify-center shrink-0">
                        {getInitials(activeOtherName)}
                      </span>
                      <div
                        className="px-3.5 py-2.5 rounded-2xl rounded-tl-md bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] inline-flex items-center gap-1"
                        aria-label={`${activeOtherName} is typing`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#087F5B] dark:bg-[#10B981] animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#087F5B] dark:bg-[#10B981] animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#087F5B] dark:bg-[#10B981] animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  )}
                  <div ref={endRef} />
                </div>

                {/* Input Bar */}
                {activeOtherBlocked ? (
                  <div className="p-3.5 bg-red-50 dark:bg-[#2E1A1A] border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between gap-3 text-xs text-red-700 dark:text-red-300 shrink-0">
                    <span>You blocked {activeOtherName}.</span>
                    <Button variant="secondary" size="sm" onClick={() => void handleToggleBlock()}>
                      Unblock
                    </Button>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-[#1C2C26] border-t border-[#E2E8E5] dark:border-[#344A40] shrink-0">
                    {safetyError && (
                      <div
                        role="alert"
                        className="px-4 py-2.5 border-b border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/35 flex items-start justify-between gap-3 text-xs text-red-700 dark:text-red-300"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span className="leading-snug">{safetyError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSafetyError('')}
                          aria-label="Dismiss safety warning"
                          className="p-0.5 rounded hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {checkingImage && (
                      <div className="px-4 py-2 border-b border-[#E2E8E5]/70 dark:border-[#344A40]/70 bg-[#F8FAF8] dark:bg-[#1C2C26] flex items-center gap-2 text-xs font-medium text-[#087F5B] dark:text-[#34D399]">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Checking image safety…</span>
                      </div>
                    )}

                    {pendingAttachment && !checkingImage && (
                      <div className="px-4 py-2 border-b border-[#E2E8E5]/70 dark:border-[#344A40]/70 bg-[#F8FAF8] dark:bg-[#1C2C26] space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {pendingAttachment.type === 'image' ? (
                              <img
                                src={pendingAttachment.url}
                                alt={pendingAttachment.name}
                                className="w-10 h-10 rounded-lg object-cover border border-[#E2E8E5] dark:border-[#344A40] shrink-0"
                              />
                            ) : (
                              <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#064E3B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0 text-xs">
                              <div className="font-semibold text-[#064E3B] dark:text-[#ECFDF5] truncate max-w-[200px] sm:max-w-[320px]">
                                {pendingAttachment.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[#64748B] dark:text-[#A7B9B0]">
                                <span>{pendingAttachment.sizeLabel}</span>
                                {pendingFile && (
                                  <span className="font-medium text-[#087F5B] dark:text-[#34D399]">
                                    Full quality (up to 10 MB)
                                  </span>
                                )}
                                {pendingAttachment.type === 'image' && pendingImageScanned && (
                                  <span className="inline-flex items-center gap-1 font-medium text-[#087F5B] dark:text-[#34D399]">
                                    <ShieldCheck className="w-3 h-3" />
                                    Verified safe
                                  </span>
                                )}
                                {pendingAttachment.type === 'image' && !pendingImageScanned && (
                                  <span className="font-medium text-[#087F5B] dark:text-[#34D399]">
                                    Ready to send
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => {
                              setPendingAttachment(null);
                              setPendingFile(null);
                              setUploadProgress(null);
                            }}
                            aria-label="Remove attachment"
                            className="p-1 rounded-full text-[#087F5B] hover:text-[#064E3B] hover:bg-[#E2E8E5]/60 dark:hover:bg-[#243831] cursor-pointer shrink-0 disabled:opacity-50"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        {uploadProgress !== null && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-medium text-[#087F5B] dark:text-[#34D399]">
                              <span>Uploading file…</span>
                              <span className="tabular-nums">{uploadProgress}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#D1FAE5] dark:bg-[#243831] overflow-hidden">
                              <div
                                className="h-full bg-[#087F5B] dark:bg-[#34D399] transition-all duration-150"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {replyingTo && (
                      <div className="px-4 py-2 border-b border-[#E2E8E5]/70 dark:border-[#344A40]/70 bg-[#F8FAF8] dark:bg-[#1C2C26] flex items-center justify-between gap-3">
                        <div className="min-w-0 text-xs">
                          <div className="font-semibold text-[#064E3B] dark:text-[#34D399]">
                            Replying to {replyingTo.senderName}
                          </div>
                          <div className="text-[#64748B] dark:text-[#A7B9B0] truncate">
                            {replyingTo.text}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReplyingTo(null)}
                          aria-label="Cancel reply"
                          className="p-1 rounded-full text-[#087F5B] hover:text-[#064E3B] hover:bg-[#E2E8E5]/60 dark:hover:bg-[#243831] cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {isRecording ? (
                      <div className="p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0 px-3 h-10 flex-1 rounded-full bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                          <span className="text-sm font-medium text-red-700 dark:text-red-300 tabular-nums">
                            {formatDuration(recordSec)} / {formatDuration(MAX_VOICE_SECONDS)}
                          </span>
                          <span className="text-xs text-red-600/80 dark:text-red-300/80 truncate hidden sm:inline">
                            Recording voice message…
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={cancelRecording}
                          aria-label="Cancel recording"
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[#087F5B] hover:text-red-600 hover:bg-red-50 dark:text-[#A7B9B0] dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <Button
                          type="button"
                          onClick={stopAndSendRecording}
                          className="h-10 px-4 rounded-full shrink-0"
                        >
                          <Send className="w-4 h-4" />
                          <span className="hidden sm:inline">Send</span>
                        </Button>
                      </div>
                    ) : (
                      <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
                          onChange={(e) => {
                            const selected = e.target.files?.[0] || null;
                            e.target.value = '';
                            void handleFileSelected(selected);
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={sending || sendingVoice || checkingImage}
                          aria-label="Attach image, PDF, or document (max 10 MB)"
                          title="Attach image, PDF, or document (max 10 MB)"
                          className="w-10 h-10 rounded-full flex items-center justify-center text-[#087F5B] hover:text-[#087F5B] hover:bg-[#D1FAE5]/60 dark:text-[#A7B9B0] dark:hover:text-[#34D399] dark:hover:bg-[#243831] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Paperclip className="w-5 h-5" />
                        </button>
                        <input
                          ref={inputRef}
                          type="text"
                          value={draft}
                          onChange={(e) => handleDraftChange(e.target.value)}
                          onBlur={stopTypingNow}
                          placeholder={pendingAttachment ? 'Add a caption…' : 'Aa'}
                          maxLength={2000}
                          className="flex-1 min-w-0 h-10 px-4 rounded-full border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#1C2C26] text-sm text-[#064E3B] dark:text-[#ECFDF5] placeholder:text-[#64748B]/75 dark:placeholder:text-[#A7B9B0]/65 focus:outline-none focus:border-[#087F5B] dark:focus:border-[#34D399]"
                        />
                        {draft.trim() || pendingAttachment ? (
                          <Button
                            type="submit"
                            disabled={sending || sendingVoice || checkingImage}
                            className="h-10 px-4 rounded-full shrink-0"
                          >
                            <Send className="w-4 h-4" />
                            <span className="hidden sm:inline">Send</span>
                          </Button>
                        ) : (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void startRecording()}
                              disabled={sending || sendingVoice || checkingImage}
                              aria-label="Record voice message"
                              title="Record voice message"
                              className="w-10 h-10 rounded-full flex items-center justify-center text-[#087F5B] dark:text-[#34D399] hover:bg-[#D1FAE5]/60 dark:hover:bg-[#243831] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {sendingVoice ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                              ) : (
                                <Mic className="w-5 h-5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void sendTextMessage('👍')}
                              disabled={sending || sendingVoice || checkingImage}
                              aria-label="Send thumbs up"
                              className="w-10 h-10 rounded-full flex items-center justify-center text-[#087F5B] dark:text-[#34D399] hover:bg-[#D1FAE5]/60 dark:hover:bg-[#243831] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <ThumbsUp className="w-5 h-5" />
                            </button>
                          </div>
                        )}
                      </form>
                    )}
                  </div>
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

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.name}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl flex items-center justify-between gap-3 mb-3 text-white">
            <span className="text-sm font-medium truncate">{lightboxImage.name}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={Boolean(downloadingFileId)}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDownloadAttachment(lightboxImage);
                }}
                aria-label={`Download ${lightboxImage.name}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                {downloadingFileId && downloadingFileId === lightboxImage.fileId ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span className="tabular-nums">{downloadProgress}%</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download{lightboxImage.fileId ? ` (${lightboxImage.sizeLabel})` : ''}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview"
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.name}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl"
          />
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
