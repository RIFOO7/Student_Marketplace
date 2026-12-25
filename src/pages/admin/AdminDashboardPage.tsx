import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Download,
  FileWarning,
  FolderKanban,
  LayoutDashboard,
  Scale,
  ScrollText,
  Settings,
  Shield,
  Users,
  Wallet,
  Briefcase,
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
import { SEU_DEPARTMENTS, formatBDT, formatShortDate } from '../../lib/constants';
import {
  adminAddRole,
  adminAdjustTokens,
  adminDeleteTask,
  adminFetchOverviewData,
  adminResolveDispute,
  adminReviewCategorySuggestion,
  adminReviewVerification,
  adminSaveSettings,
  adminToggleUserSuspension,
  adminUpdateReportStatus,
  adminVerifyPayment,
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
  Category,
  CategorySuggestion,
  DisputeItem,
  PaymentRecord,
  PlatformSettings,
  ReportItem,
  StudentVerification,
  TaskItem,
  TokenTransaction,
  UserProfile,
} from '../../types/domain';
import { Button, Field, Input, Modal, Select, StatusText, Textarea, Toast } from '../../components/ui';

type AdminTab =
  | 'overview'
  | 'users'
  | 'tasks'
  | 'finance'
  | 'transactions'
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
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([]);
  const [verifications, setVerifications] = useState<StudentVerification[]>([]);
  const [transactions, setTransactions] = useState<TokenTransaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [userDeptFilter, setUserDeptFilter] = useState('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');

  // Action modal
  const [adjustTarget, setAdjustTarget] = useState<UserProfile | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('10');
  const [adjustReason, setAdjustReason] = useState('');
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
      setPayments(overview.payments);
      setReports(overview.reports);
      setDisputes(overview.disputes);
      setSuggestions(overview.suggestions);
      setVerifications(overview.verifications);
      setTransactions(overview.transactions);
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
  const deptChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    users.forEach((u) => {
      const key = u.department.split('(')[0].trim().slice(0, 18) || 'Other';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, students]) => ({ name, students }))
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
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] dark:bg-[#111C19] text-sm text-[#64748B]">
        Checking administrator permissions...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAF8] dark:bg-[#111C19]">
        <div className="max-w-md w-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-8 text-center space-y-4">
          <Shield className="w-8 h-8 mx-auto text-[#087F5B] dark:text-[#34D399]" />
          <h1 className="text-xl font-bold text-[#1F2937] dark:text-[#ECFDF5]">NIRVOR Admin Console</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Sign in with an authorized administrator account to access platform moderation, verification, and finance controls.
          </p>
          <Button className="w-full" onClick={() => void signInGoogle()}>Sign in with Google</Button>
          <Link to="/" className="block text-xs text-[#64748B] hover:underline">Back to marketplace</Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAF8] dark:bg-[#111C19]">
        <div className="max-w-md w-full bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#DC2626]">Access denied</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Your account ({firebaseUser.email}) does not have administrator permissions. All admin actions are enforced on the server by Firestore security rules.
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

  const exportTransactionsCsv = () => {
    const headers = ['id', 'userId', 'type', 'amount', 'balanceAfter', 'description', 'date'];
    const rows = transactions.map((tx) => [
      tx.id,
      tx.userId,
      tx.type,
      String(tx.amount),
      String(tx.balanceAfter),
      `"${(tx.description || '').replace(/"/g, '""')}"`,
      formatShortDate(tx.createdAt),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nirvor-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'tasks', label: 'Tasks', icon: Briefcase },
    { id: 'finance', label: 'Wallet & Finance', icon: Wallet },
    { id: 'transactions', label: 'Transactions', icon: Activity },
    { id: 'reports', label: 'Reports', icon: FileWarning },
    { id: 'disputes', label: 'Disputes', icon: Scale },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'verification', label: 'Verification', icon: BadgeCheck },
    { id: 'admins', label: 'Administrators', icon: Shield },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const verifiedRevenue = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, p) => acc + p.amountBdt, 0);
  const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;
  const openDisputesCount = disputes.filter((d) => d.status === 'open' || d.status === 'investigating').length;
  const pendingSugCount = suggestions.filter((s) => s.status === 'pending').length;

  const filteredUsers = users.filter((u) => {
    if (userDeptFilter !== 'all' && u.department !== userDeptFilter) return false;
    if (userSearch && !u.displayName.toLowerCase().includes(userSearch.toLowerCase()) && !u.uid.includes(userSearch)) {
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
    await adminToggleUserSuspension(suspendTarget.uid, !suspendTarget.isSuspended, suspendReason || 'Admin action', adminUid, adminEmail);
    setSuspendTarget(null);
    setSuspendReason('');
    setToast({ message: 'User status updated and logged.', type: 'success' });
    await loadData();
  };

  const handleConfirmAdjust = async (e: FormEvent) => {
    e.preventDefault();
    if (!adjustTarget || !adjustReason.trim()) return;
    const delta = Number(adjustDelta);
    if (!Number.isFinite(delta) || delta === 0) return;
    await adminAdjustTokens(adjustTarget.uid, delta, adjustReason.trim(), adminUid, adminEmail);
    setAdjustTarget(null);
    setAdjustReason('');
    setToast({ message: 'Token balance adjusted and audit log recorded.', type: 'success' });
    await loadData();
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const safeWelcome = Math.min(5, Math.max(0, Math.round(Number(settingsDraft.welcomeTokens ?? 5))));
      await adminSaveSettings({ ...settingsDraft, welcomeTokens: safeWelcome }, adminUid, adminEmail);
      setSettingsDraft((prev) => ({ ...prev, welcomeTokens: safeWelcome }));
      setToast({ message: 'Platform settings saved and audited.', type: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save platform settings.';
      setToast({ message, type: 'error' });
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    await adminAddRole(newAdminUid.trim(), newAdminEmail.trim(), newAdminName.trim() || newAdminEmail.trim(), newAdminRole, adminUid, adminEmail);
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    setToast({ message: 'Administrator role assigned.', type: 'success' });
    await loadData();
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAF8] dark:bg-[#111C19] text-[#1F2937] dark:text-[#ECFDF5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#16241F]">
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
                    ? 'bg-[#D1FAE5]/70 text-[#064E3B] dark:bg-[#064E3B] dark:text-[#D1FAE5]'
                    : 'text-[#64748B] hover:text-[#1F2937] hover:bg-[#F8FAF8] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#1C2C26]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-2 text-xs">
          <div className="font-medium text-[#1F2937] dark:text-[#ECFDF5] truncate">{adminEmail}</div>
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
        <header className="h-14 px-4 sm:px-6 border-b border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#16241F] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Select
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
              className="lg:hidden py-1.5 text-xs max-w-[160px]"
              aria-label="Admin section"
            >
              {navItems.map((i) => (
                <option key={i.id} value={i.id}>{i.label}</option>
              ))}
            </Select>
            <h1 className="text-base font-semibold capitalize truncate">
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
                  { label: 'Total tasks', value: tasks.length },
                  { label: 'Verified top-ups', value: formatBDT(verifiedRevenue) },
                  { label: 'Pending queues', value: pendingReportsCount + openDisputesCount + pendingSugCount },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-5">
                    <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{kpi.label}</div>
                    <div className="text-2xl font-bold tabular-nums mt-1">{kpi.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5">
                  <h2 className="text-sm font-semibold mb-4">Users by department</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={deptChartData}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="students" fill="#087F5B" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5">
                  <h2 className="text-sm font-semibold mb-4">Tasks by lifecycle status</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                        <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#10B981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'users' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Input placeholder="Search name or UID..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="sm:max-w-xs" />
                <Select value={userDeptFilter} onChange={(e) => setUserDeptFilter(e.target.value)} className="sm:max-w-xs">
                  <option value="all">All departments</option>
                  {SEU_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Student</th>
                      <th className="py-3 px-4 font-medium">Department / Sem</th>
                      <th className="py-3 px-4 font-medium">Verified</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 px-4">
                          <div className="font-medium">{u.displayName}</div>
                          <div className="text-xs font-mono text-[#64748B] dark:text-[#A7B9B0]">{u.uid.slice(0, 14)}…</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#A7B9B0]">
                          {u.department} · {u.semester}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {u.isIdVerified ? 'ID Verified' : u.isUniversityVerified ? 'Email Verified' : 'Unverified'}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <StatusText status={u.isSuspended ? 'cancelled' : 'verified'} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <Button variant="secondary" size="sm" onClick={() => setAdjustTarget(u)}>Tokens</Button>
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
                <Input placeholder="Search task title..." value={taskSearch} onChange={(e) => setTaskSearch(e.target.value)} className="sm:max-w-xs" />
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
                      <th className="py-3 px-4 font-medium">Customer</th>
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
                                  setToast({ message: 'Task cancelled by admin.', type: 'success' });
                                  await loadData();
                                } catch (err) {
                                  setToast({
                                    message: err instanceof Error ? err.message : 'Could not cancel task.',
                                    type: 'error',
                                  });
                                }
                              }}
                            >
                              Cancel
                            </Button>
                          )}
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTaskTarget(t)}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'finance' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Student / TrxID</th>
                    <th className="py-3 px-4 font-medium">Method</th>
                    <th className="py-3 px-4 font-medium text-right">Amount</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                  {payments.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-[#64748B]">No payment verification requests.</td></tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="font-medium">{p.userName}</div>
                          <div className="text-xs font-mono text-[#64748B]">{p.trxId} · {p.senderPhone}</div>
                        </td>
                        <td className="py-3 px-4 uppercase text-xs">{p.method}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{formatBDT(p.amountBdt)}</td>
                        <td className="py-3 px-4"><StatusText status={p.status} /></td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {p.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                onClick={async () => {
                                  await adminVerifyPayment(p, true, 'Verified manually', adminUid, adminEmail);
                                  setToast({ message: `Verified ${p.trxId} and credited tokens.`, type: 'success' });
                                  await loadData();
                                }}
                              >
                                Approve
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={async () => {
                                  await adminVerifyPayment(p, false, 'Could not verify TrxID', adminUid, adminEmail);
                                  setToast({ message: `Rejected ${p.trxId}.`, type: 'success' });
                                  await loadData();
                                }}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : tab === 'transactions' ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button variant="secondary" size="sm" onClick={exportTransactionsCsv}>
                  <Download className="w-4 h-4" />
                  <span>Export CSV</span>
                </Button>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Type</th>
                      <th className="py-3 px-4 font-medium">Description</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                      <th className="py-3 px-4 font-medium text-right">Balance</th>
                      <th className="py-3 px-4 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 px-4 capitalize text-xs">{tx.type.replace(/_/g, ' ')}</td>
                        <td className="py-3 px-4 text-xs">{tx.description}</td>
                        <td className={`py-3 px-4 text-right font-mono tabular-nums ${tx.amount >= 0 ? 'text-[#087F5B]' : 'text-[#DC2626]'}`}>
                          {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{tx.balanceAfter}</td>
                        <td className="py-3 px-4 text-xs tabular-nums">{formatShortDate(tx.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'reports' ? (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
              {reports.length === 0 ? (
                <div className="p-6 text-sm text-[#64748B]">No reports in inbox.</div>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#64748B]">
                        <span className="capitalize">{r.targetType}</span> · <StatusText status={r.status} /> · {formatShortDate(r.createdAt)}
                      </div>
                      <div className="font-medium">{r.reason} — {r.targetLabel}</div>
                      <div className="text-xs text-[#64748B]">{r.details}</div>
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
                <div className="p-6 text-sm text-[#64748B]">No disputes open.</div>
              ) : (
                disputes.map((d) => (
                  <div key={d.id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold">{d.taskTitle}</div>
                      <StatusText status={d.status} />
                    </div>
                    <div className="text-sm">{d.reason}</div>
                    <div className="text-xs text-[#64748B]">{d.evidenceNote}</div>
                    {['open', 'investigating'].includes(d.status) && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" onClick={async () => { await adminResolveDispute(d, 'resolved_worker', 'Work verified; completed for worker', adminUid, adminEmail); await loadData(); }}>
                          Favor Worker
                        </Button>
                        <Button variant="secondary" size="sm" onClick={async () => { await adminResolveDispute(d, 'resolved_customer', 'Task cancelled in favor of customer', adminUid, adminEmail); await loadData(); }}>
                          Favor Customer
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
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">Active categories ({categories.length})</h2>
                  <p className="text-xs text-[#64748B]">Initialize or restore default campus categories in Firestore.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={async () => { await seedDefaultCategories(); setToast({ message: 'Default categories seeded.', type: 'success' }); await loadData(); }}>
                  Sync defaults
                </Button>
              </div>
              <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {suggestions.length === 0 ? (
                  <div className="p-6 text-sm text-[#64748B]">No pending category suggestions.</div>
                ) : (
                  suggestions.map((s) => (
                    <div key={s.id} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-[#64748B]">{s.reason} · by {s.suggestedByName}</div>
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
                <div className="p-6 text-sm text-[#64748B]">No Student ID verification submissions.</div>
              ) : (
                verifications.map((v) => (
                  <div key={v.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-semibold">{v.userName} · ID {v.studentIdNumber}</div>
                      <div className="text-xs text-[#64748B]">{v.department} · {v.semester} · <StatusText status={v.status} /></div>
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
                    <option value="finance_admin">Finance Admin</option>
                  </Select>
                </Field>
                <Button type="submit" className="w-full">Save admin role</Button>
              </form>
              <div className="lg:col-span-7 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                {admins.map((a) => (
                  <div key={a.uid} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="font-medium">{a.displayName}</div>
                      <div className="text-xs text-[#64748B]">{a.email}</div>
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
                <thead className="border-b border-[#E2E8E5] dark:border-[#344A40] text-xs text-[#64748B]">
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
            <form onSubmit={handleSaveSettings} className="max-w-2xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-semibold">Platform token & lifecycle settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Minimum budget (৳)">
                  <Input type="number" value={settingsDraft.minBudget} onChange={(e) => setSettingsDraft({ ...settingsDraft, minBudget: Number(e.target.value) })} />
                </Field>
                <Field label="Welcome tokens" hint="Max 5 tokens (university emails only — synced with database rules).">
                  <Input
                    type="number"
                    min={0}
                    max={5}
                    value={settingsDraft.welcomeTokens}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        welcomeTokens: Math.min(5, Math.max(0, Number(e.target.value))),
                      })
                    }
                  />
                </Field>
                <Field label="Posting fee (%)">
                  <Input type="number" value={settingsDraft.postingFeePercent} onChange={(e) => setSettingsDraft({ ...settingsDraft, postingFeePercent: Number(e.target.value) })} />
                </Field>
                <Field label="Application fee (%)" hint="Currently free (0 tokens) — solvers do not need tokens to apply.">
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    value={settingsDraft.applicationFeePercent}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, applicationFeePercent: Math.max(0, Number(e.target.value)) })}
                  />
                </Field>
                <Field label="Completion reward (%)">
                  <Input type="number" value={settingsDraft.completionRewardPercent} onChange={(e) => setSettingsDraft({ ...settingsDraft, completionRewardPercent: Number(e.target.value) })} />
                </Field>
                <Field label="Token expiry (days)">
                  <Input type="number" value={settingsDraft.tokenExpiryDays} onChange={(e) => setSettingsDraft({ ...settingsDraft, tokenExpiryDays: Number(e.target.value) })} />
                </Field>
              </div>

              <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-3">
                <h3 className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">Campus announcement banner</h3>
                <label className="flex items-center gap-2.5 text-sm text-[#1F2937] dark:text-[#ECFDF5] cursor-pointer">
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
                    placeholder="e.g., Midterm Week: Lab report & tutoring requests open early!"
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
          <p className="text-sm text-[#64748B]">Target: <strong>{suspendTarget?.displayName}</strong></p>
          <Field label="Audit log reason">
            <Textarea rows={3} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSuspendTarget(null)}>Cancel</Button>
            <Button type="submit" variant={suspendTarget?.isSuspended ? 'primary' : 'danger'}>Confirm</Button>
          </div>
        </form>
      </Modal>

      {/* Adjust tokens modal */}
      <Modal open={Boolean(adjustTarget)} title="Adjust user token balance" onClose={() => setAdjustTarget(null)}>
        <form onSubmit={handleConfirmAdjust} className="space-y-4">
          <p className="text-sm text-[#64748B]">User: <strong>{adjustTarget?.displayName}</strong></p>
          <Field label="Token delta (use negative to deduct)">
            <Input type="number" value={adjustDelta} onChange={(e) => setAdjustDelta(e.target.value)} required />
          </Field>
          <Field label="Mandatory audit reason">
            <Textarea rows={2} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAdjustTarget(null)}>Cancel</Button>
            <Button type="submit">Apply adjustment</Button>
          </div>
        </form>
      </Modal>

      {/* Delete task confirmation modal */}
      <Modal
        open={Boolean(deleteTaskTarget)}
        title="Delete this post permanently?"
        onClose={() => !deletingTask && setDeleteTaskTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            This will permanently delete <strong>{deleteTaskTarget?.title}</strong> along with its comments, applications, and any delivery session, and log the action in the admin audit log.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={deletingTask}
              onClick={() => setDeleteTaskTarget(null)}
            >
              Keep post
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
                  setToast({ message: 'Task deleted permanently.', type: 'success' });
                  await loadData();
                } catch (err) {
                  let msg = err instanceof Error ? err.message : 'Could not delete task.';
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
