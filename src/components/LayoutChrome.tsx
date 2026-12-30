import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Compass,
  Eye,
  FileText,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { usePreferences, type ActiveRole } from '../lib/preferences';
import {
  EXPERIENCE_LEVELS,
  USER_FIELDS,
  extractSeuStudentIdFromEmail,
  isValidUsernameHandle,
  normalizeUsername,
} from '../lib/constants';
import { NirvorLogo } from './NirvorLogo';
import { NotificationBellPopover } from './NotificationCenter';
import { MessageIcon } from './TopBarIcons';
import { Button } from './ui';

export function SignInModal() {
  const {
    signInModalOpen,
    signInModalRedirect,
    closeSignInModal,
    signInGoogle,
    enterGuestMode,
    firebaseUser,
  } = useAuth();
  const { t, setActiveRole } = usePreferences();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!signInModalOpen || firebaseUser) return null;

  const handleChoose = async (role: ActiveRole) => {
    setError('');
    setActiveRole(role);
    setBusy(true);
    try {
      await signInGoogle();
      closeSignInModal();
      navigate(signInModalRedirect || '/my-tasks');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setError(msg.replace(/^Firebase:\s*/i, ''));
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = () => {
    enterGuestMode();
    closeSignInModal();
    navigate(signInModalRedirect || '/explore');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Nirvor"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-[24px] border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] p-6 sm:p-7 shadow-[0_28px_72px_rgba(30,37,31,0.32)] space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <NirvorLogo size="sm" tone="sage" />
            <h2 className="text-xl font-bold text-[#2F3E32] dark:text-white">
              Welcome to Nirvor
            </h2>
            <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              {t.roleSwitchNote}
            </p>
          </div>
          <button
            type="button"
            onClick={closeSignInModal}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[#5E7361] hover:text-[#2F3E32] hover:bg-[#E6E2CE]/40 dark:text-[#C0BDA8] dark:hover:text-white dark:hover:bg-[#323D34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('requester')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028] hover:border-[#5E7361] dark:hover:border-[#D4C4A8] hover:bg-[#E6E2CE]/35 dark:hover:bg-[#2F3E32]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#E6E2CE] dark:bg-[#273028] text-[#5E7361] dark:text-[#D4C4A8] flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#2F3E32] dark:text-white">
                  {t.loginAsRequester}
                </span>
                <span className="block text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                  {t.requesterDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#5E7361] dark:text-[#D4C4A8] shrink-0" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('solver')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028] hover:border-[#5E7361] dark:hover:border-[#D4C4A8] hover:bg-[#E6E2CE]/35 dark:hover:bg-[#2F3E32]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#2F3E32] dark:bg-[#778D7A] text-white dark:text-[#1D261F] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#2F3E32] dark:text-white">
                  {t.loginAsSolver}
                </span>
                <span className="block text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                  {t.solverDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#5E7361] dark:text-[#D4C4A8] shrink-0" />
          </button>

          <p className="text-[11px] text-center text-[#5E6B5F] dark:text-[#C0BDA8]">
            Free to use · Only Seekers post tasks · Solvers apply to posted tasks
          </p>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-[#D4C4A8] dark:bg-[#5E7361]" />
            <span className="text-[11px] text-[#5E6B5F] dark:text-[#C0BDA8]">
              {t.orDivider}
            </span>
            <span className="h-px flex-1 bg-[#D4C4A8] dark:bg-[#5E7361]" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#D4C4A8] dark:border-[#4A564A] bg-transparent hover:border-[#5E7361] dark:hover:border-[#D4C4A8] hover:bg-[#E6E2CE]/25 dark:hover:bg-[#2F3E32]/30 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#F4F1DE] dark:bg-[#323D34] text-[#5E6B5F] dark:text-[#C0BDA8] flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#2F3E32] dark:text-white">
                  {t.viewAsGuest}
                </span>
                <span className="block text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                  {t.guestDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#5E6B5F] dark:text-[#C0BDA8] shrink-0" />
          </button>
        </div>

        {error && (
          <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5] text-center">{error}</p>
        )}
      </div>
    </div>
  );
}

export function LayoutChrome({ children }: { children: ReactNode }) {
  const {
    firebaseUser,
    isAdmin,
    settings,
    isGuest,
    openSignInModal,
    exitGuestMode,
    logOutUser,
    unreadMessages,
  } = useAuth();
  const { t, language, setLanguage, theme, setTheme, resolvedTheme, activeRole, setActiveRole } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('nirvor-banner-dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  const dismissBanner = () => {
    setBannerDismissed(true);
    try {
      window.sessionStorage.setItem('nirvor-banner-dismissed', '1');
    } catch {
      // ignore storage errors
    }
  };

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'text-[#2F3E32] dark:text-[#D4C4A8] font-semibold'
        : 'text-[#5E6B5F] hover:text-[#2F3E32] dark:text-[#C0BDA8] dark:hover:text-white'
    }`;

  const handleHowItWorks = () => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById('how-it-works');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate('/#how-it-works');
  };

  const handleLogOut = async () => {
    await logOutUser();
    navigate('/');
  };

  const isAuthSignedIn = Boolean(firebaseUser);
  const isProviderMode = activeRole === 'solver';

  const switchMode = (nextRole: ActiveRole) => {
    setActiveRole(nextRole);
    setMobileMenuOpen(false);
    if (location.pathname === '/post-task' && nextRole === 'solver') {
      navigate('/explore');
    }
  };

  return (
    <div className="min-h-screen flex flex-col nirvor-app-canvas text-[#2F3E32] dark:text-white">
      {settings.announcementActive && settings.announcementText && !bannerDismissed && (
        <div className="bg-[#2F3E32] text-[#F4F1DE] dark:text-white text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <p className="font-medium truncate">{settings.announcementText}</p>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss announcement"
              className="text-[#F4F1DE]/80 hover:text-white cursor-pointer shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 h-16 bg-[#F4F1DE]/88 dark:bg-[#1E251F]/88 backdrop-blur-md border-b border-[#D4C4A8]/75 dark:border-[#4A564A]/75">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="group inline-flex items-center shrink-0">
            <NirvorLogo size="md" tone="sage" />
          </Link>

          {/* Desktop Navigation */}
          {!isAuthSignedIn ? (
            <nav className="hidden lg:flex items-center gap-6">
              <NavLink to="/" end className={linkCls}>
                {t.navHome}
              </NavLink>
              <NavLink to="/explore" className={linkCls}>
                {t.navExplore}
              </NavLink>
              <button
                type="button"
                onClick={handleHowItWorks}
                className="text-sm font-medium whitespace-nowrap shrink-0 text-[#5E6B5F] hover:text-[#2F3E32] dark:text-[#C0BDA8] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.navHowItWorks}
              </button>
              <NavLink to="/become-a-provider" className={linkCls}>
                {t.navBecomeProvider}
              </NavLink>
              <NavLink to="/about" className={linkCls}>
                {t.navAbout}
              </NavLink>
            </nav>
          ) : isProviderMode ? (
            <nav className="hidden lg:flex items-center gap-5">
              <NavLink to="/explore" className={linkCls}>
                Find Work
              </NavLink>
              <NavLink to="/my-tasks" className={linkCls}>
                My Jobs
              </NavLink>
              <NavLink to="/delivery" className={linkCls}>
                {t.navDelivery}
              </NavLink>
              <NavLink to="/profile" className={linkCls}>
                {t.navProfile}
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkCls}>
                  {t.navAdmin}
                </NavLink>
              )}
            </nav>
          ) : (
            <nav className="hidden lg:flex items-center gap-5">
              <NavLink to="/my-tasks" className={linkCls}>
                My Tasks
              </NavLink>
              <NavLink to="/explore" className={linkCls}>
                Browse Tasks
              </NavLink>
              <NavLink to="/delivery" className={linkCls}>
                {t.navDelivery}
              </NavLink>
              <NavLink to="/profile" className={linkCls}>
                {t.navProfile}
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkCls}>
                  {t.navAdmin}
                </NavLink>
              )}
            </nav>
          )}

          {/* Desktop Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5E6B5F] hover:text-[#2F3E32] hover:bg-[#E6E2CE]/45 dark:text-[#C0BDA8] dark:hover:text-white dark:hover:bg-[#323D34] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAuthSignedIn ? (
              <>
                {/* Role Mode Switcher (single account, two distinct interfaces) */}
                <div
                  role="group"
                  aria-label="Switch workspace mode"
                  className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-[#D4C4A8] dark:border-[#4A564A] bg-[#F4F1DE] dark:bg-[#273028]"
                >
                  <button
                    type="button"
                    onClick={() => switchMode('requester')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      !isProviderMode
                        ? 'bg-[#2F3E32] text-white dark:bg-[#E6E2CE] dark:text-[#1D261F] shadow-2xs'
                        : 'text-[#5E6B5F] dark:text-[#C0BDA8] hover:text-[#2F3E32] dark:hover:text-white'
                    }`}
                  >
                    Seeker
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('solver')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      isProviderMode
                        ? 'bg-[#5E7361] text-white dark:bg-[#778D7A] dark:text-[#1D261F] shadow-2xs'
                        : 'text-[#5E6B5F] dark:text-[#C0BDA8] hover:text-[#2F3E32] dark:hover:text-white'
                    }`}
                  >
                    Solver
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to="/messages"
                    aria-label="Messages"
                    title="Messages"
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all border ${
                      location.pathname.startsWith('/messages')
                        ? 'bg-[#5E7361] text-white border-[#5E7361] dark:bg-[#778D7A] dark:text-[#1D261F] dark:border-[#D4C4A8] shadow-xs'
                        : 'bg-[#F4F1DE] text-[#2F3E32] border-[#D4C4A8] hover:bg-[#E6E2CE]/70 hover:border-[#5E7361]/35 dark:bg-[#273028] dark:text-white dark:border-[#4A564A] dark:hover:bg-[#323D34]'
                    }`}
                  >
                    <MessageIcon
                      active={location.pathname.startsWith('/messages')}
                      cutout={location.pathname.startsWith('/messages')}
                      hasUnread={unreadMessages > 0}
                      className="w-[19px] h-[19px]"
                    />
                    {unreadMessages > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full ring-2 ring-[#F4F1DE] dark:ring-[#1E251F] bg-[#5E7361] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </Link>

                  <NotificationBellPopover />
                </div>

                {isProviderMode ? (
                  <Button size="sm" onClick={() => navigate('/explore')} className="hidden xl:inline-flex">
                    <Compass className="w-4 h-4" />
                    <span>Find Work</span>
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => navigate('/post-task')} className="hidden xl:inline-flex">
                    <Plus className="w-4 h-4" />
                    <span>{t.postTask}</span>
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => void handleLogOut()}
                  aria-label={t.signOut}
                  title={t.signOut}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#5E7361] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:text-[#C0BDA8] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3A1B1B]/60 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  {t.signIn}
                </Button>
                <Button size="sm" onClick={() => navigate('/signup')}>
                  {t.getStarted}
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#2F3E32] dark:text-white hover:bg-[#E6E2CE]/45 dark:hover:bg-[#323D34] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] shadow-lg">
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
              {!isAuthSignedIn ? (
                <>
                  <NavLink to="/" end className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navHome}
                  </NavLink>
                  <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navExplore}
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleHowItWorks}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-left hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34] cursor-pointer"
                  >
                    {t.navHowItWorks}
                  </button>
                  <NavLink to="/become-a-provider" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navBecomeProvider}
                  </NavLink>
                  <NavLink to="/about" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navAbout}
                  </NavLink>
                  <div className="pt-3 mt-2 border-t border-[#D4C4A8] dark:border-[#4A564A] flex flex-col sm:flex-row gap-2">
                    <Button variant="secondary" className="w-full" onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}>
                      {t.signIn}
                    </Button>
                    <Button className="w-full" onClick={() => { setMobileMenuOpen(false); navigate('/signup'); }}>
                      {t.getStarted}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-2 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F4F1DE] dark:bg-[#273028] border border-[#D4C4A8] dark:border-[#4A564A]">
                    <button
                      type="button"
                      onClick={() => switchMode('requester')}
                      className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                        !isProviderMode
                          ? 'bg-[#2F3E32] text-white dark:bg-[#E6E2CE] dark:text-[#1D261F]'
                          : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                      }`}
                    >
                      Seeker Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('solver')}
                      className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                        isProviderMode
                          ? 'bg-[#5E7361] text-white dark:bg-[#778D7A] dark:text-[#1D261F]'
                          : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                      }`}
                    >
                      Solver Mode
                    </button>
                  </div>
                  {isProviderMode ? (
                    <>
                      <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                        Find Work
                      </NavLink>
                      <NavLink to="/my-tasks" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                        My Jobs & Proposals
                      </NavLink>
                    </>
                  ) : (
                    <>
                      <NavLink to="/my-tasks" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                        My Tasks
                      </NavLink>
                      <NavLink to="/post-task" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                        {t.postTask}
                      </NavLink>
                      <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                        Browse Tasks
                      </NavLink>
                    </>
                  )}
                  <NavLink to="/messages" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34] flex items-center justify-between">
                    <span>{t.navMessages}</span>
                    {unreadMessages > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#5E7361] text-white text-[10px] font-semibold inline-flex items-center justify-center tabular-nums">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </NavLink>
                  <NavLink to="/delivery" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navDelivery}
                  </NavLink>
                  <NavLink to="/profile" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                    {t.navProfile}
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#5E7361] dark:text-[#D4C4A8] hover:bg-[#E6E2CE]/40 dark:hover:bg-[#323D34]">
                      {t.navAdmin}
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLogOut()}
                    className="mt-2 px-3 py-2.5 rounded-lg text-sm font-medium text-left text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1B1B]/60 cursor-pointer"
                  >
                    {t.signOut}
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {isGuest && !firebaseUser && (
        <div className="border-b border-[#D4C4A8] dark:border-[#4A564A] bg-[#E6E2CE]/45 dark:bg-[#273028]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[#2F3E32] dark:text-white font-medium">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{t.guestBanner}</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openSignInModal(location.pathname)}
                className="font-semibold text-[#5E7361] dark:text-[#D4C4A8] hover:underline cursor-pointer"
              >
                {t.signIn}
              </button>
              <button
                type="button"
                onClick={() => {
                  exitGuestMode();
                  navigate('/');
                }}
                className="text-[#5E6B5F] dark:text-[#C0BDA8] hover:text-[#2F3E32] dark:hover:text-white cursor-pointer"
              >
                {t.exitGuest}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 ${isAuthSignedIn ? 'pb-16 lg:pb-0' : ''}`}>{children}</main>

      {/* Footer */}
      <footer className="border-t border-[#D4C4A8]/80 dark:border-[#4A564A] bg-[#ECE6D1]/70 dark:bg-[#181E19]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="inline-flex">
                <NirvorLogo size="md" showSubtitle tone="sage" />
              </Link>
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] max-w-sm leading-relaxed">
                {t.supportingMessage}
              </p>
              <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
                {t.directPayNotice}
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#2F3E32] dark:text-white">
                  Marketplace
                </h3>
                <ul className="space-y-2 text-[#5E6B5F] dark:text-[#C0BDA8]">
                  <li>
                    <Link to="/about" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerAbout}
                    </Link>
                  </li>
                  <li>
                    <Link to="/explore" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerExplore}
                    </Link>
                  </li>
                  <li>
                    <Link to="/become-a-provider" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerBecomeProvider}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#2F3E32] dark:text-white">
                  Support
                </h3>
                <ul className="space-y-2 text-[#5E6B5F] dark:text-[#C0BDA8]">
                  <li>
                    <Link to="/faq" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerFaq}
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerContact}
                    </Link>
                  </li>
                  <li>
                    <Link to="/help" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerHelp}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#2F3E32] dark:text-white">
                  Policies
                </h3>
                <ul className="space-y-2 text-[#5E6B5F] dark:text-[#C0BDA8]">
                  <li>
                    <Link to="/terms" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerTerms}
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerPrivacy}
                    </Link>
                  </li>
                  <li>
                    <Link to="/guidelines" className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8]">
                      {t.footerGuidelines}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#D4C4A8] dark:border-[#4A564A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              © {new Date().getFullYear()} Nirvor. {t.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex rounded-lg border border-[#D4C4A8] dark:border-[#4A564A] p-0.5 bg-[#F4F1DE] dark:bg-[#1E251F]">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'en'
                      ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white shadow-xs'
                      : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'bn'
                      ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white shadow-xs'
                      : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <div className="inline-flex rounded-lg border border-[#D4C4A8] dark:border-[#4A564A] p-0.5 bg-[#F4F1DE] dark:bg-[#1E251F]">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTheme(m)}
                    className={`px-2.5 py-1 rounded-md font-medium capitalize cursor-pointer ${
                      theme === m
                        ? 'bg-[#FCFBF4] dark:bg-[#5E7361] text-[#2F3E32] dark:text-white shadow-xs'
                        : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile bottom navigation — tailored to Seeker vs Solver mode */}
      {isAuthSignedIn && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#F4F1DE]/92 dark:bg-[#1E251F]/92 backdrop-blur-md border-t border-[#D4C4A8]/80 dark:border-[#4A564A] grid grid-cols-5">
          {(isProviderMode
            ? [
                { to: '/explore', label: 'Find Work', icon: Compass },
                { to: '/my-tasks', label: 'My Jobs', icon: Wrench },
                { to: '/messages', label: 'Messages', icon: MessageSquare },
                { to: '/delivery', label: 'Tracking', icon: Briefcase },
                { to: '/profile', label: 'Profile', icon: User },
              ]
            : [
                { to: '/my-tasks', label: 'Requests', icon: Briefcase },
                { to: '/explore', label: 'Browse', icon: Search },
                { to: '/post-task', label: 'Post', icon: Plus },
                { to: '/messages', label: 'Messages', icon: MessageSquare },
                { to: '/profile', label: 'Profile', icon: User },
              ]
          ).map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active
                    ? isProviderMode
                      ? 'text-[#5E7361] dark:text-[#D4C4A8]'
                      : 'text-[#2F3E32] dark:text-white'
                    : 'text-[#5E6B5F] dark:text-[#C0BDA8]'
                }`}
              >
                <span className="relative inline-flex">
                  {item.to === '/messages' ? (
                    <MessageIcon hasUnread={unreadMessages > 0} className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                  {item.to === '/messages' && unreadMessages > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#5E7361] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Unused icon references avoided cleanly */}
      <span className="hidden" aria-hidden="true"><Home /><FileText /></span>

      <OnboardingModal />
      <SignInModal />
    </div>
  );
}

function OnboardingModal() {
  const {
    firebaseUser,
    profile,
    privateInfo,
    authReady,
    profileLoaded,
    completingSignup,
    completeOnboarding,
    logOutUser,
  } = useAuth();

  const emailDerivedId = extractSeuStudentIdFromEmail(firebaseUser?.email);
  const hasExistingUsername = Boolean(profile?.username && isValidUsernameHandle(profile.username));
  const existingProfileDone = Boolean(profile?.onboardingCompleted);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (emailDerivedId) {
      setStudentId((prev) => prev || emailDerivedId);
    } else if (privateInfo?.studentIdNumber) {
      setStudentId((prev) => prev || privateInfo.studentIdNumber || '');
    }
  }, [emailDerivedId, privateInfo?.studentIdNumber]);

  useEffect(() => {
    if (profile) {
      setDisplayName((prev) => prev || privateInfo?.fullName || profile.displayName || firebaseUser?.displayName || '');
      if (profile.username) setUsername((prev) => prev || profile.username || '');
    } else if (firebaseUser?.displayName) {
      setDisplayName((prev) => prev || firebaseUser.displayName || '');
    }
    if (privateInfo?.phone) {
      setPhone((prev) => prev || privateInfo.phone || '');
    }
  }, [profile, privateInfo, firebaseUser?.displayName]);

  const needsOnboarding = Boolean(!profile || !existingProfileDone);
  const shouldOpen = Boolean(authReady && profileLoaded && firebaseUser && !completingSignup && needsOnboarding);
  if (!shouldOpen) return null;

  const cleanStudentId = studentId.trim();
  const cleanHandle = normalizeUsername(username);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const safeName = displayName.trim();
    if (!safeName) {
      setError('Please enter your name.');
      return;
    }
    if (!isValidUsernameHandle(cleanHandle)) {
      setError('Username must be 3–30 characters (lowercase letters, numbers, or underscores).');
      return;
    }
    const digitsPhone = phone.replace(/\D/g, '');
    if (digitsPhone.length < 8) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSaving(true);
    try {
      await completeOnboarding({
        displayName: safeName,
        studentIdNumber: cleanStudentId,
        username: cleanHandle,
        hideRealName: Boolean(profile?.hideRealName),
        department: profile?.department || USER_FIELDS[0],
        semester: profile?.semester || EXPERIENCE_LEVELS[0],
        phone: phone.trim(),
        bio: profile?.bio || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1B231C]/70 backdrop-blur-[4px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Profile information"
    >
      <div className="relative w-full max-w-[600px] my-auto rounded-[28px] overflow-hidden shadow-[0_28px_72px_rgba(30,37,31,0.45)] border border-[#778D7A]/45 bg-gradient-to-br from-[#687E6B] via-[#556958] to-[#445446] dark:from-[#3D4B3F] dark:via-[#313D33] dark:to-[#273028]">
        {/* Botanical Sage Profile Information Form */}
        <form
          onSubmit={handleSubmit}
          className="relative px-6 py-7 sm:px-10 sm:py-10 text-[#F4F1DE] dark:text-white flex flex-col justify-center space-y-5"
        >
          {/* Profile Information Header */}
          <div className="space-y-1">
            <h2
              className="text-2xl sm:text-[26px] font-bold leading-tight tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Profile information
            </h2>
            <p className="text-sm text-[#FFFFFF]/90">
              Complete your profile details to get started.
            </p>
          </div>

          {/* Signed-in Google Account Pill */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-[#E4DCC8] text-[#253228] text-xs sm:text-sm font-semibold max-w-full">
              <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.29 14.28A7.21 7.21 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z" />
                  <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
                </svg>
              </span>
              <span className="truncate max-w-[210px] sm:max-w-[270px]">{firebaseUser?.email}</span>
            </div>

            <button
              type="button"
              onClick={() => void logOutUser()}
              className="h-10 px-4 rounded-full border border-white/45 hover:border-white hover:bg-[#FCFBF4]/10 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
            >
              Switch account
            </button>
          </div>

          {/* Hairline divider */}
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-[#FCFBF4]/30" />
            <span className="text-xs font-medium text-[#FFFFFF]">
              Profile details
            </span>
            <span className="h-px flex-1 bg-[#FCFBF4]/30" />
          </div>

          {/* 2x2 Rounded Input Grid: Name, Username, Student ID, Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#FFFFFF]/95 pl-2">
                Name
              </span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => {
                  setError('');
                  setDisplayName(e.target.value);
                }}
                placeholder="Your full name"
                required
                className="w-full h-11 px-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#E6E2CE] focus:ring-2 focus:ring-[#E6E2CE]/30 transition-colors"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#FFFFFF]/95 pl-2">
                Username
              </span>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-white/65 select-none">
                  @
                </span>
                <input
                  type="text"
                  value={cleanHandle}
                  readOnly={hasExistingUsername}
                  onChange={(e) => {
                    setError('');
                    setUsername(normalizeUsername(e.target.value));
                  }}
                  placeholder="your_username"
                  maxLength={30}
                  required
                  className="w-full h-11 pl-8 pr-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#E6E2CE] focus:ring-2 focus:ring-[#E6E2CE]/30 transition-colors read-only:opacity-80"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#FFFFFF]/95 pl-2">
                Student ID
              </span>
              <input
                type="text"
                autoComplete="off"
                value={studentId}
                onChange={(e) => {
                  setError('');
                  setStudentId(e.target.value);
                }}
                placeholder="Student ID"
                maxLength={32}
                className="w-full h-11 px-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#E6E2CE] focus:ring-2 focus:ring-[#E6E2CE]/30 transition-colors"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#FFFFFF]/95 pl-2">
                Phone
              </span>
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setError('');
                  setPhone(e.target.value);
                }}
                placeholder="01XXXXXXXXX"
                maxLength={24}
                required
                className="w-full h-11 px-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#E6E2CE] focus:ring-2 focus:ring-[#E6E2CE]/30 transition-colors"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#FEE2E2] bg-[#7F1D1D]/55 border border-[#FCA5A5]/40 rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          {/* Soft Mint Gradient Primary Submit Button */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-48 h-12 rounded-full bg-gradient-to-r from-[#D4C4A8] to-[#F4F1DE] hover:from-[#E0D3BC] hover:to-[#FAF7EB] text-[#253228] font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
