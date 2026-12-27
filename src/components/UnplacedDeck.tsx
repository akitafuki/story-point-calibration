import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  GripHorizontal,
  Info,
  LayoutList,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
  Undo2,
} from 'lucide-react';
import type { ColorByMode, IssueCard } from '../types';
import { IssueMiniCard } from './IssueMiniCard';
import { getCardAccentStrip, getIssueTypeStyle } from '../utils/bucketStyles';

interface UnplacedDeckProps {
  issues: IssueCard[];
  blindMode: boolean;
  colorBy: ColorByMode;
  selectedIssueId: string | null;
  draggingIssueId: string | null;
  isDropTargetActive: boolean;
  deckRef: React.RefObject<HTMLDivElement | null>;
  onCardPointerDown: (e: React.PointerEvent, issue: IssueCard) => void;
  onSelectIssue: (id: string) => void;
  onPlaceIssue: (id: string, x: number) => void;
  onSkipIssue: (id: string) => void;
  onAddCard: () => void;
  onUnplaceAll: () => void;
  onRestoreSkipped: (id: string) => void;
}

export const UnplacedDeck: React.FC<UnplacedDeckProps> = ({
  issues,
  blindMode,
  colorBy,
  selectedIssueId,
  draggingIssueId,
  isDropTargetActive,
  deckRef,
  onCardPointerDown,
  onSelectIssue,
  onPlaceIssue,
  onSkipIssue,
  onAddCard,
  onUnplaceAll,
  onRestoreSkipped,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<'unplaced' | 'skipped'>('unplaced');
  const [viewMode, setViewMode] = useState<'strip' | 'spotlight'>('strip');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [search, setSearch] = useState('');

  const unplaced = useMemo(
    () => issues.filter((i) => i.placement.status === 'unplaced'),
    [issues]
  );
  const skipped = useMemo(
    () => issues.filter((i) => i.placement.status === 'skipped'),
    [issues]
  );
  const placedCount = useMemo(
    () => issues.filter((i) => i.placement.status === 'placed').length,
    [issues]
  );

  const visibleIssues = useMemo(() => {
    const source = tab === 'unplaced' ? unplaced : skipped;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (i) =>
        i.key.toLowerCase().includes(q) ||
        i.summary.toLowerCase().includes(q) ||
        i.labels.some((l) => l.toLowerCase().includes(q)) ||
        (i.issueType ?? '').toLowerCase().includes(q)
    );
  }, [tab, unplaced, skipped, search]);

  const safeSpotlightIdx =
    visibleIssues.length > 0 ? Math.min(spotlightIndex, visibleIssues.length - 1) : 0;
  const spotlightIssue = visibleIssues[safeSpotlightIdx] ?? null;

  return (
    <div
      ref={deckRef}
      className={[
        'no-print relative z-30 border-t transition-colors',
        isDropTargetActive
          ? 'border-indigo-400 bg-indigo-50/90 ring-2 ring-inset ring-indigo-300 dark:border-indigo-500 dark:bg-indigo-950/70 dark:ring-indigo-500/50'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
      ].join(' ')}
    >
      {/* Deck Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {collapsed ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            Unplaced Deck
          </button>

          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setTab('unplaced');
                setCollapsed(false);
              }}
              className={`rounded-md px-2.5 py-0.5 transition-colors ${
                tab === 'unplaced'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Queue ({unplaced.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('skipped');
                setCollapsed(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 transition-colors ${
                tab === 'skipped'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <SkipForward className="h-3 w-3" />
              Skipped ({skipped.length})
            </button>
          </div>

          {/* Strip vs Spotlight Mode Toggle */}
          {tab === 'unplaced' && !collapsed && (
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-medium dark:border-slate-700 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setViewMode('strip')}
                title="Show all cards in a scrollable strip"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                  viewMode === 'strip'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-100'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                <LayoutList className="h-3 w-3" />
                Strip
              </button>
              <button
                type="button"
                onClick={() => setViewMode('spotlight')}
                title="Focus on one ticket at a time for team discussion"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition-colors ${
                  viewMode === 'spotlight'
                    ? 'bg-indigo-600 text-white shadow-2xs dark:bg-indigo-500'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                <Crosshair className="h-3 w-3" />
                Spotlight
              </button>
            </div>
          )}

          {isDropTargetActive && (
            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Release to return card to deck
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!collapsed && (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSpotlightIndex(0);
                }}
                placeholder="Filter deck..."
                className="w-40 rounded-lg border border-slate-200 bg-slate-50 py-1 pr-2.5 pl-8 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-indigo-500 dark:focus:bg-slate-900 sm:w-44"
              />
            </div>
          )}

          <button
            type="button"
            onClick={onAddCard}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Card
          </button>

          {placedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Return all ${placedCount} placed cards back to the Unplaced Deck?`
                  )
                ) {
                  onUnplaceAll();
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
              title="Move all placed cards back to the deck to start fresh"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Line
            </button>
          )}
        </div>
      </div>

      {/* Content Area: Strip OR Spotlight OR Skipped */}
      {!collapsed && (
        <>
          {visibleIssues.length === 0 ? (
            <div className="flex min-h-[116px] w-full items-center justify-center px-4 py-4 text-xs text-slate-400 dark:text-slate-500">
              {tab === 'unplaced'
                ? search
                  ? 'No unplaced issues match your filter.'
                  : 'All issues have been placed on the calibration line!'
                : 'No skipped issues.'}
            </div>
          ) : tab === 'skipped' ? (
            <div className="flex min-h-[116px] items-center gap-3 overflow-x-auto px-4 py-3">
              {visibleIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex w-[240px] shrink-0 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {issue.key}
                    </div>
                    <div className="truncate text-xs text-slate-700 dark:text-slate-200">
                      {issue.summary}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreSkipped(issue.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-indigo-950 dark:hover:text-indigo-300"
                  >
                    <Undo2 className="h-3 w-3" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          ) : viewMode === 'spotlight' && spotlightIssue ? (
            <div className="flex min-h-[126px] items-center justify-center gap-4 px-4 py-3">
              {/* Prev Button */}
              <button
                type="button"
                disabled={visibleIssues.length <= 1}
                onClick={() =>
                  setSpotlightIndex(
                    (safeSpotlightIdx - 1 + visibleIssues.length) % visibleIssues.length
                  )
                }
                title="Previous card in queue"
                className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {/* Draggable Spotlight Card */}
              <div
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onPointerDown={(e) => onCardPointerDown(e, spotlightIssue)}
                className={[
                  'flex w-full max-w-2xl cursor-grab select-none touch-none overflow-hidden rounded-xl border border-indigo-200 bg-white shadow-sm transition-all hover:border-indigo-400 hover:shadow-md active:cursor-grabbing dark:border-indigo-800/80 dark:bg-slate-900 dark:hover:border-indigo-500',
                  draggingIssueId === spotlightIssue.id ? 'opacity-30' : 'opacity-100',
                ].join(' ')}
              >
                <div
                  className={`w-1.5 shrink-0 ${getCardAccentStrip(
                    spotlightIssue,
                    colorBy,
                    blindMode
                  )}`}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GripHorizontal className="h-4 w-4 text-slate-400" />
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        {spotlightIssue.key}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${getIssueTypeStyle(spotlightIssue.issueType).badge}`}
                      >
                        {getIssueTypeStyle(spotlightIssue.issueType).label}
                      </span>
                      {spotlightIssue.labels.slice(0, 3).map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      Card {safeSpotlightIdx + 1} of {visibleIssues.length} · Drag up onto line
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {spotlightIssue.summary}
                  </p>

                  {spotlightIssue.description && (
                    <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                      {spotlightIssue.description}
                    </p>
                  )}
                </div>

                {/* Quick Actions */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="flex shrink-0 flex-col justify-center gap-1.5 border-l border-slate-100 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <button
                    type="button"
                    onClick={() => onPlaceIssue(spotlightIssue.id, 50)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Place
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectIssue(spotlightIssue.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Info className="h-3 w-3" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onSkipIssue(spotlightIssue.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                  >
                    <SkipForward className="h-3 w-3" />
                    Skip
                  </button>
                </div>
              </div>

              {/* Next Button */}
              <button
                type="button"
                disabled={visibleIssues.length <= 1}
                onClick={() => setSpotlightIndex((safeSpotlightIdx + 1) % visibleIssues.length)}
                title="Next card in queue"
                className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex min-h-[116px] items-center gap-3 overflow-x-auto px-4 py-3">
              {visibleIssues.map((issue) => (
                <IssueMiniCard
                  key={issue.id}
                  issue={issue}
                  blindMode={blindMode}
                  colorBy={colorBy}
                  variant="deck"
                  isSelected={selectedIssueId === issue.id}
                  isDragging={draggingIssueId === issue.id}
                  onPointerDown={onCardPointerDown}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
