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
    <div className="text-[#2F3E32] dark:text-white">
      {/* 1. Clear, Plain-Language Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-sm font-medium text-[#5E7361] dark:text-[#D4C4A8]">
              {t.heroEyebrow}
            </p>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#2F3E32] dark:text-white text-balance">
              {t.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-[#5E6B5F] dark:text-[#C0BDA8] max-w-xl leading-relaxed">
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
                    className="text-sm font-medium text-[#5E7361] dark:text-[#D4C4A8] hover:underline px-2 py-2 cursor-pointer"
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
              className="max-w-lg flex gap-2 p-1.5 rounded-2xl border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] shadow-[0_8px_26px_rgba(47,62,50,0.06)] focus-within:border-[#778D7A] dark:focus-within:border-[#D4C4A8] transition-all"
            >
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#5E6B5F] dark:text-[#C0BDA8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.heroSearchPlaceholder}
                  aria-label="Search open tasks"
                  className="w-full h-10 pl-9 pr-3 bg-transparent text-sm text-[#2F3E32] dark:text-white placeholder:text-[#5E6B5F]/70 dark:placeholder:text-[#C0BDA8]/60 focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" className="px-4 h-10">
                {language === 'bn' ? 'খুঁজুন' : 'Search'}
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5E7361] dark:text-[#D4C4A8]" />
                <span>{language === 'bn' ? 'সম্পূর্ণ ফ্রি' : 'Free to use'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5E7361] dark:text-[#D4C4A8]" />
                <span>{language === 'bn' ? 'সরাসরি চ্যাট ও ভয়েস মেসেজ' : 'Direct chat & voice notes'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5E7361] dark:text-[#D4C4A8]" />
                <span>{language === 'bn' ? 'শুধু সিকার কাজ পোস্ট করবেন' : 'Only Seekers post tasks'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[24px] overflow-hidden border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] shadow-[0_24px_60px_rgba(47,62,50,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.38)]">
              <img
                src={MEDIA_ASSETS.heroCampus}
                alt="People working together to complete posted tasks"
                referrerPolicy="no-referrer"
                className="w-full aspect-[16/10] object-cover object-center"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              <span>{language === 'bn' ? 'জনপ্রিয়:' : 'Try:'}</span>
              {HERO_SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/explore?q=${encodeURIComponent(term)}`)}
                  className="hover:text-[#5E7361] dark:hover:text-[#D4C4A8] underline underline-offset-4 decoration-[#D4C4A8] dark:decoration-[#5E7361] transition-colors cursor-pointer"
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
            className="group text-left rounded-[24px] border border-[#D4C4A8] dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] p-6 sm:p-8 shadow-[0_12px_32px_rgba(47,62,50,0.06)] hover:shadow-[0_18px_42px_rgba(47,62,50,0.12)] hover:border-[#778D7A] dark:hover:border-[#D4C4A8] transition-all cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5E7361] dark:text-[#D4C4A8]">
                {language === 'bn' ? 'সিকার · কাজ পোস্টকারী' : 'Seeker · Post a task'}
              </span>
              <h2 className="text-xl font-bold text-[#2F3E32] dark:text-white">
                {language === 'bn' ? 'আমার একটি কাজ করানো দরকার' : 'I need a task done'}
              </h2>
              <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
                {language === 'bn'
                  ? 'বাজেট ও সময়সীমাসহ আপনার কাজ পোস্ট করুন এবং আবেদনকারীদের থেকে সেরা মানুষ বেছে নিন।'
                  : 'Post your task with a budget and deadline, then pick the best applicant.'}
              </p>
            </div>
            <span className="w-11 h-11 rounded-full bg-[#E6E2CE] dark:bg-[#323D34] text-[#5E7361] dark:text-[#D4C4A8] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleExploreSolver}
            className="group text-left rounded-[24px] border border-[#566A59] dark:border-[#4A564A] bg-gradient-to-br from-[#6D8370] via-[#5A6E5D] to-[#475849] text-[#F4F1DE] dark:text-white p-6 sm:p-8 shadow-[0_18px_44px_rgba(47,62,50,0.2)] hover:from-[#647A67] hover:to-[#3E4E40] transition-all cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#E8DFC8] dark:text-white/90">
                {language === 'bn' ? 'সলভার · কাজে আবেদনকারী' : 'Solver · Apply to tasks'}
              </span>
              <h2 className="text-xl font-bold text-[#F4F1DE] dark:text-white">
                {language === 'bn' ? 'আমি কাজ করতে চাই' : 'I want to complete tasks'}
              </h2>
              <p className="text-sm text-[#F4F1DE]/90 dark:text-white/90">
                {language === 'bn'
                  ? 'অন্যদের পোস্ট করা উন্মুক্ত কাজ দেখুন ও আবেদন করুন। সলভার কোনো সার্ভিস লিস্ট বা অফার করতে পারেন না।'
                  : 'Browse posted tasks and apply to do them. Solvers cannot post or offer services.'}
              </p>
            </div>
            <span className="w-11 h-11 rounded-full bg-[#F4F1DE]/16 text-[#F4F1DE] dark:text-white border border-[#D4C4A8]/40 flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* 3. How It Works (3 Clear Steps) */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#D4C4A8]/75 dark:border-[#4A564A] bg-[#ECE6D1]/55 dark:bg-[#232B24]/85"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 space-y-8">
          <div className="max-w-xl space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2F3E32] dark:text-white">
              {language === 'bn' ? 'যেভাবে কাজ করে' : 'How Nirvor works'}
            </h2>
            <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
              {t.directPayNotice}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {steps.map((step) => (
              <div
                key={step.num}
                className="pt-5 border-t border-[#D4C4A8] dark:border-[#4A564A] space-y-2"
              >
                <span className="text-sm font-semibold text-[#5E7361] dark:text-[#D4C4A8] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-bold text-[#2F3E32] dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] leading-relaxed">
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
            <h2 className="text-2xl sm:text-3xl font-bold text-[#2F3E32] dark:text-white">
              {language === 'bn' ? 'কাজের ধরন' : 'Types of tasks'}
            </h2>
            <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] mt-1">
              {language === 'bn'
                ? 'স্লাইড, অ্যাসাইনমেন্ট, টিউটরিং, ডেলিভারি, টেক হেল্প, ইভেন্ট, বাজার ও ব্যবসায়িক সহায়তা।'
                : 'Slides, assignments, tutoring, parcel delivery, tech help, events, errands, and business support.'}
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#5E7361] dark:text-[#D4C4A8] hover:underline shrink-0"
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
                className="group rounded-2xl border border-[#D4C4A8]/85 dark:border-[#4A564A] bg-[#FCFBF4] dark:bg-[#273028] p-5 shadow-[0_6px_18px_rgba(47,62,50,0.04)] hover:shadow-[0_12px_28px_rgba(47,62,50,0.10)] hover:border-[#778D7A] dark:hover:border-[#D4C4A8]/70 transition-all flex items-start gap-3.5"
              >
                <span className="w-10 h-10 rounded-xl bg-[#E6E2CE] dark:bg-[#323D34] text-[#5E7361] dark:text-[#D4C4A8] inline-flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <h3 className="text-sm font-semibold leading-snug text-[#2F3E32] dark:text-white group-hover:text-[#5E7361] dark:group-hover:text-[#D4C4A8]">
                    {language === 'bn' ? cat.nameBn : cat.nameEn}
                  </h3>
                  <p className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8] leading-relaxed">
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
        <div className="rounded-[28px] bg-gradient-to-br from-[#687E6B] via-[#556958] to-[#445446] dark:from-[#3D4B3F] dark:via-[#313D33] dark:to-[#273028] border border-[#778D7A]/40 text-[#F4F1DE] dark:text-white px-6 py-10 sm:px-12 sm:py-14 shadow-[0_24px_64px_rgba(47,62,50,0.22)] dark:shadow-[0_28px_72px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-[#F4F1DE] dark:text-white">
              {language === 'bn' ? 'শুরু করতে প্রস্তুত?' : 'Ready to get started?'}
            </h2>
            <p className="text-sm sm:text-base text-[#F4F1DE]/90 dark:text-white/90">
              {t.supportingMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExploreSolver}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4C4A8] to-[#F4F1DE] hover:from-[#DFD1B8] hover:to-[#FAF7EB] text-[#253228] font-bold text-sm px-6 py-3 min-h-[44px] shadow-md transition-all cursor-pointer"
            >
              <span>{t.exploreTasks}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {!isSolverMode && (
              <button
                type="button"
                onClick={handlePostTask}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#F4F1DE]/45 dark:border-white/50 hover:border-white hover:bg-white/10 text-[#F4F1DE] dark:text-white font-semibold text-sm px-6 py-3 min-h-[44px] transition-colors cursor-pointer"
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
