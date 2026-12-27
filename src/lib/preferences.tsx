import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Language, ThemeMode } from '../types/domain';

export type ActiveRole = 'requester' | 'solver';

interface Dictionary {
  brand: string;
  tagline: string;
  supportingMessage: string;
  navHome: string;
  navExplore: string;
  navHowItWorks: string;
  navBecomeProvider: string;
  navAbout: string;
  navCategories: string;
  navMyTasks: string;
  navMessages: string;
  navProfile: string;
  navAdmin: string;
  postTask: string;
  signIn: string;
  getStarted: string;
  signOut: string;
  heroEyebrow: string;
  heroTitle: string;
  heroLead: string;
  heroSearchPlaceholder: string;
  exploreTasks: string;
  offerService: string;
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
  noTasksTitle: string;
  noTasksDesc: string;
  directPayNotice: string;
  footerAbout: string;
  footerExplore: string;
  footerBecomeProvider: string;
  footerFaq: string;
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
  continueWithGoogle: string;
  orDivider: string;
  viewAsGuest: string;
  guestDesc: string;
  guestBanner: string;
  exitGuest: string;
}

const EN: Dictionary = {
  brand: 'NIRVOR',
  tagline: 'Post a Task. Pick a Helper. Get It Done.',
  supportingMessage:
    'Need something done? Post it with a budget. Want to earn? Apply to posted tasks. Free to use.',
  navHome: 'Home',
  navExplore: 'Browse Tasks',
  navHowItWorks: 'How It Works',
  navBecomeProvider: 'For Solvers',
  navAbout: 'About',
  navCategories: 'Categories',
  navMyTasks: 'My Activity',
  navMessages: 'Messages',
  navProfile: 'Profile',
  navAdmin: 'Admin',
  postTask: 'Post a Task',
  signIn: 'Log In',
  getStarted: 'Get Started',
  signOut: 'Log out',
  heroEyebrow: 'Simple task-sharing marketplace',
  heroTitle: 'Need something done? Post a task and get help.',
  heroLead:
    'Tell people what you need done, set your budget, and pick someone who applies. If you want to earn, just browse open tasks and apply — solvers do not list or offer services.',
  heroSearchPlaceholder: 'Search tasks (e.g. slides, lab report, tutoring, delivery)...',
  exploreTasks: 'Browse Open Tasks',
  offerService: 'Apply to Tasks',
  recommendedTitle: 'Open tasks',
  recommendedSubtitle: 'Real tasks people need done right now.',
  recentTitle: 'Recent',
  howItWorks: 'How It Works',
  trustSafety: 'Simple & direct',
  viewDetails: 'View details',
  budget: 'Budget',
  deadline: 'Deadline',
  location: 'Location',
  applicants: 'applicants',
  applyNow: 'Apply',
  noTasksTitle: 'No tasks found',
  noTasksDesc: 'Try a different keyword or filter to see more open tasks.',
  directPayNotice: 'Free to use. You agree on payment directly with the person you work with.',
  footerAbout: 'About Nirvor',
  footerExplore: 'Browse Tasks',
  footerBecomeProvider: 'For Solvers',
  footerFaq: 'FAQs',
  footerHelp: 'Help Center',
  footerGuidelines: 'Community Guidelines',
  footerTerms: 'Terms of Service',
  footerPrivacy: 'Privacy Policy',
  footerContact: 'Contact',
  roleRequester: 'Seeker',
  roleSolver: 'Solver',
  loginAsRequester: 'I need a task done',
  loginAsSolver: 'I want to do tasks',
  requesterDesc: 'Post a task with a budget and pick someone to finish it',
  solverDesc: 'Browse posted tasks and apply — cannot post or offer services',
  roleSwitchNote: 'Only Seekers post tasks. Solvers only apply to tasks posted by others.',
  applyToSolve: 'Apply for this task',
  chooseSolver: 'Pick this solver',
  viewProfile: 'View profile',
  highestRated: 'Highest rated',
  mostCompleted: 'Most completed',
  newestFirst: 'Newest',
  openToApply: 'Open',
  navDelivery: 'Tracking',
  liveDelivery: 'Live Tracking',
  startSharing: 'Start live sharing',
  stopSharing: 'Stop sharing',
  continueWithGoogle: 'Continue with Google',
  orDivider: 'or',
  viewAsGuest: 'Browse as Guest',
  guestDesc: 'Look around open tasks without signing in',
  guestBanner: 'Guest preview — browse freely. Sign in to post a task, apply, or message.',
  exitGuest: 'Exit guest',
};

const BN: Dictionary = {
  brand: 'নির্ভর',
  tagline: 'কাজ পোস্ট করুন। সাহায্যকারী বেছে নিন। সম্পন্ন করুন।',
  supportingMessage:
    'কোনো কাজ করানো দরকার? বাজেটসহ পোস্ট করুন। আয় করতে চান? পোস্ট করা কাজে আবেদন করুন। ব্যবহার সম্পূর্ণ ফ্রি।',
  navHome: 'হোম',
  navExplore: 'কাজ দেখুন',
  navHowItWorks: 'যেভাবে কাজ করে',
  navBecomeProvider: 'সলভারদের জন্য',
  navAbout: 'আমাদের সম্পর্কে',
  navCategories: 'ক্যাটাগরি',
  navMyTasks: 'আমার কার্যক্রম',
  navMessages: 'বার্তা',
  navProfile: 'প্রোফাইল',
  navAdmin: 'অ্যাডমিন',
  postTask: 'কাজ পোস্ট করুন',
  signIn: 'লগইন',
  getStarted: 'শুরু করুন',
  signOut: 'লগআউট',
  heroEyebrow: 'সহজ টাস্ক মার্কেটপ্লেস',
  heroTitle: 'কোনো কাজ করানো দরকার? পোস্ট করুন, সাহায্য পান।',
  heroLead:
    'কী কাজ দরকার এবং আপনার বাজেট কত তা পোস্ট করুন। যারা কাজটি করতে চান তারা আবেদন করবেন। সলভাররা কোনো সার্ভিস লিস্ট বা অফার করতে পারেন না — শুধু পোস্ট করা কাজে আবেদন করেন।',
  heroSearchPlaceholder: 'উন্মুক্ত কাজ খুঁজুন (যেমন স্লাইড, ল্যাব রিপোর্ট, টিউটরিং, ডেলিভারি)...',
  exploreTasks: 'উন্মুক্ত কাজ দেখুন',
  offerService: 'কাজে আবেদন করুন',
  recommendedTitle: 'উন্মুক্ত কাজ',
  recommendedSubtitle: 'মানুষ এখন যেসব কাজ করাতে চাইছেন।',
  recentTitle: 'সাম্প্রতিক',
  howItWorks: 'যেভাবে কাজ করে',
  trustSafety: 'সহজ ও সরাসরি',
  viewDetails: 'বিস্তারিত',
  budget: 'বাজেট',
  deadline: 'সময়সীমা',
  location: 'স্থান',
  applicants: 'আবেদনকারী',
  applyNow: 'আবেদন',
  noTasksTitle: 'কোনো কাজ পাওয়া যায়নি',
  noTasksDesc: 'অন্য কীওয়ার্ড বা ফিল্টার দিয়ে চেষ্টা করুন।',
  directPayNotice: 'ব্যবহার সম্পূর্ণ ফ্রি। পারিশ্রমিক দুজনে সরাসরি ঠিক করে নেন।',
  footerAbout: 'নির্ভর সম্পর্কে',
  footerExplore: 'কাজ দেখুন',
  footerBecomeProvider: 'সলভারদের জন্য',
  footerFaq: 'সাধারণ প্রশ্ন (FAQs)',
  footerHelp: 'সহায়তা কেন্দ্র',
  footerGuidelines: 'কমিউনিটি গাইডলাইন',
  footerTerms: 'ব্যবহারের শর্তাবলী',
  footerPrivacy: 'গোপনীয়তা নীতি',
  footerContact: 'যোগাযোগ',
  roleRequester: 'সিকার',
  roleSolver: 'সলভার',
  loginAsRequester: 'আমার একটি কাজ করানো দরকার',
  loginAsSolver: 'আমি কাজ করতে চাই',
  requesterDesc: 'বাজেটসহ কাজ পোস্ট করুন এবং উপযুক্ত ব্যক্তি বেছে নিন',
  solverDesc: 'পোস্ট করা কাজে আবেদন করুন — সার্ভিস অফার বা পোস্ট করা যাবে না',
  roleSwitchNote: 'শুধুমাত্র সিকার কাজ পোস্ট করবেন। সলভার কেবল পোস্ট করা কাজে আবেদন করবেন।',
  applyToSolve: 'কাজটির জন্য আবেদন করুন',
  chooseSolver: 'এই সলভার বেছে নিন',
  viewProfile: 'প্রোফাইল দেখুন',
  highestRated: 'সর্বোচ্চ রেটিং',
  mostCompleted: 'সবচেয়ে বেশি সম্পন্ন',
  newestFirst: 'নতুন আগে',
  openToApply: 'উন্মুক্ত',
  navDelivery: 'ট্র্যাকিং',
  liveDelivery: 'লাইভ ট্র্যাকিং',
  startSharing: 'লাইভ লোকেশন চালু',
  stopSharing: 'শেয়ারিং বন্ধ',
  continueWithGoogle: 'গুগল দিয়ে চালিয়ে যান',
  orDivider: 'অথবা',
  viewAsGuest: 'গেস্ট হিসেবে দেখুন',
  guestDesc: 'লগইন ছাড়াই উন্মুক্ত কাজ ঘুরে দেখুন',
  guestBanner: 'গেস্ট প্রিভিউ — পোস্ট, আবেদন বা মেসেজ করতে সাইন-ইন করুন।',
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
