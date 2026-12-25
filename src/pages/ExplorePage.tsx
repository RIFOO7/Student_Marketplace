import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, Trophy } from 'lucide-react';
import { CAMPUS_LOCATIONS } from '../lib/constants';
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
  const { profile, firebaseUser } = useAuth();
  const { t, language } = usePreferences();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [topSolvers, setTopSolvers] = useState<UserProfile[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || 'all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [sortBy, setSortBy] = useState<'relevance' | 'newest' | 'budget_high' | 'budget_low'>('relevance');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [sugName, setSugName] = useState('');
  const [sugReason, setSugReason] = useState('');
  const [sugSaving, setSugSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' }>({ message: '', type: 'success' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [taskList, catList, solvers] = await Promise.all([
          fetchTasks(120),
          fetchCategories(),
          fetchTopSolvers(6),
        ]);
        if (active) {
          setTasks(taskList.filter((item) => item.status !== 'draft'));
          setCategories(catList.filter((c) => c.active));
          setTopSolvers(solvers);
        }
        if (firebaseUser?.uid) {
          const ids = await fetchSavedTaskIds(firebaseUser.uid);
          if (active) setSavedIds(new Set(ids));
        }
      } catch {
        if (active) setToast({ message: 'Failed to load tasks.', type: 'error' });
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [firebaseUser?.uid]);

  // No department filter on public Explore — own department is prioritized automatically first!
  const filteredTasks = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const minB = minBudget ? Number(minBudget) : null;
    const maxB = maxBudget ? Number(maxBudget) : null;

    const list = tasks.filter((item) => {
      if (openOnly && item.status !== 'open' && item.status !== 'in_review') return false;
      if (showSavedOnly && !savedIds.has(item.id)) return false;
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (locationFilter !== 'all' && !item.location.toLowerCase().includes(locationFilter.toLowerCase())) return false;
      if (minB !== null && item.budget < minB) return false;
      if (maxB !== null && item.budget > maxB) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.categoryName} ${item.location} ${item.customerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const userDept = profile?.department;
    return list.sort((a, b) => {
      // Always prioritize own department first on relevance / newest
      if (sortBy === 'relevance' || sortBy === 'newest') {
        const aOwn = userDept && a.department === userDept ? 1 : 0;
        const bOwn = userDept && b.department === userDept ? 1 : 0;
        if (aOwn !== bOwn) return bOwn - aOwn;
      }
      if (sortBy === 'budget_high') return b.budget - a.budget;
      if (sortBy === 'budget_low') return a.budget - b.budget;
      const ta = (a.createdAt as { seconds?: number } | null)?.seconds ?? 0;
      const tb = (b.createdAt as { seconds?: number } | null)?.seconds ?? 0;
      return tb - ta;
    });
  }, [tasks, keyword, categoryFilter, locationFilter, minBudget, maxBudget, sortBy, showSavedOnly, openOnly, savedIds, profile?.department]);

  const ownDeptTasks = profile?.department
    ? filteredTasks.filter((item) => item.department === profile.department)
    : [];
  const otherTasks = profile?.department
    ? filteredTasks.filter((item) => item.department !== profile.department)
    : filteredTasks;

  const handleCategoryClick = (catId: string) => {
    setCategoryFilter(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next, { replace: true });
  };

  const handleToggleSave = async (taskId: string) => {
    if (!firebaseUser) {
      setToast({ message: 'Sign in to save tasks.', type: 'error' });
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
    if (!firebaseUser || !profile) return;
    if (!sugName.trim()) return;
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
      setToast({ message: 'Category suggestion submitted for admin review.', type: 'success' });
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
            {t.exploreTasks}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
            {profile?.department
              ? `${t.ownDeptPriority} (${profile.department}). ${t.otherDeptsAfter}.`
              : 'Pick an open problem and apply to solve.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {firebaseUser && (
            <Button variant="secondary" size="sm" onClick={() => setSuggestOpen(true)}>
              Suggest Category
            </Button>
          )}
          <Button size="sm" onClick={() => navigate('/post-task')}>
            <Plus className="w-4 h-4" />
            <span>{t.postTask}</span>
          </Button>
        </div>
      </div>

      {/* Category interactive segmented buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleCategoryClick('all')}
          className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
              : 'bg-white dark:bg-[#1C2C26] text-[#64748B] dark:text-[#A7B9B0] border border-[#E2E8E5] dark:border-[#344A40] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryClick(cat.id)}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-[#087F5B] text-white dark:bg-[#10B981] dark:text-[#06281E]'
                : 'bg-white dark:bg-[#1C2C26] text-[#64748B] dark:text-[#A7B9B0] border border-[#E2E8E5] dark:border-[#344A40] hover:text-[#1F2937] dark:hover:text-[#ECFDF5]'
            }`}
          >
            {language === 'bn' ? cat.nameBn : cat.nameEn}
          </button>
        ))}
      </div>

      {/* Search & Secondary Filters (No Department Filter by Requirement!) */}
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
            {CAMPUS_LOCATIONS.map((loc) => (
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
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} aria-label="Sort tasks">
            <option value="relevance">Relevance</option>
            <option value="newest">Newest</option>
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

      {/* Top Solvers Leaderboard */}
      {topSolvers.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#064E3B] dark:text-[#ECFDF5] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#087F5B] dark:text-[#34D399]" />
              <span>Top Solvers</span>
            </h2>
            <span className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
              Ranked by completed tasks &amp; rating
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topSolvers.map((solver, index) => (
              <Link
                key={solver.uid}
                to={`/users/${solver.uid}`}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] hover:border-[#087F5B] dark:hover:border-[#34D399] transition-colors"
              >
                <span className="w-6 text-center text-xs font-bold tabular-nums text-[#087F5B] dark:text-[#34D399] shrink-0">
                  #{index + 1}
                </span>
                <Avatar src={solver.photoURL} name={solver.displayName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5] truncate">
                      {solver.displayName}
                    </span>
                    {(solver.isUniversityVerified || solver.isIdVerified) && <VerifiedLabel />}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0] mt-0.5 tabular-nums">
                    <span className="truncate">{solver.department}</span>
                    <span>·</span>
                    <RatingInline avg={solver.ratingAvg} count={solver.ratingCount} />
                    <span>·</span>
                    <span className="shrink-0">{solver.completedTasksCount} solved</span>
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
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="space-y-10">
          {ownDeptTasks.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-[#087F5B] dark:text-[#34D399]">
                From your department · {profile?.department} ({ownDeptTasks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ownDeptTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isOwnDepartment
                    isSaved={savedIds.has(task.id)}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            </section>
          )}

          {otherTasks.length > 0 && (
            <section className="space-y-4">
              {ownDeptTasks.length > 0 && (
                <h2 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5]">
                  Across other SEU departments ({otherTasks.length})
                </h2>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {otherTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isSaved={savedIds.has(task.id)}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <Modal open={suggestOpen} title="Suggest a new task category" onClose={() => setSuggestOpen(false)}>
        <form onSubmit={handleSuggest} className="space-y-4">
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
            Admins review category suggestions before adding them to the marketplace.
          </p>
          <Field label="Category name">
            <Input
              value={sugName}
              onChange={(e) => setSugName(e.target.value)}
              placeholder="e.g., Video Editing, Lab Equipment Rental"
              required
            />
          </Field>
          <Field label="Why should this category be added?">
            <Textarea
              rows={3}
              value={sugReason}
              onChange={(e) => setSugReason(e.target.value)}
              placeholder="Briefly describe the types of student tasks..."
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
