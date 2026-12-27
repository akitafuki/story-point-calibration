import React from 'react';
import { Clock, FileText, Star, TrendingDown, TrendingUp } from 'lucide-react';
import type { ColorByMode, IssueCard } from '../types';
import type { PointDriftResult } from '../utils/calibrationMath';
import { getCardAccentStrip, getIssueTypeStyle } from '../utils/bucketStyles';

interface IssueMiniCardProps {
  issue: IssueCard;
  blindMode: boolean;
  colorBy?: ColorByMode;
  drift?: PointDriftResult;
  isSelected?: boolean;
  isDragging?: boolean;
  isGhost?: boolean;
  variant: 'canvas' | 'deck';
  onPointerDown?: (e: React.PointerEvent, issue: IssueCard) => void;
  onToggleAnchor?: (id: string) => void;
}

export const IssueMiniCard: React.FC<IssueMiniCardProps> = ({
  issue,
  blindMode,
  colorBy = 'issueType',
  drift,
  isSelected = false,
  isDragging = false,
  isGhost = false,
  variant,
  onPointerDown,
  onToggleAnchor,
}) => {
  const typeStyle = getIssueTypeStyle(issue.issueType);
  const accentStrip = getCardAccentStrip(issue, colorBy, blindMode);
  const hasNotes = issue.notes.trim().length > 0;
  const showHistory = !blindMode;
  const isMajorDrift = showHistory && drift?.level === 'major';

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={(e) => onPointerDown?.(e, issue)}
      className={[
        'group relative flex select-none touch-none overflow-hidden rounded-lg border bg-white text-left transition-shadow dark:bg-slate-900',
        variant === 'canvas' ? 'w-[176px]' : 'w-[232px] shrink-0',
        isGhost
          ? 'scale-[1.03] border-indigo-500 shadow-2xl ring-2 ring-indigo-300/60 cursor-grabbing dark:border-indigo-400 dark:ring-indigo-500/40'
          : 'cursor-grab active:cursor-grabbing',
        isDragging ? 'opacity-25' : 'opacity-100',
        isSelected
          ? 'border-indigo-500 shadow-md ring-2 ring-indigo-200 dark:border-indigo-400 dark:ring-indigo-500/40'
          : issue.isAnchor
            ? 'border-amber-400 shadow-sm ring-1 ring-amber-200/80 dark:border-amber-400/80 dark:ring-amber-400/25'
            : isMajorDrift
              ? 'border-rose-400 shadow-sm ring-1 ring-rose-200 dark:border-rose-500/80 dark:ring-rose-500/25'
              : 'border-slate-200/90 shadow-sm hover:border-slate-300 hover:shadow-md dark:border-slate-700/90 dark:hover:border-slate-600',
      ].join(' ')}
    >
      {/* Left accent color strip */}
      <div className={`w-1.5 shrink-0 ${accentStrip}`} />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-2.5 py-2">
        {/* Top Row: Key + Type + Anchor Star */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-mono text-[11px] font-semibold tracking-tight text-slate-600 dark:text-slate-400">
              {issue.key}
            </span>
            <span
              className={`shrink-0 rounded border px-1 py-0.5 text-[9px] font-semibold uppercase leading-none ${typeStyle.badge}`}
            >
              {typeStyle.label.slice(0, 6)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {hasNotes && (
              <span title="Has facilitator notes" className="text-indigo-500 dark:text-indigo-400">
                <FileText className="h-3 w-3" />
              </span>
            )}
            {variant === 'canvas' && onToggleAnchor && (
              <button
                type="button"
                title={issue.isAnchor ? 'Unpin anchor story' : 'Pin as reference anchor story'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleAnchor(issue.id);
                }}
                className={[
                  'rounded p-0.5 transition-colors',
                  issue.isAnchor
                    ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/60'
                    : 'text-slate-300 opacity-0 hover:bg-slate-100 hover:text-amber-400 group-hover:opacity-100 dark:text-slate-600 dark:hover:bg-slate-800',
                ].join(' ')}
              >
                <Star className={`h-3.5 w-3.5 ${issue.isAnchor ? 'fill-amber-400' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <p className="line-clamp-2 text-xs font-medium leading-snug text-slate-800 dark:text-slate-100">
          {issue.summary}
        </p>

        {/* Footer: Reveal Mode History OR Labels */}
        {showHistory ? (
          <div className="mt-0.5 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-1.5 dark:border-slate-800">
            {issue.originalPoints !== null && issue.originalPoints !== undefined ? (
              <span
                title={drift?.message || `Previous estimate: ${issue.originalPoints} pts`}
                className={[
                  'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold',
                  drift?.level === 'major'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/90 dark:text-rose-200'
                    : drift?.level === 'minor'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/90 dark:text-amber-200'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
                ].join(' ')}
              >
                Old: {issue.originalPoints}
                {drift?.level === 'major' && drift.direction === 'under' && (
                  <TrendingUp className="h-2.5 w-2.5 text-rose-600 dark:text-rose-400" />
                )}
                {drift?.level === 'major' && drift.direction === 'over' && (
                  <TrendingDown className="h-2.5 w-2.5 text-rose-600 dark:text-rose-400" />
                )}
              </span>
            ) : (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                No old pts
              </span>
            )}

            {issue.cycleTimeDays !== null && issue.cycleTimeDays !== undefined && (
              <span
                title={`Actual elapsed time: ${issue.cycleTimeDays} days`}
                className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                <Clock className="h-2.5 w-2.5 text-slate-400 dark:text-slate-500" />
                {issue.cycleTimeDays}d
              </span>
            )}
          </div>
        ) : (
          issue.labels.length > 0 && (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {issue.labels.slice(0, 2).map((lbl) => (
                <span
                  key={lbl}
                  className="max-w-[72px] truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                >
                  {lbl}
                </span>
              ))}
              {issue.labels.length > 2 && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  +{issue.labels.length - 2}
                </span>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};
