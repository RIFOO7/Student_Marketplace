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
          <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
            {isGuestView ? 'Demo Tasks Preview' : t.exploreTasks}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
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
        <div className="rounded-xl border border-[#087F5B]/30 dark:border-[#34D399]/30 bg-[#D1FAE5]/35 dark:bg-[#064E3B]/45 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <div className="flex items-start sm:items-center gap-2.5 text-[#064E3B] dark:text-[#ECFDF5]">
            <Eye className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#087F5B] dark:text-[#34D399]" />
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
          className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#0F1A16]'
              : 'bg-white dark:bg-[#1C2C26] text-[#64748B] dark:text-[#A7B9B0] border border-[#E2E8E5] dark:border-[#344A40] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryClick(cat.id)}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#0F1A16]'
                : 'bg-white dark:bg-[#1C2C26] text-[#64748B] dark:text-[#A7B9B0] border border-[#E2E8E5] dark:border-[#344A40] hover:text-[#064E3B] dark:hover:text-[#ECFDF5]'
            }`}
          >
            {language === 'bn' ? cat.nameBn : cat.nameEn}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-[#64748B] dark:text-[#A7B9B0] absolute left-3 top-1/2 -translate-y-1/2" />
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
            <h2 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#087F5B] dark:text-[#34D399]" />
              <span>Top Solvers</span>
            </h2>
            <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
              Based on completed tasks &amp; ratings
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuredProviders.map((provider) => (
              <Link
                key={provider.uid}
                to={`/users/${provider.uid}`}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] hover:border-[#087F5B] dark:hover:border-[#34D399] transition-colors"
              >
                <Avatar src={provider.photoURL} name={provider.displayName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5] truncate">
                      {provider.displayName}
                    </span>
                    {(provider.isUniversityVerified || provider.isIdVerified) && <VerifiedLabel />}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5 tabular-nums">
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
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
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
