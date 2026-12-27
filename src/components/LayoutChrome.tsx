import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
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
      navigate(signInModalRedirect || (role === 'requester' ? '/post-task' : '/explore'));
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
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <NirvorLogo size="sm" />
            <h2 className="text-xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
              Welcome to Nirvor
            </h2>
            <p className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
              {t.roleSwitchNote}
            </p>
          </div>
          <button
            type="button"
            onClick={closeSignInModal}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-[#52675F] hover:text-[#123C32] hover:bg-[#D9EFE3]/40 dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] dark:hover:bg-[#1C352E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('requester')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C] hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:bg-[#D9EFE3]/35 dark:hover:bg-[#123C32]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#D9EFE3] dark:bg-[#123C32] text-[#1C7657] dark:text-[#5EC29B] flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#13251F] dark:text-[#EBF5F0]">
                  {t.loginAsRequester}
                </span>
                <span className="block text-xs text-[#52675F] dark:text-[#9BB5AA]">
                  {t.requesterDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#1C7657] dark:text-[#5EC29B] shrink-0" />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleChoose('solver')}
            className="w-full flex items-center justify-between gap-3 p-4 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C] hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:bg-[#D9EFE3]/35 dark:hover:bg-[#123C32]/50 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-lg bg-[#123C32] dark:bg-[#22936B] text-white dark:text-[#0D1916] flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#13251F] dark:text-[#EBF5F0]">
                  {t.loginAsSolver}
                </span>
                <span className="block text-xs text-[#52675F] dark:text-[#9BB5AA]">
                  {t.solverDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#1C7657] dark:text-[#5EC29B] shrink-0" />
          </button>

          <p className="text-[11px] text-center text-[#52675F] dark:text-[#9BB5AA]">
            Uses Google Sign-In · Free during initial launch · No card required
          </p>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-[#DCE5DF] dark:bg-[#264138]" />
            <span className="text-[11px] uppercase tracking-wider text-[#52675F] dark:text-[#9BB5AA]">
              {t.orDivider}
            </span>
            <span className="h-px flex-1 bg-[#DCE5DF] dark:bg-[#264138]" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#DCE5DF] dark:border-[#264138] bg-transparent hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:bg-[#D9EFE3]/25 dark:hover:bg-[#123C32]/30 transition-colors text-left cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#EDF2EE] dark:bg-[#1C352E] text-[#52675F] dark:text-[#9BB5AA] flex items-center justify-center shrink-0">
                <Eye className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#13251F] dark:text-[#EBF5F0]">
                  {t.viewAsGuest}
                </span>
                <span className="block text-xs text-[#52675F] dark:text-[#9BB5AA]">
                  {t.guestDesc}
                </span>
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#52675F] dark:text-[#9BB5AA] shrink-0" />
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
    unreadNotifications,
    settings,
    isGuest,
    openSignInModal,
    exitGuestMode,
    logOutUser,
  } = useAuth();
  const { t, language, setLanguage, theme, setTheme, resolvedTheme } = usePreferences();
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
        ? 'text-[#123C32] dark:text-[#5EC29B] font-semibold'
        : 'text-[#52675F] hover:text-[#123C32] dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0]'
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] dark:bg-[#0D1916] text-[#13251F] dark:text-[#EBF5F0]">
      {settings.announcementActive && settings.announcementText && !bannerDismissed && (
        <div className="bg-[#123C32] text-white text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <p className="font-medium truncate">{settings.announcementText}</p>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss announcement"
              className="text-[#D9EFE3] hover:text-white cursor-pointer shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-[#0D1916]/95 backdrop-blur border-b border-[#DCE5DF] dark:border-[#264138]">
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
                className="text-sm font-medium whitespace-nowrap shrink-0 text-[#52675F] hover:text-[#123C32] dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] transition-colors cursor-pointer"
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
          ) : (
            <nav className="hidden lg:flex items-center gap-5">
              <NavLink to="/explore" className={linkCls}>
                {t.navExplore}
              </NavLink>
              <NavLink to="/my-tasks" className={linkCls}>
                {t.navMyTasks}
              </NavLink>
              <NavLink to="/messages" className={linkCls}>
                {t.navMessages}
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
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#52675F] hover:text-[#123C32] hover:bg-[#D9EFE3]/45 dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] dark:hover:bg-[#1C352E] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isAuthSignedIn ? (
              <>
                <Link
                  to="/profile"
                  aria-label="Notifications"
                  className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[#52675F] hover:text-[#123C32] hover:bg-[#D9EFE3]/45 dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0] dark:hover:bg-[#1C352E] transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#1C7657] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </Link>
                <Button size="sm" onClick={() => navigate('/post-task')} className="hidden sm:inline-flex">
                  <Plus className="w-4 h-4" />
                  <span>{t.postTask}</span>
                </Button>
                <button
                  type="button"
                  onClick={() => void handleLogOut()}
                  aria-label={t.signOut}
                  title={t.signOut}
                  className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#52675F] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:text-[#9BB5AA] dark:hover:text-[#FCA5A5] dark:hover:bg-[#3A1B1B]/60 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => openSignInModal()}>
                  {t.signIn}
                </Button>
                <Button size="sm" onClick={() => openSignInModal('/explore')}>
                  {t.getStarted}
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#13251F] dark:text-[#EBF5F0] hover:bg-[#D9EFE3]/45 dark:hover:bg-[#1C352E] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] shadow-lg">
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
              {!isAuthSignedIn ? (
                <>
                  <NavLink to="/" end className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navHome}
                  </NavLink>
                  <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navExplore}
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleHowItWorks}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-left hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E] cursor-pointer"
                  >
                    {t.navHowItWorks}
                  </button>
                  <NavLink to="/become-a-provider" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navBecomeProvider}
                  </NavLink>
                  <NavLink to="/about" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navAbout}
                  </NavLink>
                  <div className="pt-3 mt-2 border-t border-[#DCE5DF] dark:border-[#264138] flex flex-col sm:flex-row gap-2">
                    <Button variant="secondary" className="w-full" onClick={() => { setMobileMenuOpen(false); openSignInModal(); }}>
                      {t.signIn}
                    </Button>
                    <Button className="w-full" onClick={() => { setMobileMenuOpen(false); openSignInModal('/explore'); }}>
                      {t.getStarted}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <NavLink to="/explore" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navExplore}
                  </NavLink>
                  <NavLink to="/post-task" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.postTask}
                  </NavLink>
                  <NavLink to="/my-tasks" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navMyTasks}
                  </NavLink>
                  <NavLink to="/messages" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navMessages}
                  </NavLink>
                  <NavLink to="/delivery" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navDelivery}
                  </NavLink>
                  <NavLink to="/profile" className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
                    {t.navProfile}
                  </NavLink>
                  {isAdmin && (
                    <NavLink to="/admin" className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C7657] dark:text-[#5EC29B] hover:bg-[#D9EFE3]/40 dark:hover:bg-[#1C352E]">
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
        <div className="border-b border-[#DCE5DF] dark:border-[#264138] bg-[#D9EFE3]/45 dark:bg-[#123C32]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 text-[#123C32] dark:text-[#D9EFE3] font-medium">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{t.guestBanner}</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openSignInModal(location.pathname)}
                className="font-semibold text-[#1C7657] dark:text-[#5EC29B] hover:underline cursor-pointer"
              >
                {t.signIn}
              </button>
              <button
                type="button"
                onClick={() => {
                  exitGuestMode();
                  navigate('/');
                }}
                className="text-[#52675F] dark:text-[#9BB5AA] hover:text-[#123C32] dark:hover:text-[#EBF5F0] cursor-pointer"
              >
                {t.exitGuest}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 ${isAuthSignedIn ? 'pb-16 lg:pb-0' : ''}`}>{children}</main>

      {/* Footer */}
      <footer className="border-t border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="inline-flex">
                <NirvorLogo size="md" showSubtitle />
              </Link>
              <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] max-w-sm leading-relaxed">
                {t.supportingMessage}
              </p>
              <p className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
                {t.directPayNotice}
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#123C32] dark:text-[#EBF5F0]">
                  Marketplace
                </h3>
                <ul className="space-y-2 text-[#52675F] dark:text-[#9BB5AA]">
                  <li>
                    <Link to="/about" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerAbout}
                    </Link>
                  </li>
                  <li>
                    <Link to="/explore" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerExplore}
                    </Link>
                  </li>
                  <li>
                    <Link to="/become-a-provider" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerBecomeProvider}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#123C32] dark:text-[#EBF5F0]">
                  Support
                </h3>
                <ul className="space-y-2 text-[#52675F] dark:text-[#9BB5AA]">
                  <li>
                    <Link to="/faq" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerFaq}
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerContact}
                    </Link>
                  </li>
                  <li>
                    <Link to="/help" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerHelp}
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#123C32] dark:text-[#EBF5F0]">
                  Policies
                </h3>
                <ul className="space-y-2 text-[#52675F] dark:text-[#9BB5AA]">
                  <li>
                    <Link to="/terms" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerTerms}
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerPrivacy}
                    </Link>
                  </li>
                  <li>
                    <Link to="/guidelines" className="hover:text-[#1C7657] dark:hover:text-[#5EC29B]">
                      {t.footerGuidelines}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#DCE5DF] dark:border-[#264138] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
              © {new Date().getFullYear()} Nirvor. {t.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="inline-flex rounded-lg border border-[#DCE5DF] dark:border-[#264138] p-0.5 bg-[#F7F9F7] dark:bg-[#0D1916]">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'en'
                      ? 'bg-white dark:bg-[#1C7657] text-[#123C32] dark:text-white shadow-xs'
                      : 'text-[#52675F] dark:text-[#9BB5AA]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('bn')}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    language === 'bn'
                      ? 'bg-white dark:bg-[#1C7657] text-[#123C32] dark:text-white shadow-xs'
                      : 'text-[#52675F] dark:text-[#9BB5AA]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
              <div className="inline-flex rounded-lg border border-[#DCE5DF] dark:border-[#264138] p-0.5 bg-[#F7F9F7] dark:bg-[#0D1916]">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTheme(m)}
                    className={`px-2.5 py-1 rounded-md font-medium capitalize cursor-pointer ${
                      theme === m
                        ? 'bg-white dark:bg-[#1C7657] text-[#123C32] dark:text-white shadow-xs'
                        : 'text-[#52675F] dark:text-[#9BB5AA]'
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

      {/* Mobile bottom navigation for signed-in users */}
      {isAuthSignedIn && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#0D1916]/95 backdrop-blur border-t border-[#DCE5DF] dark:border-[#264138] grid grid-cols-5">
          {[
            { to: '/explore', label: 'Explore', icon: Compass },
            { to: '/my-tasks', label: 'Activity', icon: Briefcase },
            { to: '/post-task', label: 'Post', icon: Plus },
            { to: '/messages', label: 'Messages', icon: MessageSquare },
            { to: '/profile', label: 'Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active
                    ? 'text-[#1C7657] dark:text-[#5EC29B]'
                    : 'text-[#52675F] dark:text-[#9BB5AA]'
                }`}
              >
                <Icon className="w-5 h-5" />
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
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-6 shadow-2xl space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
            Complete your profile
          </h2>
          <p className="text-sm text-[#52675F] dark:text-[#9BB5AA]">
            One free account lets you both request and offer services anytime.
          </p>
        </div>

        {/* Starting intention (does not lock role) */}
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-[#13251F] dark:text-[#EBF5F0]">
            What would you like to do first?
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveRole('requester')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                activeRole === 'requester'
                  ? 'border-[#1C7657] bg-[#D9EFE3]/55 dark:border-[#5EC29B] dark:bg-[#123C32]'
                  : 'border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C]'
              }`}
            >
              <span className="block text-sm font-semibold text-[#123C32] dark:text-[#EBF5F0]">
                Find a service
              </span>
              <span className="block text-[11px] text-[#52675F] dark:text-[#9BB5AA]">
                Post or browse help
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRole('solver')}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                activeRole === 'solver'
                  ? 'border-[#1C7657] bg-[#D9EFE3]/55 dark:border-[#5EC29B] dark:bg-[#123C32]'
                  : 'border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C]'
              }`}
            >
              <span className="block text-sm font-semibold text-[#123C32] dark:text-[#EBF5F0]">
                Offer a service
              </span>
              <span className="block text-[11px] text-[#52675F] dark:text-[#9BB5AA]">
                Share your skills
              </span>
            </button>
          </div>
          <p className="text-[11px] text-[#52675F] dark:text-[#9BB5AA]">
            You can switch between both anytime inside your account.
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
          hint="3–30 characters: lowercase letters, numbers, underscores."
        >
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#52675F] dark:text-[#9BB5AA] select-none">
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

        <label className="flex items-start gap-3 rounded-lg border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#10201C] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={hideRealName}
            onChange={(e) => setHideRealName(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#1C7657] rounded"
          />
          <span className="space-y-0.5 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#13251F] dark:text-[#EBF5F0]">
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide my real name publicly</span>
            </span>
            <span className="block text-[#52675F] dark:text-[#9BB5AA]">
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
          <Textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you need help with or what skills can you offer?" />
        </Field>

        {error && <p className="text-xs text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>}

        <Button type="submit" disabled={saving} className="w-full" size="lg">
          {saving ? 'Saving profile...' : 'Start using Nirvor'}
        </Button>
      </form>
    </div>
  );
}
