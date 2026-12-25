import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { formatBDT, formatShortDate } from '../lib/constants';
import { usePreferences } from '../lib/preferences';
import type { TaskItem } from '../types/domain';
import { Avatar, RatingInline, StatusText, VerifiedLabel } from './ui';

export function TaskCard({
  task,
  isOwnDepartment = false,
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
    <article className="group bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#087F5B]/50 dark:hover:border-[#10B981]/50 transition-all duration-150 hover:-translate-y-0.5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] dark:text-[#A7B9B0]">
            <span>{task.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(task.createdAt)}</span>
            {isOwnDepartment && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#087F5B] dark:text-[#34D399] font-medium">Your Dept</span>
              </>
            )}
          </div>
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onToggleSave(task.id);
              }}
              aria-label={isSaved ? 'Remove saved task' : 'Save task'}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isSaved
                  ? 'text-[#087F5B] dark:text-[#34D399]'
                  : 'text-[#64748B] hover:text-[#1F2937] dark:text-[#A7B9B0] dark:hover:text-[#ECFDF5]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <Link to={`/tasks/${task.id}`} className="block space-y-1.5">
          <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5] group-hover:text-[#087F5B] dark:group-hover:text-[#34D399] transition-colors line-clamp-2">
            {task.title}
          </h3>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] line-clamp-2 leading-relaxed">
            {task.description}
          </p>
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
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

      <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar src={task.customerAvatar} name={task.customerName} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-[#1F2937] dark:text-[#ECFDF5] truncate">
                  {task.customerName}
                </span>
                {task.customerVerified && <VerifiedLabel compact />}
              </div>
              <RatingInline avg={task.customerRating} />
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-base font-semibold text-[#1F2937] dark:text-[#ECFDF5] tabular-nums">
              {formatBDT(task.budget)}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
              {task.applicantCount} {t.applicants}
            </div>
          </div>
        </div>

        {(() => {
          const isOpen = task.status === 'open' || task.status === 'in_review';
          return (
            <Link
              to={isOpen ? `/tasks/${task.id}?apply=1` : `/tasks/${task.id}`}
              className="inline-flex items-center justify-between w-full text-xs font-semibold text-[#087F5B] dark:text-[#34D399] hover:text-[#064E3B] dark:hover:text-[#6EE7B7] pt-0.5"
            >
              <span>
                {isOpen ? t.applyToSolve : t.viewDetails}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          );
        })()}
      </div>
    </article>
  );
}
