import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { formatBDT, formatShortDate } from '../lib/constants';
import { usePreferences } from '../lib/preferences';
import type { TaskItem } from '../types/domain';
import { Avatar, RatingInline, StatusText, VerifiedLabel } from './ui';

export function TaskCard({
  task,
  isSaved = false,
  isDemo = false,
  onToggleSave,
}: {
  task: TaskItem;
  isOwnDepartment?: boolean;
  isSaved?: boolean;
  isDemo?: boolean;
  onToggleSave?: (taskId: string) => void;
}) {
  const { t } = usePreferences();
  const demo = isDemo || task.id.startsWith('demo-');

  return (
    <article className="group bg-[#FCFBF4] dark:bg-[#273028] border border-[#D4C4A8]/85 dark:border-[#4A564A] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_6px_22px_rgba(47,62,50,0.05)] hover:shadow-[0_14px_34px_rgba(47,62,50,0.11)] dark:shadow-[0_8px_26px_rgba(0,0,0,0.22)] hover:border-[#778D7A] dark:hover:border-[#D4C4A8]/70 transition-all duration-200 hover:-translate-y-0.5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5E6B5F] dark:text-[#C0BDA8]">
            <span className="font-medium text-[#5E7361] dark:text-[#D4C4A8]">{task.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{demo ? 'Demo preview' : formatShortDate(task.createdAt)}</span>
          </div>
          {!demo && onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleSave(task.id);
              }}
              aria-label={isSaved ? 'Remove saved request' : 'Save request'}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isSaved
                  ? 'text-[#5E7361] dark:text-[#D4C4A8]'
                  : 'text-[#5E6B5F] hover:text-[#2F3E32] dark:text-[#C0BDA8] dark:hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <Link to={`/tasks/${task.id}`} className="block space-y-1.5">
          <h3 className="text-base font-semibold text-[#2F3E32] dark:text-white group-hover:text-[#5E7361] dark:group-hover:text-[#D4C4A8] transition-colors line-clamp-2">
            {task.title}
          </h3>
          <p className="text-sm text-[#5E6B5F] dark:text-[#C0BDA8] line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5E6B5F] dark:text-[#C0BDA8] tabular-nums">
          <StatusText status={task.status} />
          <span aria-hidden="true">·</span>
          <span>Due {task.deadline}</span>
          {task.location && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[160px]">{task.location}</span>
            </>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-[#D4C4A8] dark:border-[#4A564A] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar src={task.customerAvatar} name={task.customerName} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-[#2F3E32] dark:text-white truncate">
                  {task.customerName}
                </span>
                {task.customerVerified && <VerifiedLabel compact />}
              </div>
              <RatingInline avg={task.customerRating} />
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-base font-semibold text-[#2F3E32] dark:text-white tabular-nums">
              {formatBDT(task.budget)}
            </div>
            <div className="text-[11px] text-[#5E6B5F] dark:text-[#C0BDA8] tabular-nums">
              {task.applicantCount} {t.applicants}
            </div>
          </div>
        </div>

        {(() => {
          const isOpen = task.status === 'open' || task.status === 'in_review';
          return (
            <Link
              to={isOpen ? `/tasks/${task.id}?apply=1` : `/tasks/${task.id}`}
              className="inline-flex items-center justify-between w-full text-xs font-semibold text-[#5E7361] dark:text-[#D4C4A8] hover:text-[#2F3E32] dark:hover:text-white pt-0.5"
            >
              <span>{isOpen ? t.applyToSolve : t.viewDetails}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          );
        })()}
      </div>
    </article>
  );
}
