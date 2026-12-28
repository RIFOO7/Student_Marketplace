import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Flag,
  MessageSquare,
  Navigation,
  Send,
  Star,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  formatBDT,
  formatShortDate,
} from '../lib/constants';
import { getDemoTaskById, isDemoTaskId } from '../lib/demo-tasks';
import { compressTaskImageFile } from '../lib/profile-media';
import {
  acceptApplicant,
  applyToTaskWithFee,
  approveTaskCompletion,
  adminDeleteTask,
  cancelOpenTaskWithRefunds,
  deleteTaskComment,
  deleteUnengagedTask,
  ensureConversation,
  fetchApplicationsForTask,
  fetchPublicProfiles,
  fetchReviewsForUser,
  fetchSavedTaskIds,
  fetchTaskById,
  fetchTaskComments,
  fetchWorkerApplications,
  openDispute,
  postTaskComment,
  submitReport,
  submitReview,
  submitTaskWork,
  toggleSavedTask,
  updateTaskDetails,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { ApplicationItem, ReviewItem, TaskComment, TaskItem, UserProfile } from '../types/domain';
import {
  Avatar,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  RatingInline,
  Select,
  StatusText,
  Textarea,
  Toast,
  VerifiedLabel,
} from '../components/ui';

export function TaskDetailPage() {
  const { taskId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { firebaseUser, profile, settings, isAdmin, authReady, signInGoogle } = useAuth();
  const { setActiveRole, t } = usePreferences();
  const isDemoTask = isDemoTaskId(taskId);

  const applySectionRef = useRef<HTMLDivElement | null>(null);
  const applicationsSectionRef = useRef<HTMLDivElement | null>(null);

  const [task, setTask] = useState<TaskItem | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [solverProfiles, setSolverProfiles] = useState<Record<string, UserProfile>>({});
  const [myApplication, setMyApplication] = useState<ApplicationItem | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  // Requester comparison controls
  const [appSort, setAppSort] = useState<'rating' | 'completed' | 'newest'>('rating');
  const [minRating, setMinRating] = useState<'all' | '4' | '4.5'>('all');
  const [previewApp, setPreviewApp] = useState<ApplicationItem | null>(null);
  const [previewReviews, setPreviewReviews] = useState<ReviewItem[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Modals & forms
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyMsg, setApplyMsg] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submissionNote, setSubmissionNote] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionImage, setSubmissionImage] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious or misleading task');
  const [reportDetails, setReportDetails] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeEvidence, setDisputeEvidence] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    if (!taskId || !authReady) return;
    if (isDemoTask) {
      setTask(getDemoTaskById(taskId));
      setComments([]);
      setApplications([]);
      setMyApplication(null);
      setSaved(false);
      setLoading(false);
      return;
    }
    if (!firebaseUser?.uid) {
      // Real tasks are never loaded before login
      setTask(null);
      setComments([]);
      setApplications([]);
      setMyApplication(null);
      setSaved(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const tData = await fetchTaskById(taskId);
      setTask(tData);
      if (tData) {
        setEditTitle(tData.title);
        setEditDesc(tData.description);
        const [cmts, savedIds] = await Promise.all([
          fetchTaskComments(taskId),
          fetchSavedTaskIds(firebaseUser.uid),
        ]);
        setComments(cmts);
        setSaved(savedIds.includes(taskId));

        if (tData.customerId === firebaseUser.uid) {
          const apps = await fetchApplicationsForTask(taskId, firebaseUser.uid);
          setApplications(apps);
          const profMap = await fetchPublicProfiles(apps.map((a) => a.workerId));
          setSolverProfiles(profMap);
        } else {
          const mine = await fetchWorkerApplications(firebaseUser.uid);
          setMyApplication(mine.find((a) => a.taskId === taskId) || null);
        }
      }
    } catch {
      setToast({ message: 'Failed to load task details.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [taskId, authReady, isDemoTask, firebaseUser?.uid]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (loading || !task) return;
    if (location.hash === '#applications' && applicationsSectionRef.current) {
      applicationsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (searchParams.get('apply') === '1' && applySectionRef.current) {
      applySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [loading, task, location.hash, searchParams]);

  const sortedApplications = useMemo(() => {
    const threshold = minRating === 'all' ? 0 : Number(minRating);
    const enriched = applications.map((app) => {
      const live = solverProfiles[app.workerId];
      return {
        app,
        live,
        rating: live?.ratingAvg ?? app.workerRating ?? 0,
        ratingCount: live?.ratingCount ?? 0,
        completed: live?.completedTasksCount ?? app.workerCompletedTasks ?? 0,
        createdSec: (app.createdAt as { seconds?: number } | null)?.seconds ?? 0,
      };
    });
    const filtered = threshold > 0 ? enriched.filter((e) => e.rating >= threshold) : enriched;
    return filtered.sort((a, b) => {
      if (appSort === 'rating') {
        if (b.rating !== a.rating) return b.rating - a.rating;
        if (b.ratingCount !== a.ratingCount) return b.ratingCount - a.ratingCount;
        return b.completed - a.completed;
      }
      if (appSort === 'completed') {
        if (b.completed !== a.completed) return b.completed - a.completed;
        return b.rating - a.rating;
      }
      return b.createdSec - a.createdSec;
    });
  }, [applications, solverProfiles, appSort, minRating]);

  const handleOpenPreview = async (app: ApplicationItem) => {
    setPreviewApp(app);
    setPreviewReviews([]);
    setPreviewLoading(true);
    try {
      const revs = await fetchReviewsForUser(app.workerId);
      setPreviewReviews(revs);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSolverLogin = async () => {
    setActiveRole('solver');
    try {
      await signInGoogle();
    } catch (err) {
      const code = (err as { code?: string } | null)?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setToast({
          message: `Sign-in blocked for "${host}". Add it to Firebase Authentication Authorized domains.`,
          type: 'error',
        });
        return;
      }
      setToast({
        message: err instanceof Error ? err.message : 'Google Sign-In failed.',
        type: 'error',
      });
    }
  };

  if (loading || !authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 rounded-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser && !isDemoTask) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="Sign in to view real tasks"
          description="Real posted tasks are private to logged-in members. Sign in or create a free account to see full details, or explore the demo preview."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button onClick={() => navigate('/signup')}>Create free account</Button>
              <Button variant="secondary" onClick={() => navigate('/login')}>Log in</Button>
              <Button variant="ghost" onClick={() => navigate('/explore')}>View demo tasks</Button>
            </div>
          }
        />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <EmptyState
          icon={<AlertTriangle className="w-5 h-5" />}
          title="Task not found"
          description="This task may have been removed or the link is incorrect."
          action={<Button onClick={() => navigate('/explore')}>Back to Explore</Button>}
        />
      </div>
    );
  }

  const isCustomer = Boolean(firebaseUser?.uid === task.customerId);
  const isAssignedWorker = Boolean(firebaseUser?.uid === task.assignedWorkerId);
  const canEdit = isCustomer && ['draft', 'open', 'in_review'].includes(task.status);
  const canDelete =
    isCustomer &&
    ['draft', 'open', 'cancelled'].includes(task.status) &&
    task.applicantCount === 0 &&
    applications.length === 0 &&
    !task.assignedWorkerId;
  const canDeleteAny = !isDemoTask && (canDelete || isAdmin);
  const canApply = !isDemoTask && !isCustomer && !myApplication && ['open', 'in_review'].includes(task.status);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (applyMsg.trim().length < 5) {
      setToast({ message: 'Please write a short pitch (at least 5 characters).', type: 'error' });
      return;
    }
    setBusy(true);
    try {
      const convId = await applyToTaskWithFee({ task, profile, message: applyMsg });
      setApplyOpen(false);
      setApplyMsg('');
      setToast({ message: 'Request sent! Pending seeker approval. Opening chat…', type: 'success' });
      await loadAll();
      navigate(`/messages?conv=${convId}`);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Application failed.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async (app: ApplicationItem) => {
    setBusy(true);
    try {
      const convId = await acceptApplicant(task, app, applications);
      setToast({ message: `Assigned to ${app.workerName}. Chat opened.`, type: 'success' });
      await loadAll();
      navigate(`/messages?conv=${convId}`);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Failed to assign worker.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOpenTask = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    try {
      await cancelOpenTaskWithRefunds(task, firebaseUser.uid);
      setToast({
        message: 'Service request cancelled.',
        type: 'success',
      });
      await loadAll();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Cancellation failed.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    try {
      if (isAdmin && !canDelete) {
        await adminDeleteTask(task.id, firebaseUser.uid, firebaseUser.email || '', task.title);
        setDeleteOpen(false);
        navigate('/explore', { replace: true });
        return;
      }
      if (isAdmin && !isCustomer) {
        await adminDeleteTask(task.id, firebaseUser.uid, firebaseUser.email || '', task.title);
        setDeleteOpen(false);
        navigate('/explore', { replace: true });
        return;
      }
      await deleteUnengagedTask(task, firebaseUser.uid);
      setDeleteOpen(false);
      navigate('/my-tasks', {
        replace: true,
        state: {
          toast: 'Request deleted.',
        },
      });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Could not delete post.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep original message
        }
      }
      setToast({ message: msg, type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setBusy(true);
    try {
      await deleteTaskComment(task.id, commentId);
      setComments((prev) => prev.filter((item) => item.id !== commentId));
      setToast({ message: 'Comment deleted.', type: 'success' });
    } catch {
      setToast({ message: 'Could not delete comment.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleUploadProofImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingProof(true);
    try {
      const { dataUrl } = await compressTaskImageFile(file);
      setSubmissionImage(dataUrl);
      setToast({ message: 'Proof photo ready to submit.', type: 'success' });
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Could not load image.', type: 'error' });
    } finally {
      setUploadingProof(false);
    }
  };

  const handleSubmitProof = async (e: FormEvent) => {
    e.preventDefault();
    if (!submissionNote.trim()) return;
    setBusy(true);
    try {
      await submitTaskWork(task, submissionNote, submissionUrl, submissionImage || undefined);
      setToast({ message: 'Completion proof submitted for customer review.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Submission failed.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    try {
      await approveTaskCompletion(task, { ...settings, completionRewardPercent: 0 }, firebaseUser.uid);
      setToast({
        message: 'Service marked complete! Please leave a rating and review.',
        type: 'success',
      });
      await loadAll();
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Approval failed.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !commentText.trim()) return;
    setBusy(true);
    try {
      await postTaskComment({
        taskId: task.id,
        authorId: firebaseUser.uid,
        authorName: profile.displayName,
        authorAvatar: profile.photoURL || '',
        content: commentText,
      });
      setCommentText('');
      await loadAll();
    } catch {
      setToast({ message: 'Failed to post comment.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenChat = async (targetWorkerId?: string, targetWorkerName?: string) => {
    if (!firebaseUser || !profile) return;
    const workerId = isCustomer ? (targetWorkerId || task.assignedWorkerId) : firebaseUser.uid;
    const workerName = isCustomer ? (targetWorkerName || task.assignedWorkerName) : profile.displayName;
    if (!workerId) return;
    try {
      const convId = await ensureConversation({
        taskId: task.id,
        taskTitle: task.title,
        customerId: task.customerId,
        customerName: task.customerName,
        workerId,
        workerName: workerName || 'Solver',
      });
      navigate(`/messages?conv=${convId}`);
    } catch {
      setToast({ message: 'Could not open conversation.', type: 'error' });
    }
  };

  const handleReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    const targetId = isCustomer ? task.assignedWorkerId : task.customerId;
    if (!targetId) return;
    setBusy(true);
    try {
      await submitReview({
        taskId: task.id,
        taskTitle: task.title,
        reviewerId: firebaseUser.uid,
        reviewerName: profile.displayName,
        revieweeId: targetId,
        role: isCustomer ? 'worker' : 'customer',
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewOpen(false);
      setToast({ message: 'Review submitted. Thank you!', type: 'success' });
    } catch {
      setToast({ message: 'Failed to submit review.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setBusy(true);
    try {
      await submitReport({
        reporterId: firebaseUser.uid,
        reporterName: profile.displayName,
        targetType: 'task',
        targetId: task.id,
        targetLabel: task.title,
        reason: reportReason,
        details: reportDetails,
      });
      setReportOpen(false);
      setReportDetails('');
      setToast({ message: 'Report submitted to moderators.', type: 'success' });
    } catch {
      setToast({ message: 'Failed to submit report.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleDispute = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || disputeReason.trim().length < 5) return;
    setBusy(true);
    try {
      await openDispute({
        task,
        openedBy: firebaseUser.uid,
        openedByName: profile.displayName,
        reason: disputeReason,
        evidenceNote: disputeEvidence,
      });
      setDisputeOpen(false);
      setToast({ message: 'Dispute opened. An administrator will review evidence.', type: 'success' });
      await loadAll();
    } catch {
      setToast({ message: 'Failed to open dispute.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateTaskDetails(task.id, { title: editTitle.trim(), description: editDesc.trim() });
      setEditOpen(false);
      setToast({ message: 'Task updated.', type: 'success' });
      await loadAll();
    } catch {
      setToast({ message: 'Failed to update task.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSave = async () => {
    if (!firebaseUser) return;
    const next = await toggleSavedTask(firebaseUser.uid, task.id, saved);
    setSaved(next);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </Link>

      {isDemoTask && (
        <div className="rounded-xl border border-[#087F5B]/30 dark:border-[#34D399]/30 bg-[#D1FAE5]/35 dark:bg-[#1C2C26]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <span className="text-[#064E3B] dark:text-[#ECFDF5]">
            This is a sample demo task only. Sign in to view real posted tasks and apply.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
              {t.signIn}
            </Button>
            <Button size="sm" onClick={() => navigate('/signup')}>
              Create free account
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                <span>{task.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>{task.department}</span>
                <span aria-hidden="true">·</span>
                <span>{isDemoTask ? 'Demo preview' : `Posted ${formatShortDate(task.createdAt)}`}</span>
                <span aria-hidden="true">·</span>
                <StatusText status={task.status} />
              </div>
              <div className="flex items-center gap-2">
                {firebaseUser && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleToggleSave()}
                      className="p-1.5 rounded-md text-[#087F5B] hover:text-[#64748B] dark:text-[#A7B9B0] cursor-pointer"
                      aria-label="Save task"
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-[#087F5B] text-[#087F5B]' : ''}`} />
                    </button>
                    {!isCustomer && (
                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        className="p-1.5 rounded-md text-[#087F5B] hover:text-[#DC2626] dark:text-[#A7B9B0] cursor-pointer"
                        aria-label="Report task"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    )}
                    {isAdmin && !isCustomer && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={busy}
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete post</span>
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5] leading-snug">
              {task.title}
            </h1>

            <p className="text-sm md:text-[15px] text-[#064E3B]/90 dark:text-[#A7B9B0]/90 leading-relaxed whitespace-pre-line">
              {task.description}
            </p>

            {task.attachments && task.attachments.length > 0 && (
              <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-3">
                <h3 className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">Attachments</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {task.attachments.map((att, idx) => {
                    const isInlineDataImg =
                      att.type === 'image' && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(att.url);
                    const isSafeExternal = /^https?:\/\//i.test(att.url);
                    if (isInlineDataImg || (att.type === 'image' && isSafeExternal)) {
                      return (
                        <figure key={idx} className="rounded-lg border border-[#E2E8E5] dark:border-[#344A40] overflow-hidden bg-[#F8FAF8] dark:bg-[#1C2C26]">
                          <img src={att.url} alt={att.name} className="w-full max-h-56 object-contain bg-white dark:bg-[#111C19]" />
                          <figcaption className="px-3 py-1.5 text-xs text-[#64748B] dark:text-[#A7B9B0] truncate">{att.name}</figcaption>
                        </figure>
                      );
                    }
                    return (
                      <a
                        key={idx}
                        href={isSafeExternal ? att.url : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-[#087F5B] dark:text-[#34D399] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="truncate">{att.name}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Submission proof display */}
            {task.submissionNote && (
              <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-2.5">
                <h3 className="text-sm font-semibold text-[#087F5B] dark:text-[#34D399]">
                  Submitted completion proof
                </h3>
                <p className="text-sm text-[#064E3B] dark:text-[#ECFDF5] whitespace-pre-line">
                  {task.submissionNote}
                </p>
                {task.submissionImage &&
                  (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(task.submissionImage) ||
                    /^https:\/\//i.test(task.submissionImage)) && (
                    <img
                      src={task.submissionImage}
                      alt="Submitted proof"
                      className="max-h-72 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] object-contain bg-white dark:bg-[#111C19]"
                    />
                  )}
                {task.submissionUrl && /^https?:\/\//i.test(task.submissionUrl) && (
                  <a
                    href={task.submissionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-[#087F5B] dark:text-[#34D399] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open submitted deliverable</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Assigned Worker Proof Submission */}
          {isAssignedWorker && ['assigned', 'in_progress', 'submitted'].includes(task.status) && (
            <form
              onSubmit={handleSubmitProof}
              className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-lg font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Submit proof of completion
              </h2>
              <Field label="Completion summary">
                <Textarea
                  rows={3}
                  value={submissionNote}
                  onChange={(e) => setSubmissionNote(e.target.value)}
                  placeholder="Describe what you delivered and how the customer can verify it..."
                  required
                />
              </Field>
              <Field label="Proof screenshot / photo (optional)" hint="JPG, PNG, or WebP. Automatically resized.">
                <div className="space-y-2">
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleUploadProofImage(e)}
                    className="hidden"
                    aria-label="Upload proof photo"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={uploadingProof}
                      onClick={() => proofInputRef.current?.click()}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingProof ? 'Compressing...' : submissionImage ? 'Replace proof photo' : 'Upload proof photo'}</span>
                    </Button>
                    {submissionImage && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setSubmissionImage('')}>
                        Remove
                      </Button>
                    )}
                  </div>
                  {submissionImage && (
                    <img
                      src={submissionImage}
                      alt="Proof preview"
                      className="max-h-48 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] object-contain"
                    />
                  )}
                </div>
              </Field>
              <Field label="Deliverable URL (optional)">
                <Input
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button type="button" variant="secondary" size="sm" onClick={() => setDisputeOpen(true)}>
                  Report unfair refusal / dispute
                </Button>
                <Button type="submit" disabled={busy || uploadingProof}>
                  {busy ? 'Submitting...' : task.status === 'submitted' ? 'Update Proof' : 'Submit Proof'}
                </Button>
              </div>
            </form>
          )}

          {/* Inline Solver Apply Card (prominent place for solvers to apply) */}
          {!isCustomer && ['open', 'in_review'].includes(task.status) && !myApplication && (
            <div
              ref={applySectionRef}
              className="bg-white dark:bg-[#1C2C26] border border-[#087F5B]/35 dark:border-[#34D399]/35 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                    {t.applyToSolve}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                    Free to apply · Private messaging unlocks once the seeker selects you
                  </p>
                </div>
              </div>

              {isDemoTask ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                    You cannot apply to a demo preview. Sign in to see real posted tasks.
                  </p>
                  <Button onClick={() => navigate('/signup')}>
                    Create free account
                  </Button>
                </div>
              ) : !firebaseUser ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                    Sign in to apply for this task.
                  </p>
                  <Button onClick={() => void handleSolverLogin()}>
                    {t.loginAsSolver}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-3">
                  <Field label="Your request note" hint="Briefly explain how you can solve this and when you can deliver.">
                    <Textarea
                      rows={3}
                      value={applyMsg}
                      onChange={(e) => setApplyMsg(e.target.value)}
                      placeholder="I can solve this cleanly using..."
                      required
                    />
                  </Field>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                      Free to apply — messaging opens after selection.
                    </span>
                    <Button type="submit" disabled={busy}>
                      {busy ? 'Sending...' : 'Send request'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Requester: Choose a Solver by Profile & Rating (Token balances NEVER shown!) */}
          {isCustomer && (
            <div
              ref={applicationsSectionRef}
              id="applications"
              className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                    {t.chooseSolver} ({applications.length})
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                    Compare solvers by rating, completed tasks, and profile.
                  </p>
                </div>
                {(canEdit || canDeleteAny) && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canEdit && (
                      <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                        Edit task
                      </Button>
                    )}
                    {canDeleteAny ? (
                      <Button variant="danger" size="sm" disabled={busy} onClick={() => setDeleteOpen(true)}>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete post</span>
                      </Button>
                    ) : canEdit ? (
                      <Button variant="danger" size="sm" disabled={busy} onClick={() => void handleCancelOpenTask()}>
                        Cancel request
                      </Button>
                    ) : null}
                  </div>
                )}
              </div>

              {applications.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Select
                    value={appSort}
                    onChange={(e) => setAppSort(e.target.value as typeof appSort)}
                    aria-label="Sort solvers"
                  >
                    <option value="rating">{t.highestRated}</option>
                    <option value="completed">{t.mostCompleted}</option>
                    <option value="newest">{t.newestFirst}</option>
                  </Select>
                  <Select
                    value={minRating}
                    onChange={(e) => setMinRating(e.target.value as typeof minRating)}
                    aria-label="Filter by minimum rating"
                  >
                    <option value="all">All ratings</option>
                    <option value="4">4.0+ stars</option>
                    <option value="4.5">4.5+ stars</option>
                  </Select>
                </div>
              )}

              {applications.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                  No provider applications yet. Check back soon or share your request link.
                </p>
              ) : sortedApplications.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                  No applicants match this rating filter.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {sortedApplications.map(({ app, live, rating, ratingCount, completed }) => {
                    const topSkills = live?.skills?.slice(0, 4) || [];
                    const isVerified = Boolean(live?.isIdVerified || live?.isUniversityVerified || app.workerVerified);
                    return (
                      <div key={app.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar src={live?.photoURL || app.workerAvatar} name={live?.displayName || app.workerName} size="md" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => void handleOpenPreview(app)}
                                  className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399] hover:underline cursor-pointer text-left"
                                >
                                  {live?.displayName || app.workerName}
                                </button>
                                {isVerified && <VerifiedLabel compact />}
                              </div>
                              <div className="text-xs text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
                                {live?.department || app.workerDepartment} · {live?.semester || app.workerSemester} · {completed} done
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 space-y-0.5">
                            <RatingInline avg={rating} count={ratingCount} />
                            <div>
                              <StatusText status={app.status} />
                            </div>
                          </div>
                        </div>

                        {topSkills.length > 0 && (
                          <div className="text-xs text-[#087F5B] dark:text-[#34D399]">
                            {topSkills.join(' · ')}
                          </div>
                        )}

                        <p className="text-sm text-[#064E3B]/90 dark:text-[#A7B9B0]/90 leading-relaxed">
                          {app.message}
                        </p>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {app.status === 'accepted' && task.assignedWorkerId === app.workerId && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleOpenChat(app.workerId, live?.displayName || app.workerName)}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Message</span>
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleOpenPreview(app)}
                          >
                            {t.viewProfile}
                          </Button>
                          {app.status === 'pending' && ['open', 'in_review'].includes(task.status) && (
                            <Button size="sm" disabled={busy} onClick={() => void handleAccept(app)}>
                              <UserCheck className="w-4 h-4" />
                              <span>{t.chooseSolver}</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Public Comments */}
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
              Public questions & comments ({comments.length})
            </h2>
            {firebaseUser && !isDemoTask && (
              <form onSubmit={handleComment} className="flex gap-2">
                <Input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ask a public question about scope, timing, or files..."
                  maxLength={800}
                />
                <Button type="submit" disabled={busy || !commentText.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            )}
            {comments.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">No comments yet.</p>
            ) : (
              <div className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {comments.map((c) => {
                  const canRemoveComment = Boolean(firebaseUser && (isAdmin || c.authorId === firebaseUser.uid));
                  return (
                    <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex gap-3">
                      <Avatar src={c.authorAvatar} name={c.authorName} size="sm" />
                      <div className="space-y-0.5 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                          <span>
                            <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5]">{c.authorName}</span> ·{' '}
                            {formatShortDate(c.createdAt)}
                          </span>
                          {canRemoveComment && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteComment(c.id)}
                              className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer disabled:opacity-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-[#064E3B] dark:text-[#ECFDF5]">{c.content}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Sidebar Action Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5">
            <div>
              <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Task budget (paid directly)</div>
              <div className="text-3xl font-bold text-[#087F5B] dark:text-[#34D399] tabular-nums mt-1">
                {formatBDT(task.budget)}
              </div>
            </div>

            <div className="space-y-2 text-sm border-y border-[#E2E8E5] dark:border-[#344A40] py-4 tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#A7B9B0]">Deadline</span>
                <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5]">{task.deadline}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#A7B9B0]">Location</span>
                <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5] text-right max-w-[170px] truncate">
                  {task.location || 'Flexible'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#A7B9B0]">Platform fee</span>
                <span className="font-medium text-[#087F5B] dark:text-[#34D399]">Free</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B] dark:text-[#A7B9B0]">Applicants</span>
                <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5]">{task.applicantCount}</span>
              </div>
            </div>

            {/* Action buttons based on role & state */}
            {isDemoTask ? (
              <Button className="w-full" onClick={() => navigate('/signup')}>
                Create free account to see real tasks
              </Button>
            ) : !firebaseUser ? (
              <Button className="w-full" onClick={() => void handleSolverLogin()}>
                {t.loginAsSolver}
              </Button>
            ) : canApply ? (
              <Button className="w-full" onClick={() => setApplyOpen(true)}>
                {t.applyToSolve}
              </Button>
            ) : myApplication && !isAssignedWorker ? (
              <div className="rounded-lg bg-[#F8FAF8] dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] p-3 text-sm text-center space-y-2">
                <div>
                  Your request status: <StatusText status={myApplication.status} />
                </div>
                {task.assignedWorkerId && task.assignedWorkerId !== firebaseUser.uid ? (
                  <p className="text-xs font-medium text-[#92400E] dark:text-[#FCD34D]">
                    A solver has already been picked for this task.
                  </p>
                ) : myApplication.status === 'pending' ? (
                  <>
                    <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                      Not approved yet. The seeker can approve you directly in Messages.
                    </p>
                    <Button variant="secondary" size="sm" className="w-full" onClick={() => void handleOpenChat()}>
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Message Seeker</span>
                    </Button>
                  </>
                ) : null}
              </div>
            ) : task.assignedWorkerId && !isCustomer && !isAssignedWorker ? (
              <div className="rounded-lg bg-[#FEF3C7]/60 dark:bg-[#451A03]/45 border border-[#FCD34D]/50 dark:border-[#92400E]/50 p-3 text-xs font-medium text-center text-[#92400E] dark:text-[#FCD34D]">
                A solver has already been picked for this task.
              </div>
            ) : null}

            {isCustomer && task.status === 'submitted' && (
              <div className="space-y-2">
                <Button className="w-full" disabled={busy} onClick={() => void handleApprove()}>
                  Approve &amp; mark completed
                </Button>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] text-center">
                  Confirm once you are satisfied with the completed work.
                </p>
              </div>
            )}

            {(isCustomer || isAssignedWorker) && task.assignedWorkerId && (
              <div className="space-y-2">
                <Button variant="secondary" className="w-full" onClick={() => navigate(`/delivery/${task.id}`)}>
                  <Navigation className="w-4 h-4" />
                  <span>{isAssignedWorker ? 'Share live location' : 'Track live location'}</span>
                </Button>
                <Button variant="secondary" className="w-full" onClick={() => void handleOpenChat()}>
                  <MessageSquare className="w-4 h-4" />
                  <span>Open private chat</span>
                </Button>
              </div>
            )}

            {task.status === 'completed' && (isCustomer || isAssignedWorker) && (
              <Button variant="secondary" className="w-full" onClick={() => setReviewOpen(true)}>
                <Star className="w-4 h-4" />
                <span>Leave rating & review</span>
              </Button>
            )}

            {isCustomer && ['assigned', 'in_progress', 'submitted'].includes(task.status) && (
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setDisputeOpen(true)}>
                Open dispute with admin
              </Button>
            )}

            {/* Customer Profile Summary */}
            <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center gap-3">
              <Avatar src={task.customerAvatar} name={task.customerName} size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isDemoTask ? (
                    <span className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] truncate">
                      {task.customerName}
                    </span>
                  ) : (
                    <Link
                      to={`/users/${task.customerId}`}
                      className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] hover:underline truncate"
                    >
                      {task.customerName}
                    </Link>
                  )}
                  {task.customerVerified && <VerifiedLabel compact />}
                </div>
                <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  <RatingInline avg={task.customerRating} />
                  <span>·</span>
                  <span>{isDemoTask ? 'Demo Preview' : 'Customer'}</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Apply Modal */}
      <Modal open={applyOpen} title="Send request to solve" onClose={() => setApplyOpen(false)}>
        <form onSubmit={handleApply} className="space-y-4">
          <div className="rounded-lg bg-[#D1FAE5]/50 dark:bg-[#1C2C26]/40 p-3.5 text-sm text-[#064E3B] dark:text-[#ECFDF5]">
            Free to request — once the requester picks you, a private message box opens for this post.
          </div>
          <Field label="Request note" hint="Explain why you're a great fit and when you can finish.">
            <Textarea
              rows={4}
              value={applyMsg}
              onChange={(e) => setApplyMsg(e.target.value)}
              placeholder="Hi! I've completed similar tasks and can deliver this cleanly by tomorrow evening..."
              required
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Sending...' : 'Send request'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Unengaged Post Confirmation Modal */}
      <Modal open={deleteOpen} title="Delete this post?" onClose={() => setDeleteOpen(false)}>
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            {isAdmin && !canDelete
              ? 'This will permanently delete this request along with its comments, applications, and tracking session, and record an admin audit entry.'
              : isAdmin && !isCustomer
              ? 'This will permanently delete this request along with its comments, applications, and tracking session, and record an admin audit entry.'
              : 'Deleting removes this service request permanently.'}
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDeleteOpen(false)}>
              Keep post
            </Button>
            <Button type="button" variant="danger" disabled={busy} onClick={() => void handleDeletePost()}>
              {busy ? 'Deleting...' : 'Delete permanently'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Open Task Modal */}
      <Modal open={editOpen} title="Edit task details" onClose={() => setEditOpen(false)}>
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <Field label="Task title">
            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
          </Field>
          <Field label="Description">
            <Textarea rows={5} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>Save changes</Button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal open={reportOpen} title="Report task to moderators" onClose={() => setReportOpen(false)}>
        <form onSubmit={handleReport} className="space-y-4">
          <Field label="Reason">
            <Input value={reportReason} onChange={(e) => setReportReason(e.target.value)} required />
          </Field>
          <Field label="Details">
            <Textarea rows={3} value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} placeholder="Share specifics so our moderators can investigate..." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={busy}>Submit report</Button>
          </div>
        </form>
      </Modal>

      {/* Dispute Modal */}
      <Modal open={disputeOpen} title="Open formal dispute" onClose={() => setDisputeOpen(false)}>
        <form onSubmit={handleDispute} className="space-y-4">
          <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
            Admins will review chat history and submitted completion proof to make the final platform decision.
          </p>
          <Field label="Issue summary">
            <Input value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="e.g., Work delivered accurately but approval refused" required />
          </Field>
          <Field label="Evidence / context">
            <Textarea rows={4} value={disputeEvidence} onChange={(e) => setDisputeEvidence(e.target.value)} placeholder="Include links, timestamps, or key facts..." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setDisputeOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={busy}>Submit dispute</Button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal open={reviewOpen} title="Rate your experience" onClose={() => setReviewOpen(false)}>
        <form onSubmit={handleReview} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setReviewRating(num)}
                className="p-1 cursor-pointer"
                aria-label={`${num} stars`}
              >
                <Star
                  className={`w-6 h-6 ${
                    num <= reviewRating
                      ? 'fill-[#087F5B] text-[#087F5B] dark:fill-[#34D399] dark:text-[#34D399]'
                      : 'text-[#E2E8E5] dark:text-[#087F5B]'
                  }`}
                />
              </button>
            ))}
          </div>
          <Field label="Written review (optional)">
            <Textarea rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="How was communication, quality, and timeliness?" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReviewOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>Submit review</Button>
          </div>
        </form>
      </Modal>

      {/* Solver Profile & Reviews Preview Modal (Token balances NEVER shown) */}
      <Modal
        open={Boolean(previewApp)}
        title="Solver profile"
        onClose={() => setPreviewApp(null)}
      >
        {previewApp && (() => {
          const live = solverProfiles[previewApp.workerId];
          const displayName = live?.displayName || previewApp.workerName;
          const dept = live?.department || previewApp.workerDepartment;
          const sem = live?.semester || previewApp.workerSemester;
          const rating = live?.ratingAvg ?? previewApp.workerRating ?? 0;
          const ratingCount = live?.ratingCount ?? 0;
          const completed = live?.completedTasksCount ?? previewApp.workerCompletedTasks ?? 0;
          const isVerified = Boolean(live?.isIdVerified || live?.isUniversityVerified || previewApp.workerVerified);

          return (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar src={live?.photoURL || previewApp.workerAvatar} name={displayName} size="lg" />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-base font-bold text-[#064E3B] dark:text-[#ECFDF5]">{displayName}</h4>
                      {isVerified && <VerifiedLabel />}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                      {dept} · {sem}
                    </p>
                    <div className="flex items-center gap-3 pt-1 text-xs text-[#064E3B] dark:text-[#ECFDF5] tabular-nums">
                      <RatingInline avg={rating} count={ratingCount} />
                      <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#A7B9B0]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                        {completed} completed
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {live?.bio && (
                <p className="text-sm text-[#064E3B]/90 dark:text-[#A7B9B0]/90 leading-relaxed">
                  {live.bio}
                </p>
              )}

              {live?.skills && live.skills.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#A7B9B0]">Skills</div>
                  <p className="text-sm text-[#087F5B] dark:text-[#34D399] font-medium">
                    {live.skills.join(' · ')}
                  </p>
                </div>
              )}

              {live?.experience && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#A7B9B0] flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Experience</span>
                  </div>
                  <p className="text-sm text-[#064E3B] dark:text-[#ECFDF5]">{live.experience}</p>
                </div>
              )}

              {live?.portfolio && live.portfolio.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-[#A7B9B0]">Portfolio</div>
                  <div className="space-y-1">
                    {live.portfolio.slice(0, 4).map((p) => (
                      <a
                        key={p.id}
                        href={/^https?:\/\//i.test(p.url) ? p.url : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-sm text-[#087F5B] dark:text-[#34D399] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{p.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-2">
                <div className="text-xs font-semibold text-[#64748B] dark:text-[#A7B9B0]">
                  Recent reviews ({previewReviews.length})
                </div>
                {previewLoading ? (
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">Loading reviews...</p>
                ) : previewReviews.length === 0 ? (
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">No reviews yet.</p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {previewReviews.slice(0, 5).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-lg bg-[#F8FAF8] dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5]">{rev.reviewerName}</span>
                          <RatingInline avg={rev.rating} />
                        </div>
                        {rev.comment && (
                          <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  to={`/users/${previewApp.workerId}`}
                  className="text-xs font-medium text-[#087F5B] dark:text-[#34D399] hover:underline"
                >
                  Open full profile
                </Link>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setPreviewApp(null)}>
                    Close
                  </Button>
                  {previewApp.status === 'pending' && ['open', 'in_review'].includes(task.status) && (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={async () => {
                        await handleAccept(previewApp);
                        setPreviewApp(null);
                      }}
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{t.chooseSolver}</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
