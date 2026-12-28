import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  ClipboardList,
  FileWarning,
  FolderKanban,
  LayoutDashboard,
  Scale,
  ScrollText,
  Settings,
  Shield,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { USER_FIELDS, formatBDT, formatShortDate } from '../../lib/constants';
import {
  adminAddRole,
  adminDeleteReview,
  adminDeleteTask,
  adminFetchOverviewData,
  adminResolveDispute,
  adminReviewCategorySuggestion,
  adminReviewVerification,
  adminSaveSettings,
  adminToggleUserSuspension,
  adminUpdateReportStatus,
  fetchCategories,
  seedDefaultCategories,
  updateTaskDetails,
} from '../../lib/firestore-api';
import { useAuth } from '../../lib/auth';
import { usePreferences } from '../../lib/preferences';
import type {
  AdminAuditLog,
  AdminRecord,
  AdminRole,
  ApplicationItem,
  Category,
  CategorySuggestion,
  DisputeItem,
  PlatformSettings,
  ReportItem,
  ReviewItem,
  StudentVerification,
  TaskItem,
  UserProfile,
} from '../../types/domain';
import { Button, Field, Input, Modal, RatingInline, Select, StatusText, Textarea, Toast } from '../../components/ui';

type AdminTab =
  | 'overview'
  | 'users'
  | 'tasks'
  | 'applications'
  | 'reviews'
  | 'reports'
  | 'disputes'
  | 'categories'
  | 'verification'
  | 'admins'
  | 'audit'
  | 'settings';

export function AdminDashboardPage() {
  const { firebaseUser, isAdmin, adminRecord, settings, authReady, signInGoogle } = useAuth();
  const { theme, setTheme } = usePreferences();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([]);
  const [verifications, setVerifications] = useState<StudentVerification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [userFieldFilter, setUserFieldFilter] = useState('all');
  const [providersOnly, setProvidersOnly] = useState(false);
  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');

  // Action modals
  const [suspendTarget, setSuspendTarget] = useState<UserProfile | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<TaskItem | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings>(settings);

  // Add Admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('moderator');

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [overview, cats] = await Promise.all([adminFetchOverviewData(), fetchCategories()]);
      setUsers(overview.users);
      setTasks(overview.tasks);
      setApplications(overview.applications);
      setReviews(overview.reviews);
      setReports(overview.reports);
      setDisputes(overview.disputes);
      setSuggestions(overview.suggestions);
      setVerifications(overview.verifications);
      setAuditLogs(overview.auditLogs);
      setAdmins(overview.admins);
      setCategories(cats);
    } catch {
      setToast({ message: 'Failed to load admin records.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdmin, loadData]);

  // Derived analytics
  const fieldChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((u) => {
      const key = (u.department || 'General').split('(')[0].trim().slice(0, 18) || 'Other';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, members]) => ({ name, members }))
      .slice(0, 8);
  }, [users]);

  const statusChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    tasks.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [tasks]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] dark:bg-[#0F1A16] text-sm text-[#087F5B]">
        Checking administrator permissions...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAF8] dark:bg-[#0F1A16]">
        <div className="max-w-md w-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-8 text-center space-y-4">
          <Shield className="w-8 h-8 mx-auto text-[#087F5B] dark:text-[#34D399]" />
          <h1 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">NIRVOR Admin Console</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Sign in with an authorized administrator account to manage users, services, categories, reviews, and moderation.
          </p>
          <Button className="w-full" onClick={() => void signInGoogle()}>Sign in with Google</Button>
          <Link to="/" className="block text-xs text-[#087F5B] hover:underline">Back to marketplace</Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAF8] dark:bg-[#0F1A16]">
        <div className="max-w-md w-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#DC2626]">Access denied</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Your account ({firebaseUser.email}) does not have administrator permissions. All admin actions are enforced by Firestore security rules.
          </p>
          <Link to="/">
            <Button variant="secondary">Return to marketplace</Button>
          </Link>
        </div>
      </div>
    );
  }

  const adminUid = firebaseUser.uid;
  const adminEmail = firebaseUser.email || '';

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users & Providers', icon: Users },
    { id: 'tasks', label: 'Service Requests', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: ClipboardList },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'reports', label: 'Reports', icon: FileWarning },
    { id: 'disputes', label: 'Disputes', icon: Scale },
    { id: 'verification', label: 'Verification', icon: BadgeCheck },
    { id: 'admins', label: 'Administrators', icon: Shield },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeProvidersCount = users.filter(
    (u) => (u.skills && u.skills.length > 0) || (u.completedTasksCount || 0) > 0,
  ).length;
  const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;
  const openDisputesCount = disputes.filter((d) => d.status === 'open' || d.status === 'investigating').length;
  const pendingSugCount = suggestions.filter((s) => s.status === 'pending').length;

  const filteredUsers = users.filter((u) => {
    if (providersOnly && !((u.skills && u.skills.length > 0) || (u.completedTasksCount || 0) > 0)) return false;
    if (userFieldFilter !== 'all' && u.department !== userFieldFilter) return false;
    if (
      userSearch &&
      !u.displayName.toLowerCase().includes(userSearch.toLowerCase()) &&
      !u.uid.toLowerCase().includes(userSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const filteredTasks = tasks.filter((t) => {
    if (taskStatusFilter !== 'all' && t.status !== taskStatusFilter) return false;
    if (taskSearch && !t.title.toLowerCase().includes(taskSearch.toLowerCase())) return false;
    return true;
  });

  const handleConfirmSuspend = async (e: FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;
    await adminToggleUserSuspension(
      suspendTarget.uid,
      !suspendTarget.isSuspended,
      suspendReason || 'Admin action',
      adminUid,
      adminEmail,
    );
    setSuspendTarget(null);
    setSuspendReason('');
    setToast({ message: 'User status updated and logged.', type: 'success' });
    await loadData();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveSettings(
        {
          ...settingsDraft,
          postingFeePercent: 0,
          applicationFeePercent: 0,
          welcomeTokens: 0,
          completionRewardPercent: 0,
        },
        adminUid,
        adminEmail,
      );
      setToast({ message: 'Platform settings saved and audited.', type: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save platform settings.';
      setToast({ message, type: 'error' });
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    await adminAddRole(
      newAdminUid.trim(),
      newAdminEmail.trim(),
      newAdminName.trim() || newAdminEmail.trim(),
      newAdminRole,
      adminUid,
      adminEmail,
    );
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    setToast({ message: 'Administrator role assigned.', type: 'success' });
    await loadData();
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await adminDeleteReview(reviewId, adminUid, adminEmail);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setToast({ message: 'Review removed and logged.', type: 'success' });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : 'Could not remove review.',
        type: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#064E3B] dark:text-[#ECFDF5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26]">
        <div className="h-14 px-5 flex items-center justify-between border-b border-[#E2E8E5] dark:border-[#344A40]">
          <span className="font-bold text-[#064E3B] dark:text-[#ECFDF5]" style={{ fontFamily: 'var(--font-display)' }}>
            NIRVOR Admin
          </span>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D1FAE5] text-[#064E3B] dark:bg-[#1C2C26] dark:text-[#ECFDF5]'
                    : 'text-[#087F5B] hover:text-[#064E3B] hover:bg-[#F8FAF8] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#064E3B]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-2 text-xs">
          <div className="font-medium text-[#064E3B] dark:text-[#ECFDF5] truncate">{adminEmail}</div>
          <div className="text-[#64748B] dark:text-[#A7B9B0] capitalize">
            {(adminRecord?.adminRole || 'super_admin').replace(/_/g, ' ')}
          </div>
          <Link to="/" className="inline-flex items-center gap-1.5 text-[#087F5B] dark:text-[#34D399] hover:underline pt-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to marketplace</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 sm:px-6 border-b border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Select
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
              className="lg:hidden py-1.5 text-xs max-w-[170px]"
              aria-label="Admin section"
            >
              {navItems.map((i) => (
                <option key={i.id} value={i.id}>{i.label}</option>
              ))}
            </Select>
            <h1 className="text-base font-semibold truncate">
              {navItems.find((i) => i.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? 'Light' : 'Dark'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void loadData()}>
              Refresh
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden space-y-6">
          {loading ? (
            <div className="text-sm text-[#64748B] dark:text-[#A7B9B0]">Loading console data...</div>
          ) : tab === 'overview' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E2E8E5] dark:border-[#344A40] rounded-xl bg-white dark:bg-[#1C2C26] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8E5] dark:divide-[#344A40]">
                {[
                  { label: 'Total users', value: users.length },
                  { label: 'Active providers', value: activeProvidersCount },
                  { label: 'Service requests', value: tasks.length },
                  { label: 'Pending moderation', value: pendingReportsCount + openDisputesCount + pendingSugCount },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-5">
                    <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{kpi.label}</div>
                    <div className="text-2xl font-bold tabular-nums mt-1 text-[#064E3B] dark:text-[#ECFDF5]">{kpi.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5">
                  <h2 className="text-sm font-semibold mb-4">Members by focus area</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={fieldChartData}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="members" fill="#087F5B" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5">
                  <h2 className="text-sm font-semibold mb-4">Service requests by status</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#34D399" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <Input placeholder="Search name or UID..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="sm:max-w-xs" />
                <Select value={userFieldFilter} onChange={(e) => setUserFieldFilter(e.target.value)} className="sm:max-w-xs">
                  <option value="all">All focus areas</option>
                  {USER_FIELDS.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
                <Button
                  variant={providersOnly ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setProvidersOnly((v) => !v)}
                >
                  Providers only ({activeProvidersCount})
                </Button>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-3 px-4 font-medium">User</th>
                      <th className="py-3 px-4 font-medium">Focus / Background</th>
                      <th className="py-3 px-4 font-medium">Completed</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 px-4">
                          <Link to={`/users/${u.uid}`} className="font-medium hover:text-[#087F5B] dark:hover:text-[#34D399]">
                            {u.displayName}
                          </Link>
                          <div className="text-xs font-mono text-[#64748B] dark:text-[#A7B9B0]">{u.uid.slice(0, 14)}…</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                          {u.department} · {u.semester}
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums">
                          {u.completedTasksCount || 0} done
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <StatusText status={u.isSuspended ? 'cancelled' : 'verified'} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Button
                            variant={u.isSuspended ? 'primary' : 'danger'}
                            size="sm"
                            onClick={() => setSuspendTarget(u)}
                          >
                            {u.isSuspended ? 'Restore' : 'Suspend'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'tasks' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Input placeholder="Search request title..." value={taskSearch} onChange={(e) => setTaskSearch(e.target.value)} className="sm:max-w-xs" />
                <Select value={taskStatusFilter} onChange={(e) => setTaskStatusFilter(e.target.value)} className="sm:max-w-xs">
                  <option value="all">All statuses</option>
                  {['open', 'assigned', 'in_progress', 'submitted', 'completed', 'cancelled', 'disputed'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Title</th>
                      <th className="py-3 px-4 font-medium">Seeker</th>
                      <th className="py-3 px-4 font-medium text-right">Budget</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {filteredTasks.map((t) => (
                      <tr key={t.id}>
                        <td className="py-3 px-4 font-medium">{t.title}</td>
                        <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#A7B9B0]">{t.customerName}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{formatBDT(t.budget)}</td>
                        <td className="py-3 px-4"><StatusText status={t.status} /></td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <Link to={`/tasks/${t.id}`} className="text-xs text-[#087F5B] dark:text-[#34D399] hover:underline">View</Link>
                          {t.status !== 'cancelled' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await updateTaskDetails(t.id, { status: 'cancelled' });
                                  setToast({ message: 'Service request cancelled.', type: 'success' });
                                  await loadData();
                                } catch (err) {
                                  setToast({
                                    message: err instanceof Error ? err.message : 'Could not cancel request.',
                                    type: 'error',
                                  });
                                }
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                          <Button variant="danger" size="sm" onClick={() => setDeleteTaskTarget(t)}>
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'applications' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Request</th>
                    <th className="py-3 px-4 font-medium">Provider</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {applications.length === 0 ? (
                    <tr><td colSpan={4} className="p-6 text-center text-[#087F5B]">No applications recorded yet.</td></tr>
                  ) : (
                    applications.map((app) => (
                      <tr key={app.id}>
                        <td className="py-3 px-4">
                          <Link to={`/tasks/${app.taskId}`} className="font-medium hover:text-[#087F5B] dark:hover:text-[#34D399]">
                            {app.taskTitle}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-xs">{app.workerName}</td>
                        <td className="py-3 px-4"><StatusText status={app.status} /></td>
                        <td className="py-3 px-4 text-xs tabular-nums">{formatShortDate(app.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'reviews' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {reviews.length === 0 ? (
                <div className="p-6 text-sm text-[#087F5B]">No reviews posted yet.</div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                        <span className="font-medium text-[#064E3B] dark:text-[#ECFDF5]">{rev.reviewerName}</span>
                        <span>·</span>
                        <RatingInline avg={rev.rating} />
                        <span>·</span>
                        <span>{rev.taskTitle}</span>
                        <span>·</span>
                        <span>{formatShortDate(rev.createdAt)}</span>
                      </div>
                      {rev.comment && <p className="text-sm">{rev.comment}</p>}
                    </div>
                    <Button variant="danger" size="sm" onClick={() => void handleDeleteReview(rev.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </Button>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'reports' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {reports.length === 0 ? (
                <div className="p-6 text-sm text-[#087F5B]">No reports in inbox.</div>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#087F5B]">
                        <span className="capitalize">{r.targetType}</span> · <StatusText status={r.status} /> · {formatShortDate(r.createdAt)}
                      </div>
                      <div className="font-medium">{r.reason} — {r.targetLabel}</div>
                      <div className="text-xs text-[#087F5B]">{r.details}</div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button variant="secondary" size="sm" onClick={async () => { await adminUpdateReportStatus(r.id, 'investigating', 'Under review', adminUid, adminEmail); await loadData(); }}>
                        Investigate
                      </Button>
                      <Button size="sm" onClick={async () => { await adminUpdateReportStatus(r.id, 'resolved', 'Resolved by moderator', adminUid, adminEmail); await loadData(); }}>
                        Resolve
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'disputes' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {disputes.length === 0 ? (
                <div className="p-6 text-sm text-[#087F5B]">No disputes open.</div>
              ) : (
                disputes.map((d) => (
                  <div key={d.id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold">{d.taskTitle}</div>
                      <StatusText status={d.status} />
                    </div>
                    <div className="text-sm">{d.reason}</div>
                    <div className="text-xs text-[#087F5B]">{d.evidenceNote}</div>
                    {['open', 'investigating'].includes(d.status) && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={async () => { await adminResolveDispute(d, 'resolved_worker', 'Work verified; completed for provider', adminUid, adminEmail); await loadData(); }}>
                          Favor Provider
                        </Button>
                        <Button variant="secondary" size="sm" onClick={async () => { await adminResolveDispute(d, 'resolved_customer', 'Request cancelled in favor of seeker', adminUid, adminEmail); await loadData(); }}>
                          Favor Seeker
                        </Button>
                        <Button variant="ghost" size="sm" onClick={async () => { await adminResolveDispute(d, 'dismissed', 'Insufficient evidence', adminUid, adminEmail); await loadData(); }}>
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : tab === 'categories' ? (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-semibold">Active categories ({categories.length})</h2>
                  <p className="text-xs text-[#087F5B]">Initialize or sync the 8 default Nirvor service categories in Firestore.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={async () => { await seedDefaultCategories(); setToast({ message: 'Default service categories synced.', type: 'success' }); await loadData(); }}>
                  Sync defaults
                </Button>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {suggestions.length === 0 ? (
                  <div className="p-6 text-sm text-[#087F5B]">No pending category suggestions.</div>
                ) : (
                  suggestions.map((s) => (
                    <div key={s.id} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-[#087F5B]">{s.reason} · by {s.suggestedByName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText status={s.status} />
                        {s.status === 'pending' && (
                          <>
                            <Button size="sm" onClick={async () => { await adminReviewCategorySuggestion(s, true, 'Approved', adminUid, adminEmail); await loadData(); }}>
                              Approve
                            </Button>
                            <Button variant="danger" size="sm" onClick={async () => { await adminReviewCategorySuggestion(s, false, 'Not needed yet', adminUid, adminEmail); await loadData(); }}>
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : tab === 'verification' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {verifications.length === 0 ? (
                <div className="p-6 text-sm text-[#087F5B]">No identity verification submissions.</div>
              ) : (
                verifications.map((v) => (
                  <div key={v.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-semibold">{v.userName} · ID {v.studentIdNumber}</div>
                      <div className="text-xs text-[#087F5B]">{v.department} · {v.semester} · <StatusText status={v.status} /></div>
                      {v.note && <div className="text-xs">{v.note}</div>}
                    </div>
                    {v.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={async () => { await adminReviewVerification(v, true, 'Verified ID', adminUid, adminEmail); await loadData(); }}>
                          Verify
                        </Button>
                        <Button variant="danger" size="sm" onClick={async () => { await adminReviewVerification(v, false, 'Invalid document', adminUid, adminEmail); await loadData(); }}>
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          ) : tab === 'admins' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleAddAdmin} className="lg:col-span-5 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 space-y-4">
                <h2 className="font-semibold">Assign administrator role</h2>
                <Field label="User Firebase UID">
                  <Input value={newAdminUid} onChange={(e) => setNewAdminUid(e.target.value)} required />
                </Field>
                <Field label="Email">
                  <Input type="email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} required />
                </Field>
                <Field label="Display name">
                  <Input value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} />
                </Field>
                <Field label="Role">
                  <Select value={newAdminRole} onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}>
                    <option value="super_admin">Super Admin</option>
                    <option value="moderator">Moderator</option>
                    <option value="support_admin">Support Admin</option>
                  </Select>
                </Field>
                <Button type="submit" className="w-full">Save admin role</Button>
              </form>
              <div className="lg:col-span-7 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {admins.map((a) => (
                  <div key={a.uid} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="font-medium">{a.displayName}</div>
                      <div className="text-xs text-[#087F5B]">{a.email}</div>
                    </div>
                    <span className="text-xs font-medium capitalize text-[#087F5B] dark:text-[#34D399]">
                      {a.adminRole.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'audit' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#087F5B]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Action</th>
                    <th className="py-3 px-4 font-medium">Admin</th>
                    <th className="py-3 px-4 font-medium">Reason</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 px-4 font-mono text-xs">{l.action}</td>
                      <td className="py-3 px-4 text-xs">{l.adminEmail}</td>
                      <td className="py-3 px-4 text-xs">{l.reason}</td>
                      <td className="py-3 px-4 text-xs tabular-nums">{formatShortDate(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <form onSubmit={handleSaveSettings} className="max-w-2xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5">
              <h2 className="text-lg font-semibold">Platform settings</h2>
              <Field label="Minimum expected budget (৳)">
                <Input
                  type="number"
                  min={1}
                  value={settingsDraft.minBudget}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, minBudget: Number(e.target.value) })}
                />
              </Field>

              <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-3">
                <h3 className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">Site announcement banner</h3>
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settingsDraft.announcementActive)}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementActive: e.target.checked })}
                    className="h-4 w-4 accent-[#087F5B] rounded"
                  />
                  <span>Show announcement banner at top of site</span>
                </label>
                <Field label="Announcement message" hint="Up to 200 characters. Users can dismiss it per session.">
                  <Input
                    value={settingsDraft.announcementText || ''}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })}
                    placeholder="e.g., Welcome to Nirvor — free to post and apply during launch!"
                    maxLength={200}
                  />
                </Field>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit">Save settings</Button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Suspend modal */}
      <Modal open={Boolean(suspendTarget)} title={suspendTarget?.isSuspended ? 'Restore user' : 'Suspend user'} onClose={() => setSuspendTarget(null)}>
        <form onSubmit={handleConfirmSuspend} className="space-y-4">
          <p className="text-sm text-[#087F5B]">Target: <strong>{suspendTarget?.displayName}</strong></p>
          <Field label="Audit log reason">
            <Textarea rows={3} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSuspendTarget(null)}>Cancel</Button>
            <Button type="submit" variant={suspendTarget?.isSuspended ? 'primary' : 'danger'}>Confirm</Button>
          </div>
        </form>
      </Modal>

      {/* Delete task confirmation modal */}
      <Modal
        open={Boolean(deleteTaskTarget)}
        title="Delete this service request permanently?"
        onClose={() => !deletingTask && setDeleteTaskTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            This will permanently delete <strong>{deleteTaskTarget?.title}</strong> along with its comments, applications, and any tracking session, and record an audit log entry.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" disabled={deletingTask} onClick={() => setDeleteTaskTarget(null)}>
              Keep request
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deletingTask}
              onClick={async () => {
                if (!firebaseUser || !deleteTaskTarget) return;
                setDeletingTask(true);
                try {
                  await adminDeleteTask(
                    deleteTaskTarget.id,
                    firebaseUser.uid,
                    firebaseUser.email || '',
                    deleteTaskTarget.title,
                  );
                  setDeleteTaskTarget(null);
                  setToast({ message: 'Service request deleted permanently.', type: 'success' });
                  await loadData();
                } catch (err) {
                  let msg = err instanceof Error ? err.message : 'Could not delete request.';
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
                  setDeletingTask(false);
                }
              }}
            >
              {deletingTask ? 'Deleting...' : 'Delete permanently'}
            </Button>
          </div>
        </div>
      </Modal>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
