import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Eye,
  Scissors,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import type { CalibrationSession } from '../types';
import { computeCalibrationInsights } from '../utils/calibrationMath';
import { BUCKET_THEMES } from '../utils/bucketStyles';

interface InsightsModalProps {
  isOpen: boolean;
  session: CalibrationSession;
  onClose: () => void;
  onRevealHistory: () => void;
}

export const InsightsModal: React.FC<InsightsModalProps> = ({
  isOpen,
  session,
  onClose,
  onRevealHistory,
}) => {
  const insights = useMemo(() => computeCalibrationInsights(session), [session]);

  if (!isOpen) return null;

  const showHistory = !session.blindMode;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Kanban Flow &amp; Calibration Insights
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Right-sizing health, 85th-percentile SLE cycle times, and old vs. new estimate scatter.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {insights.placedCount === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Place some issue cards on the calibration line first to see Kanban flow and estimate insights.
            </div>
          ) : (
            <>
              {/* Blind Mode Banner */}
              {!showHistory && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200">
                  <span>
                    <strong>Blind Mode is ON:</strong> Historical cycle times, SLE metrics, and the Old
                    Points scatter matrix are hidden until you reveal history.
                  </span>
                  <button
                    type="button"
                    onClick={onRevealHistory}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Reveal History Now
                  </button>
                </div>
              )}

              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Calibrated
                  </div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {insights.placedCount}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                    <Star className="h-3 w-3 fill-amber-400" />
                    {insights.anchorCount} anchor{insights.anchorCount === 1 ? '' : 's'} pinned
                  </div>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900/70 dark:bg-rose-950/30">
                  <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    <Scissors className="h-3 w-3" />
                    Needs Splitting
                  </div>
                  <div className="mt-1 text-2xl font-bold text-rose-800 dark:text-rose-200">
                    {insights.splitZonePct}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-rose-700/80 dark:text-rose-300/80">
                    {insights.splitZoneCount} of {insights.placedCount} in split zone
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    Right-Sized SLE (85%)
                  </div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {showHistory
                      ? insights.rightSizedSle85Cycle !== null
                        ? `${insights.rightSizedSle85Cycle}d`
                        : '—'
                      : 'Hidden'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {showHistory && insights.overallSle85Cycle !== null
                      ? `All items 85%: ${insights.overallSle85Cycle}d`
                      : '85% finish within target'}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <TrendingUp className="h-3 w-3" />
                    Major Drifts
                  </div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {showHistory ? insights.majorDrifts.length : 'Hidden'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Old points off by 2+ steps
                  </div>
                </div>
              </div>

              {/* Bucket Breakdown & SLE Table */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Bucket Breakdown &amp; Kanban Cycle-Time SLE
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                      <tr>
                        <th className="px-3.5 py-2.5">Bucket</th>
                        <th className="px-3.5 py-2.5 text-center">Items</th>
                        <th className="px-3.5 py-2.5 text-center">Anchors</th>
                        {showHistory && (
                          <>
                            <th className="px-3.5 py-2.5 text-center">Median Cycle</th>
                            <th className="px-3.5 py-2.5 text-center">85th %ile (SLE)</th>
                            <th className="px-3.5 py-2.5 text-center">Range</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {insights.bucketStats.map((stat) => {
                        const theme = BUCKET_THEMES[stat.bucket.color];
                        return (
                          <tr
                            key={stat.bucket.id}
                            className="bg-white dark:bg-slate-900"
                          >
                            <td className="px-3.5 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${theme.badgeBg} ${theme.badgeText}`}
                              >
                                {stat.bucket.isSplitZone && (
                                  <AlertTriangle className="h-3 w-3" />
                                )}
                                {stat.bucket.label}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-semibold text-slate-800 dark:text-slate-200">
                              {stat.count}
                            </td>
                            <td className="px-3.5 py-2.5 text-center text-amber-600 dark:text-amber-400">
                              {stat.anchorCount > 0 ? `★ ${stat.anchorCount}` : '—'}
                            </td>
                            {showHistory && (
                              <>
                                <td className="px-3.5 py-2.5 text-center text-slate-700 dark:text-slate-300">
                                  {stat.medianCycle !== null ? `${stat.medianCycle}d` : '—'}
                                </td>
                                <td className="px-3.5 py-2.5 text-center font-semibold text-slate-900 dark:text-slate-100">
                                  {stat.sle85Cycle !== null ? `${stat.sle85Cycle}d` : '—'}
                                </td>
                                <td className="px-3.5 py-2.5 text-center text-slate-500 dark:text-slate-400">
                                  {stat.minCycle !== null && stat.maxCycle !== null
                                    ? `${stat.minCycle}d – ${stat.maxCycle}d`
                                    : '—'}
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Old Story Points vs New Calibrated Bucket Scatter Matrix */}
              {showHistory && insights.matrixRows.length > 0 && (
                <div>
                  <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Old Story Points vs. New Calibrated Baseline
                  </h3>
                  <p className="mb-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Shows where previously estimated tickets actually landed on your new line—spread
                    across a row highlights where old points were inconsistent.
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                        <tr>
                          <th className="px-3.5 py-2">Old Estimate</th>
                          {session.buckets.map((b) => (
                            <th key={b.id} className="px-2.5 py-2 text-center">
                              {b.label}
                            </th>
                          ))}
                          <th className="px-3 py-2 text-center">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {insights.matrixRows.map((row) => (
                          <tr key={row.oldPointLabel} className="bg-white dark:bg-slate-900">
                            <td className="whitespace-nowrap px-3.5 py-2 font-mono font-semibold text-slate-700 dark:text-slate-200">
                              {row.oldPointLabel}
                            </td>
                            {session.buckets.map((b) => {
                              const count = row.countsByBucketId[b.id] ?? 0;
                              return (
                                <td key={b.id} className="px-2.5 py-2 text-center">
                                  {count > 0 ? (
                                    <span
                                      className={[
                                        'inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 font-bold',
                                        b.isSplitZone
                                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/90 dark:text-rose-200'
                                          : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/90 dark:text-indigo-200',
                                      ].join(' ')}
                                    >
                                      {count}
                                    </span>
                                  ) : (
                                    <span className="text-slate-300 dark:text-slate-700">·</span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="px-3 py-2 text-center font-semibold text-slate-500 dark:text-slate-400">
                              {row.total}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Major Drift Callouts */}
              {showHistory && insights.majorDrifts.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Biggest Historical Estimate Mismatches
                  </h3>
                  <div className="space-y-1.5">
                    {insights.majorDrifts.map(({ issue, drift }) => (
                      <div
                        key={issue.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200/80 bg-rose-50/50 px-3 py-2 text-xs dark:border-rose-900/60 dark:bg-rose-950/30"
                      >
                        <div className="min-w-0">
                          <span className="mr-2 font-mono font-bold text-slate-700 dark:text-slate-200">
                            {issue.key}
                          </span>
                          <span className="text-slate-800 dark:text-slate-100">
                            {issue.summary}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">
                          {drift.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
          >
            Close Insights
          </button>
        </div>
      </div>
    </div>
  );
};
