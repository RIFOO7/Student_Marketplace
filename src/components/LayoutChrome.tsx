import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Compass,
  Eye,
  EyeOff,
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
  isValidUsernameHandle,
  normalizeUsername,
} from '../lib/constants';
import { NirvorLogo } from './NirvorLogo';
import { NotificationBellPopover } from './NotificationCenter';
import { MessageIcon } from './TopBarIcons';
import { Button, Field, Input, Select, Textarea } from './ui';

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
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <NirvorLogo size="sm" />
            <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              Welcome to Nirvor
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
              {t.roleSwitchNote}
            </p>
          </div>
          <button
            type="button"
            onClick={closeSignInModal}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#064E3B] hover:bg-[#D1FAE5]/40 dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('requester')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/35 dark:hover:bg-[#064E3B]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  {t.loginAsRequester}
                </span>
                <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  {t.requesterDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('solver')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/35 dark:hover:bg-[#064E3B]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#064E3B] dark:bg-[#10B981] text-white dark:text-[#0F1A16] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  {t.loginAsSolver}
                </span>
                <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  {t.solverDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
          </button>

          <p className="text-[11px] text-center text-[#64748B] dark:text-[#A7B9B0]">
            Free to use · Only Seekers post tasks · Solvers apply to posted tasks
          </p>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#344A40]" />
            <span className="text-[11px] text-[#64748B] dark:text-[#A7B9B0]">
              {t.orDivider}
            </span>
            <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#344A40]" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#E2E8E5] dark:border-[#344A40] bg-transparent hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/25 dark:hover:bg-[#064E3B]/30 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#F1F5F2] dark:bg-[#243831] text-[#64748B] dark:text-[#A7B9B0] flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
                  {t.viewAsGuest}
                </span>
                <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  {t.guestDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] shrink-0" />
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
        ? 'text-[#064E3B] dark:text-[#34D399] font-semibold'
        : 'text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5]'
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
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#1F2937] dark:text-[#ECFDF5]">
      {settings.announcementActive && settings.announcementText && !bannerDismissed && (
        <div className="bg-[#064E3B] text-white text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <p className="font-medium truncate">{settings.announcementText}</p>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss announcement"
              className="text-[#D1FAE5] hover:text-white cursor-pointer shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0F1A16]/95 backdrop-blur border-b border-[#E2E8E5] dark:border-[#344A40]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="group inline-flex items-center shrink-0">
            <NirvorLogo size="md" />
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
                className="text-sm font-medium whitespace-nowrap shrink-0 text-[#64748B] hover:text-[#064E3B] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] transition-colors cursor-pointer"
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
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#064E3B] hover:bg-[#D1FAE5]/45 dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAuthSignedIn ? (
              <>
                {/* Role Mode Switcher (single account, two distinct interfaces) */}
                <div
                  role="group"
                  aria-label="Switch workspace mode"
                  className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F1F5F2] dark:bg-[#16241F]"
                >
                  <button
                    type="button"
                    onClick={() => switchMode('requester')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      !isProviderMode
                        ? 'bg-[#064E3B] text-white dark:bg-[#D1FAE5] dark:text-[#064E3B] shadow-2xs'
                        : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
                    }`}
                  >
                    Seeker
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('solver')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      isProviderMode
                        ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E] shadow-2xs'
                        : 'text-[#64748B] dark:text-[#A7B9B0] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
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
                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#10B981] shadow-xs'
                        : 'bg-[#F4F7F5] text-[#064E3B] border-[#E2E8E5] hover:bg-[#D1FAE5]/70 hover:border-[#087F5B]/35 dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40] dark:hover:bg-[#243831]'
                    }`}
                  >
                    <MessageIcon
                      active={location.pathname.startsWith('/messages')}
                      cutout={location.pathname.startsWith('/messages')}
                      hasUnread={unreadMessages > 0}
                      className="w-[19px] h-[19px]"
                    />
                    {unreadMessages > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full ring-2 ring-white dark:ring-[#0F1A16] bg-[#087F5B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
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
                  <Button size="sm" onClick={() => navigate('/post-task')} className="hidden xl:inline-flex bg-[#064E3B] hover:bg-[#087F5B] dark:bg-[#D1FAE5] dark:text-[#064E3B] dark:hover:bg-white">
                    <Plus className="w-4 h-4" />
                    <span>{t.postTask}</span>
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => void handleLogOut()}
                  aria-label={t.signOut}
                  title={t.signOut}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:text-[#A7B9B0] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3A1B1B]/60 transition-colors cursor-pointer"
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
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#1F2937] dark:text-[#ECFDF5] hover:bg-[#D1FAE5]/45 dark:hover:bg-[#243831] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] shadow-lg">
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
              {!isAuthSignedIn ? (
                <>
                  <NavLink to="/" end className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navHome}
                  </NavLink>
                  <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navExplore}
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleHowItWorks}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-left hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831] cursor-pointer"
                  >
                    {t.navHowItWorks}
                  </button>
                  <NavLink to="/become-a-provider" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navBecomeProvider}
                  </NavLink>
                  <NavLink to="/about" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navAbout}
                  </NavLink>
                  <div className="pt-3 mt-2 border-t border-[#E2E8E5] dark:border-[#344A40] flex flex-col sm:flex-row gap-2">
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
                  <div className="mb-2 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F5F2] dark:bg-[#16241F] border border-[#E2E8E5] dark:border-[#344A40]">
                    <button
                      type="button"
                      onClick={() => switchMode('requester')}
                      className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                        !isProviderMode
                          ? 'bg-[#064E3B] text-white dark:bg-[#D1FAE5] dark:text-[#064E3B]'
                          : 'text-[#64748B] dark:text-[#A7B9B0]'
                      }`}
                    >
                      Seeker Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('solver')}
                      className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                        isProviderMode
                          ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                          : 'text-[#64748B] dark:text-[#A7B9B0]'
                      }`}
                    >
                      Solver Mode
                    </button>
                  </div>
                  {isProviderMode ? (
                    <>
                      <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                        Find Work
                      </NavLink>
                      <NavLink to="/my-tasks" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                        My Jobs & Proposals
                      </NavLink>
                    </>
                  ) : (
                    <>
                      <NavLink to="/my-tasks" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                        My Tasks
                      </NavLink>
                      <NavLink to="/post-task" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                        {t.postTask}
                      </NavLink>
                      <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                        Browse Tasks
                      </NavLink>
                    </>
                  )}
                  <NavLink to="/messages" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831] flex items-center justify-between">
                    <span>{t.navMessages}</span>
                    {unreadMessages > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#087F5B] text-white text-[10px] font-semibold inline-flex items-center justify-center tabular-nums">
                        {unreadMessages > 9 ? '9+' : unreadMessages}
                      </span>
                    )}
                  </NavLink>
                  <NavLink to="/delivery" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navDelivery}
                  </NavLink>
                  <NavLink to="/profile" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
                    {t.navProfile}
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#087F5B] dark:text-[#34D399] hover:bg-[#D1FAE5]/40 dark:hover:bg-[#243831]">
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
        <div className="border-b border-[#E2E8E5] dark:border-[#344A40] bg-[#D1FAE5]/45 dark:bg-[#064E3B]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[#064E3B] dark:text-[#D1FAE5] font-medium">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{t.guestBanner}</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openSignInModal(location.pathname)}
                className="font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline cursor-pointer"
              >
                {t.signIn}
              </button>
              <button
                type="button"
                onClick={() => {
                  exitGuestMode();
                  navigate('/');
                }}
                className="text-[#64748B] dark:text-[#A7B9B0] hover:text-[#064E3B] dark:hover:text-[#ECFDF5] cursor-pointer"
              >
                {t.exitGuest}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 ${isAuthSignedIn ? 'pb-16 lg:pb-0' : ''}`}>{children}</main>

      {/* Footer */}
      <footer className="border-t border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#16241F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="inline-flex">
                <NirvorLogo size="md" showSubtitle />
              </Link>
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] max-w-sm leading-relaxed">
                {t.supportingMessage}
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                {t.directPayNotice}
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  Marketplace
                </h3>
                <ul className="space-y-2 text-[#64748B] dark:text-[#A7B9B0]">
                  <li>
                    <Link to="/about" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerAbout}
                    </Link>
                  </li>
                  <li>
                    <Link to="/explore" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerExplore}
                    </Link>
                  </li>
                  <li>
                    <Link to="/become-a-provider" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerBecomeProvider}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  Support
                </h3>
                <ul className="space-y-2 text-[#64748B] dark:text-[#A7B9B0]">
                  <li>
                    <Link to="/faq" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerFaq}
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerContact}
                    </Link>
                  </li>
                  <li>
                    <Link to="/help" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerHelp}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                  Policies
                </h3>
                <ul className="space-y-2 text-[#64748B] dark:text-[#A7B9B0]">
                  <li>
                    <Link to="/terms" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerTerms}
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerPrivacy}
                    </Link>
                  </li>
                  <li>
                    <Link to="/guidelines" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
                      {t.footerGuidelines}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E2E8E5] dark:border-[#344A40] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
              © {new Date().getFullYear()} Nirvor. {t.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex rounded-lg border border-[#E2E8E5] dark:border-[#344A40] p-0.5 bg-[#F8FAF8] dark:bg-[#0F1A16]">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'en'
                      ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-[#A7B9B0]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'bn'
                      ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                      : 'text-[#64748B] dark:text-[#A7B9B0]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <div className="inline-flex rounded-lg border border-[#E2E8E5] dark:border-[#344A40] p-0.5 bg-[#F8FAF8] dark:bg-[#0F1A16]">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTheme(m)}
                    className={`px-2.5 py-1 rounded-md font-medium capitalize cursor-pointer ${
                      theme === m
                        ? 'bg-white dark:bg-[#087F5B] text-[#064E3B] dark:text-white shadow-xs'
                        : 'text-[#64748B] dark:text-[#A7B9B0]'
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
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#0F1A16]/95 backdrop-blur border-t border-[#E2E8E5] dark:border-[#344A40] grid grid-cols-5">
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
                      ? 'text-[#087F5B] dark:text-[#34D399]'
                      : 'text-[#064E3B] dark:text-[#D1FAE5]'
                    : 'text-[#64748B] dark:text-[#A7B9B0]'
                }`}
              >
                <span className="relative inline-flex">
                  {item.to === '/messages' ? (
                    <MessageIcon hasUnread={unreadMessages > 0} className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                  {item.to === '/messages' && unreadMessages > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#087F5B] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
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
  const { firebaseUser, profile, authReady, profileLoaded, completeOnboarding } = useAuth();
  const { activeRole, setActiveRole } = usePreferences();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [hideRealName, setHideRealName] = useState(false);
  const [department, setDepartment] = useState<string>(USER_FIELDS[0]);
  const [semester, setSemester] = useState<string>(EXPERIENCE_LEVELS[0]);
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (firebaseUser?.displayName) {
      setDisplayName((prev) => prev || firebaseUser.displayName || '');
    }
  }, [firebaseUser?.displayName]);

  const shouldOpen = Boolean(
    authReady && profileLoaded && firebaseUser && (!profile || !profile.onboardingCompleted),
  );
  if (!shouldOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim()) {
      setError('Please enter your name.');
      return;
    }
    const cleanHandle = normalizeUsername(username);
    if (cleanHandle && !isValidUsernameHandle(cleanHandle)) {
      setError('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
      return;
    }
    if (hideRealName && !cleanHandle) {
      setError('Please choose a username before hiding your real name.');
      return;
    }
    setSaving(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim(),
        username: cleanHandle || undefined,
        hideRealName,
        department,
        semester,
        phone: phone.trim(),
        bio: bio.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Complete your Nirvor profile"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 shadow-2xl space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
            Complete your profile
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Seekers post tasks with a budget. Solvers browse and apply to complete them.
          </p>
        </div>

        {/* Starting mode */}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
            How do you want to start?
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveRole('requester')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                activeRole === 'requester'
                  ? 'border-[#087F5B] bg-[#D1FAE5]/55 dark:border-[#34D399] dark:bg-[#064E3B]'
                  : 'border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F]'
              }`}
            >
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Post a task
              </span>
              <span className="block text-[11px] text-[#64748B] dark:text-[#A7B9B0]">
                Seeker mode
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRole('solver')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                activeRole === 'solver'
                  ? 'border-[#087F5B] bg-[#D1FAE5]/55 dark:border-[#34D399] dark:bg-[#064E3B]'
                  : 'border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F]'
              }`}
            >
              <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Do posted tasks
              </span>
              <span className="block text-[11px] text-[#64748B] dark:text-[#A7B9B0]">
                Solver mode
              </span>
            </button>
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#A7B9B0]">
            Only Seekers post tasks. Solvers apply to posted tasks and cannot offer services.
          </p>
        </div>

        <Field
          label="Full name"
          hint={hideRealName ? 'Saved privately and hidden from public pages.' : 'Visible on your profile unless hidden below.'}
        >
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your full name"
            required
          />
        </Field>

        <Field
          label="Username (optional)"
          hint="3–30 characters (lowercase letters, numbers, underscores). Permanent once saved — cannot be changed later."
        >
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#64748B] dark:text-[#A7B9B0] select-none">
              @
            </span>
            <Input
              value={username}
              onChange={(e) => setUsername(normalizeUsername(e.target.value))}
              placeholder="your_handle"
              maxLength={30}
              className="pl-8"
            />
          </div>
        </Field>

        <label className="flex items-start gap-3 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#16241F] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={hideRealName}
            onChange={(e) => setHideRealName(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#087F5B] rounded"
          />
          <span className="space-y-0.5 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#1F2937] dark:text-[#ECFDF5]">
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide my real name publicly</span>
            </span>
            <span className="block text-[#64748B] dark:text-[#A7B9B0]">
              {hideRealName && username
                ? `Shown as @${username} across requests, comments, and chats.`
                : 'Choose a username above to display @username instead of your real name.'}
            </span>
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Primary focus">
            <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
              {USER_FIELDS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Background">
            <Select value={semester} onChange={(e) => setSemester(e.target.value)}>
              {EXPERIENCE_LEVELS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Phone number (optional, private)" hint="Never shown publicly.">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
        </Field>

        <Field label="Short bio (optional)">
          <Textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A short note about the tasks you post or like to help with" />
        </Field>

        {error && <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>}

        <Button type="submit" disabled={saving} className="w-full" size="lg">
          {saving ? 'Saving profile...' : 'Start using Nirvor'}
        </Button>
      </form>
    </div>
  );
}
