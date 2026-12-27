import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { formatBDT, formatShortDate } from '../lib/constants';
import { usePreferences } from '../lib/preferences';
import type { TaskItem } from '../types/domain';
import { Avatar, RatingInline, StatusText, VerifiedLabel } from './ui';

export function TaskCard({
  task,
  isSaved = false,
  onToggleSave,
}: {
  task: TaskItem;
  isOwnDepartment?: boolean;
  isSaved?: boolean;
  onToggleSave?: (taskId: string) => void;
}) {
  const { t } = usePreferences();

  return (
    <article className="group bg-white dark:bg-[#142621] border border-[#DCE5DF] dark:border-[#264138] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#1C7657]/60 dark:hover:border-[#5EC29B]/60 transition-all duration-150 hover:-translate-y-0.5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52675F] dark:text-[#9BB5AA]">
            <span className="font-medium text-[#1C7657] dark:text-[#5EC29B]">{task.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(task.createdAt)}</span>
          </div>
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleSave(task.id);
              }}
              aria-label={isSaved ? 'Remove saved request' : 'Save request'}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isSaved
                  ? 'text-[#1C7657] dark:text-[#5EC29B]'
                  : 'text-[#52675F] hover:text-[#123C32] dark:text-[#9BB5AA] dark:hover:text-[#EBF5F0]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <Link to={`/tasks/${task.id}`} className="block space-y-1.5">
          <h3 className="text-base font-semibold text-[#13251F] dark:text-[#EBF5F0] group-hover:text-[#1C7657] dark:group-hover:text-[#5EC29B] transition-colors line-clamp-2">
            {task.title}
          </h3>
          <p className="text-sm text-[#52675F] dark:text-[#9BB5AA] line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52675F] dark:text-[#9BB5AA] tabular-nums">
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

      <div className="pt-4 border-t border-[#DCE5DF] dark:border-[#264138] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar src={task.customerAvatar} name={task.customerName} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-[#13251F] dark:text-[#EBF5F0] truncate">
                  {task.customerName}
                </span>
                {task.customerVerified && <VerifiedLabel compact />}
              </div>
              <RatingInline avg={task.customerRating} />
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-base font-semibold text-[#123C32] dark:text-[#EBF5F0] tabular-nums">
              {formatBDT(task.budget)}
            </div>
            <div className="text-[11px] text-[#52675F] dark:text-[#9BB5AA] tabular-nums">
              {task.applicantCount} {t.applicants}
            </div>
          </div>
        </div>

        {(() => {
          const isOpen = task.status === 'open' || task.status === 'in_review';
          return (
            <Link
              to={isOpen ? `/tasks/${task.id}?apply=1` : `/tasks/${task.id}`}
              className="inline-flex items-center justify-between w-full text-xs font-semibold text-[#1C7657] dark:text-[#5EC29B] hover:text-[#123C32] dark:hover:text-[#D9EFE3] pt-0.5"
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
