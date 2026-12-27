import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Clock,
  Eye,
  SkipForward,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { CalibrationSession, IssueCard } from '../types';
import { computePointDrift, getBucketForX } from '../utils/calibrationMath';
import { BUCKET_THEMES, getIssueTypeStyle } from '../utils/bucketStyles';

interface IssueDetailDrawerProps {
  issue: IssueCard | null;
  session: CalibrationSession;
  onClose: () => void;
  onToggleAnchor: (id: string) => void;
  onUpdateIssue: (
    id: string,
    patch: Partial<
      Pick<
        IssueCard,
        'summary' | 'description' | 'notes' | 'originalPoints' | 'cycleTimeDays' | 'issueType'
      >
    >
  ) => void;
  onPlaceIssue: (id: string, x: number) => void;
  onUnplaceIssue: (id: string) => void;
  onSkipIssue: (id: string) => void;
  onDeleteIssue: (id: string) => void;
}

export const IssueDetailDrawer: React.FC<IssueDetailDrawerProps> = ({
  issue,
  session,
  onClose,
  onToggleAnchor,
  onUpdateIssue,
  onPlaceIssue,
  onUnplaceIssue,
  onSkipIssue,
  onDeleteIssue,
}) => {
  const [peekHistory, setPeekHistory] = useState(false);

  if (!issue) return null;

  const isPlaced = issue.placement.status === 'placed' && issue.placement.x !== undefined;
  const bucket = isPlaced
    ? getBucketForX(issue.placement.x!, session.buckets, session.dividers)
    : null;
  const bucketTheme = bucket ? BUCKET_THEMES[bucket.color] : null;
  const typeStyle = getIssueTypeStyle(issue.issueType);
  const drift = computePointDrift(issue, session.buckets, session.dividers);
  const showHistory = !session.blindMode || peekHistory;

  return (
    <aside className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
            {issue.key}
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${typeStyle.badge}`}
          >
            {typeStyle.label}
          </span>
          {bucket && bucketTheme && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${bucketTheme.badgeBg} ${bucketTheme.badgeText}`}
            >
              {bucket.label}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
        {/* Anchor Toggle */}
        {isPlaced && (
          <button
            type="button"
            onClick={() => onToggleAnchor(issue.id)}
            className={[
              'flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
              issue.isAnchor
                ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-600/70 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-950'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-amber-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-amber-600/70 dark:hover:bg-amber-950/40',
            ].join(' ')}
          >
            <Star
              className={`h-4 w-4 ${issue.isAnchor ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`}
            />
            {issue.isAnchor
              ? 'Pinned as Reference Anchor Story'
              : 'Pin as Reference Anchor Story'}
          </button>
        )}

        {/* Summary & Description */}
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Summary
            </label>
            <textarea
              rows={2}
              value={issue.summary}
              onChange={(e) => onUpdateIssue(issue.id, { summary: e.target.value })}
              className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Description
            </label>
            <textarea
              rows={4}
              value={issue.description ?? ''}
              placeholder="No description imported — add context here if helpful..."
              onChange={(e) => onUpdateIssue(issue.id, { description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs leading-relaxed text-slate-700 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:placeholder-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
            />
          </div>
        </div>

        {/* Labels & Assignee */}
        {(issue.labels.length > 0 || issue.assignee) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {issue.assignee && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Assignee: {issue.assignee}
              </span>
            )}
            {issue.labels.map((lbl) => (
              <span
                key={lbl}
                className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300"
              >
                {lbl}
              </span>
            ))}
          </div>
        )}

        {/* Position Slider */}
        {isPlaced && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Position on Line
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {Math.round(issue.placement.x!)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={99}
              value={Math.round(issue.placement.x!)}
              onChange={(e) => onPlaceIssue(issue.id, Number(e.target.value))}
              className="w-full accent-indigo-600 dark:accent-indigo-400"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
              <span>Simpler</span>
              <span>More Complex</span>
            </div>
          </div>
        )}

        {/* Facilitator Calibration Notes */}
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Facilitator / Calibration Notes
          </label>
          <textarea
            rows={3}
            value={issue.notes}
            onChange={(e) => onUpdateIssue(issue.id, { notes: e.target.value })}
            placeholder="Why does this ticket belong here? (Included in Markdown & CSV exports)"
            className="w-full rounded-lg border border-indigo-200 bg-indigo-50/30 px-3 py-2 text-xs leading-relaxed text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 focus:bg-white dark:border-indigo-800/80 dark:bg-indigo-950/30 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-800"
          />
        </div>

        {/* Historical Data (Respects Blind Mode) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/70">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Historical Data
            </span>
            {session.blindMode && (
              <button
                type="button"
                onClick={() => setPeekHistory((p) => !p)}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
              >
                <Eye className="h-3 w-3" />
                {peekHistory ? 'Hide' : 'Peek'}
              </button>
            )}
          </div>

          {!showHistory ? (
            <p className="text-xs italic text-slate-400 dark:text-slate-500">
              Hidden while Blind Mode is ON so past estimates don’t bias placement.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500 dark:text-slate-400">
                    Old Story Points
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={issue.originalPoints ?? ''}
                    placeholder="—"
                    onChange={(e) =>
                      onUpdateIssue(issue.id, {
                        originalPoints: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" /> Cycle Time (days)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={issue.cycleTimeDays ?? ''}
                    placeholder="—"
                    onChange={(e) =>
                      onUpdateIssue(issue.id, {
                        cycleTimeDays: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {drift.level !== 'none' && drift.message && (
                <div
                  className={[
                    'rounded-lg px-2.5 py-1.5 text-xs font-medium',
                    drift.level === 'major'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/90 dark:text-rose-200'
                      : drift.level === 'minor'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/90 dark:text-amber-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-200',
                  ].join(' ')}
                >
                  {drift.message}
                </div>
              )}

              {(issue.createdAt || issue.resolvedAt) && (
                <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  {issue.createdAt && <span>Created: {issue.createdAt}</span>}
                  {issue.resolvedAt && <span>Resolved: {issue.resolvedAt}</span>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-2">
          {isPlaced ? (
            <button
              type="button"
              onClick={() => onUnplaceIssue(issue.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Return to Deck
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onPlaceIssue(issue.id, 50)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Place on Line
            </button>
          )}

          {issue.placement.status !== 'skipped' && (
            <button
              type="button"
              onClick={() => {
                onSkipIssue(issue.id);
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Delete ${issue.key}?`)) {
              onDeleteIssue(issue.id);
              onClose();
            }
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </aside>
  );
};
