import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, Briefcase, Compass, FileCheck2, Plus, Trash2 } from 'lucide-react';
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

export function MyTasksPage() {
  const { firebaseUser, isGuest, enterGuestMode, openSignInModal } = useAuth();
  const { activeRole, setActiveRole, t } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState<'customer' | 'worker' | 'applications' | 'saved'>(
    activeRole === 'solver' ? 'applications' : 'customer',
  );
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
          setPostedTasks(allTasks.filter((t) => t.customerId === firebaseUser.uid));
          setAssignedTasks(allTasks.filter((t) => t.assignedWorkerId === firebaseUser.uid));
          setSavedIds(savedSet);
          setSavedTasks(allTasks.filter((t) => savedSet.has(t.id) && t.status !== 'draft'));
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
    setTab(role === 'solver' ? 'applications' : 'customer');
    openSignInModal('/my-tasks');
  };

  const handleTabChange = (nextTab: 'customer' | 'worker' | 'applications' | 'saved') => {
    setTab(nextTab);
    if (nextTab === 'customer') setActiveRole('requester');
    else if (nextTab === 'worker' || nextTab === 'applications') setActiveRole('solver');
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
      setToast({ message: 'Could not update saved task.', type: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!firebaseUser || !deleteTarget) return;
    setDeleting(true);
    try {
      const refunded = await deleteUnengagedTask(deleteTarget, firebaseUser.uid);
      setPostedTasks((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast({
        message:
          refunded > 0
            ? `Post deleted. ${refunded} posting fee tokens refunded.`
            : 'Post deleted.',
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Could not delete post.', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  if (!firebaseUser && !isGuest) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.navMyTasks}</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            {t.roleSwitchNote}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          <button
            type="button"
            onClick={() => handleRoleSignIn('requester')}
            className="group flex items-center gap-3 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#10B981] p-4 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                {t.loginAsRequester}
              </span>
              <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                {t.requesterDesc}
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => handleRoleSignIn('solver')}
            className="group flex items-center gap-3 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#10B981] p-4 transition-all cursor-pointer"
          >
            <span className="w-10 h-10 rounded-lg bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                {t.loginAsSolver}
              </span>
              <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                {t.solverDesc}
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => enterGuestMode()}
        >
          {t.viewAsGuest}
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.navMyTasks}</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
            {t.roleSwitchNote}
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/post-task')}>
          <Plus className="w-4 h-4" />
          <span>{t.postTask}</span>
        </Button>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFF3F0] dark:bg-[#1C2C26]">
        {[
          { key: 'customer', label: `${t.roleRequester} · Posted (${postedTasks.length})` },
          { key: 'worker', label: `${t.roleSolver} · Assigned (${assignedTasks.length})` },
          { key: 'applications', label: `${t.roleSolver} · Applied (${applications.length})` },
          { key: 'saved', label: `Saved (${savedTasks.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleTabChange(item.key as typeof tab)}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer tabular-nums ${
              tab === item.key
                ? 'bg-white dark:bg-[#087F5B] text-[#1F2937] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : tab === 'customer' ? (
        postedTasks.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="w-5 h-5" />}
            title="You haven't posted any tasks yet"
            description="Post a task with a clear budget starting at ৳30 and choose from SEU student applicants."
            action={<Button onClick={() => navigate('/post-task')}>Post your first task</Button>}
          />
        ) : (
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Task</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Applicants</th>
                  <th className="py-3 px-4 font-medium text-right">Budget</th>
                  <th className="py-3 px-4 font-medium">Deadline</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {postedTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link to={`/tasks/${task.id}`} className="font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B] dark:hover:text-[#34D399]">
                        {task.title}
                      </Link>
                      <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{task.categoryName}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={task.status} />
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">{task.applicantCount}</td>
                    <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#1F2937] dark:text-[#ECFDF5]">
                      {formatBDT(task.budget)}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#64748B] dark:text-[#A7B9B0]">{task.deadline}</td>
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
                      ) : ['draft', 'open', 'cancelled'].includes(task.status) && task.applicantCount === 0 && !task.assignedWorkerId ? (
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
      ) : tab === 'worker' ? (
        assignedTasks.length === 0 ? (
          <EmptyState
            icon={<FileCheck2 className="w-5 h-5" />}
            title="No assigned tasks yet"
            description="Apply to open tasks across SEU. Once selected by a customer, they appear here."
            action={<Button onClick={() => navigate('/explore')}>Browse tasks</Button>}
          />
        ) : (
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                <tr>
                  <th className="py-3 px-4 font-medium">Task</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Budget</th>
                  <th className="py-3 px-4 font-medium">Deadline</th>
                  <th className="py-3 px-4 font-medium text-right">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {assignedTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/60 transition-colors">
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
      ) : tab === 'saved' ? (
        savedTasks.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-5 h-5" />}
            title="No saved tasks yet"
            description="Bookmark tasks on Explore or task detail pages to revisit them quickly here."
            action={<Button onClick={() => navigate('/explore')}>Explore tasks</Button>}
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
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No applications sent"
          description="Find a task that matches your skills and send a short proposal."
          action={<Button onClick={() => navigate('/explore')}>Explore tasks</Button>}
        />
      ) : (
        <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <tr>
                <th className="py-3 px-4 font-medium">Task</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Fee paid</th>
                <th className="py-3 px-4 font-medium text-right">Task budget</th>
                <th className="py-3 px-4 font-medium">Applied</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <Link to={`/tasks/${app.taskId}`} className="font-medium text-[#1F2937] dark:text-[#ECFDF5] hover:text-[#087F5B]">
                      {app.taskTitle}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusText status={app.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-[#64748B] dark:text-[#A7B9B0]">
                    {app.applicationFee > 0 ? `${app.applicationFee} tok` : 'Free'}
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
      )}

      <Modal open={Boolean(deleteTarget)} title="Delete this post?" onClose={() => setDeleteTarget(null)}>
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              No one has applied or been assigned to <strong className="text-[#1F2937] dark:text-[#ECFDF5]">{deleteTarget.title}</strong>. Deleting removes it permanently
              {deleteTarget.status === 'open' && deleteTarget.postingFee > 0
                ? ` and refunds your ${deleteTarget.postingFee} token posting fee.`
                : '.'}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Keep post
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
