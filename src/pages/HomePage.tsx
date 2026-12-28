import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  FileText,
  GraduationCap,
  Laptop,
  Layers,
  Package,
  Plus,
  Presentation,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, HERO_SEARCH_SUGGESTIONS, MEDIA_ASSETS } from '../lib/constants';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import { Button } from '../components/ui';

const CATEGORY_ICONS: Record<string, typeof Presentation> = {
  Presentation,
  FileText,
  GraduationCap,
  Package,
  Laptop,
  CalendarDays,
  ShoppingBag,
  Briefcase,
  Layers,
};

export function HomePage() {
  const { firebaseUser, openSignInModal } = useAuth();
  const { t, language, activeRole, setActiveRole } = usePreferences();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  const isSolverMode = Boolean(firebaseUser && activeRole === 'solver');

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

  const handlePostTask = () => {
    setActiveRole('requester');
    if (firebaseUser) {
      navigate('/post-task');
    } else {
      openSignInModal('/post-task');
    }
  };

  const handleExploreSolver = () => {
    setActiveRole('solver');
    navigate('/explore');
  };

  const steps = [
    {
      num: '01.',
      title: language === 'bn' ? 'সিকার কাজ পোস্ট করেন' : 'Seeker posts a task',
      desc:
        language === 'bn'
          ? 'কী কাজ দরকার, বাজেট কত এবং কবে লাগবে তা সহজভাবে লিখুন।'
          : 'Describe what needs to be done, set your budget, and choose a deadline.',
    },
    {
      num: '02.',
      title: language === 'bn' ? 'সলভাররা আবেদন করেন' : 'Solvers apply to help',
      desc:
        language === 'bn'
          ? 'আগ্রহীরা উন্মুক্ত কাজ দেখে আবেদন করেন। সলভাররা কোনো সার্ভিস লিস্ট বা অফার করতে পারেন না।'
          : 'People who can do the job apply directly. Solvers never post or offer service listings.',
    },
    {
      num: '03.',
      title: language === 'bn' ? 'বেছে নিন, চ্যাট করুন, শেষ করুন' : 'Pick, chat, and finish',
      desc:
        language === 'bn'
          ? 'পছন্দের সলভার বেছে নিন, প্রাইভেট চ্যাটে কথা বলুন এবং কাজ শেষে সরাসরি পেমেন্ট করুন।'
          : 'Choose the best applicant, coordinate in private chat, and pay directly when finished.',
    },
  ];

  return (
    <div className="bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#064E3B] dark:text-[#ECFDF5]">
      {/* 1. Clear, Plain-Language Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-medium text-[#087F5B] dark:text-[#34D399]">
              {t.heroEyebrow}
            </p>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#064E3B] dark:text-[#ECFDF5] text-balance">
              {t.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-[#64748B] dark:text-[#A7B9B0] max-w-xl leading-relaxed">
              {t.heroLead}
            </p>

            {/* Primary CTA — tailored to active mode */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isSolverMode ? (
                <>
                  <Button size="lg" onClick={handleExploreSolver}>
                    <span>{t.exploreTasks}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <button
                    type="button"
                    onClick={handlePostTask}
                    className="text-sm font-medium text-[#087F5B] dark:text-[#34D399] hover:underline px-2 py-2 cursor-pointer"
                  >
                    {language === 'bn'
                      ? 'কাজ পোস্ট করতে সিকার মোডে যান'
                      : 'Switch to Seeker to post a task'}
                  </button>
                </>
              ) : (
                <>
                  <Button size="lg" onClick={handlePostTask}>
                    <Plus className="w-4 h-4" />
                    <span>{t.postTask}</span>
                  </Button>
                  <Button variant="secondary" size="lg" onClick={handleExploreSolver}>
                    <span>{t.exploreTasks}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>

            {/* Search bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-lg flex gap-2 p-1.5 rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] focus-within:border-[#087F5B] dark:focus-within:border-[#34D399] transition-colors"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.heroSearchPlaceholder}
                  aria-label="Search open tasks"
                  className="w-full h-10 pl-9 pr-3 bg-transparent text-sm text-[#064E3B] dark:text-[#ECFDF5] placeholder:text-[#64748B]/70 dark:placeholder:text-[#A7B9B0]/60 focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" className="px-4 h-10">
                {language === 'bn' ? 'খুঁজুন' : 'Search'}
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'সম্পূর্ণ ফ্রি' : 'Free to use'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'সরাসরি চ্যাট ও ভয়েস মেসেজ' : 'Direct chat & voice notes'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'শুধু সিকার কাজ পোস্ট করবেন' : 'Only Seekers post tasks'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] shadow-sm">
              <img
                src={MEDIA_ASSETS.heroCampus}
                alt="People working together to complete posted tasks"
                referrerPolicy="no-referrer"
                className="w-full aspect-[16/10] object-cover object-center"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span>{language === 'bn' ? 'জনপ্রিয়:' : 'Try:'}</span>
              {HERO_SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/explore?q=${encodeURIComponent(term)}`)}
                  className="hover:text-[#087F5B] dark:hover:text-[#34D399] underline underline-offset-4 decoration-[#E2E8E5] dark:decoration-[#087F5B] transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Two Clear Roles (No Confusion) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <button
            type="button"
            onClick={handlePostTask}
            className="group text-left rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 sm:p-7 hover:border-[#087F5B] dark:hover:border-[#34D399] transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#087F5B] dark:text-[#34D399]">
                {language === 'bn' ? 'সিকার · কাজ পোস্টকারী' : 'Seeker · Post a task'}
              </span>
              <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                {language === 'bn' ? 'আমার একটি কাজ করানো দরকার' : 'I need a task done'}
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                {language === 'bn'
                  ? 'বাজেট ও সময়সীমাসহ আপনার কাজ পোস্ট করুন এবং আবেদনকারীদের থেকে সেরা মানুষ বেছে নিন।'
                  : 'Post your task with a budget and deadline, then pick the best applicant.'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleExploreSolver}
            className="group text-left rounded-2xl border border-[#064E3B] dark:border-[#344A40] bg-[#064E3B] text-white p-6 sm:p-7 hover:bg-[#087F5B] transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#FFFFFF]">
                {language === 'bn' ? 'সলভার · কাজে আবেদনকারী' : 'Solver · Apply to tasks'}
              </span>
              <h2 className="text-xl font-bold text-white">
                {language === 'bn' ? 'আমি কাজ করতে চাই' : 'I want to complete tasks'}
              </h2>
              <p className="text-sm text-[#FFFFFF]/90">
                {language === 'bn'
                  ? 'অন্যদের পোস্ট করা উন্মুক্ত কাজ দেখুন ও আবেদন করুন। সলভার কোনো সার্ভিস লিস্ট বা অফার করতে পারেন না।'
                  : 'Browse posted tasks and apply to do them. Solvers cannot post or offer services.'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-white/15 text-[#FFFFFF] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* 3. How It Works (3 Clear Steps) */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#13231D]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 space-y-8">
          <div className="max-w-xl space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              {language === 'bn' ? 'যেভাবে কাজ করে' : 'How Nirvor works'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
              {t.directPayNotice}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {steps.map((step) => (
              <div
                key={step.num}
                className="pt-5 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-2"
              >
                <span className="text-sm font-semibold text-[#087F5B] dark:text-[#34D399] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Simple Category Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
              {language === 'bn' ? 'কাজের ধরন' : 'Types of tasks'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
              {language === 'bn'
                ? 'স্লাইড, অ্যাসাইনমেন্ট, টিউটরিং, ডেলিভারি, টেক হেল্প, ইভেন্ট, বাজার ও ব্যবসায়িক সহায়তা।'
                : 'Slides, assignments, tutoring, parcel delivery, tech help, events, errands, and business support.'}
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline shrink-0"
          >
            <span>{language === 'bn' ? 'সব কাজ দেখুন' : 'View all open tasks'}</span>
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
                className="group rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-5 hover:border-[#087F5B] dark:hover:border-[#34D399] transition-colors flex items-start gap-3.5"
              >
                <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] inline-flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <h3 className="text-sm font-semibold leading-snug text-[#064E3B] dark:text-[#ECFDF5] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399]">
                    {language === 'bn' ? cat.nameBn : cat.nameEn}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-2xl bg-[#064E3B] text-white px-6 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em]">
              {language === 'bn' ? 'শুরু করতে প্রস্তুত?' : 'Ready to get started?'}
            </h2>
            <p className="text-sm sm:text-base text-[#FFFFFF]">
              {t.supportingMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExploreSolver}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#34D399] hover:bg-[#E2E8E5] text-[#0F1A16] font-semibold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
            >
              <span>{t.exploreTasks}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {!isSolverMode && (
              <button
                type="button"
                onClick={handlePostTask}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1FAE5]/45 hover:border-white text-white font-semibold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
              >
                {t.postTask}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
