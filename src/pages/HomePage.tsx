import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Camera,
  CheckCircle2,
  Compass,
  GraduationCap,
  HandHelping,
  Layers,
  MessageSquare,
  Package,
  PenTool,
  Search,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, HERO_SEARCH_SUGGESTIONS } from '../lib/constants';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import { Button } from '../components/ui';

const CATEGORY_ICONS: Record<string, typeof PenTool> = {
  PenTool,
  GraduationCap,
  Package,
  Wrench,
  Camera,
  Briefcase,
  HandHelping,
  Layers,
};

export function HomePage() {
  const { firebaseUser, openSignInModal } = useAuth();
  const { t, language, setActiveRole } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (location.hash === '#how-it-works') {
      const timer = setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const handleFindService = () => {
    setActiveRole('requester');
    navigate(firebaseUser ? '/post-task' : '/explore');
  };

  const handleOfferService = () => {
    setActiveRole('solver');
    navigate(firebaseUser ? '/explore' : '/become-a-provider');
  };

  const handleStartOffering = () => {
    setActiveRole('solver');
    if (firebaseUser) {
      navigate('/profile');
    } else {
      openSignInModal('/profile');
    }
  };

  const steps = [
    {
      num: '01',
      title: language === 'bn' ? 'খুঁজে নিন' : 'Discover',
      desc:
        language === 'bn'
          ? 'প্রয়োজনীয় সেবা ঘুরে দেখুন অথবা যা লাগবে তা সার্চ করুন।'
          : 'Explore services or search for what you need.',
      detail:
        language === 'bn'
          ? 'ক্যাটাগরি অনুযায়ী দেখুন বা সরাসরি নতুন অনুরোধ পোস্ট করুন।'
          : 'Filter by category or post a clear request with your budget and deadline.',
    },
    {
      num: '02',
      title: language === 'bn' ? 'সংযুক্ত হন' : 'Connect',
      desc:
        language === 'bn'
          ? 'উপযুক্ত ব্যক্তি খুঁজে নিন এবং কাজের শর্তাবলী নিয়ে আলোচনা করুন।'
          : 'Find a suitable person and discuss the requirements.',
      detail:
        language === 'bn'
          ? 'সরাসরি বার্তা পাঠিয়ে সময়, স্থান ও কাজের বিবরণ নিশ্চিত করুন।'
          : 'Review responses, exchange messages, and align on expectations.',
    },
    {
      num: '03',
      title: language === 'bn' ? 'সম্পন্ন করুন' : 'Get It Done',
      desc:
        language === 'bn'
          ? 'শর্তাবলী ঠিক করে কাজটি সহজে সম্পন্ন করুন।'
          : 'Agree on the terms and complete the service.',
      detail:
        language === 'bn'
          ? 'কাজের অগ্রগতি ট্র্যাক করুন এবং সরাসরি পারিশ্রমিক নির্ধারণ করুন।'
          : 'Track progress together and agree on compensation directly.',
    },
  ];

  const whyChoose = [
    {
      icon: Layers,
      title:
        language === 'bn'
          ? 'এক মার্কেটপ্লেসে একাধিক সেবা'
          : 'One marketplace for multiple service categories',
      desc:
        language === 'bn'
          ? 'দৈনন্দিন কাজ, ডিজিটাল প্রজেক্ট, টিউটরিং ও দক্ষ সেবা — সব এক জায়গায়।'
          : 'Everyday tasks, creative work, tutoring, repairs, and business help in one place.',
    },
    {
      icon: Compass,
      title: language === 'bn' ? 'নমনীয় সুযোগ' : 'Flexible opportunities',
      desc:
        language === 'bn'
          ? 'আপনার সময় ও দক্ষতা অনুযায়ী সেবা দিন অথবা যখন প্রয়োজন তখন সহায়তা নিন।'
          : 'Offer skills on your own schedule or request help whenever you need it.',
    },
    {
      icon: Users,
      title: language === 'bn' ? 'সবার জন্য উন্মুক্ত' : 'Accessible to everyone',
      desc:
        language === 'bn'
          ? 'শিক্ষার্থী, ফ্রিল্যান্সার, পেশাজীবী, পরিবার ও ব্যবসা — একটি অ্যাকাউন্টেই সব।'
          : 'Built for students, freelancers, professionals, skilled workers, families, and businesses.',
    },
    {
      icon: MessageSquare,
      title: language === 'bn' ? 'পরিষ্কার যোগাযোগ' : 'Clear communication',
      desc:
        language === 'bn'
          ? 'শুরু করার আগেই কাজের বিবরণ, সময়সীমা ও প্রত্যাশা সরাসরি আলোচনা করুন।'
          : 'Discuss scope, deadlines, and expectations directly before starting.',
    },
    {
      icon: Sparkles,
      title: language === 'bn' ? 'কমিউনিটি সংযোগ' : 'Community connections',
      desc:
        language === 'bn'
          ? 'একই প্ল্যাটফর্মে সহায়তা নেওয়া ও দেওয়া দুটোই করে অর্থবহ সংযোগ গড়ে তুলুন।'
          : 'Connect with people ready to collaborate across local and online tasks.',
    },
  ];

  const seekerPoints =
    language === 'bn'
      ? [
          'বাজেট ও সময়সীমাসহ কাজের বিবরণ পোস্ট করুন',
          'আবেদনকারীদের প্রোফাইল দেখুন ও সরাসরি কথা বলুন',
          'এক জায়গা থেকে অনুরোধের অবস্থা পর্যবেক্ষণ করুন',
        ]
      : [
          'Post requests with title, category, budget, and deadline',
          'Compare responses and message providers directly',
          'Track request progress from open to completed',
        ];

  const providerPoints =
    language === 'bn'
      ? [
          'আপনার দক্ষতা ও অভিজ্ঞতা নিয়ে প্রোফাইল তৈরি করুন',
          'উন্মুক্ত কাজের অনুরোধ খুঁজে আবেদন করুন',
          'গৃহীত ও সম্পন্ন কাজ সহজে পরিচালনা করুন',
        ]
      : [
          'Showcase your skills, expertise, and service details',
          'Browse open opportunities and submit clear applications',
          'Manage accepted work and completed services in one view',
        ];

  const quickDirectory = DEFAULT_CATEGORIES.slice(0, 6);

  return (
    <div className="bg-[#F7F9F7] dark:bg-[#0D1916] text-[#13251F] dark:text-[#EBF5F0]">
      {/* 1. HERO SECTION — 2-COLUMN STRUCTURED LAYOUT (NO PICTURES) */}
      <section className="relative overflow-hidden bg-white dark:bg-[#0D1916] border-b border-[#DCE5DF] dark:border-[#264138]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.28] dark:opacity-[0.12] [background-image:radial-gradient(#1C7657_0.75px,transparent_0.75px)] [background-size:28px_28px] [mask-image:linear-gradient(to_bottom,black_30%,transparent_100%)]"
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column: Headline, copy, search, suggestions, CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1C7657] dark:text-[#5EC29B]">
              {t.heroEyebrow}
            </p>

            <h1 className="text-4xl sm:text-5xl md:text-[3.35rem] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#123C32] dark:text-[#EBF5F0] text-balance">
              {t.heroTitle}
            </h1>

            <p className="text-base sm:text-[17px] text-[#52675F] dark:text-[#9BB5AA] max-w-xl leading-relaxed">
              {t.heroLead}
            </p>

            {/* Prominent Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-xl flex flex-col sm:flex-row gap-2 p-2 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#142621] shadow-xs focus-within:border-[#1C7657] dark:focus-within:border-[#5EC29B] focus-within:bg-white dark:focus-within:bg-[#142621] transition-colors"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#52675F] dark:text-[#9BB5AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.heroSearchPlaceholder}
                  aria-label="Search services"
                  className="w-full h-11 pl-10 pr-3 rounded-lg bg-transparent text-sm text-[#13251F] dark:text-[#EBF5F0] placeholder:text-[#52675F]/75 dark:placeholder:text-[#9BB5AA]/65 focus:outline-none"
                />
              </div>
              <Button type="submit" size="md" className="h-11 px-6">
                {language === 'bn' ? 'খুঁজুন' : 'Search'}
              </Button>
            </form>

            {/* Suggested Search Terms */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#52675F] dark:text-[#9BB5AA]">
              <span className="font-medium text-[#123C32] dark:text-[#D9EFE3]">
                {language === 'bn' ? 'জনপ্রিয়:' : 'Popular:'}
              </span>
              {HERO_SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/explore?q=${encodeURIComponent(term)}`)}
                  className="px-2.5 py-1 rounded-md border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] text-[#13251F] dark:text-[#D9EFE3] hover:border-[#1C7657] dark:hover:border-[#5EC29B] hover:text-[#1C7657] dark:hover:text-[#5EC29B] transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => navigate('/explore')}>
                <span>{t.exploreTasks}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="secondary" size="lg" onClick={handleOfferService}>
                {t.offerService}
              </Button>
            </div>
          </div>

          {/* Right column: Clean interactive marketplace quick-start panel (zero images) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#142621] p-6 sm:p-7 space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#DCE5DF] dark:border-[#264138] pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1C7657] dark:text-[#5EC29B]">
                    {language === 'bn' ? 'একটি অ্যাকাউন্ট, দুই ভূমিকা' : 'Single Account Marketplace'}
                  </p>
                  <h2 className="text-lg font-bold text-[#123C32] dark:text-[#EBF5F0] mt-0.5">
                    {language === 'bn' ? 'দ্রুত শুরু করুন' : 'Choose your starting path'}
                  </h2>
                </div>
              </div>

              {/* Direct interactive role actions */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleFindService}
                  className="w-full text-left flex items-center justify-between gap-3 p-4 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C] hover:border-[#1C7657] dark:hover:border-[#5EC29B] transition-colors cursor-pointer group"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[#123C32] dark:text-[#EBF5F0]">
                      {language === 'bn' ? 'আমার সহায়তা দরকার' : 'I need help with a task'}
                    </div>
                    <div className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
                      {language === 'bn'
                        ? 'অনুরোধ পোস্ট করুন বা সেবা খুঁজুন'
                        : 'Post a request or browse services'}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#1C7657] dark:text-[#5EC29B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={handleOfferService}
                  className="w-full text-left flex items-center justify-between gap-3 p-4 rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C] hover:border-[#1C7657] dark:hover:border-[#5EC29B] transition-colors cursor-pointer group"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-[#123C32] dark:text-[#EBF5F0]">
                      {language === 'bn' ? 'আমি সেবা দিতে চাই' : 'I have skills to offer'}
                    </div>
                    <div className="text-xs text-[#52675F] dark:text-[#9BB5AA]">
                      {language === 'bn'
                        ? 'উন্মুক্ত কাজ দেখুন ও প্রোভাইডার হন'
                        : 'Explore open work & become a provider'}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#1C7657] dark:text-[#5EC29B] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              {/* Compact directory shortcuts */}
              <div className="pt-2 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#52675F] dark:text-[#9BB5AA]">
                  {language === 'bn' ? 'দ্রুত ক্যাটাগরি' : 'Quick category links'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {quickDirectory.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat.icon] || Layers;
                    return (
                      <Link
                        key={cat.id}
                        to={`/explore?category=${cat.id}`}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#13251F] dark:text-[#D9EFE3] bg-white/80 dark:bg-[#10201C]/80 border border-[#DCE5DF]/80 dark:border-[#264138] hover:border-[#1C7657] dark:hover:border-[#5EC29B] transition-colors truncate"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#1C7657] dark:text-[#5EC29B] shrink-0" />
                        <span className="truncate">
                          {language === 'bn' ? cat.nameBn : cat.nameEn}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#DCE5DF] dark:border-[#264138] pt-3.5 text-xs text-[#52675F] dark:text-[#9BB5AA] flex flex-wrap gap-x-4 gap-y-1">
                <span>{language === 'bn' ? 'বিনামূল্যে ব্যবহার' : 'Free to register & use'}</span>
                <span>·</span>
                <span>{language === 'bn' ? 'সরাসরি আলোচনা' : 'Direct user agreements'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TWO PRIMARY USER PATHS — A. I NEED HELP / B. I OFFER SERVICES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
        <div className="max-w-2xl mb-10 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1C7657] dark:text-[#5EC29B]">
            {language === 'bn' ? 'আপনার পথ বেছে নিন' : 'Two Ways to Use Nirvor'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
            {language === 'bn'
              ? 'সহায়তা নিন অথবা দক্ষতা অফার করুন — একই অ্যাকাউন্টে'
              : 'Seek Help or Offer Skills — With One Account'}
          </h2>
          <p className="text-sm sm:text-base text-[#52675F] dark:text-[#9BB5AA]">
            {t.roleSwitchNote}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* A. I Need Help */}
          <div className="rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-xs">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1C7657] dark:text-[#5EC29B]">
                <span className="font-mono">A</span>
                <span>·</span>
                <span>{language === 'bn' ? 'সার্ভিস সিকার' : 'Service Seekers'}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#123C32] dark:text-[#EBF5F0]">
                {language === 'bn' ? 'আমার সহায়তা দরকার' : 'I Need Help'}
              </h3>
              <p className="text-sm sm:text-base text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
                {language === 'bn'
                  ? 'এমন মানুষ খুঁজুন যারা আপনার কাজ সম্পন্ন করতে সাহায্য করতে পারেন। কী দরকার তা লিখুন এবং সঠিক ব্যক্তির সাথে সংযুক্ত হন।'
                  : 'Find people who can help you get things done. Describe what you need and connect with the right person.'}
              </p>
              <ul className="space-y-2.5 pt-2">
                {seekerPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#13251F] dark:text-[#D9EFE3]">
                    <CheckCircle2 className="w-4 h-4 text-[#1C7657] dark:text-[#5EC29B] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Button size="lg" onClick={handleFindService}>
                <span>{language === 'bn' ? 'সেবা খুঁজুন' : 'Find a Service'}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* B. I Offer Services */}
          <div className="rounded-2xl bg-[#123C32] dark:bg-[#102E26] border border-[#123C32] dark:border-[#264138] text-white p-7 sm:p-9 flex flex-col justify-between gap-7 shadow-xs">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#D9EFE3]">
                <span className="font-mono">B</span>
                <span>·</span>
                <span>{language === 'bn' ? 'সার্ভিস প্রোভাইডার' : 'Service Providers'}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                {language === 'bn' ? 'আমি সেবা দিতে চাই' : 'I Offer Services'}
              </h3>
              <p className="text-sm sm:text-base text-[#D9EFE3]/90 leading-relaxed">
                {language === 'bn'
                  ? 'আপনার দক্ষতা ও সময়ের মূল্য আছে। সুযোগ খুঁজে নিন, নিজের সেবা অফার করুন এবং যাদের সহায়তা দরকার তাদের সাথে সংযুক্ত হন।'
                  : 'Your skills and time have value. Discover opportunities, offer your services, and connect with people who need your help.'}
              </p>
              <ul className="space-y-2.5 pt-2">
                {providerPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#EBF5F0]">
                    <CheckCircle2 className="w-4 h-4 text-[#5EC29B] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <button
                type="button"
                onClick={handleOfferService}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D9EFE3] hover:bg-white text-[#123C32] font-semibold text-sm px-6 py-3 min-h-[44px] transition-colors cursor-pointer"
              >
                <span>{language === 'bn' ? 'প্রোভাইডার হন' : 'Become a Provider'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SERVICE CATEGORIES — 8 STRUCTURED CARDS (NO IMAGES) */}
      <section className="border-y border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1C7657] dark:text-[#5EC29B]">
                {language === 'bn' ? 'ক্যাটাগরি' : 'Service Categories'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
                {language === 'bn' ? 'আপনার প্রয়োজনীয় সেবা খুঁজুন' : 'Explore Services by Category'}
              </h2>
              <p className="text-sm text-[#52675F] dark:text-[#9BB5AA]">
                {language === 'bn'
                  ? 'যে কোনো ক্যাটাগরি নির্বাচন করে সংশ্লিষ্ট সেবা ও অনুরোধ দেখুন।'
                  : 'Select any category to view matching requests and service listings.'}
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1C7657] dark:text-[#5EC29B] hover:underline shrink-0"
            >
              <span>{language === 'bn' ? 'সব সেবা দেখুন' : 'View all services'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DEFAULT_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.icon] || Layers;
              return (
                <Link
                  key={cat.id}
                  to={`/explore?category=${cat.id}`}
                  className="group rounded-xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#142621] p-5 hover:bg-white dark:hover:bg-[#183029] hover:border-[#1C7657] dark:hover:border-[#5EC29B] transition-colors flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between">
                    <span className="w-10 h-10 rounded-lg bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#52675F]/60 dark:text-[#9BB5AA]/60 group-hover:text-[#1C7657] dark:group-hover:text-[#5EC29B] transition-colors" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#123C32] dark:text-[#EBF5F0]">
                      {language === 'bn' ? cat.nameBn : cat.nameEn}
                    </h3>
                    <p className="text-xs text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HOW NIRVOR WORKS — 3 DETAILED STEPS */}
      <section
        id="how-it-works"
        className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-10"
      >
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1C7657] dark:text-[#5EC29B]">
            {language === 'bn' ? 'প্রক্রিয়া' : 'How Nirvor Works'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
            {language === 'bn'
              ? 'তিনটি সহজ ধাপে কাজ সম্পন্ন করুন'
              : 'Three Clear Steps to Get Things Done'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#142621] p-6 sm:p-7 space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex w-9 h-9 rounded-lg bg-[#D9EFE3] dark:bg-[#1C3B31] text-[#123C32] dark:text-[#5EC29B] font-mono text-xs font-bold items-center justify-center tabular-nums">
                  {step.num}
                </span>
                <span className="h-px flex-1 bg-[#DCE5DF] dark:bg-[#264138]" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#123C32] dark:text-[#EBF5F0] pt-1">
                {step.num} — {step.title}
              </h3>
              <p className="text-sm font-medium text-[#13251F] dark:text-[#EBF5F0] leading-relaxed">
                {step.desc}
              </p>
              <p className="text-xs text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. WHY CHOOSE NIRVOR? — ALL 5 SPECIFIC PILLARS */}
      <section className="border-t border-[#DCE5DF] dark:border-[#264138] bg-white dark:bg-[#10201C]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1C7657] dark:text-[#5EC29B]">
              {language === 'bn' ? 'কেন নির্ভর?' : 'Why Choose Nirvor?'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123C32] dark:text-[#EBF5F0] leading-tight">
              {language === 'bn'
                ? 'সবার জন্য সহজ ও স্বচ্ছ একটি সার্ভিস মার্কেটপ্লেস'
                : 'Built to Be Clear, Flexible, and Accessible'}
            </h2>
            <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
              {t.supportingMessage}
            </p>
            <div className="pt-1">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C7657] dark:text-[#5EC29B] hover:underline"
              >
                <span>{language === 'bn' ? 'নির্ভর সম্পর্কে জানুন' : 'Learn more about Nirvor'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#DCE5DF] dark:divide-[#264138] rounded-2xl border border-[#DCE5DF] dark:border-[#264138] bg-[#F7F9F7] dark:bg-[#142621] overflow-hidden">
            {whyChoose.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 sm:p-6 flex items-start gap-4"
                >
                  <span className="w-10 h-10 rounded-lg bg-white dark:bg-[#10201C] border border-[#DCE5DF] dark:border-[#264138] text-[#1C7657] dark:text-[#5EC29B] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-[#123C32] dark:text-[#EBF5F0]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. PROVIDER RECRUITMENT SECTION */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
        <div className="rounded-2xl border border-[#BBDAC9] dark:border-[#264138] bg-[#D9EFE3]/55 dark:bg-[#142621] p-7 sm:p-10 md:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1C7657] dark:text-[#5EC29B]">
              {language === 'bn' ? 'প্রোভাইডারদের জন্য' : 'For Service Providers'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#123C32] dark:text-[#EBF5F0]">
              {language === 'bn'
                ? 'আপনার দক্ষতার সুযোগ তৈরি হোক।'
                : 'Your Skills Deserve Opportunities.'}
            </h2>
            <p className="text-sm sm:text-base text-[#13251F]/80 dark:text-[#9BB5AA] leading-relaxed">
              {language === 'bn'
                ? 'আপনি শিক্ষার্থী, ফ্রিল্যান্সার, পেশাজীবী বা দক্ষ কর্মী হোন না কেন — নির্ভর আপনাকে আপনার দক্ষতা তুলে ধরার সুযোগ দেয়।'
                : "Whether you're a student, freelancer, professional, or skilled worker, Nirvor gives you a place to showcase what you can do."}
            </p>
            <p className="text-xs font-medium text-[#123C32]/80 dark:text-[#D9EFE3]/80 pt-1">
              {language === 'bn'
                ? 'শিক্ষার্থী · ফ্রিল্যান্সার · পেশাজীবী · দক্ষ কর্মী'
                : 'Students · Freelancers · Professionals · Skilled Workers'}
            </p>
          </div>
          <div className="shrink-0">
            <Button size="lg" onClick={handleStartOffering}>
              <span>{language === 'bn' ? 'সেবা দেওয়া শুরু করুন' : 'Start Offering Services'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* 7. FINAL CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 md:pb-20">
        <div className="rounded-2xl bg-[#123C32] text-white px-6 py-12 sm:px-12 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-[-0.02em] text-white text-balance">
            {language === 'bn'
              ? 'কিছু প্রয়োজন। কিছু দেওয়ার আছে।'
              : 'Something You Need. Something You Can Offer.'}
          </h2>
          <p className="text-sm sm:text-base text-[#D9EFE3] max-w-xl mx-auto">
            {language === 'bn'
              ? 'আপনি যে পক্ষ থেকেই আসুন না কেন, নির্ভর-এ আপনার জন্য জায়গা আছে।'
              : "Whatever side you're on, there's a place for you at Nirvor."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D9EFE3] hover:bg-white text-[#123C32] font-semibold text-sm px-6 py-3 min-h-[44px] transition-colors cursor-pointer"
            >
              <span>{t.exploreTasks}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleStartOffering}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D9EFE3]/45 hover:border-white text-white font-semibold text-sm px-6 py-3 min-h-[44px] transition-colors cursor-pointer"
            >
              {language === 'bn' ? 'প্রোভাইডার হিসেবে যোগ দিন' : 'Join as a Provider'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
