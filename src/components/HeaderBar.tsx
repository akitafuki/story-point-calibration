import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Check,
  ChevronDown,
  Columns3,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Maximize2,
  Minimize2,
  Moon,
  Palette,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CalibrationSession, ColorByMode, ScalePresetId } from '../types';
import { computePointDrift, SCALE_PRESETS } from '../utils/calibrationMath';

interface HeaderBarProps {
  sessions: CalibrationSession[];
  session: CalibrationSession;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  isDark: boolean;
  colorBy: ColorByMode;
  presentationMode: boolean;
  onToggleDark: () => void;
  onTogglePresentationMode: () => void;
  onColorByChange: (mode: ColorByMode) => void;
  onSwitchSession: (id: string) => void;
  onCreateSession: (name: string, withSampleData: boolean) => void;
  onDuplicateSession: () => void;
  onDeleteSession: (id: string) => void;
  onSessionNameChange: (name: string) => void;
  onToggleBlindMode: () => void;
  onToggleShowDividers: () => void;
  onSelectPreset: (presetId: ScalePresetId) => void;
  onUpdateBucketLabel: (bucketId: string, label: string) => void;
  onAddBucket: () => void;
  onRemoveBucket: (bucketId: string) => void;
  onToggleBucketSplitZone: (bucketId: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomChange: (zoom: number) => void;
  onOpenInsights: () => void;
  onOpenImport: () => void;
  onOpenExport: () => void;
}

const COLOR_BY_LABELS: Record<ColorByMode, string> = {
  issueType: 'Issue Type',
  label: 'Primary Label',
  originalPoints: 'Old Points',
};

export const HeaderBar: React.FC<HeaderBarProps> = ({
  sessions,
  session,
  canUndo,
  canRedo,
  zoom,
  isDark,
  colorBy,
  presentationMode,
  onToggleDark,
  onTogglePresentationMode,
  onColorByChange,
  onSwitchSession,
  onCreateSession,
  onDuplicateSession,
  onDeleteSession,
  onSessionNameChange,
  onToggleBlindMode,
  onToggleShowDividers,
  onSelectPreset,
  onUpdateBucketLabel,
  onAddBucket,
  onRemoveBucket,
  onToggleBucketSplitZone,
  onUndo,
  onRedo,
  onZoomChange,
  onOpenInsights,
  onOpenImport,
  onOpenExport,
}) => {
  const [openMenu, setOpenMenu] = useState<'sessions' | 'scale' | 'color' | null>(null);

  const majorDriftCount = useMemo(() => {
    return session.issues.filter(
      (i) =>
        i.placement.status === 'placed' &&
        computePointDrift(i, session.buckets, session.dividers).level === 'major'
    ).length;
  }, [session.issues, session.buckets, session.dividers]);

  if (presentationMode) {
    return (
      <header className="no-print relative z-40 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {session.name}
          </span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            Presentation Mode
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleBlindMode}
            className={[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold',
              session.blindMode
                ? 'border-slate-300 bg-slate-900 text-white dark:border-slate-600 dark:bg-slate-800'
                : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-600/70 dark:bg-amber-950/60 dark:text-amber-200',
            ].join(' ')}
          >
            {session.blindMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {session.blindMode ? 'Blind' : 'Revealed'}
          </button>

          <button
            type="button"
            onClick={onOpenInsights}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Insights
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onTogglePresentationMode}
            title="Exit Presentation Mode (F or Esc)"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            Exit (F)
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="no-print relative z-40 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      {/* Left: Logo + Multi-Session Switcher + Editable Session Name */}
      <div className="relative flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs dark:bg-indigo-500">
          <SlidersHorizontal className="h-4 w-4" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <input
              type="text"
              value={session.name}
              onChange={(e) => onSessionNameChange(e.target.value)}
              aria-label="Session Name"
              className="w-52 truncate rounded bg-transparent px-1.5 py-0.5 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100 focus:ring-2 focus:ring-indigo-300 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800 dark:focus:ring-indigo-500/50 sm:w-64"
            />
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'sessions' ? null : 'sessions'))}
              title="Switch or manage saved sessions"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <FolderOpen className="h-3 w-3" />
              <span>{sessions.length}</span>
              <ChevronDown className="h-3 w-3" />
            </button>
          </div>
          <p className="px-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Kanban Relative Sizing &amp; Baseline Calibration
          </p>
        </div>

        {/* Sessions Dropdown */}
        {openMenu === 'sessions' && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
            <div className="absolute top-full left-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-1 flex items-center justify-between px-2 py-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Saved Local Sessions ({sessions.length})
                </span>
              </div>

              <div className="max-h-56 space-y-1 overflow-y-auto">
                {sessions.map((s) => {
                  const isActive = s.id === session.id;
                  const placed = s.issues.filter((i) => i.placement.status === 'placed').length;
                  return (
                    <div
                      key={s.id}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-200'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchSession(s.id);
                          setOpenMenu(null);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          {isActive && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          )}
                          <span className="truncate text-xs font-semibold">{s.name}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {placed}/{s.issues.length} placed ·{' '}
                          {new Date(s.updatedAt).toLocaleDateString()}
                        </div>
                      </button>

                      {sessions.length > 1 && (
                        <button
                          type="button"
                          title="Delete session"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm(`Delete session "${s.name}"?`)) {
                              onDeleteSession(s.id);
                            }
                          }}
                          className="rounded p-1 text-slate-400 opacity-0 hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onCreateSession(`Session ${sessions.length + 1}`, false);
                    setOpenMenu(null);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3 w-3" />
                  New Blank
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateSession();
                    setOpenMenu(null);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Copy className="h-3 w-3" />
                  Duplicate
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Center: Blind/Reveal + Scale & Bucket Editor + Color By + Undo/Zoom */}
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Blind Mode vs Reveal History */}
        <button
          type="button"
          onClick={onToggleBlindMode}
          title="Toggle Blind Mode vs Reveal Historical Data (Shortcut: B)"
          className={[
            'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all',
            session.blindMode
              ? 'border-slate-300 bg-slate-900 text-white hover:bg-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
              : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-600/70 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-950',
          ].join(' ')}
        >
          {session.blindMode ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              Blind
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Revealed
              {majorDriftCount > 0 && (
                <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  <AlertCircle className="h-2.5 w-2.5" />
                  {majorDriftCount}
                </span>
              )}
            </>
          )}
        </button>

        {/* Show/Hide Dividers + Scale Preset & Dynamic Bucket Editor */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={onToggleShowDividers}
            title="Toggle Scale Bucket Dividers (Shortcut: D)"
            className={[
              'inline-flex items-center gap-1.5 rounded-l-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
              session.showDividers
                ? 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-700/70 dark:bg-indigo-950/70 dark:text-indigo-200 dark:hover:bg-indigo-900/70'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
            ].join(' ')}
          >
            <Columns3 className="h-3.5 w-3.5" />
            Scale
          </button>
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'scale' ? null : 'scale'))}
            className="rounded-r-lg border border-l-0 border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            title="Change presets or add/remove buckets"
          >
            {session.buckets.length} ▾
          </button>

          {openMenu === 'scale' && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
              <div className="absolute top-full left-0 z-50 mt-1.5 w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Scale Presets
                </div>
                <div className="space-y-1">
                  {(Object.keys(SCALE_PRESETS) as ScalePresetId[]).map((id) => {
                    const preset = SCALE_PRESETS[id];
                    const active = session.presetId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectPreset(id)}
                        className={`flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                          active
                            ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200'
                            : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-xs font-semibold">{preset.name}</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {preset.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Dynamic Bucket Editor */}
                <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <div className="mb-1.5 flex items-center justify-between px-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Customize Buckets ({session.buckets.length})
                    </span>
                    <button
                      type="button"
                      disabled={session.buckets.length >= 9}
                      onClick={onAddBucket}
                      className="inline-flex items-center gap-0.5 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  </div>

                  <div className="max-h-44 space-y-1 overflow-y-auto px-1">
                    {session.buckets.map((bucket) => (
                      <div
                        key={bucket.id}
                        className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 dark:bg-slate-800/70"
                      >
                        <input
                          type="text"
                          value={bucket.label}
                          onChange={(e) => onUpdateBucketLabel(bucket.id, e.target.value)}
                          className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white dark:text-slate-100 dark:focus:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => onToggleBucketSplitZone(bucket.id)}
                          title={
                            bucket.isSplitZone
                              ? 'Unmark as Kanban Split Zone'
                              : 'Mark as Kanban Split Zone'
                          }
                          className={`rounded p-1 transition-colors ${
                            bucket.isSplitZone
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700'
                          }`}
                        >
                          <AlertTriangle className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={session.buckets.length <= 2}
                          onClick={() => onRemoveBucket(bucket.id)}
                          title="Remove bucket"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-25 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Color By Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'color' ? null : 'color'))}
            title="Choose what colors the card accent strip"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Palette className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span className="hidden md:inline">{COLOR_BY_LABELS[colorBy]}</span>
          </button>

          {openMenu === 'color' && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
              <div className="absolute top-full left-0 z-50 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Color Cards By
                </div>
                {(Object.keys(COLOR_BY_LABELS) as ColorByMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onColorByChange(mode);
                      setOpenMenu(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      colorBy === mode
                        ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{COLOR_BY_LABELS[mode]}</span>
                    {colorBy === mode && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Insights Button */}
        <button
          type="button"
          onClick={onOpenInsights}
          title="View Kanban SLE & Calibration Insights"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <BarChart3 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          <span className="hidden lg:inline">Insights</span>
        </button>

        {/* Undo / Redo */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo (Ctrl+Z)"
            className="rounded-l-lg p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="rounded-r-lg p-1.5 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="hidden items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 xl:flex">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.85, Number((zoom - 0.15).toFixed(2))))}
            title="Zoom out"
            className="rounded-l-lg p-1.5 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(1)}
            title="Reset zoom to 100%"
            className="px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(1.75, Number((zoom + 0.15).toFixed(2))))}
            title="Zoom in"
            className="rounded-r-lg p-1.5 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Presentation + Dark Mode + Import & Export */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePresentationMode}
          title="Presentation Mode — fullscreen board for review/screenshots (Shortcut: F)"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleDark}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          Import
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>
      </div>
    </header>
  );
};
