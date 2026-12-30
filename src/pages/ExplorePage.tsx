import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Award, Eye, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_CATEGORIES, SERVICE_LOCATIONS } from '../lib/constants';
import { DEMO_TASKS } from '../lib/demo-tasks';
import {
  fetchCategories,
  fetchSavedTaskIds,
  fetchTasks,
  fetchTopSolvers,
  submitCategorySuggestion,
  toggleSavedTask,
} from '../lib/firestore-api';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { Category, TaskItem, UserProfile } from '../types/domain';
import { TaskCard } from '../components/TaskCard';
import {
  Avatar,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  RatingInline,
  Select,
  SkeletonCard,
  Textarea,
  Toast,
  VerifiedLabel,
} from '../components/ui';

export function ExplorePage() {
  const { profile, firebaseUser, authReady } = useAuth();
  const { t, language, activeRole } = usePreferences();
  const isGuestView = authReady && !firebaseUser;
  const isSolverMode = Boolean(firebaseUser && activeRole === 'solver');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProviders, setFeaturedProviders] = useState<UserProfile[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'budget_high' | 'budget_low'>('newest');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [sugName, setSugName] = useState('');
  const [sugReason, setSugReason] = useState('');
  const [sugSaving, setSugSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  useEffect(() => {
    setKeyword(searchParams.get('q') || '');
    setCategoryFilter(searchParams.get('category') || 'all');
  }, [searchParams]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const load = async () => {
      if (!firebaseUser?.uid) {
        // Signed-out guests only see static demo tasks — never real tasks or user profiles
        if (active) {
          setTasks(DEMO_TASKS);
          setCategories(DEFAULT_CATEGORIES.map((c) => ({ ...c, createdAt: '' })));
          setFeaturedProviders([]);
          setSavedIds(new Set());
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const [taskList, catList, providers, ids] = await Promise.all([
          fetchTasks(120),
          fetchCategories(),
          fetchTopSolvers(6),
          fetchSavedTaskIds(firebaseUser.uid),
        ]);
        if (active) {
          setTasks(taskList.filter((item) => item.status !== 'draft'));
          const mergedCats = catList.filter((c) => c.active);
          setCategories(
            mergedCats.length > 0
              ? mergedCats
              : DEFAULT_CATEGORIES.map((c) => ({ ...c, createdAt: '' })),
          );
          setFeaturedProviders(providers);
          setSavedIds(new Set(ids));
        }
      } catch {
        if (active) setToast({ message: 'Failed to load services.', type: 'error' });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser?.uid]);

  const filteredTasks = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const minB = minBudget ? Number(minBudget) : null;
    const maxB = maxBudget ? Number(maxBudget) : null;

    const list = tasks.filter((item) => {
      if (openOnly && item.status !== 'open' && item.status !== 'in_review') return false;
      if (showSavedOnly && !savedIds.has(item.id)) return false;
      if (categoryFilter !== 'all') {
        const matchesId = item.categoryId === categoryFilter;
        const activeCat = categories.find((c) => c.id === categoryFilter);
        const matchesName =
          activeCat &&
          item.categoryName.toLowerCase().includes(activeCat.nameEn.split('&')[0].trim().toLowerCase());
        if (!matchesId && !matchesName) return false;
      }
      if (locationFilter !== 'all' && !item.location.toLowerCase().includes(locationFilter.toLowerCase())) {
        return false;
      }
      if (minB !== null && item.budget < minB) return false;
      if (maxB !== null && item.budget > maxB) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.categoryName} ${item.location} ${item.customerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'budget_high') return b.budget - a.budget;
      if (sortBy === 'budget_low') return a.budget - b.budget;
      const ta = (a.createdAt as { seconds?: number } | null)?.seconds ?? 0;
      const tb = (b.createdAt as { seconds?: number } | null)?.seconds ?? 0;
      return tb - ta;
    });
  }, [tasks, categories, keyword, categoryFilter, locationFilter, minBudget, maxBudget, sortBy, showSavedOnly, openOnly, savedIds]);

  const handleCategoryClick = (catId: string) => {
    setCategoryFilter(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next, { replace: true });
  };

  const handleToggleSave = async (taskId: string) => {
    if (!firebaseUser) {
      setToast({ message: 'Sign in to save requests.', type: 'error' });
      return;
    }
    const isCurrently = savedIds.has(taskId);
    try {
      const nextState = await toggleSavedTask(firebaseUser.uid, taskId, isCurrently);
      setSavedIds((prev) => {
        const copy = new Set(prev);
        if (nextState) copy.add(taskId);
        else copy.delete(taskId);
        return copy;
      });
    } catch {
      setToast({ message: 'Could not update saved state.', type: 'error' });
    }
  };

  const handleSuggest = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !sugName.trim()) return;
    setSugSaving(true);
    try {
      await submitCategorySuggestion({
        name: sugName.trim(),
        reason: sugReason.trim(),
        suggestedBy: firebaseUser.uid,
        suggestedByName: profile.displayName,
      });
      setSuggestOpen(false);
      setSugName('');
      setSugReason('');
      setToast({ message: 'Category suggestion submitted for review.', type: 'success' });
    } catch {
      setToast({ message: 'Failed to submit category suggestion.', type: 'error' });
    } finally {
      setSugSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#2F3E32] dark:text-white">
            {isGuestView ? 'Demo Tasks Preview' : t.exploreTasks}
          </h1>
          <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] mt-1">
            {isGuestView
              ? 'These are sample tasks only. Sign in to view real posted tasks and apply.'
              : isSolverMode
                ? 'Find tasks people posted and apply to finish them. Solvers do not post or offer services.'
                : 'Browse open tasks posted by Seekers, or post your own task.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {firebaseUser && (
            <Button variant="secondary" size="sm" onClick={() => setSuggestOpen(true)}>
              Suggest Category
            </Button>
          )}
          {!isSolverMode && (
            <Button size="sm" onClick={() => navigate(firebaseUser ? '/post-task' : '/signup')}>
              <Plus className="w-4 h-4" />
              <span>{firebaseUser ? t.postTask : 'Create free account'}</span>
            </Button>
          )}
        </div>
      </div>

      {isGuestView && (
        <div className="rounded-xl border border-[#5E7361]/30 dark:border-[#D4C4A8]/30 bg-[#E6E2CE]/35 dark:bg-[#273028]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <div className="flex items-start sm:items-center gap-2.5 text-[#2F3E32] dark:text-white">
            <Eye className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#5E7361] dark:text-[#D4C4A8]" />
            <span>
              {language === 'bn'
                ? 'এগুলো শুধুই ডেমো কাজ। আসল কাজ দেখতে, আবেদন করতে বা পোস্ট করতে সাইন-ইন করুন।'
                : 'Demo mode — real posted tasks are hidden until you log in.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
              {t.signIn}
            </Button>
            <Button size="sm" onClick={() => navigate('/signup')}>
              {language === 'bn' ? 'অ্যাকাউন্ট খুলুন' : 'Sign up free'}
            </Button>
          </div>
        </div>
      )}

      {/* Category buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCategoryClick('all')}
          className={`px-3.5 py-1.5 text-sm font-medium rounded-xl transition-all cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-gradient-to-r from-[#677D6A] to-[#526655] text-[#F4F1DE] shadow-[0_4px_14px_rgba(47,62,50,0.18)] dark:from-[#D4C4A8] dark:to-[#E8DFC8] dark:text-[#1D261F]'
              : 'bg-[#FCFBF4] dark:bg-[#273028] text-[#5E6B5F] dark:text-[#C0BDA8] border border-[#D4C4A8]/85 dark:border-[#4A564A] hover:text-[#2F3E32] hover:border-[#778D7A] dark:hover:text-white'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryClick(cat.id)}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-xl transition-all cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-gradient-to-r from-[#677D6A] to-[#526655] text-[#F4F1DE] shadow-[0_4px_14px_rgba(47,62,50,0.18)] dark:from-[#D4C4A8] dark:to-[#E8DFC8] dark:text-[#1D261F]'
                : 'bg-[#FCFBF4] dark:bg-[#273028] text-[#5E6B5F] dark:text-[#C0BDA8] border border-[#D4C4A8]/85 dark:border-[#4A564A] hover:text-[#2F3E32] hover:border-[#778D7A] dark:hover:text-white'
            }`}
          >
            {language === 'bn' ? cat.nameBn : cat.nameEn}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8]/85 dark:border-[#4A564A] rounded-2xl p-4 shadow-[0_8px_28px_rgba(47,62,50,0.06)] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-[#5E6B5F] dark:text-[#C0BDA8] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Keyword, skill, or location..."
            className="pl-9"
          />
        </div>
        <div className="md:col-span-2">
          <Select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} aria-label="Filter by location">
            <option value="all">All locations</option>
            {SERVICE_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </Select>
        </div>
        <div className="md:col-span-2 flex gap-2">
          <Input
            type="number"
            min={0}
            value={minBudget}
            onChange={(e) => setMinBudget(e.target.value)}
            placeholder="Min ৳"
          />
          <Input
            type="number"
            min={0}
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            placeholder="Max ৳"
          />
        </div>
        <div className="md:col-span-2">
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} aria-label="Sort requests">
            <option value="newest">Newest first</option>
            <option value="budget_high">Highest budget</option>
            <option value="budget_low">Lowest budget</option>
          </Select>
        </div>
        <div className="md:col-span-2 flex gap-2 justify-end">
          <Button
            variant={openOnly ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setOpenOnly((v) => !v)}
            className="flex-1"
          >
            <span>{t.openToApply}</span>
          </Button>
          <Button
            variant={showSavedOnly ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setShowSavedOnly((v) => !v)}
            aria-label={showSavedOnly ? 'Saved only' : 'Show saved'}
            title={showSavedOnly ? 'Saved only' : 'Show saved'}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Featured Providers */}
      {featuredProviders.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#2F3E32] dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-[#5E7361] dark:text-[#D4C4A8]" />
              <span>Top Solvers</span>
            </h2>
            <span className="text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
              Based on completed tasks &amp; ratings
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuredProviders.map((provider) => (
              <Link
                key={provider.uid}
                to={`/users/${provider.uid}`}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8]/85 dark:border-[#4A564A] shadow-[0_6px_18px_rgba(47,62,50,0.04)] hover:shadow-[0_10px_26px_rgba(47,62,50,0.09)] hover:border-[#778D7A] dark:hover:border-[#D4C4A8]/70 transition-all"
              >
                <Avatar src={provider.photoURL} name={provider.displayName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-semibold text-[#2F3E32] dark:text-white truncate">
                      {provider.displayName}
                    </span>
                    {(provider.isUniversityVerified || provider.isIdVerified) && <VerifiedLabel />}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#5E6B5F] dark:text-[#C0BDA8] mt-0.5 tabular-nums">
                    <span className="truncate">{provider.department}</span>
                    <span>·</span>
                    <RatingInline avg={provider.ratingAvg} count={provider.ratingCount} />
                    <span>·</span>
                    <span className="shrink-0">{provider.completedTasksCount} done</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title={t.noTasksTitle}
          description={t.noTasksDesc}
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  setKeyword('');
                  setCategoryFilter('all');
                  setLocationFilter('all');
                  setMinBudget('');
                  setMaxBudget('');
                  setShowSavedOnly(false);
                  setOpenOnly(false);
                  setSearchParams({}, { replace: true });
                }}
              >
                Reset filters
              </Button>
              {!isSolverMode && (
                <Button onClick={() => navigate('/post-task')}>{t.postTask}</Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isDemo={isGuestView}
              isSaved={savedIds.has(task.id)}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}

      <Modal open={suggestOpen} title="Suggest a task category" onClose={() => setSuggestOpen(false)}>
        <form onSubmit={handleSuggest} className="space-y-4">
          <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8]">
            Admins review category suggestions before adding them to Nirvor.
          </p>
          <Field label="Category name">
            <Input
              value={sugName}
              onChange={(e) => setSugName(e.target.value)}
              placeholder="e.g., Video Editing, Resume Formatting"
              required
            />
          </Field>
          <Field label="Why should this category be added?">
            <Textarea
              rows={3}
              value={sugReason}
              onChange={(e) => setSugReason(e.target.value)}
              placeholder="Briefly describe the types of services..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setSuggestOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sugSaving}>
              {sugSaving ? 'Submitting...' : 'Submit suggestion'}
            </Button>
          </div>
        </form>
      </Modal>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
    </div>
  );
}
