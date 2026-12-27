import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Moon, Search, Sun, Wrench } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { usePreferences, type ActiveRole } from '../lib/preferences';
import { NirvorLogo } from '../components/NirvorLogo';

function GoogleMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.28A7.21 7.21 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function LandingSignUpPage({ initialMode = 'signup' }: { initialMode?: 'signup' | 'login' }) {
  const { firebaseUser, authReady, signInGoogle, enterGuestMode } = useAuth();
  const { language, setLanguage, resolvedTheme, setTheme, activeRole, setActiveRole } = usePreferences();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState<ActiveRole>(activeRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isBn = language === 'bn';

  useEffect(() => {
    if (authReady && firebaseUser) {
      navigate(activeRole === 'solver' ? '/explore' : '/my-tasks', { replace: true });
    }
  }, [authReady, firebaseUser, activeRole, navigate]);

  const handleGoogleContinue = async () => {
    setError('');
    setActiveRole(selectedRole);
    setBusy(true);
    try {
      await signInGoogle();
      navigate(selectedRole === 'solver' ? '/explore' : '/my-tasks');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/popup-closed-by-user|cancelled/i.test(msg)) {
        setError(isBn ? 'সাইন-ইন বাতিল করা হয়েছে। আবার চেষ্টা করুন।' : 'Sign-in was cancelled. Please try again.');
      } else {
        setError(
          msg.replace(/^Firebase:\s*/i, '') ||
            (isBn ? 'সাইন-ইন করা যায়নি। পপ-আপ অনুমতি আছে কিনা দেখুন।' : 'Could not sign in right now. Please allow pop-ups and try again.'),
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuestBrowse = () => {
    enterGuestMode();
    navigate('/explore');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#1F2937] dark:text-[#ECFDF5]">
      {/* Minimal Top Bar */}
      <header className="h-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-4">
          <Link to="/" className="group inline-flex items-center whitespace-nowrap shrink-0">
            <NirvorLogo size="md" />
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(isBn ? 'en' : 'bn')}
              aria-label="Switch language"
              className="px-2.5 h-9 rounded-lg text-xs font-semibold text-[#64748B] hover:text-[#064E3B] hover:bg-[#D1FAE5]/45 dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'EN' : 'বাংলা'}
            </button>
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#064E3B] hover:bg-[#D1FAE5]/45 dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5] dark:hover:bg-[#243831] transition-colors cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Focused Single-Screen Intro + Create Free Account Box */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left: Minimal Introduction */}
          <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
            <h1
              className="font-extrabold tracking-[-0.03em] leading-[1.08] text-[#064E3B] dark:text-[#ECFDF5] text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)' }}
            >
              {isBn
                ? 'কাজ পোস্ট করুন। সাহায্যকারী বেছে নিন। সম্পন্ন করুন।'
                : 'Post a task. Pick a helper. Get it done.'}
            </h1>

            <p className="text-base sm:text-lg text-[#64748B] dark:text-[#A7B9B0] max-w-lg mx-auto lg:mx-0 leading-relaxed">
              {isBn
                ? 'নির্ভর একটি সহজ প্ল্যাটফর্ম যেখানে দৈনন্দিন কাজ করানো যায় অথবা অন্যদের সাহায্য করে আয় করা যায়। সাহায্য দরকার? বাজেটসহ কাজ পোস্ট করুন। আয় করতে চান? পোস্ট করা কাজে আবেদন করুন।'
                : 'Nirvor is a straightforward place to get everyday tasks done or earn by helping others. Need help? Post your task with a budget. Want to earn? Apply to tasks already posted.'}
            </p>
          </div>

          {/* Right: Create Your Free Account Box */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
            <div className="rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 sm:p-8 shadow-sm space-y-5">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#064E3B] dark:text-[#ECFDF5]">
                  {initialMode === 'login'
                    ? isBn
                      ? 'নির্ভরে লগইন করুন'
                      : 'Log in to Nirvor'
                    : isBn
                      ? 'আপনার ফ্রি অ্যাকাউন্ট খুলুন'
                      : 'Create your free account'}
                </h2>
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                  {isBn
                    ? 'শুরুর ধরন বেছে নিয়ে গুগল দিয়ে চালিয়ে যান।'
                    : 'Choose how you want to start and continue with Google.'}
                </p>
              </div>

              {/* Role Selector */}
              <div className="space-y-2.5" role="radiogroup" aria-label={isBn ? 'শুরুর ধরন বেছে নিন' : 'Choose how to start'}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedRole === 'requester'}
                  onClick={() => setSelectedRole('requester')}
                  className={`w-full flex items-start gap-3 p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedRole === 'requester'
                      ? 'border-[#087F5B] bg-[#D1FAE5]/35 dark:border-[#34D399] dark:bg-[#064E3B]/55'
                      : 'border-[#E2E8E5] bg-[#F8FAF8] hover:border-[#087F5B]/50 dark:border-[#344A40] dark:bg-[#16241F] dark:hover:border-[#34D399]/50'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedRole === 'requester'
                        ? 'bg-[#064E3B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                        : 'bg-[#D1FAE5] text-[#087F5B] dark:bg-[#243831] dark:text-[#34D399]'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                      {isBn ? 'সিকার — আমার একটি কাজ করানো দরকার' : 'Seeker — I need a task done'}
                    </span>
                    <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                      {isBn
                        ? 'বাজেটসহ কাজ পোস্ট করুন এবং সাহায্যকারী বেছে নিন।'
                        : 'Post a task with a budget and pick a helper.'}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedRole === 'solver'}
                  onClick={() => setSelectedRole('solver')}
                  className={`w-full flex items-start gap-3 p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedRole === 'solver'
                      ? 'border-[#087F5B] bg-[#D1FAE5]/35 dark:border-[#34D399] dark:bg-[#064E3B]/55'
                      : 'border-[#E2E8E5] bg-[#F8FAF8] hover:border-[#087F5B]/50 dark:border-[#344A40] dark:bg-[#16241F] dark:hover:border-[#34D399]/50'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedRole === 'solver'
                        ? 'bg-[#064E3B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                        : 'bg-[#D1FAE5] text-[#087F5B] dark:bg-[#243831] dark:text-[#34D399]'
                    }`}
                  >
                    <Wrench className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                      {isBn ? 'সলভার — আমি কাজ করতে চাই' : 'Solver — I want to do tasks'}
                    </span>
                    <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0]">
                      {isBn
                        ? 'পোস্ট করা কাজে আবেদন করুন। সার্ভিস অফার করা যাবে না।'
                        : 'Apply to posted tasks. Cannot offer services.'}
                    </span>
                  </span>
                </button>
              </div>

              {/* Primary Google Sign-Up Button */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleContinue()}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#064E3B] hover:bg-[#087F5B] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#06281E] font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <GoogleMark />
                </span>
                <span>
                  {busy
                    ? isBn
                      ? 'সাইন-ইন হচ্ছে...'
                      : 'Signing in...'
                    : isBn
                      ? 'গুগল দিয়ে চালিয়ে যান'
                      : 'Continue with Google'}
                </span>
              </button>

              {error && (
                <p role="alert" className="text-xs text-[#DC2626] dark:text-[#FCA5A5] text-center">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#344A40]" />
                <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  {isBn ? 'অথবা' : 'or'}
                </span>
                <span className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#344A40]" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGuestBrowse}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-transparent hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-[#F8FAF8] dark:hover:bg-[#16241F] text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Eye className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0]" />
                <span>{isBn ? 'গেস্ট হিসেবে কাজ ঘুরে দেখুন' : 'Browse open tasks as Guest'}</span>
              </button>

              <p className="text-xs text-center text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                {isBn ? 'এগিয়ে যাওয়ার মাধ্যমে আপনি আমাদের ' : 'By continuing, you agree to our '}
                <Link to="/terms" className="text-[#087F5B] dark:text-[#34D399] hover:underline">
                  {isBn ? 'শর্তাবলী' : 'Terms'}
                </Link>
                {isBn ? ' ও ' : ' and '}
                <Link to="/privacy" className="text-[#087F5B] dark:text-[#34D399] hover:underline">
                  {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
                </Link>
                {isBn ? ' মেনে নিচ্ছেন।' : '.'}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Single-Line Footer */}
      <footer className="px-4 sm:px-6 py-5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B] dark:text-[#A7B9B0]">
          <span>© {new Date().getFullYear()} Nirvor</span>
          <nav className="flex items-center gap-5">
            <Link to="/terms" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
              {isBn ? 'শর্তাবলী' : 'Terms'}
            </Link>
            <Link to="/privacy" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
              {isBn ? 'গোপনীয়তা' : 'Privacy'}
            </Link>
            <Link to="/contact" className="hover:text-[#087F5B] dark:hover:text-[#34D399]">
              {isBn ? 'যোগাযোগ' : 'Contact'}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
