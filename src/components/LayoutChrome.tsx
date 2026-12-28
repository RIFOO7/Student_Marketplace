import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Check,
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
  isSeuEmail,
  isValidSeuStudentId,
  isValidUsernameHandle,
  normalizeStudentId,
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
            className="p-1.5 rounded-lg text-[#087F5B] hover:text-[#064E3B] hover:bg-[#D1FAE5]/40 dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('requester')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/35 dark:hover:bg-[#064E3B]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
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
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/35 dark:hover:bg-[#064E3B]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#064E3B] dark:bg-[#10B981] text-white dark:text-[#06281E] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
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
            <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#087F5B]" />
            <span className="text-[11px] text-[#64748B] dark:text-[#A7B9B0]">
              {t.orDivider}
            </span>
            <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#087F5B]" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#E2E8E5] dark:border-[#344A40] bg-transparent hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#D1FAE5]/25 dark:hover:bg-[#064E3B]/30 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#F8FAF8] dark:bg-[#243831] text-[#64748B] dark:text-[#A7B9B0] flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#064E3B] dark:text-[#ECFDF5]">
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
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#064E3B] dark:text-[#ECFDF5]">
      {settings.announcementActive && settings.announcementText && !bannerDismissed && (
        <div className="bg-[#064E3B] text-white text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <p className="font-medium truncate">{settings.announcementText}</p>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss announcement"
              className="text-[#FFFFFF] hover:text-white cursor-pointer shrink-0 p-0.5"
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
                  className="hidden sm:inline-flex items-center p-0.5 rounded-lg border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#1C2C26]"
                >
                  <button
                    type="button"
                    onClick={() => switchMode('requester')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      !isProviderMode
                        ? 'bg-[#064E3B] text-white dark:bg-[#D1FAE5] dark:text-[#06281E] shadow-2xs'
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
                        ? 'bg-[#087F5B] text-white border-[#087F5B] dark:bg-[#10B981] dark:text-[#06281E] dark:border-[#34D399] shadow-xs'
                        : 'bg-[#F8FAF8] text-[#064E3B] border-[#E2E8E5] hover:bg-[#D1FAE5]/70 hover:border-[#087F5B]/35 dark:bg-[#1C2C26] dark:text-[#ECFDF5] dark:border-[#344A40] dark:hover:bg-[#243831]'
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
                  <Button size="sm" onClick={() => navigate('/post-task')} className="hidden xl:inline-flex bg-[#064E3B] hover:bg-[#087F5B] dark:bg-[#D1FAE5] dark:text-[#06281E] dark:hover:bg-white">
                    <Plus className="w-4 h-4" />
                    <span>{t.postTask}</span>
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => void handleLogOut()}
                  aria-label={t.signOut}
                  title={t.signOut}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#087F5B] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:text-[#A7B9B0] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3A1B1B]/60 transition-colors cursor-pointer"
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
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#064E3B] dark:text-[#ECFDF5] hover:bg-[#D1FAE5]/45 dark:hover:bg-[#243831] cursor-pointer"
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
                  <div className="mb-2 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F8FAF8] dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40]">
                    <button
                      type="button"
                      onClick={() => switchMode('requester')}
                      className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                        !isProviderMode
                          ? 'bg-[#064E3B] text-white dark:bg-[#D1FAE5] dark:text-[#06281E]'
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
        <div className="border-b border-[#E2E8E5] dark:border-[#344A40] bg-[#D1FAE5]/45 dark:bg-[#1C2C26]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[#064E3B] dark:text-[#ECFDF5] font-medium">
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
      <footer className="border-t border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26]">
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
                      : 'text-[#064E3B] dark:text-[#ECFDF5]'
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
  const {
    firebaseUser,
    profile,
    privateInfo,
    authReady,
    profileLoaded,
    privateInfoLoaded,
    completingSignup,
    checkStudentIdAvailability,
    completeOnboarding,
    logOutUser,
  } = useAuth();

  const emailDerivedId = extractSeuStudentIdFromEmail(firebaseUser?.email);
  const isOtherEmail = Boolean(firebaseUser?.email && !isSeuEmail(firebaseUser.email));
  const hasValidExistingId = isValidSeuStudentId(privateInfo?.studentIdNumber);
  const hasExistingUsername = Boolean(profile?.username && isValidUsernameHandle(profile.username));
  const existingProfileDone = Boolean(profile?.onboardingCompleted);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [studentId, setStudentId] = useState('');
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (emailDerivedId) {
      setStudentId(emailDerivedId);
    } else if (privateInfo?.studentIdNumber && isValidSeuStudentId(privateInfo.studentIdNumber)) {
      setStudentId(normalizeStudentId(privateInfo.studentIdNumber));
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

  // Show ONLY on first login (or if an older account has not finished submitting its SEU Student ID yet)
  const needsOnboarding = Boolean(
    !profile ||
      !existingProfileDone ||
      (privateInfoLoaded && !hasValidExistingId),
  );
  const shouldOpen = Boolean(authReady && profileLoaded && firebaseUser && !completingSignup && needsOnboarding);
  if (!shouldOpen) return null;

  const cleanStudentId = normalizeStudentId(studentId);
  const cleanHandle = normalizeUsername(username);
  const isIdFormatValid = isValidSeuStudentId(cleanStudentId);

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
    if (!isIdFormatValid) {
      setError('Student ID must start with 202 and be exactly 13 digits.');
      return;
    }
    const digitsPhone = phone.replace(/\D/g, '');
    if (digitsPhone.length < 8) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setSaving(true);
    try {
      const idCheck = await checkStudentIdAvailability(cleanStudentId);
      if (!idCheck.available) {
        setError(idCheck.message || 'This Student ID is already registered to another account.');
        setSaving(false);
        return;
      }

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#062420]/70 backdrop-blur-[4px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Complete your first-time Nirvor profile"
    >
      <div className="relative w-full max-w-[600px] my-auto rounded-[28px] overflow-hidden shadow-[0_28px_70px_rgba(4,40,36,0.45)] bg-[#146F65] dark:bg-[#0D4E47]">
        {/* Deep Teal-Emerald First Login Form */}
        <form
          onSubmit={handleSubmit}
          className="relative px-6 py-7 sm:px-10 sm:py-10 text-white flex flex-col justify-center space-y-5"
        >
          {/* Professional Setup Header */}
          <div className="space-y-1">
            <h2
              className="text-2xl sm:text-[26px] font-bold leading-tight tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isOtherEmail && !hasValidExistingId
                ? 'Submit your Student ID'
                : 'Complete your sign up'}
            </h2>
            <p className="text-sm text-[#FFFFFF]/90">
              {isOtherEmail && !hasValidExistingId
                ? 'You signed in with another email. Enter your 13-digit SEU Student ID (starts with 202) to continue.'
                : 'One-time setup using your Southeast University details.'}
            </p>
          </div>

          {/* Signed-in Google Account Pill */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-[#B7EED1] text-[#0B3B34] text-xs sm:text-sm font-semibold max-w-full">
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
              className="h-10 px-4 rounded-full border border-white/45 hover:border-white hover:bg-white/10 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
            >
              Switch account
            </button>
          </div>

          {/* Hairline divider */}
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/30" />
            <span className="text-xs font-medium text-[#FFFFFF]">
              One-time setup
            </span>
            <span className="h-px flex-1 bg-white/30" />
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
                className="w-full h-11 px-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#D1FAE5] focus:ring-2 focus:ring-[#D1FAE5]/30 transition-colors"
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
                  className="w-full h-11 pl-8 pr-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#D1FAE5] focus:ring-2 focus:ring-[#D1FAE5]/30 transition-colors read-only:opacity-80"
                />
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-[#FFFFFF]/95 px-2">
                <span>Student ID</span>
                <span className="tabular-nums text-[#FFFFFF]/90 font-normal">
                  {cleanStudentId.length}/13
                </span>
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={cleanStudentId}
                readOnly={Boolean(emailDerivedId || hasValidExistingId)}
                onChange={(e) => {
                  setError('');
                  setStudentId(normalizeStudentId(e.target.value));
                }}
                placeholder="202XXXXXXXXXX"
                maxLength={13}
                required
                className={`w-full h-11 px-4 rounded-full border bg-transparent text-sm font-mono tabular-nums tracking-[0.04em] text-white placeholder:text-white/50 focus:outline-none focus:border-[#D1FAE5] focus:ring-2 focus:ring-[#D1FAE5]/30 transition-colors read-only:opacity-80 ${
                  isOtherEmail && !hasValidExistingId && !isIdFormatValid
                    ? 'border-[#D1FAE5]'
                    : 'border-white/60'
                }`}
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
                className="w-full h-11 px-4 rounded-full border border-white/60 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#D1FAE5] focus:ring-2 focus:ring-[#D1FAE5]/30 transition-colors"
              />
            </label>
          </div>

          <p className="text-[11px] text-[#FFFFFF]/85 pl-1">
            {emailDerivedId
              ? `Student ID auto-matched from your SEU email (${emailDerivedId}). Saved privately.`
              : isIdFormatValid
                ? 'Valid 13-digit SEU Student ID format. Each Student ID can only be linked to 1 account.'
                : 'Must start with 202 and be exactly 13 digits. Each Student ID can only sign up once.'}
          </p>

          {/* Agree checkbox */}
          <label className="flex items-center gap-3 cursor-pointer select-none pl-1">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                agreed
                  ? 'border-[#D1FAE5] bg-[#D1FAE5] text-[#064E3B]'
                  : 'border-white/65 bg-transparent'
              }`}
            >
              {agreed && <Check className="w-4 h-4 stroke-[2.5]" />}
            </span>
            <span className="text-xs text-[#FFFFFF]/95 leading-relaxed">
              I agree to the{' '}
              <Link to="/terms" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#FFFFFF]">
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#FFFFFF]">
                Privacy Policy
              </Link>
              .
            </span>
          </label>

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
              className="w-full sm:w-48 h-12 rounded-full bg-gradient-to-r from-[#A7ECC9] to-[#E6F9DC] hover:from-[#BCEFD5] hover:to-[#F2FDE9] text-[#0B3B34] font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : isOtherEmail && !hasValidExistingId
                  ? 'Submit & Continue'
                  : 'Sign Up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
