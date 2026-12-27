import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  FileCheck2,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { formatBDT, formatShortDate } from '../lib/constants';
import {
  deleteUnengagedTask,
  fetchSavedTaskIds,
  fetchTasks,
  fetchWorkerApplications,
  toggleSavedTask,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences, type ActiveRole } from '../lib/preferences';
import type { ApplicationItem, TaskItem } from '../types/domain';
import { TaskCard } from '../components/TaskCard';
import { Button, EmptyState, Modal, SkeletonCard, StatusText, Toast } from '../components/ui';

type SeekerTab = 'posted' | 'saved';
type SolverTab = 'jobs' | 'proposals' | 'saved';

export function MyTasksPage() {
  const { firebaseUser, isGuest, enterGuestMode, openSignInModal } = useAuth();
  const { activeRole, setActiveRole, t } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();

  const isSolverMode = activeRole === 'solver';

  const [seekerTab, setSeekerTab] = useState<SeekerTab>('posted');
  const [solverTab, setSolverTab] = useState<SolverTab>('jobs');
  const [postedTasks, setPostedTasks] = useState<TaskItem[]>([]);
  const [assignedTasks, setAssignedTasks] = useState<TaskItem[]>([]);
  const [savedTasks, setSavedTasks] = useState<TaskItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({
    message: (location.state as { toast?: string } | null)?.toast || '',
    type: 'success',
  });

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [allTasks, myApps, savedList] = await Promise.all([
          fetchTasks(120),
          fetchWorkerApplications(firebaseUser.uid),
          fetchSavedTaskIds(firebaseUser.uid),
        ]);
        if (active) {
          const savedSet = new Set(savedList);
          setPostedTasks(allTasks.filter((item) => item.customerId === firebaseUser.uid));
          setAssignedTasks(allTasks.filter((item) => item.assignedWorkerId === firebaseUser.uid));
          setSavedIds(savedSet);
          setSavedTasks(allTasks.filter((item) => savedSet.has(item.id) && item.status !== 'draft'));
          setApplications(myApps);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser?.uid]);

  const handleRoleSignIn = (role: ActiveRole) => {
    setActiveRole(role);
    openSignInModal('/my-tasks');
  };

  const handleToggleSaved = async (taskId: string) => {
    if (!firebaseUser) return;
    const currentlySaved = savedIds.has(taskId);
    try {
      const nextState = await toggleSavedTask(firebaseUser.uid, taskId, currentlySaved);
      setSavedIds((prev) => {
        const copy = new Set(prev);
        if (nextState) copy.add(taskId);
        else copy.delete(taskId);
        return copy;
      });
      if (!nextState) {
        setSavedTasks((prev) => prev.filter((item) => item.id !== taskId));
      }
    } catch {
      setToast({ message: 'Could not update saved item.', type: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!firebaseUser || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUnengagedTask(deleteTarget, firebaseUser.uid);
      setPostedTasks((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast({ message: 'Request deleted.', type: 'success' });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : 'Could not delete request.',
        type: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  // Signed-out choice screen
  if (!firebaseUser && !isGuest) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.navMyTasks}</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">{t.roleSwitchNote}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          <button
            type="button"
            onClick={() => handleRoleSignIn('requester')}
            className="group flex items-center gap-3 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#064E3B] dark:hover:border-[#D1FAE5] p-4 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-lg bg-[#064E3B] text-white dark:bg-[#D1FAE5] dark:text-[#064E3B] flex items-center justify-center shrink-0">
              <Search className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Seeker Interface
              </span>
              <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                {t.requesterDesc}
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#064E3B] dark:text-[#D1FAE5] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handleRoleSignIn('solver')}
            className="group flex items-center gap-3 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#34D399] p-4 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-lg bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Solver Interface
              </span>
              <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                {t.solverDesc}
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
          </button>
        </div>

        <Button variant="secondary" size="sm" onClick={() => enterGuestMode()}>
          {t.viewAsGuest}
        </Button>
      </div>
    );
  }

  // Real-time KPI calculations
  const openPostedCount = postedTasks.filter((item) => ['open', 'in_review'].includes(item.status)).length;
  const totalResponses = postedTasks.reduce((sum, item) => sum + Number(item.applicantCount || 0), 0);
  const seekerActiveOrDone = postedTasks.filter((item) =>
    ['assigned', 'in_progress', 'submitted', 'completed'].includes(item.status),
  ).length;

  const activeJobsCount = assignedTasks.filter((item) =>
    ['assigned', 'in_progress', 'submitted'].includes(item.status),
  ).length;
  const pendingProposalsCount = applications.filter((a) => a.status === 'pending').length;
  const completedJobsCount = assignedTasks.filter((item) => item.status === 'completed').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
      {/* DISTINCT INTERFACE HEADER BANNER */}
      {isSolverMode ? (
        /* SOLVER / PROVIDER WORKSPACE HEADER */
        <div className="rounded-2xl bg-[#064E3B] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D1FAE5]">
              <Wrench className="w-3.5 h-3.5" />
              <span>Solver Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em]">
              Your Service Jobs & Proposals
            </h1>
            <p className="text-sm text-[#D1FAE5]/90">
              Apply to open requests, manage active jobs, and deliver great work for seekers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] hover:bg-[#34D399] text-[#06281E] font-semibold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Find Open Work</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRole('requester')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 hover:border-white text-white font-medium text-sm px-4 py-2.5 min-h-[42px] transition-colors cursor-pointer"
            >
              Switch to Seeker
            </button>
          </div>
        </div>
      ) : (
        /* SEEKER / REQUESTER WORKSPACE HEADER */
        <div className="rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#064E3B] dark:text-[#D1FAE5]">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Seeker Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[#064E3B] dark:text-[#ECFDF5]">
              Your Posted Requests
            </h1>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              Post what you need done, compare responses from solvers, and track progress.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              size="md"
              onClick={() => navigate('/post-task')}
              className="bg-[#064E3B] hover:bg-[#087F5B] dark:bg-[#D1FAE5] dark:text-[#064E3B] dark:hover:bg-white min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>{t.postTask}</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setActiveRole('solver')}
              className="min-h-[42px]"
            >
              Switch to Solver
            </Button>
          </div>
        </div>
      )}

      {/* ROLE-SPECIFIC SUMMARY METRICS */}
      {isSolverMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Active Jobs</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {activeJobsCount}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Pending Proposals</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {pendingProposalsCount}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Completed Jobs</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {completedJobsCount}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Open Requests</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {openPostedCount}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#F1F5F2] dark:bg-[#243831] text-[#064E3B] dark:text-[#D1FAE5] flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Solver Responses</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {totalResponses}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#F1F5F2] dark:bg-[#243831] text-[#064E3B] dark:text-[#D1FAE5] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </span>
          </div>
          <div className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">Assigned / Completed</p>
              <p className="text-2xl font-extrabold text-[#064E3B] dark:text-[#ECFDF5] tabular-nums mt-1">
                {seekerActiveOrDone}
              </p>
            </div>
            <span className="w-10 h-10 rounded-lg bg-[#F1F5F2] dark:bg-[#243831] text-[#064E3B] dark:text-[#D1FAE5] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </span>
          </div>
        </div>
      )}

      {/* ROLE-SPECIFIC TABS */}
      {isSolverMode ? (
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E9EFEA] dark:bg-[#1C2C26] border border-[#E2E8E5]/60 dark:border-[#344A40]">
          {[
            { key: 'jobs', label: `Assigned Jobs (${assignedTasks.length})` },
            { key: 'proposals', label: `My Proposals (${applications.length})` },
            { key: 'saved', label: `Saved (${savedTasks.length})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSolverTab(item.key as SolverTab)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer tabular-nums ${
                solverTab === item.key
                  ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E9EFEA] dark:bg-[#1C2C26] border border-[#E2E8E5]/60 dark:border-[#344A40]">
          {[
            { key: 'posted', label: `My Requests (${postedTasks.length})` },
            { key: 'saved', label: `Saved (${savedTasks.length})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSeekerTab(item.key as SeekerTab)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer tabular-nums ${
                seekerTab === item.key
                  ? 'bg-white dark:bg-[#064E3B] text-[#064E3B] dark:text-white shadow-xs'
                  : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* ROLE-SPECIFIC CONTENT */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : isSolverMode ? (
        solverTab === 'jobs' ? (
          assignedTasks.length === 0 ? (
            <EmptyState
              icon={<FileCheck2 className="w-5 h-5" />}
              title="No assigned jobs yet"
              description="Browse open requests and send a short proposal. Once a seeker selects you, your active work appears here."
              action={<Button onClick={() => navigate('/explore')}>Find Open Work</Button>}
            />
          ) : (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Job</th>
                    <th className="py-3 px-4 font-medium">Seeker</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Budget</th>
                    <th className="py-3 px-4 font-medium">Deadline</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {assignedTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link to={`/tasks/${task.id}`} className="font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B]">
                          {task.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-[#64748B] dark:text-[#A7B9B0]">{task.customerName}</td>
                      <td className="py-3.5 px-4">
                        <StatusText status={task.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#1F2937] dark:text-[#ECFDF5]">
                        {formatBDT(task.budget)}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">{task.deadline}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/delivery/${task.id}`}
                          className="text-xs font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline"
                        >
                          Share / Track
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : solverTab === 'proposals' ? (
          applications.length === 0 ? (
            <EmptyState
              icon={<Compass className="w-5 h-5" />}
              title="No proposals sent yet"
              description="Find a service request that fits your skills and apply for free."
              action={<Button onClick={() => navigate('/explore')}>Explore Open Requests</Button>}
            />
          ) : (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Service Request</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Budget</th>
                    <th className="py-3 px-4 font-medium">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link to={`/tasks/${app.taskId}`} className="font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B]">
                          {app.taskTitle}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={app.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#1F2937] dark:text-[#ECFDF5]">
                        {formatBDT(app.taskBudget)}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                        {formatShortDate(app.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : savedTasks.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-5 h-5" />}
            title="No saved opportunities"
            description="Bookmark requests while browsing so you can apply later."
            action={<Button onClick={() => navigate('/explore')}>Find Open Work</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                isSaved={savedIds.has(task.id)}
                onToggleSave={(id) => void handleToggleSaved(id)}
              />
            ))}
          </div>
        )
      ) : seekerTab === 'posted' ? (
        postedTasks.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="w-5 h-5" />}
            title="No requests posted yet"
            description="Describe what you need and receive proposals from skilled solvers — completely free."
            action={<Button onClick={() => navigate('/post-task')}>Post your first request</Button>}
          />
        ) : (
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Request</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Responses</th>
                  <th className="py-3 px-4 font-medium text-right">Budget</th>
                  <th className="py-3 px-4 font-medium">Deadline</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {postedTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link to={`/tasks/${task.id}`} className="font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399]">
                        {task.title}
                      </Link>
                      <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{task.categoryName}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={task.status} />
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                      {task.applicantCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#1F2937] dark:text-[#ECFDF5]">
                      {formatBDT(task.budget)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                      {task.deadline}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {['open', 'in_review'].includes(task.status) && task.applicantCount > 0 ? (
                        <Link
                          to={`/tasks/${task.id}#applications`}
                          className="text-xs font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline"
                        >
                          {t.chooseSolver} ({task.applicantCount})
                        </Link>
                      ) : task.assignedWorkerId && ['assigned', 'in_progress', 'submitted'].includes(task.status) ? (
                        <Link
                          to={`/delivery/${task.id}`}
                          className="text-xs font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline"
                        >
                          Track live
                        </Link>
                      ) : ['draft', 'open', 'cancelled'].includes(task.status) &&
                        task.applicantCount === 0 &&
                        !task.assignedWorkerId ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(task)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <Link
                          to={`/tasks/${task.id}`}
                          className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0] hover:text-[#087F5B] dark:hover:text-[#34D399]"
                        >
                          {t.viewDetails}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : savedTasks.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-5 h-5" />}
          title="No saved requests yet"
          description="Bookmark services while browsing so you can revisit them anytime."
          action={<Button onClick={() => navigate('/explore')}>Find Services</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isSaved={savedIds.has(task.id)}
              onToggleSave={(id) => void handleToggleSaved(id)}
            />
          ))}
        </div>
      )}

      <Modal open={Boolean(deleteTarget)} title="Delete this request?" onClose={() => setDeleteTarget(null)}>
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              No one has applied or been assigned to{' '}
              <strong className="text-[#1F2937] dark:text-[#ECFDF5]">{deleteTarget.title}</strong>.
              Deleting removes it permanently.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Keep request
              </Button>
              <Button variant="danger" disabled={deleting} onClick={() => void handleConfirmDelete()}>
                {deleting ? 'Deleting...' : 'Delete permanently'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
