import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Camera,
  CheckCircle2,
  GraduationCap,
  HandHelping,
  Layers,
  Package,
  PenTool,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, HERO_SEARCH_SUGGESTIONS, MEDIA_ASSETS } from '../lib/constants';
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
      num: '01',
      title: language === 'bn' ? 'পোস্ট করুন বা খুঁজুন' : 'Post or Explore',
      desc:
        language === 'bn'
          ? 'কী প্রয়োজন তা লিখুন অথবা উন্মুক্ত অনুরোধগুলো ঘুরে দেখুন।'
          : 'Post what you need done or browse open service requests.',
    },
    {
      num: '02',
      title: language === 'bn' ? 'বেছে নিন ও কথা বলুন' : 'Connect & Agree',
      desc:
        language === 'bn'
          ? 'উপযুক্ত ব্যক্তি নির্বাচন করে সরাসরি মেসেজে বিস্তারিত ঠিক করুন।'
          : 'Pick the right person and discuss terms directly in private chat.',
    },
    {
      num: '03',
      title: language === 'bn' ? 'কাজ সম্পন্ন করুন' : 'Complete the Task',
      desc:
        language === 'bn'
          ? 'কাজের অগ্রগতি দেখে সম্পন্ন করুন এবং অভিজ্ঞতা শেয়ার করুন।'
          : 'Finish the work, agree on compensation directly, and leave a review.',
    },
  ];

  return (
    <div className="bg-[#F8FAF8] dark:bg-[#0F1A16] text-[#1F2937] dark:text-[#ECFDF5]">
      {/* 1. CLEAN ORIGINAL-STYLE HERO WITH CAMPUS PHOTO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#087F5B] dark:text-[#34D399]">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              <span>{t.heroEyebrow}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.08] text-[#064E3B] dark:text-[#ECFDF5] text-balance">
              {t.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-[#64748B] dark:text-[#A7B9B0] max-w-xl leading-relaxed">
              {t.heroLead}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={handlePostTask}>
                <Plus className="w-4 h-4" />
                <span>{t.postTask}</span>
              </Button>
              <Button variant="secondary" size="lg" onClick={handleExploreSolver}>
                <span>{t.exploreTasks}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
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
                  aria-label="Search services"
                  className="w-full h-10 pl-9 pr-3 bg-transparent text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/70 dark:placeholder:text-[#A7B9B0]/60 focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm" className="px-4 h-10">
                {language === 'bn' ? 'খুঁজুন' : 'Search'}
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'সম্পূর্ণ ফ্রি ব্যবহার' : 'Free to use'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'সরাসরি যোগাযোগ' : 'Direct messaging'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#087F5B] dark:text-[#34D399]" />
                <span>{language === 'bn' ? 'একটি অ্যাকাউন্টেই সব' : 'One account for both roles'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] shadow-sm">
              <img
                src={MEDIA_ASSETS.heroCampus}
                alt="People collaborating together on tasks and services"
                className="w-full aspect-[16/10] object-cover object-center"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span>{language === 'bn' ? 'জনপ্রিয়:' : 'Popular:'}</span>
              {HERO_SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/explore?q=${encodeURIComponent(term)}`)}
                  className="hover:text-[#087F5B] dark:hover:text-[#34D399] underline underline-offset-4 decoration-[#E2E8E5] dark:decoration-[#344A40] transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUICK ROLE CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={handlePostTask}
            className="group text-left rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 sm:p-7 hover:border-[#087F5B] dark:hover:border-[#34D399] transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#087F5B] dark:text-[#34D399]">
                {language === 'bn' ? 'সার্ভিস সিকার' : 'I need help'}
              </span>
              <h2 className="text-xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                {language === 'bn' ? 'একটি অনুরোধ পোস্ট করুন' : 'Post a Service Request'}
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                {language === 'bn'
                  ? 'আপনার কাজ, বাজেট ও সময়সীমা লিখে উপযুক্ত ব্যক্তি খুঁজুন।'
                  : 'Share your task details, budget, and deadline to get responses.'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleExploreSolver}
            className="group text-left rounded-2xl border border-[#064E3B] dark:border-[#344A40] bg-[#064E3B] text-white p-6 sm:p-7 hover:bg-[#085F47] transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D1FAE5]">
                {language === 'bn' ? 'সার্ভিস প্রোভাইডার' : 'I offer services'}
              </span>
              <h2 className="text-xl font-bold text-white">
                {language === 'bn' ? 'উন্মুক্ত কাজ দেখুন' : 'Browse Open Requests'}
              </h2>
              <p className="text-sm text-[#D1FAE5]/90">
                {language === 'bn'
                  ? 'আপনার দক্ষতা অনুযায়ী কাজ খুঁজে আবেদন করুন।'
                  : 'Find opportunities that match your skills and apply right away.'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-white/15 text-[#D1FAE5] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {/* 3. SIMPLE CATEGORY GRID */}
      <section className="border-y border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#13231D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
                {language === 'bn' ? 'সেবার ক্যাটাগরি' : 'Browse by Category'}
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
                {language === 'bn'
                  ? 'দৈনন্দিন কাজ থেকে শুরু করে ডিজিটাল ও পেশাদার সেবা।'
                  : 'Everyday help, tutoring, deliveries, creative work, and more.'}
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#087F5B] dark:text-[#34D399] hover:underline shrink-0"
            >
              <span>{language === 'bn' ? 'সব দেখুন' : 'Explore all'}</span>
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
                  className="group rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-[#F8FAF8] dark:bg-[#1C2C26] p-5 hover:border-[#087F5B] dark:hover:border-[#34D399] hover:bg-white dark:hover:bg-[#22352E] transition-colors flex items-start gap-3.5"
                >
                  <span className="w-10 h-10 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#087F5B] dark:text-[#34D399] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399] truncate">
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
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section
        id="how-it-works"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-16 space-y-8"
      >
        <div className="max-w-xl space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
            {language === 'bn' ? 'যেভাবে কাজ করে' : 'How Nirvor Works'}
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            {t.directPayNotice}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] p-6 space-y-2.5"
            >
              <span className="inline-flex w-9 h-9 rounded-lg bg-[#D1FAE5] dark:bg-[#064E3B] text-[#064E3B] dark:text-[#34D399] font-mono text-xs font-bold items-center justify-center tabular-nums">
                {step.num}
              </span>
              <h3 className="text-base font-bold text-[#1F2937] dark:text-[#ECFDF5] pt-1">
                {step.title}
              </h3>
              <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. BOTTOM CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-2xl bg-[#064E3B] text-white px-6 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em]">
              {language === 'bn'
                ? 'কাজ সম্পন্ন করতে প্রস্তুত?'
                : 'Ready to get things done?'}
            </h2>
            <p className="text-sm sm:text-base text-[#D1FAE5]">
              {t.supportingMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExploreSolver}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#10B981] hover:bg-[#34D399] text-[#06281E] font-semibold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
            >
              <span>{t.exploreTasks}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handlePostTask}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1FAE5]/45 hover:border-white text-white font-semibold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
            >
              {t.postTask}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
