import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language, ThemeMode } from '../types/domain';

export type ActiveRole = 'requester' | 'solver';

interface Dictionary {
  brand: string;
  tagline: string;
  navExplore: string;
  navCategories: string;
  navMyTasks: string;
  navMessages: string;
  navWallet: string;
  navProfile: string;
  navAdmin: string;
  postTask: string;
  signIn: string;
  signOut: string;
  heroTitle: string;
  heroLead: string;
  heroSearchPlaceholder: string;
  exploreTasks: string;
  recommendedTitle: string;
  recommendedSubtitle: string;
  recentTitle: string;
  howItWorks: string;
  trustSafety: string;
  viewDetails: string;
  budget: string;
  deadline: string;
  location: string;
  applicants: string;
  applyNow: string;
  postingFee: string;
  applicationFee: string;
  tokenRate: string;
  noTasksTitle: string;
  noTasksDesc: string;
  ownDeptPriority: string;
  otherDeptsAfter: string;
  welcomeReward: string;
  walletTitle: string;
  buyTokens: string;
  directPayNotice: string;
  footerAbout: string;
  footerHelp: string;
  footerGuidelines: string;
  footerTerms: string;
  footerPrivacy: string;
  footerContact: string;
  roleRequester: string;
  roleSolver: string;
  loginAsRequester: string;
  loginAsSolver: string;
  requesterDesc: string;
  solverDesc: string;
  roleSwitchNote: string;
  applyToSolve: string;
  chooseSolver: string;
  viewProfile: string;
  highestRated: string;
  mostCompleted: string;
  newestFirst: string;
  openToApply: string;
  navDelivery: string;
  liveDelivery: string;
  startSharing: string;
  stopSharing: string;
  emailAddress: string;
  sendOtp: string;
  sendingOtp: string;
  otpCodeLabel: string;
  verifyOtp: string;
  verifyingOtp: string;
  resendOtp: string;
  changeEmail: string;
  continueWithGoogle: string;
  orDivider: string;
  otpSentNote: string;
  sendSignInLink: string;
  sendingSignInLink: string;
  linkSentTitle: string;
  linkSentDesc: string;
  resendLink: string;
  confirmEmailTitle: string;
  finishSignIn: string;
  viewAsGuest: string;
  guestDesc: string;
  guestBanner: string;
  exitGuest: string;
}

const EN: Dictionary = {
  brand: 'NIRVOR',
  tagline: 'Your Work. Someone You Can Trust.',
  navExplore: 'Explore',
  navCategories: 'Categories',
  navMyTasks: 'My Tasks',
  navMessages: 'Messages',
  navWallet: 'Wallet',
  navProfile: 'Profile',
  navAdmin: 'Admin',
  postTask: 'Post a Task',
  signIn: 'Sign in',
  signOut: 'Log out',
  heroTitle: 'Make work happen.',
  heroLead: 'Tasks & campus gigs for SEU students.',
  heroSearchPlaceholder: 'Search tasks...',
  exploreTasks: 'Explore',
  recommendedTitle: 'Open tasks',
  recommendedSubtitle: 'Your department shows first.',
  recentTitle: 'Recent',
  howItWorks: 'How it works',
  trustSafety: 'Safe & verified',
  viewDetails: 'View',
  budget: 'Budget',
  deadline: 'Deadline',
  location: 'Location',
  applicants: 'applicants',
  applyNow: 'Apply',
  postingFee: 'Posting fee (10%)',
  applicationFee: 'Application fee (Free)',
  tokenRate: '1 token = ৳1',
  noTasksTitle: 'No tasks found',
  noTasksDesc: 'Try a different filter or keyword.',
  ownDeptPriority: 'Your department first',
  otherDeptsAfter: 'Other departments below',
  welcomeReward: '5 free tokens with university email',
  walletTitle: 'Token Wallet',
  buyTokens: 'Request Token Top-Up',
  directPayNotice: 'Customers pay workers directly via Cash, bKash, or Nagad. Nirvor only manages platform tokens.',
  footerAbout: 'About',
  footerHelp: 'Help Center',
  footerGuidelines: 'Guidelines',
  footerTerms: 'Terms',
  footerPrivacy: 'Privacy',
  footerContact: 'Contact',
  roleRequester: 'Requester',
  roleSolver: 'Solver',
  loginAsRequester: 'Log in as Requester',
  loginAsSolver: 'Log in as Solver',
  requesterDesc: 'Post tasks & hire',
  solverDesc: 'Find tasks & earn',
  roleSwitchNote: 'One account — switch anytime.',
  applyToSolve: 'Apply to solve',
  chooseSolver: 'Choose solver',
  viewProfile: 'View profile',
  highestRated: 'Highest rated',
  mostCompleted: 'Most completed',
  newestFirst: 'Newest',
  openToApply: 'Open to apply',
  navDelivery: 'Delivery',
  liveDelivery: 'Live Delivery',
  startSharing: 'Start live sharing',
  stopSharing: 'Stop sharing',
  emailAddress: 'Gmail or university email',
  sendOtp: 'Send OTP',
  sendingOtp: 'Sending...',
  otpCodeLabel: '6-digit verification code',
  verifyOtp: 'Verify & sign in',
  verifyingOtp: 'Verifying...',
  resendOtp: 'Resend code',
  changeEmail: 'Change email',
  continueWithGoogle: 'Continue with Google',
  orDivider: 'or',
  otpSentNote: 'Code sent to',
  sendSignInLink: 'Send sign-in link',
  sendingSignInLink: 'Sending link...',
  linkSentTitle: 'Check your email',
  linkSentDesc: 'We sent a secure sign-in link to',
  resendLink: 'Resend link',
  confirmEmailTitle: 'Confirm your email',
  finishSignIn: 'Finish signing in',
  viewAsGuest: 'View as Guest',
  guestDesc: 'Browse the full website in read-only mode',
  guestBanner: 'Guest view — read-only preview. Sign in to post, apply, or save changes.',
  exitGuest: 'Exit guest',
};

const BN: Dictionary = {
  brand: 'নির্ভর',
  tagline: 'আপনার কাজ। আপনার বিশ্বাসের মানুষ।',
  navExplore: 'ঘুরে দেখুন',
  navCategories: 'ক্যাটাগরি',
  navMyTasks: 'আমার কাজ',
  navMessages: 'বার্তা',
  navWallet: 'ওয়ালেট',
  navProfile: 'প্রোফাইল',
  navAdmin: 'অ্যাডমিন',
  postTask: 'কাজ পোস্ট করুন',
  signIn: 'লগইন',
  signOut: 'লগআউট',
  heroTitle: 'কাজ হোক সহজে।',
  heroLead: 'SEU শিক্ষার্থীদের টাস্ক মার্কেটপ্লেস।',
  heroSearchPlaceholder: 'কাজ খুঁজুন...',
  exploreTasks: 'দেখুন',
  recommendedTitle: 'চলমান কাজ',
  recommendedSubtitle: 'আপনার বিভাগের কাজ আগে।',
  recentTitle: 'সাম্প্রতিক',
  howItWorks: 'যেভাবে কাজ করে',
  trustSafety: 'নিরাপদ ও যাচাইকৃত',
  viewDetails: 'বিস্তারিত',
  budget: 'বাজেট',
  deadline: 'সময়সীমা',
  location: 'স্থান',
  applicants: 'আবেদনকারী',
  applyNow: 'আবেদন',
  postingFee: 'পোস্টিং ফি (১০%)',
  applicationFee: 'আবেদন ফি (ফ্রি)',
  tokenRate: '১ টোকেন = ৳১',
  noTasksTitle: 'কোনো কাজ পাওয়া যায়নি',
  noTasksDesc: 'অন্য ফিল্টার দিয়ে চেষ্টা করুন।',
  ownDeptPriority: 'আপনার বিভাগ আগে',
  otherDeptsAfter: 'অন্য বিভাগ নিচে',
  welcomeReward: 'বিশ্ববিদ্যালয় ইমেইলে ৫ ফ্রি টোকেন',
  walletTitle: 'টোকেন ওয়ালেট',
  buyTokens: 'টোকেন রিচার্জ অনুরোধ',
  directPayNotice: 'কাজের পেমেন্ট সরাসরি ক্যাশ, বিকাশ বা নগদে হয়। নির্ভর শুধু প্ল্যাটফর্ম টোকেন পরিচালনা করে।',
  footerAbout: 'আমাদের সম্পর্কে',
  footerHelp: 'সহায়তা কেন্দ্র',
  footerGuidelines: 'গাইডলাইন',
  footerTerms: 'শর্তাবলী',
  footerPrivacy: 'গোপনীয়তা',
  footerContact: 'যোগাযোগ',
  roleRequester: 'রিকোয়েস্টার',
  roleSolver: 'সলভার',
  loginAsRequester: 'রিকোয়েস্টার হিসেবে লগইন',
  loginAsSolver: 'সলভার হিসেবে লগইন',
  requesterDesc: 'কাজ দিন ও খুঁজুন',
  solverDesc: 'কাজ করুন ও আয়',
  roleSwitchNote: 'একই অ্যাকাউন্টে যেকোনো সময় বদলান।',
  applyToSolve: 'সমাধানের আবেদন',
  chooseSolver: 'সলভার বেছে নিন',
  viewProfile: 'প্রোফাইল দেখুন',
  highestRated: 'সর্বোচ্চ রেটিং',
  mostCompleted: 'সবচেয়ে বেশি কাজ',
  newestFirst: 'নতুন আগে',
  openToApply: 'আবেদন খোলা',
  navDelivery: 'ডেলিভারি',
  liveDelivery: 'লাইভ ডেলিভারি',
  startSharing: 'লাইভ লোকেশন চালু',
  stopSharing: 'শেয়ারিং বন্ধ',
  emailAddress: 'জিমেইল বা বিশ্ববিদ্যালয় ইমেইল',
  sendOtp: 'ওটিপি পাঠান',
  sendingOtp: 'পাঠানো হচ্ছে...',
  otpCodeLabel: '৬ সংখ্যার ভেরিফিকেশন কোড',
  verifyOtp: 'যাচাই ও লগইন',
  verifyingOtp: 'যাচাই হচ্ছে...',
  resendOtp: 'আবার কোড পাঠান',
  changeEmail: 'ইমেইল পরিবর্তন',
  continueWithGoogle: 'গুগল দিয়ে চালিয়ে যান',
  orDivider: 'অথবা',
  otpSentNote: 'কোড পাঠানো হয়েছে',
  sendSignInLink: 'সাইন-ইন লিংক পাঠান',
  sendingSignInLink: 'লিংক পাঠানো হচ্ছে...',
  linkSentTitle: 'আপনার ইমেইল দেখুন',
  linkSentDesc: 'আমরা একটি নিরাপদ সাইন-ইন লিংক পাঠিয়েছি',
  resendLink: 'আবার লিংক পাঠান',
  confirmEmailTitle: 'আপনার ইমেইল নিশ্চিত করুন',
  finishSignIn: 'সাইন-ইন সম্পন্ন করুন',
  viewAsGuest: 'গেস্ট হিসেবে দেখুন',
  guestDesc: 'লগইন ছাড়াই পুরো ওয়েবসাইট ঘুরে দেখুন',
  guestBanner: 'গেস্ট ভিউ — শুধু দেখার জন্য। পোস্ট বা আবেদন করতে সাইন-ইন করুন।',
  exitGuest: 'বের হন',
};

interface PreferencesContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeRole: ActiveRole;
  setActiveRole: (role: ActiveRole) => void;
  t: Dictionary;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('nirvor-theme') as ThemeMode | null;
      return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('nirvor-lang') as Language | null;
      return saved === 'en' || saved === 'bn' ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const [activeRole, setActiveRoleState] = useState<ActiveRole>(() => {
    try {
      const saved = localStorage.getItem('nirvor-role') as ActiveRole | null;
      return saved === 'requester' || saved === 'solver' ? saved : 'requester';
    } catch {
      return 'requester';
    }
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem('nirvor-theme', mode);
    } catch {
      // ignore storage errors
    }
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('nirvor-lang', lang);
    } catch {
      // ignore storage errors
    }
  };

  const setActiveRole = (role: ActiveRole) => {
    setActiveRoleState(role);
    try {
      localStorage.setItem('nirvor-role', role);
    } catch {
      // ignore storage errors
    }
  };

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      language,
      setLanguage,
      activeRole,
      setActiveRole,
      t: language === 'bn' ? BN : EN,
    }),
    [theme, resolvedTheme, language, activeRole],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
