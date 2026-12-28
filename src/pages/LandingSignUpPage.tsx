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
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#064E3B] dark:text-[#ECFDF5]">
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

      {/* Simple Intro + Google-Only Sign-Up Card */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 sm:py-12 gap-8">
        {/* Exact Short Introduction */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <h1
            className="font-extrabold tracking-[-0.03em] leading-[1.1] text-[#064E3B] dark:text-[#ECFDF5] text-balance"
            style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.85rem)' }}
          >
            {isBn
              ? 'কাজ পোস্ট করুন। সাহায্যকারী বেছে নিন। সম্পন্ন করুন।'
              : 'Post a task. Pick a helper. Get it done.'}
          </h1>

          <p className="text-sm sm:text-base text-[#475569] dark:text-[#A7B9B0] leading-relaxed">
            {isBn
              ? 'নির্ভর একটি সহজ প্ল্যাটফর্ম যেখানে দৈনন্দিন কাজ করানো যায় অথবা অন্যদের সাহায্য করে আয় করা যায়। সাহায্য দরকার? বাজেটসহ কাজ পোস্ট করুন। আয় করতে চান? পোস্ট করা কাজে আবেদন করুন।'
              : 'Nirvor is a straightforward place to get everyday tasks done or earn by helping others. Need help? Post your task with a budget. Want to earn? Apply to tasks already posted.'}
          </p>
        </div>

        {/* Clean Professional Google Sign-In Card */}
        <div className="w-full max-w-[460px] rounded-[28px] overflow-hidden shadow-[0_24px_64px_rgba(6,58,48,0.22)] dark:shadow-[0_28px_72px_rgba(0,0,0,0.48)] bg-[#146F65] dark:bg-[#0E514A] px-6 py-8 sm:px-9 sm:py-9 text-white space-y-5">
          <div className="space-y-1 text-center">
            <h2
              className="text-2xl font-bold leading-tight tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {initialMode === 'login'
                ? isBn
                  ? 'লগইন করুন'
                  : 'Sign in'
                : isBn
                  ? 'অ্যাকাউন্ট তৈরি করুন'
                  : 'Sign up'}
            </h2>
            <p className="text-sm text-[#D1FAE5]/90">
              {isBn
                ? 'শুরুর ধরন বেছে নিয়ে গুগল দিয়ে চালিয়ে যান।'
                : 'Choose how you want to start and continue with Google.'}
            </p>
          </div>

          {/* Seeker / Solver Choice */}
          <div
            className="grid grid-cols-2 gap-2.5"
            role="radiogroup"
            aria-label={isBn ? 'শুরুর ধরন বেছে নিন' : 'Choose how to start'}
          >
            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'requester'}
              onClick={() => setSelectedRole('requester')}
              className={`h-11 px-3 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                selectedRole === 'requester'
                  ? 'border-[#D1FAE5] bg-[#D1FAE5]/22 text-white'
                  : 'border-white/45 bg-transparent text-white/80 hover:border-white hover:text-white'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span>{isBn ? 'সিকার' : 'Seeker'}</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={selectedRole === 'solver'}
              onClick={() => setSelectedRole('solver')}
              className={`h-11 px-3 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                selectedRole === 'solver'
                  ? 'border-[#D1FAE5] bg-[#D1FAE5]/22 text-white'
                  : 'border-white/45 bg-transparent text-white/80 hover:border-white hover:text-white'
              }`}
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>{isBn ? 'সলভার' : 'Solver'}</span>
            </button>
          </div>

          {/* Google Sign-In Button */}
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleContinue()}
            className="w-full h-12 px-5 rounded-full bg-gradient-to-r from-[#A7ECC9] to-[#E6F9DC] hover:from-[#BCEFD5] hover:to-[#F2FDE9] text-[#0B3B34] font-bold text-sm shadow-md inline-flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60"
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

          <p className="text-xs text-center text-[#D1FAE5]/85 leading-relaxed">
            {isBn
              ? 'শুধুমাত্র SEU শিক্ষার্থীদের জন্য — ইউনিভার্সিটি ইমেইল দিয়ে সাইন আপ করুন।'
              : 'SEU students only — sign up with your university email.'}
          </p>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#FEE2E2] bg-[#7F1D1D]/55 border border-[#FCA5A5]/40 rounded-xl px-3.5 py-2 text-center">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/25" />
            <span className="text-xs font-medium text-[#D1FAE5]">
              {isBn ? 'অথবা' : 'Or'}
            </span>
            <span className="h-px flex-1 bg-white/25" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuestBrowse}
            className="w-full h-11 px-4 rounded-full border border-white/45 hover:border-white hover:bg-white/10 text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span>{isBn ? 'গেস্ট হিসেবে ডেমো কাজ দেখুন' : 'Browse demo tasks as Guest'}</span>
          </button>

          <p className="text-xs text-center text-[#D1FAE5]/85 leading-relaxed">
            {isBn ? 'এগিয়ে যাওয়ার মাধ্যমে আপনি ' : 'By continuing, you agree to the '}
            <Link to="/terms" className="underline underline-offset-2 hover:text-white">
              {isBn ? 'শর্তাবলী' : 'Terms of Service'}
            </Link>
            {isBn ? ' এবং ' : ' and '}
            <Link to="/privacy" className="underline underline-offset-2 hover:text-white">
              {isBn ? 'গোপনীয়তা নীতি' : 'Privacy Policy'}
            </Link>
            {isBn ? 'তে সম্মত হচ্ছেন।' : '.'}
          </p>
        </div>
      </main>

      {/* Quiet Single-Line Footer */}
      <footer className="px-4 sm:px-6 py-4">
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
