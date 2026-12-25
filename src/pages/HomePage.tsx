import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Package,
  PenTool,
  Presentation,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Video,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { MEDIA_ASSETS } from '../lib/constants';
import { fetchCategories, fetchTasks } from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences, type ActiveRole } from '../lib/preferences';
import type { Category, TaskItem } from '../types/domain';
import { TaskCard } from '../components/TaskCard';
import { Button, EmptyState, SkeletonCard } from '../components/ui';

export function HomePage() {
  const { profile, settings, firebaseUser, isGuest, enterGuestMode, openSignInModal } = useAuth();
  const { t, language, setActiveRole } = usePreferences();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const handleRoleSignIn = (role: ActiveRole) => {
    setActiveRole(role);
    openSignInModal(role === 'requester' ? '/post-task' : '/explore');
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [taskList, catList] = await Promise.all([fetchTasks(24), fetchCategories()]);
        if (active) {
          const openTasks = taskList.filter((item) => item.status !== 'draft');
          // Own-department tasks prioritized first
          const userDept = profile?.department;
          openTasks.sort((a, b) => {
            const aMatch = userDept && a.department === userDept ? 1 : 0;
            const bMatch = userDept && b.department === userDept ? 1 : 0;
            return bMatch - aMatch;
          });
          setTasks(openTasks);
          setCategories(catList.filter((c) => c.active));
        }
      } catch {
        // leave empty state gracefully
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [profile?.department]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/explore${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`);
  };

  const featuredCategories = categories.slice(0, 12);

  const renderCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'BookOpen':
        return <BookOpen className="w-5 h-5" />;
      case 'Presentation':
        return <Presentation className="w-5 h-5" />;
      case 'Code2':
        return <Code2 className="w-5 h-5" />;
      case 'PenTool':
        return <PenTool className="w-5 h-5" />;
      case 'FileText':
        return <FileText className="w-5 h-5" />;
      case 'Video':
        return <Video className="w-5 h-5" />;
      case 'BarChart3':
        return <BarChart3 className="w-5 h-5" />;
      case 'GraduationCap':
        return <GraduationCap className="w-5 h-5" />;
      case 'Package':
        return <Package className="w-5 h-5" />;
      case 'ShoppingBag':
        return <ShoppingBag className="w-5 h-5" />;
      default:
        return <Layers className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-16 md:space-y-24 pb-16">
      {/* Editorial Intro & Hero */}
      <section className="relative overflow-hidden border-b border-[#E2E8E5] dark:border-[#344A40] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(16,185,129,0.10),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(16,185,129,0.14),transparent_70%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 md:pt-14 md:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center lg:items-stretch">
            {/* Left / Top Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-5 md:space-y-6 text-center lg:text-left items-center lg:items-start"
            >
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#087F5B] dark:text-[#34D399]">
                Southeast University · Dhaka, Bangladesh
              </p>

              <h1 className="text-[clamp(2.25rem,5vw,3.9rem)] font-bold tracking-tight leading-[1.06] text-[#064E3B] dark:text-[#ECFDF5] text-balance max-w-xl">
                {t.heroTitle}
              </h1>

              <p className="text-[15px] md:text-lg text-[#64748B] dark:text-[#A7B9B0] leading-relaxed max-w-lg">
                {t.heroLead}
              </p>

              {/* Unified elevated search bar */}
              <form
                onSubmit={handleSearch}
                className="w-full max-w-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-2xl p-1.5 shadow-[0_8px_30px_-12px_rgba(6,78,59,0.12)] dark:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)] focus-within:border-[#087F5B] dark:focus-within:border-[#10B981] focus-within:ring-2 focus-within:ring-[#087F5B]/15 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t.heroSearchPlaceholder}
                      className="w-full bg-transparent pl-10 pr-3 py-3 text-sm text-[#1F2937] dark:text-[#ECFDF5] placeholder:text-[#64748B]/75 dark:placeholder:text-[#A7B9B0]/65 focus:outline-none"
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full sm:w-auto rounded-xl min-h-[44px]">
                    <span>{t.exploreTasks}</span>
                  </Button>
                </div>
              </form>

              {/* Quiet interactive quick-jump links */}
              <div className="w-full max-w-xl flex flex-wrap items-center justify-center lg:justify-start gap-x-2 gap-y-1.5 text-xs sm:text-[13px] text-[#64748B] dark:text-[#A7B9B0]">
                <span className="font-medium text-[#1F2937] dark:text-[#ECFDF5]">Popular:</span>
                {categories.slice(0, 4).map((cat, idx) => (
                  <span key={cat.id} className="inline-flex items-center gap-2">
                    <Link
                      to={`/explore?category=${encodeURIComponent(cat.id)}`}
                      className="hover:text-[#087F5B] dark:hover:text-[#34D399] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                    >
                      {language === 'bn' ? cat.nameBn : cat.nameEn}
                    </Link>
                    {idx < 3 && <span aria-hidden="true" className="opacity-40">·</span>}
                  </span>
                ))}
              </div>

              {/* 2-part role login (Requester & Solver) */}
              {!firebaseUser ? (
                <div className="w-full max-w-xl space-y-2.5 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleRoleSignIn('requester')}
                      className="group flex items-center gap-3 text-left rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#10B981] px-3.5 py-3 shadow-xs transition-all cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-lg bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                        <Briefcase className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] leading-tight">
                          {t.loginAsRequester}
                        </span>
                        <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] truncate mt-0.5">
                          {t.requesterDesc}
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRoleSignIn('solver')}
                      className="group flex items-center gap-3 text-left rounded-xl border border-[#E2E8E5] dark:border-[#344A40] bg-white dark:bg-[#1C2C26] hover:border-[#087F5B] dark:hover:border-[#10B981] px-3.5 py-3 shadow-xs transition-all cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-lg bg-[#D1FAE5]/70 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                        <Compass className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] leading-tight">
                          {t.loginAsSolver}
                        </span>
                        <span className="block text-xs text-[#64748B] dark:text-[#A7B9B0] truncate mt-0.5">
                          {t.solverDesc}
                        </span>
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                  {/* View as Guest full-site preview section */}
                  <div className="rounded-xl border border-dashed border-[#CBD5D0] dark:border-[#344A40] bg-[#F8FAF8]/80 dark:bg-[#16241F]/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 text-left">
                      <Eye className="w-4 h-4 text-[#087F5B] dark:text-[#34D399] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5] leading-tight">
                          {t.viewAsGuest}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
                          {t.guestDesc}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        enterGuestMode();
                        navigate('/explore');
                      }}
                      className="shrink-0"
                    >
                      <span>{isGuest ? 'Continue browsing' : 'Enter guest view'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] text-center lg:text-left">
                    {t.welcomeReward} · {t.roleSwitchNote}
                  </p>
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A7B9B0] pt-1">
                  {t.welcomeReward}
                </p>
              )}
            </motion.div>

            {/* Right / Bottom Framed Hero Photography */}
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#E2E8E5] dark:border-[#344A40] bg-[#D1FAE5]/30 dark:bg-[#1C2C26] aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:min-h-[440px] shadow-[0_20px_50px_-24px_rgba(6,78,59,0.22)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]"
            >
              <img
                src={MEDIA_ASSETS.hero}
                alt="Southeast University students collaborating on campus"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#064E3B]/80 via-[#064E3B]/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-[11px] sm:text-xs font-medium text-[#D1FAE5]/95">
                    {t.tagline}
                  </p>
                  <p className="text-base sm:text-lg font-semibold leading-snug">
                    Trusted campus collaboration at SEU
                  </p>
                </div>
                <span className="text-xs font-medium text-[#D1FAE5] tabular-nums whitespace-nowrap shrink-0">
                  {t.tokenRate}
                </span>
              </div>
            </motion.div>
          </div>

          {/* Evenly padded 2x2 mobile / 4-column desktop key rules strip */}
          <div className="mt-10 md:mt-12 rounded-2xl border border-[#E2E8E5] dark:border-[#344A40] bg-white/85 dark:bg-[#1C2C26]/85 backdrop-blur-sm grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
            {[
              { label: 'Token value', value: '1 Token = ৳1' },
              { label: 'Welcome bonus', value: `${settings.welcomeTokens} Free Tokens` },
              { label: 'Minimum budget', value: `৳${settings.minBudget}` },
              { label: 'Direct payout', value: 'Cash, bKash, Nagad' },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                className={`p-4 sm:p-5 text-center sm:text-left ${
                  idx % 2 === 1 ? 'border-l border-[#E2E8E5] dark:border-[#344A40]' : ''
                } ${idx >= 2 ? 'border-t lg:border-t-0 lg:border-l border-[#E2E8E5] dark:border-[#344A40]' : ''}`}
              >
                <div className="text-[11px] sm:text-xs text-[#64748B] dark:text-[#A7B9B0] mb-1">
                  {stat.label}
                </div>
                <div className="text-sm sm:text-base md:text-lg font-semibold text-[#1F2937] dark:text-[#ECFDF5] tabular-nums">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl md:text-2xl font-bold text-[#1F2937] dark:text-[#ECFDF5]">
            {t.navCategories}
          </h2>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#087F5B] dark:text-[#34D399] hover:underline whitespace-nowrap shrink-0"
          >
            View all
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {featuredCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/explore?category=${encodeURIComponent(cat.id)}`}
              className="group bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-4 sm:p-5 flex items-center gap-3.5 hover:border-[#087F5B]/50 dark:hover:border-[#10B981]/50 hover:-translate-y-0.5 transition-all duration-150"
            >
              <span className="w-10 h-10 rounded-xl bg-[#D1FAE5]/65 dark:bg-[#064E3B]/70 text-[#087F5B] dark:text-[#34D399] flex items-center justify-center shrink-0">
                {renderCategoryIcon(cat.icon)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-sm sm:text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399] transition-colors truncate">
                    {language === 'bn' ? cat.nameBn : cat.nameEn}
                  </h3>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] dark:text-[#A7B9B0] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399] shrink-0 hidden sm:block" />
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] truncate mt-0.5">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recommended / Live Tasks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-[#1F2937] dark:text-[#ECFDF5]">
              {t.recommendedTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A7B9B0] mt-0.5">
              {t.recommendedSubtitle}
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-medium text-[#087F5B] dark:text-[#34D399] hover:underline whitespace-nowrap shrink-0"
          >
            {t.exploreTasks}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="w-5 h-5" />}
            title="No tasks yet"
            description="Sign in to claim 5 free tokens and start."
            action={
              <Button onClick={() => navigate(firebaseUser ? '/post-task' : '/explore')}>
                {firebaseUser ? t.postTask : t.exploreTasks}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.slice(0, 6).map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                isOwnDepartment={Boolean(profile?.department && task.department === profile.department)}
              />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="border-t border-[#E2E8E5] dark:border-[#344A40] pt-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl md:text-2xl font-bold text-[#1F2937] dark:text-[#ECFDF5]">
              {t.howItWorks}
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#64748B] dark:text-[#A7B9B0]">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#087F5B] dark:text-[#34D399]" />
                <span>Verified SEU students</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#087F5B] dark:text-[#34D399]" />
                <span>Refund on open cancel</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                num: '01',
                title: 'Post a task',
                desc: 'Set budget (min ৳30) and deadline.',
              },
              {
                num: '02',
                title: 'Choose a student',
                desc: 'Pick one applicant and chat privately.',
              },
              {
                num: '03',
                title: 'Pay directly',
                desc: 'Cash, bKash, or Nagad on completion.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 space-y-1.5"
              >
                <span className="text-xs font-semibold text-[#087F5B] dark:text-[#34D399] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
