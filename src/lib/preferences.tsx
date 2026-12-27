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
  tagline: 'Find Help. Offer Skills. Get Things Done.',
  supportingMessage: 'Whatever you need or whatever you can offer, find your opportunity on Nirvor.',
  navHome: 'Home',
  navExplore: 'Explore Services',
  navHowItWorks: 'How It Works',
  navBecomeProvider: 'Become a Provider',
  navAbout: 'About Us',
  navCategories: 'Categories',
  navMyTasks: 'My Activity',
  navMessages: 'Messages',
  navProfile: 'Profile',
  navAdmin: 'Admin',
  postTask: 'Post a Request',
  signIn: 'Log In',
  getStarted: 'Get Started',
  signOut: 'Log out',
  heroEyebrow: 'YOUR EVERYDAY SERVICE MARKETPLACE',
  heroTitle: 'Find Help. Offer Skills. Get Things Done.',
  heroLead:
    'Need a service or have a skill to offer? Nirvor connects people who need help with people who can provide it. From everyday tasks to professional services, find opportunities in one place.',
  heroSearchPlaceholder: 'Search services or requests...',
  exploreTasks: 'Explore Services',
  offerService: 'Offer a Service',
  recommendedTitle: 'Open requests',
  recommendedSubtitle: 'Browse what people need help with right now.',
  recentTitle: 'Recent',
  howItWorks: 'How It Works',
  trustSafety: 'Clear & accessible',
  viewDetails: 'View details',
  budget: 'Budget',
  deadline: 'Deadline',
  location: 'Location',
  applicants: 'responses',
  applyNow: 'Apply',
  noTasksTitle: 'No services found',
  noTasksDesc: 'Try a different keyword or filter to explore more opportunities.',
  directPayNotice: 'Nirvor is free to use. Users agree on service compensation directly with each other.',
  footerAbout: 'About Nirvor',
  footerExplore: 'Explore Services',
  footerBecomeProvider: 'Become a Provider',
  footerFaq: 'FAQs',
  footerHelp: 'Help Center',
  footerGuidelines: 'Community Guidelines',
  footerTerms: 'Terms of Service',
  footerPrivacy: 'Privacy Policy',
  footerContact: 'Contact',
  roleRequester: 'Service Seeker',
  roleSolver: 'Service Provider',
  loginAsRequester: 'I need help',
  loginAsSolver: 'I offer services',
  requesterDesc: 'Post a request & connect with skilled people',
  solverDesc: 'Discover opportunities & offer your skills',
  roleSwitchNote: 'One account works for both seeking and offering services.',
  applyToSolve: 'Apply for this request',
  chooseSolver: 'Select provider',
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
  viewAsGuest: 'Explore as Guest',
  guestDesc: 'Browse services and opportunities without signing in',
  guestBanner: 'Guest preview — browse freely. Sign in to post requests, apply, or message.',
  exitGuest: 'Exit guest',
};

const BN: Dictionary = {
  brand: 'নির্ভর',
  tagline: 'সহায়তা খুঁজুন। দক্ষতা দিন। কাজ সম্পন্ন করুন।',
  supportingMessage: 'আপনার যা প্রয়োজন বা আপনি যা দিতে পারেন, নির্ভর-এ আপনার সুযোগ খুঁজে নিন।',
  navHome: 'হোম',
  navExplore: 'সেবা দেখুন',
  navHowItWorks: 'যেভাবে কাজ করে',
  navBecomeProvider: 'প্রোভাইডার হন',
  navAbout: 'আমাদের সম্পর্কে',
  navCategories: 'ক্যাটাগরি',
  navMyTasks: 'আমার কার্যক্রম',
  navMessages: 'বার্তা',
  navProfile: 'প্রোফাইল',
  navAdmin: 'অ্যাডমিন',
  postTask: 'অনুরোধ পোস্ট করুন',
  signIn: 'লগইন',
  getStarted: 'শুরু করুন',
  signOut: 'লগআউট',
  heroEyebrow: 'আপনার দৈনন্দিন সার্ভিস মার্কেটপ্লেস',
  heroTitle: 'সহায়তা খুঁজুন। দক্ষতা দিন। কাজ সম্পন্ন করুন।',
  heroLead:
    'কোনো সেবা দরকার নাকি আপনার কোনো দক্ষতা আছে? নির্ভর সাহায্যপ্রার্থী ও সেবাদানকারীদের এক জায়গায় সংযুক্ত করে। দৈনন্দিন কাজ থেকে পেশাদার সেবা — সব সুযোগ এক প্ল্যাটফর্মে।',
  heroSearchPlaceholder: 'সেবা বা কাজের ধরন খুঁজুন...',
  exploreTasks: 'সেবা দেখুন',
  offerService: 'সেবা দিন',
  recommendedTitle: 'উন্মুক্ত অনুরোধ',
  recommendedSubtitle: 'মানুষ এখন যেসব কাজের জন্য সহায়তা চাইছেন।',
  recentTitle: 'সাম্প্রতিক',
  howItWorks: 'যেভাবে কাজ করে',
  trustSafety: 'সহজ ও স্বচ্ছ',
  viewDetails: 'বিস্তারিত',
  budget: 'বাজেট',
  deadline: 'সময়সীমা',
  location: 'স্থান',
  applicants: 'আবেদনকারী',
  applyNow: 'আবেদন',
  noTasksTitle: 'কোনো সেবা পাওয়া যায়নি',
  noTasksDesc: 'অন্য কীওয়ার্ড বা ফিল্টার দিয়ে চেষ্টা করুন।',
  directPayNotice: 'নির্ভর ব্যবহার সম্পূর্ণ ফ্রি। কাজের পারিশ্রমিক ব্যবহারকারীরা নিজেরাই সরাসরি নির্ধারণ করেন।',
  footerAbout: 'নির্ভর সম্পর্কে',
  footerExplore: 'সেবা দেখুন',
  footerBecomeProvider: 'প্রোভাইডার হন',
  footerFaq: 'সাধারণ প্রশ্ন (FAQs)',
  footerHelp: 'সহায়তা কেন্দ্র',
  footerGuidelines: 'কমিউনিটি গাইডলাইন',
  footerTerms: 'ব্যবহারের শর্তাবলী',
  footerPrivacy: 'গোপনীয়তা নীতি',
  footerContact: 'যোগাযোগ',
  roleRequester: 'সার্ভিস সিকার',
  roleSolver: 'সার্ভিস প্রোভাইডার',
  loginAsRequester: 'আমার সহায়তা দরকার',
  loginAsSolver: 'আমি সেবা দিতে চাই',
  requesterDesc: 'অনুরোধ পোস্ট করুন ও উপযুক্ত মানুষ খুঁজুন',
  solverDesc: 'সুযোগ খুঁজুন ও আপনার দক্ষতা তুলে ধরুন',
  roleSwitchNote: 'একই অ্যাকাউন্ট দিয়ে সেবা নেওয়া ও দেওয়া দুটোই করা যাবে।',
  applyToSolve: 'কাজের জন্য আবেদন করুন',
  chooseSolver: 'প্রোভাইডার বেছে নিন',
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
  guestDesc: 'লগইন ছাড়াই সেবা ও সুযোগ ঘুরে দেখুন',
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
