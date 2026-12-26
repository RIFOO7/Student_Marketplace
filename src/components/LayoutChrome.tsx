import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Bell, Briefcase, Compass, Eye, EyeOff, Home, LogOut, Megaphone, MessageSquare, Plus, User, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  formatShortDate,
  isUniversityEmail,
  isUsernameAuthEmail,
  isValidUsernameHandle,
  normalizeUsername,
  SEU_DEPARTMENTS,
  SEU_SEMESTERS,
} from '../lib/constants';
import { fetchNotifications, markAllNotificationsRead } from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences, type ActiveRole } from '../lib/preferences';
import type { AppNotification } from '../types/domain';
import { Button, Field, Input, Modal, Select, Textarea } from './ui';
import { NirvorLogo } from './NirvorLogo';

export function RoleSignInModal() {
  const {
    signInModalOpen,
    signInModalRedirect,
    closeSignInModal,
    enterGuestMode,
    signInGoogle,
    signInWithUsername,
    signUpWithUsername,
  } = useAuth();
  const { setActiveRole, t } = usePreferences();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<'username' | 'google'>('username');
  const [usernameMode, setUsernameMode] = useState<'login' | 'signup'>('login');
  const [busyRole, setBusyRole] = useState<ActiveRole | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [hideRealName, setHideRealName] = useState(false);
  const [department, setDepartment] = useState<string>(SEU_DEPARTMENTS[0]);
  const [semester, setSemester] = useState<string>(SEU_SEMESTERS[0]);
  const [phone, setPhone] = useState('');

  const resetFormError = () => setAuthError('');

  const formatAuthError = (err: unknown, context: 'google' | 'username' = 'google'): string => {
    const code = (err as { code?: string } | null)?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return '';
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      return `Sign-in is blocked for "${host}". Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (code === 'auth/popup-blocked') {
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return context === 'username'
        ? 'Username sign-in is not enabled yet. Turn on Email/Password under Firebase Console → Authentication → Sign-in method.'
        : 'Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect username or password. Double-check your details or create a new account.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'That username is already registered. Switch to Log in or choose a different username.';
    }
    if (code === 'auth/weak-password') {
      return 'Password is too weak. Use at least 6 characters.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a few minutes and try again.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error while contacting authentication. Check your connection and try again.';
    }
    return err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
  };

  const handleChooseGoogle = async (role: ActiveRole) => {
    setActiveRole(role);
    setBusyRole(role);
    setAuthError('');
    try {
      await signInGoogle();
      closeSignInModal();
      navigate(signInModalRedirect || (role === 'requester' ? '/post-task' : '/explore'));
    } catch (err) {
      const message = formatAuthError(err, 'google');
      if (message) setAuthError(message);
    } finally {
      setBusyRole(null);
    }
  };

  const handleUsernameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanHandle = normalizeUsername(username);
    if (!isValidUsernameHandle(cleanHandle)) {
      setAuthError('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
      return;
    }
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }
    if (usernameMode === 'signup') {
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
      if (!hideRealName && !fullName.trim()) {
        setAuthError('Please enter your full name or choose to hide your real name.');
        return;
      }
    }

    setSubmitting(true);
    setAuthError('');
    try {
      if (usernameMode === 'login') {
        await signInWithUsername(cleanHandle, password);
      } else {
        await signUpWithUsername({
          username: cleanHandle,
          password,
          fullName: fullName.trim(),
          hideRealName,
          department,
          semester,
          phone: phone.trim(),
        });
      }
      setPassword('');
      setConfirmPassword('');
      closeSignInModal();
      navigate(signInModalRedirect || '/explore');
    } catch (err) {
      const message = formatAuthError(err, 'username');
      if (message) setAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = () => {
    enterGuestMode();
    closeSignInModal();
    if (signInModalRedirect) navigate(signInModalRedirect);
    else navigate('/explore');
  };

  const isBusy = busyRole !== null || submitting;

  return (
    <Modal open={signInModalOpen} title={t.signIn} onClose={closeSignInModal}>
      <div className="space-y-4">
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFF3F0] dark:bg-[#16241F]"
          role="tablist"
          aria-label="Sign-in method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'username'}
            onClick={() => {
              setAuthTab('username');
              resetFormError();
            }}
            className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              authTab === 'username'
                ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
            }`}
          >
            Username
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'google'}
            onClick={() => {
              setAuthTab('google');
              resetFormError();
            }}
            className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              authTab === 'google'
                ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
            }`}
          >
            Google
          </button>
        </div>

        {authTab === 'username' ? (
          <form onSubmit={handleUsernameSubmit} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#E2E8E5] dark:border-[#344A40]">
              <button
                type="button"
                onClick={() => {
                  setUsernameMode('login');
                  resetFormError();
                }}
                className={`text-sm font-semibold pb-2 -mb-[5px] border-b-2 transition-colors cursor-pointer ${
                  usernameMode === 'login'
                    ? 'border-[#087F5B] text-[#064E3B] dark:border-[#34D399] dark:text-[#ECFDF5]'
                    : 'border-transparent text-[#64748B] dark:text-[#A7B9B0]'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setUsernameMode('signup');
                  resetFormError();
                }}
                className={`text-sm font-semibold pb-2 -mb-[5px] border-b-2 transition-colors cursor-pointer ${
                  usernameMode === 'signup'
                    ? 'border-[#087F5B] text-[#064E3B] dark:border-[#34D399] dark:text-[#ECFDF5]'
                    : 'border-transparent text-[#64748B] dark:text-[#A7B9B0]'
                }`}
              >
                Create account
              </button>
            </div>

            <Field
              label="Username"
              hint={usernameMode === 'signup' ? 'Lowercase letters, numbers, or underscores (3–30 chars).' : undefined}
            >
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748B] dark:text-[#A7B9B0] select-none">
                  @
                </span>
                <Input
                  value={username}
                  onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                  placeholder="e.g., tanvir_cse"
                  autoComplete="username"
                  maxLength={30}
                  className="pl-8"
                  required
                />
              </div>
            </Field>

            <Field label="Password">
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={usernameMode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  autoComplete={usernameMode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={usernameMode === 'signup' ? 6 : undefined}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1F2937] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </Field>

            {usernameMode === 'signup' && (
              <div className="space-y-3.5">
                <Field label="Confirm password">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </Field>

                <Field label={hideRealName ? 'Full name (optional)' : 'Full name'}>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Tanvir Ahmed"
                    maxLength={100}
                    required={!hideRealName}
                  />
                </Field>

                <label className="flex items-start gap-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideRealName}
                    onChange={(e) => setHideRealName(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#087F5B] rounded"
                  />
                  <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                    <span className="block text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
                      Hide my real name publicly
                    </span>
                    {username ? `Show @${username} across NIRVOR.` : 'Show @username instead of your real name.'}
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Department">
                    <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                      {SEU_DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Semester">
                    <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
                      {SEU_SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label="Phone (optional, private)">
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    maxLength={32}
                  />
                </Field>

                <p className="rounded-lg bg-[#ECFDF5] dark:bg-[#13261F] px-3 py-2 text-xs text-[#064E3B] dark:text-[#D1FAE5]">
                  Username accounts start with 0 tokens and can apply to solve tasks for free. Free welcome tokens and university badges require verified Google university sign-in.
                </p>
              </div>
            )}

            <Button type="submit" disabled={isBusy} className="w-full">
              {submitting
                ? usernameMode === 'login'
                  ? 'Logging in...'
                  : 'Creating account...'
                : usernameMode === 'login'
                ? 'Log in'
                : 'Create account'}
            </Button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleChooseGoogle('requester')}
              className="group text-left rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] hover:border-[#087F5B] dark:hover:border-[#10B981] hover:bg-white dark:hover:bg-[#1C2C26] p-4 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex flex-col gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
                <Briefcase className="w-5 h-5" />
              </span>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  <span>{t.loginAsRequester}</span>
                  <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{t.requesterDesc}</p>
              </div>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleChooseGoogle('solver')}
              className="group text-left rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] hover:border-[#087F5B] dark:hover:border-[#10B981] hover:bg-white dark:hover:bg-[#1C2C26] p-4 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex flex-col gap-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </span>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  <span>{t.loginAsSolver}</span>
                  <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{t.solverDesc}</p>
              </div>
            </button>
          </div>
        )}

        {authError && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 leading-relaxed">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={handleGuest}
          className="group w-full flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBD5D0] dark:border-[#344A40] hover:border-[#087F5B] dark:hover:border-[#10B981] bg-transparent hover:bg-[#ECFDF5]/60 dark:hover:bg-[#16241F] px-4 py-3 text-left transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Eye className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                {t.viewAsGuest}
              </span>
              <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                {t.guestDesc}
              </span>
            </span>
          </span>
          <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>

        <p className="text-xs text-center text-[#64748B] dark:text-[#A7B9B0]">
          {t.roleSwitchNote}
        </p>
      </div>
    </Modal>
  );
}

export function AppHeader() {
  const { firebaseUser, isGuest, isAdmin, settings, unreadNotifications, openSignInModal, exitGuestMode, logOutUser } = useAuth();
  const { t } = usePreferences();
  const navigate = useNavigate();
  const bellRef = useRef<HTMLDivElement>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifList, setNotifList] = useState<AppNotification[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState('');

  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [notifOpen]);

  const handleToggleBell = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && firebaseUser?.uid) {
      setNotifLoading(true);
      try {
        const items = await fetchNotifications(firebaseUser.uid);
        setNotifList(items.slice(0, 12));
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (!firebaseUser?.uid) return;
    await markAllNotificationsRead(firebaseUser.uid);
    setNotifList((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleLogOut = async () => {
    setNotifOpen(false);
    await logOutUser();
    navigate('/');
  };

  const showAnnouncement = Boolean(
    settings.announcementActive &&
      settings.announcementText?.trim() &&
      dismissedBanner !== settings.announcementText.trim(),
  );

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'text-[#087F5B] dark:text-[#34D399]'
        : 'text-[#64748B] hover:text-[#1F2937] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5]'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8]/95 dark:bg-[#111C19]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Custom Brand Emblem & Wordmark */}
          <Link to="/" className="group whitespace-nowrap shrink-0" aria-label={t.brand}>
            <NirvorLogo size="md" />
          </Link>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6">
            <NavLink to="/explore" className={linkCls}>
              {t.navExplore}
            </NavLink>
            <NavLink to="/my-tasks" className={linkCls}>
              {t.navMyTasks}
            </NavLink>
            <NavLink to="/delivery" className={linkCls}>
              {t.navDelivery}
            </NavLink>
            <NavLink to="/messages" className={linkCls}>
              {t.navMessages}
            </NavLink>
            <NavLink to="/wallet" className={linkCls}>
              {t.navWallet}
            </NavLink>
            <NavLink to="/profile" className={linkCls}>
              {t.navProfile}
              {unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkCls}>
                {t.navAdmin}
              </NavLink>
            )}
          </nav>

          {/* Zone 3: Primary action + notification bell + log out */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {firebaseUser ? (
              <>
                <div ref={bellRef} className="relative">
                  <button
                    type="button"
                    onClick={() => void handleToggleBell()}
                    aria-label="Notifications"
                    title="Notifications"
                    className="relative p-2 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#EFF3F0] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#087F5B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                          Notifications
                        </span>
                        {notifList.some((n) => !n.read) && (
                          <button
                            type="button"
                            onClick={() => void handleMarkAllRead()}
                            className="text-[11px] font-medium text-[#087F5B] dark:text-[#34D399] hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8E5] dark:divide-[#344A40]">
                        {notifLoading ? (
                          <div className="p-4 text-xs text-[#64748B] dark:text-[#A7B9B0]">Loading...</div>
                        ) : notifList.length === 0 ? (
                          <div className="p-5 text-xs text-center text-[#64748B] dark:text-[#A7B9B0]">
                            You are all caught up.
                          </div>
                        ) : (
                          notifList.map((n) => (
                            <Link
                              key={n.id}
                              to={n.link || '/profile'}
                              onClick={() => setNotifOpen(false)}
                              className={`block px-4 py-3 hover:bg-[#F8FAF8] dark:hover:bg-[#243831]/60 ${
                                !n.read ? 'bg-[#ECFDF5]/60 dark:bg-[#13261F]' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#1F2937] dark:text-[#ECFDF5] truncate">
                                  {n.title}
                                </span>
                                <span className="text-[10px] text-[#64748B] dark:text-[#A7B9B0] shrink-0">
                                  {formatShortDate(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] line-clamp-2 mt-0.5">
                                {n.body}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <Button size="sm" onClick={() => navigate('/post-task')}>
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.postTask}</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleLogOut()}
                  aria-label={t.signOut}
                  title={t.signOut}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden lg:inline">{t.signOut}</span>
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={() => openSignInModal()}>
                <span>{t.signIn}</span>
              </Button>
            )}
          </div>
        </div>
      </header>
      {showAnnouncement && (
        <div className="border-b border-[#FDE68A] dark:border-[#78350F] bg-[#FFFBEB] dark:bg-[#291F0F]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs text-[#92400E] dark:text-[#FDE68A]">
            <span className="inline-flex items-center gap-2 font-medium min-w-0">
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{settings.announcementText}</span>
            </span>
            <button
              type="button"
              onClick={() => setDismissedBanner(settings.announcementText?.trim() || '')}
              aria-label="Dismiss announcement"
              className="p-0.5 rounded hover:bg-[#FDE68A]/50 dark:hover:bg-[#78350F]/50 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      {isGuest && !firebaseUser && (
        <div className="border-b border-[#D1FAE5] dark:border-[#1E3B30] bg-[#ECFDF5] dark:bg-[#13261F]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#064E3B] dark:text-[#D1FAE5]">
            <span className="inline-flex items-center gap-2 font-medium">
              <Eye className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399] shrink-0" />
              <span>{t.guestBanner}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="secondary" onClick={exitGuestMode}>
                {t.exitGuest}
              </Button>
              <Button size="sm" onClick={() => openSignInModal()}>
                {t.signIn}
              </Button>
            </div>
          </div>
        </div>
      )}
      <RoleSignInModal />
    </>
  );
}

export function MobileBottomNav() {
  const { unreadNotifications } = useAuth();
  const { t } = usePreferences();
  const location = useLocation();
  if (location.pathname.startsWith('/admin')) return null;

  const items = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/explore', label: t.navExplore, icon: Compass },
    { to: '/my-tasks', label: t.navMyTasks, icon: Bell },
    { to: '/messages', label: t.navMessages, icon: MessageSquare },
    { to: '/profile', label: t.navProfile, icon: User, badge: unreadNotifications },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-15 border-t border-[#E2E8E5] dark:border-[#344A40] bg-white/95 dark:bg-[#1C2C26]/95 backdrop-blur-md grid grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
                isActive
                  ? 'text-[#087F5B] dark:text-[#34D399]'
                  : 'text-[#64748B] dark:text-[#A7B9B0]'
              }`
            }
          >
            <span className="relative">
              <Icon className="w-4.5 h-4.5" />
              {item.badge ? (
                <span className="absolute -top-1 -right-2 text-[9px] font-semibold bg-[#087F5B] text-white rounded-full px-1 tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </span>
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export function AppFooter() {
  const { theme, setTheme, language, setLanguage, t } = usePreferences();
  const { isAdmin } = useAuth();

  return (
    <footer className="border-t border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#16241F] pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <Link to="/" className="group inline-block">
              <NirvorLogo size="md" showSubtitle />
            </Link>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">{t.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#64748B] dark:text-[#A7B9B0]">
            <Link to="/explore" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.navExplore}</Link>
            <Link to="/delivery" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.navDelivery}</Link>
            <Link to="/wallet" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.navWallet}</Link>
            <Link to="/help" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.footerHelp}</Link>
            <Link to="/guidelines" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.footerGuidelines}</Link>
            <Link to="/terms" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.footerTerms}</Link>
            <Link to="/privacy" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">{t.footerPrivacy}</Link>
            {isAdmin && (
              <Link to="/admin" className="hover:text-[#087F5B] dark:hover:text-[#34D399] font-medium">
                {t.navAdmin}
              </Link>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E2E8E5] dark:border-[#344A40] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
            © {new Date().getFullYear()} NIRVOR (নির্ভর). Built for SEU students, Bangladesh.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFF3F0] dark:bg-[#1C2C26]" role="group" aria-label="Language switcher">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-white dark:bg-[#087F5B] text-[#1F2937] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-[#A7B9B0]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  language === 'bn'
                    ? 'bg-white dark:bg-[#087F5B] text-[#1F2937] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-[#A7B9B0]'
                }`}
              >
                বাংলা
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFF3F0] dark:bg-[#1C2C26]" role="group" aria-label="Theme switcher">
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`px-2.5 py-1 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
                    theme === mode
                      ? 'bg-white dark:bg-[#087F5B] text-[#1F2937] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-[#A7B9B0]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function OnboardingModal() {
  const { firebaseUser, profile, completeOnboarding, settings, logOutUser } = useAuth();
  const { t } = usePreferences();
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [username, setUsername] = useState('');
  const [hideRealName, setHideRealName] = useState(false);
  const [department, setDepartment] = useState<string>(SEU_DEPARTMENTS[0]);
  const [semester, setSemester] = useState<string>(SEU_SEMESTERS[0]);
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const shouldOpen = Boolean(firebaseUser && (!profile || !profile.onboardingCompleted));
  if (!shouldOpen) return null;

  const isPasswordAccount = isUsernameAuthEmail(firebaseUser?.email);
  const displayAccountLabel = isPasswordAccount
    ? `@${(firebaseUser?.email || '').split('@')[0]}`
    : firebaseUser?.email || '';
  const isUniEmail = !isPasswordAccount && Boolean(firebaseUser?.emailVerified) && isUniversityEmail(firebaseUser?.email);
  const welcomeGrant = Math.min(5, Math.max(0, Number(settings.welcomeTokens ?? 5)));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    const cleanHandle = username.trim() ? normalizeUsername(username) : '';
    if (cleanHandle && !isValidUsernameHandle(cleanHandle)) {
      setError('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
      return;
    }
    if (hideRealName && !cleanHandle) {
      setError('Choose a username to hide your real name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await completeOnboarding({
        displayName,
        username: cleanHandle,
        hideRealName,
        department,
        semester,
        phone,
        bio,
      });
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Failed to save profile.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep original message
        }
      }
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={shouldOpen} title="Complete your profile" onClose={() => {}}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg bg-[#D1FAE5]/50 dark:bg-[#064E3B]/40 p-3.5 text-sm text-[#064E3B] dark:text-[#D1FAE5]">
          Signed in as <span className="font-medium">{displayAccountLabel}</span>.{' '}
          {isUniEmail
            ? `University email verified — you'll get ${welcomeGrant} free welcome tokens.`
            : `Anyone can join. The ${welcomeGrant} free welcome tokens are only for university emails (.edu, .edu.bd, .ac.bd).`}
        </div>

        <Field label="Full name">
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Tanvir Ahmed"
            maxLength={100}
            required
          />
        </Field>

        <Field
          label="Username (optional)"
          hint="Lowercase letters, numbers, or underscores (3–30 chars)."
        >
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748B] dark:text-[#A7B9B0] select-none">@</span>
            <Input
              value={username}
              onChange={(e) => setUsername(normalizeUsername(e.target.value))}
              placeholder="e.g., tanvir_cse"
              maxLength={30}
              className="pl-8"
            />
          </div>
        </Field>

        <label className="flex items-start gap-2.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={hideRealName}
            onChange={(e) => setHideRealName(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#087F5B] rounded"
          />
          <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
            <span className="block text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
              Hide my real name publicly
            </span>
            {hideRealName && username
              ? `Other users will only see @${username}.`
              : 'Show @username instead of your real name across the site.'}
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Department (required)">
            <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
              {SEU_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Current semester (required)">
            <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
              {SEU_SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Phone number (private by default)" hint="Never shown publicly. Share voluntarily in private chat only.">
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            maxLength={32}
          />
        </Field>

        <Field label="Short bio (optional)">
          <Textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Skills, subjects you enjoy helping with, or availability..."
            maxLength={600}
          />
        </Field>

        {error && <p className="text-sm text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>}

        <div className="flex items-center justify-between pt-2">
          <Button type="button" variant="ghost" onClick={() => void logOutUser()}>
            {t.signOut}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? 'Setting up account...'
              : isUniEmail
              ? `Activate & claim ${welcomeGrant} tokens`
              : 'Activate account'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
