import React from 'react';
import { Star } from 'lucide-react';
import type { CalibrationSession } from '../types';
import { getBucketForX } from '../utils/calibrationMath';

interface PrintPosterViewProps {
  session: CalibrationSession;
}

export const PrintPosterView: React.FC<PrintPosterViewProps> = ({ session }) => {
  const placed = session.issues
    .filter((i) => i.placement.status === 'placed' && i.placement.x !== undefined)
    .sort((a, b) => (a.placement.x ?? 0) - (b.placement.x ?? 0));

  return (
    <div className="print-only hidden bg-white p-8 text-slate-900">
      <div className="mb-6 border-b-2 border-slate-900 pb-4">
        <h1 className="text-2xl font-bold">{session.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Team Sizing Baseline &amp; Kanban Right-Sizing Reference · Updated{' '}
          {new Date(session.updatedAt).toLocaleDateString()} · {placed.length} calibrated issues
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {session.buckets.map((bucket) => {
          const inBucket = placed.filter(
            (i) => getBucketForX(i.placement.x!, session.buckets, session.dividers).id === bucket.id
          );
          return (
            <div
              key={bucket.id}
              className={`break-inside-avoid rounded-xl border p-4 ${
                bucket.isSplitZone
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-slate-300 bg-slate-50/40'
              }`}
            >
              <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-1.5">
                <h2 className="text-base font-bold">
                  {bucket.isSplitZone ? `⚠ ${bucket.label}` : bucket.label}
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {inBucket.length} item{inBucket.length === 1 ? '' : 's'}
                </span>
              </div>

              {inBucket.length === 0 ? (
                <p className="text-xs italic text-slate-400">No items placed in this bucket.</p>
              ) : (
                <ul className="space-y-2">
                  {inBucket.map((issue) => (
                    <li key={issue.id} className="text-xs">
                      <div className="flex items-start gap-1.5">
                        {issue.isAnchor && (
                          <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                        )}
                        <div>
                          <span className="font-mono font-bold text-slate-700">{issue.key}</span>{' '}
                          <span className="font-medium text-slate-900">{issue.summary}</span>
                          {issue.notes.trim() && (
                            <p className="mt-0.5 text-[11px] text-slate-600">
                              Note: {issue.notes.trim()}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
