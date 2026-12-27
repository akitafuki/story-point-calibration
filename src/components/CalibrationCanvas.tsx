import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, GripVertical, Sparkles, Star } from 'lucide-react';
import type { CalibrationSession, ColorByMode, IssueCard } from '../types';
import { computeStackedLayout } from '../utils/layoutStacker';
import { computePointDrift, getBucketForX } from '../utils/calibrationMath';
import { BUCKET_THEMES } from '../utils/bucketStyles';
import { IssueMiniCard } from './IssueMiniCard';

const CARD_WIDTH = 176;
const CARD_ROW_HEIGHT = 112;
const BASE_AXIS_OFFSET = 28;
const CANVAS_PAD_X = 8;

interface CalibrationCanvasProps {
  session: CalibrationSession;
  zoom: number;
  colorBy: ColorByMode;
  selectedIssueId: string | null;
  draggingIssueId: string | null;
  hoverDropX: number | null;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onCardPointerDown: (e: React.PointerEvent, issue: IssueCard) => void;
  onToggleAnchor: (id: string) => void;
  onDividerDrag: (dividerIndex: number, xPct: number) => void;
  onDividerDragStart: () => void;
  onUpdateBucketLabel: (bucketId: string, label: string) => void;
}

export const CalibrationCanvas: React.FC<CalibrationCanvasProps> = ({
  session,
  zoom,
  colorBy,
  selectedIssueId,
  draggingIssueId,
  hoverDropX,
  canvasRef,
  onCardPointerDown,
  onToggleAnchor,
  onDividerDrag,
  onDividerDragStart,
  onUpdateBucketLabel,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(1100);
  const [activeDividerIdx, setActiveDividerIdx] = useState<number | null>(null);
  const [editingBucketId, setEditingBucketId] = useState<string | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const update = () => {
      setMeasuredWidth(Math.max(840, el.clientWidth));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scaledWidth = Math.round(measuredWidth * zoom);

  const placedIssues = useMemo(
    () =>
      session.issues.filter(
        (i) => i.placement.status === 'placed' && i.placement.x !== undefined
      ),
    [session.issues]
  );

  const layout = useMemo(
    () => computeStackedLayout(placedIssues, scaledWidth, CARD_WIDTH, 12, CANVAS_PAD_X),
    [placedIssues, scaledWidth]
  );

  // Compute bucket visual segments [startPct, endPct]
  const bucketSegments = useMemo(() => {
    return session.buckets.map((bucket, idx) => {
      const start = idx === 0 ? 0 : session.dividers[idx - 1];
      const end = idx === session.buckets.length - 1 ? 100 : session.dividers[idx];
      const inBucket = placedIssues.filter(
        (issue) =>
          getBucketForX(issue.placement.x!, session.buckets, session.dividers).id === bucket.id
      );
      const anchorCount = inBucket.filter((i) => i.isAnchor).length;
      const cycleValues = inBucket
        .map((i) => i.cycleTimeDays)
        .filter((d): d is number => d !== null && d !== undefined);
      const avgCycle =
        cycleValues.length > 0
          ? (cycleValues.reduce((a, b) => a + b, 0) / cycleValues.length).toFixed(1)
          : null;

      return {
        bucket,
        start,
        end,
        width: Math.max(0, end - start),
        count: inBucket.length,
        anchorCount,
        avgCycle,
      };
    });
  }, [session.buckets, session.dividers, placedIssues]);

  // Handle dragging a scale divider
  useEffect(() => {
    if (activeDividerIdx === null) return;

    const handleMove = (e: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      onDividerDrag(activeDividerIdx, pct);
    };

    const handleUp = () => {
      setActiveDividerIdx(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [activeDividerIdx, canvasRef, onDividerDrag]);

  const minStackAreaHeight = Math.max(
    320,
    layout.maxRows * CARD_ROW_HEIGHT + BASE_AXIS_OFFSET + 68
  );

  const hoverBucket =
    hoverDropX !== null && session.showDividers
      ? getBucketForX(hoverDropX, session.buckets, session.dividers)
      : null;

  return (
    <div
      ref={scrollContainerRef}
      className="relative flex-1 overflow-auto bg-slate-50 canvas-dots dark:bg-slate-950"
    >
      <div
        ref={canvasRef}
        style={{ width: `${scaledWidth}px`, minHeight: '100%' }}
        className="relative flex flex-col justify-between"
      >
        {/* Background Bucket Bands */}
        {session.showDividers && (
          <div className="pointer-events-none absolute inset-0 flex">
            {bucketSegments.map(({ bucket, start, width }) => {
              const theme = BUCKET_THEMES[bucket.color];
              return (
                <div
                  key={bucket.id}
                  style={{ left: `${start}%`, width: `${width}%` }}
                  className={`absolute inset-y-0 ${theme.bandBg} transition-colors`}
                />
              );
            })}
          </div>
        )}

        {/* Top Bucket Header Strip */}
        {session.showDividers ? (
          <div className="sticky top-0 z-20 flex h-12 border-b border-slate-200/90 bg-white/85 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
            {bucketSegments.map(({ bucket, start, width, count, anchorCount, avgCycle }) => {
              const theme = BUCKET_THEMES[bucket.color];
              const isEditing = editingBucketId === bucket.id;
              return (
                <div
                  key={bucket.id}
                  style={{ left: `${start}%`, width: `${width}%` }}
                  className={`absolute inset-y-0 flex flex-col items-center justify-center border-r border-slate-200/70 px-2 last:border-r-0 dark:border-slate-800 ${theme.headerBg}`}
                >
                  <div className="flex max-w-full items-center gap-1.5">
                    {bucket.isSplitZone && (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    {isEditing ? (
                      <input
                        autoFocus
                        value={bucket.label}
                        onChange={(e) => onUpdateBucketLabel(bucket.id, e.target.value)}
                        onBlur={() => setEditingBucketId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') setEditingBucketId(null);
                        }}
                        className="w-24 rounded border border-indigo-400 bg-white px-1.5 py-0.5 text-center text-xs font-bold text-slate-900 outline-none dark:bg-slate-800 dark:text-slate-100"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingBucketId(bucket.id)}
                        title="Click to rename bucket"
                        className={`truncate text-sm font-bold tracking-tight hover:underline ${theme.headerText}`}
                      >
                        {bucket.label}
                      </button>
                    )}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${theme.badgeBg} ${theme.badgeText}`}
                    >
                      {count}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                    {anchorCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-medium text-amber-600 dark:text-amber-400">
                        <Star className="h-2.5 w-2.5 fill-amber-400" />
                        {anchorCount}
                      </span>
                    )}
                    {!session.blindMode && avgCycle && (
                      <span title="Average cycle time in this bucket">avg {avgCycle}d</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="sticky top-0 z-20 flex h-10 items-center justify-between border-b border-slate-200/80 bg-white/80 px-6 text-xs text-slate-500 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/85 dark:text-slate-400">
            <span>Relative Sizing Spectrum (Dividers hidden — focus on pure relative order)</span>
            <span className="font-medium text-slate-600 dark:text-slate-300">
              {placedIssues.length} placed on line
            </span>
          </div>
        )}

        {/* Draggable Vertical Scale Dividers */}
        {session.showDividers &&
          session.dividers.map((divX, idx) => {
            const rightBucket = session.buckets[idx + 1];
            const isSplitBoundary = rightBucket?.isSplitZone;
            const isDraggingThis = activeDividerIdx === idx;
            return (
              <div
                key={`divider-${idx}`}
                style={{ left: `${divX}%` }}
                className="pointer-events-none absolute inset-y-0 z-30 -translate-x-1/2"
              >
                <div
                  className={[
                    'h-full border-l-2 transition-colors',
                    isSplitBoundary
                      ? 'border-dashed border-rose-500/85'
                      : isDraggingThis
                        ? 'border-indigo-500'
                        : 'border-dashed border-slate-300 dark:border-slate-700',
                  ].join(' ')}
                />
                {/* Draggable grab handle near the top & bottom */}
                <button
                  type="button"
                  title="Drag to adjust bucket cutoff"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onDividerDragStart();
                    setActiveDividerIdx(idx);
                  }}
                  className={[
                    'pointer-events-auto absolute bottom-[52px] left-1/2 flex h-8 w-5 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-110',
                    isSplitBoundary
                      ? 'border-rose-400 bg-rose-500 text-white'
                      : isDraggingThis
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-indigo-400 dark:hover:text-indigo-300',
                  ].join(' ')}
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}

        {/* Hover Drop Crosshair Indicator */}
        {hoverDropX !== null && (
          <div
            style={{ left: `${hoverDropX}%` }}
            className="pointer-events-none absolute inset-y-0 z-40 -translate-x-1/2"
          >
            <div className="h-full w-0.5 bg-indigo-500/80 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
            <div className="absolute top-14 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-md">
              {hoverBucket ? `Drop in: ${hoverBucket.label}` : `Position ${Math.round(hoverDropX)}%`}
            </div>
            <div className="absolute bottom-[62px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-indigo-600 shadow" />
          </div>
        )}

        {/* Placed Cards Stage */}
        <div
          style={{ minHeight: `${minStackAreaHeight}px` }}
          className="relative flex-1"
        >
          {placedIssues.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/85 px-8 py-6 shadow-sm backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/90">
                <Sparkles className="mx-auto mb-2 h-7 w-7 text-indigo-500 dark:text-indigo-400" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Drag an issue card onto the calibration line below
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                  Start with one familiar ticket in the middle, then place others to the left
                  (simpler) or right (more complex) relative to it.
                </p>
              </div>
            </div>
          )}

          {placedIssues.map((issue) => {
            const pos = layout.positions.get(issue.id);
            if (!pos) return null;
            const bottomPx = BASE_AXIS_OFFSET + pos.row * CARD_ROW_HEIGHT;
            const drift = computePointDrift(issue, session.buckets, session.dividers);
            const bucket = getBucketForX(
              issue.placement.x!,
              session.buckets,
              session.dividers
            );
            const dotTheme = BUCKET_THEMES[bucket.color];
            const isBeingDragged = draggingIssueId === issue.id;

            return (
              <React.Fragment key={issue.id}>
                {/* Subtle vertical stem connecting card to its exact spot on the axis */}
                <div
                  style={{
                    left: `${pos.axisPx}px`,
                    bottom: 0,
                    height: `${bottomPx + 4}px`,
                  }}
                  className={`pointer-events-none absolute w-px -translate-x-1/2 transition-opacity ${
                    isBeingDragged
                      ? 'opacity-20'
                      : issue.isAnchor
                        ? 'bg-amber-400/90'
                        : 'bg-slate-300/80 dark:bg-slate-600/80'
                  }`}
                />
                {/* Axis pin dot */}
                <div
                  style={{ left: `${pos.axisPx}px`, bottom: '-5px' }}
                  className={`pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white shadow-sm dark:border-slate-900 ${
                    issue.isAnchor ? 'bg-amber-500' : dotTheme.dotBg
                  }`}
                />
                {/* Card */}
                <div
                  style={{
                    left: `${pos.leftPx}px`,
                    bottom: `${bottomPx}px`,
                  }}
                  className={`absolute z-20 transition-[bottom] duration-150 ease-out ${
                    selectedIssueId === issue.id ? 'z-30' : ''
                  }`}
                >
                  <IssueMiniCard
                    issue={issue}
                    blindMode={session.blindMode}
                    colorBy={colorBy}
                    drift={drift}
                    variant="canvas"
                    isSelected={selectedIssueId === issue.id}
                    isDragging={isBeingDragged}
                    onPointerDown={onCardPointerDown}
                    onToggleAnchor={onToggleAnchor}
                  />
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* The Calibration Line Axis */}
        <div className="relative z-10 border-t-4 border-slate-800 bg-white/95 px-6 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.04)] dark:border-slate-400 dark:bg-slate-900/95">
          {/* Subtle ruler ticks */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-6">
            {Array.from({ length: 21 }).map((_, i) => (
              <div
                key={i}
                className={`w-px ${
                  i % 5 === 0
                    ? 'h-2.5 bg-slate-400 dark:bg-slate-500'
                    : 'h-1.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span>←</span> Simpler / Smaller / Fast Flow
            </span>
            <span className="hidden text-[11px] font-medium normal-case tracking-normal text-slate-400 dark:text-slate-500 md:inline">
              {colorBy === 'label'
                ? 'Accent bar: Primary Label · Drag cards to calibrate'
                : colorBy === 'originalPoints'
                  ? session.blindMode
                    ? 'Accent bar: Old Story Points (Reveal History to view colors)'
                    : 'Accent bar: Old Story Points · Drag cards to calibrate'
                  : 'Drag cards left or right to calibrate relative complexity · Click any card for details'}
            </span>
            <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              More Complex / Larger / Needs Splitting <span>→</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
