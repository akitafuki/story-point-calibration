import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSessionStore } from './store/useSessionStore';
import type { CalibrationSession, ColorByMode, IssueCard } from './types';
import { HeaderBar } from './components/HeaderBar';
import { CalibrationCanvas } from './components/CalibrationCanvas';
import { UnplacedDeck } from './components/UnplacedDeck';
import { IssueDetailDrawer } from './components/IssueDetailDrawer';
import { CsvImportModal } from './components/CsvImportModal';
import { AddIssueModal } from './components/AddIssueModal';
import { ExportModal } from './components/ExportModal';
import { InsightsModal } from './components/InsightsModal';
import { PrintPosterView } from './components/PrintPosterView';
import { IssueMiniCard } from './components/IssueMiniCard';

interface DragState {
  issue: IssueCard;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  centerX: number;
  centerY: number;
  active: boolean;
}

export default function App() {
  const {
    sessions,
    session,
    past,
    future,
    switchSession,
    createNewSession,
    duplicateCurrentSession,
    deleteSession,
    setSessionName,
    toggleBlindMode,
    toggleShowDividers,
    placeIssue,
    unplaceIssue,
    skipIssue,
    restoreSkippedIssue,
    unplaceAllIssues,
    toggleAnchor,
    updateIssue,
    addManualIssue,
    deleteIssue,
    importIssues,
    setDividerPosition,
    commitHistorySnapshot,
    applyScalePreset,
    updateBucketLabel,
    addBucket,
    removeBucket,
    toggleBucketSplitZone,
    loadSampleSession,
    loadSessionSnapshot,
    undo,
    redo,
  } = useSessionStore();

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const dividerStartSnapshotRef = useRef<CalibrationSession | null>(null);

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [colorBy, setColorBy] = useState<ColorByMode>('issueType');
  const [presentationMode, setPresentationMode] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('story-point-calibration-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [insightsModalOpen, setInsightsModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('story-point-calibration-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [hoverDropX, setHoverDropX] = useState<number | null>(null);
  const [isOverDeck, setIsOverDeck] = useState(false);

  const selectedIssue = useMemo(
    () => session.issues.find((i) => i.id === selectedIssueId) ?? null,
    [session.issues, selectedIssueId]
  );

  // Global keyboard shortcuts (outside form fields)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (
          selectedIssueId ||
          importModalOpen ||
          addModalOpen ||
          exportModalOpen ||
          insightsModalOpen
        ) {
          setSelectedIssueId(null);
          setImportModalOpen(false);
          setAddModalOpen(false);
          setExportModalOpen(false);
          setInsightsModalOpen(false);
        } else if (presentationMode) {
          setPresentationMode(false);
        }
        return;
      }

      if (isEditingText) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'b') {
          e.preventDefault();
          toggleBlindMode();
        } else if (lower === 'd') {
          e.preventDefault();
          toggleShowDividers();
        } else if (lower === 'f') {
          e.preventDefault();
          setPresentationMode((p) => !p);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    undo,
    redo,
    toggleBlindMode,
    toggleShowDividers,
    selectedIssueId,
    importModalOpen,
    addModalOpen,
    exportModalOpen,
    insightsModalOpen,
    presentationMode,
  ]);

  const handleCardPointerDown = useCallback((e: React.PointerEvent, issue: IssueCard) => {
    if (e.button !== 0) return;
    e.preventDefault();

    // Preserve exact grab offset for already-placed canvas cards so lifting & dropping has zero jump
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    if (issue.placement.status === 'placed') {
      const rect = e.currentTarget.getBoundingClientRect();
      grabOffsetX = e.clientX - (rect.left + rect.width / 2);
      grabOffsetY = e.clientY - (rect.top + rect.height / 2);
    }

    const initial: DragState = {
      issue,
      startX: e.clientX,
      startY: e.clientY,
      grabOffsetX,
      grabOffsetY,
      centerX: e.clientX - grabOffsetX,
      centerY: e.clientY - grabOffsetY,
      active: false,
    };
    dragRef.current = initial;
    setDragState(initial);
  }, []);

  const isTrackingPointer = dragState !== null;

  // Global pointer move/up handlers bound once per drag interaction (via dragRef)
  useEffect(() => {
    if (!isTrackingPointer) return;

    const computeDropTargets = (pointerX: number, pointerY: number, cardCenterX: number) => {
      const deckRect = deckRef.current?.getBoundingClientRect();
      const overDeck =
        Boolean(deckRect) &&
        pointerY >= deckRect!.top &&
        pointerY <= deckRect!.bottom &&
        pointerX >= deckRect!.left &&
        pointerX <= deckRect!.right;

      if (overDeck) {
        return { overDeck: true, dropX: null };
      }

      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if (canvasRect && canvasRect.width > 0) {
        const pct = ((cardCenterX - canvasRect.left) / canvasRect.width) * 100;
        const clamped = Math.max(1, Math.min(99, pct));
        return { overDeck: false, dropX: clamped };
      }

      return { overDeck: false, dropX: null };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const movedEnough = current.active || Math.hypot(dx, dy) > 5;
      const centerX = e.clientX - current.grabOffsetX;
      const centerY = e.clientY - current.grabOffsetY;

      const next: DragState = {
        ...current,
        centerX,
        centerY,
        active: movedEnough,
      };
      dragRef.current = next;
      setDragState(next);

      if (movedEnough) {
        const { overDeck, dropX } = computeDropTargets(e.clientX, e.clientY, centerX);
        setIsOverDeck(overDeck && current.issue.placement.status === 'placed');
        setHoverDropX(dropX);
      }
    };

    const finishDrag = (e?: PointerEvent) => {
      const current = dragRef.current;
      dragRef.current = null;
      setDragState(null);
      setHoverDropX(null);
      setIsOverDeck(false);

      if (!current || !e) return;

      if (!current.active) {
        // Treat as a click -> open detail drawer
        setSelectedIssueId((prev) => (prev === current.issue.id ? null : current.issue.id));
        return;
      }

      const centerX = e.clientX - current.grabOffsetX;
      const { overDeck, dropX } = computeDropTargets(e.clientX, e.clientY, centerX);
      if (overDeck && current.issue.placement.status === 'placed') {
        unplaceIssue(current.issue.id);
      } else if (dropX !== null) {
        placeIssue(current.issue.id, dropX);
      }
    };

    const handleCancel = () => finishDrag();

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('blur', handleCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('blur', handleCancel);
    };
  }, [isTrackingPointer, placeIssue, unplaceIssue]);

  const handleDividerDragStart = useCallback(() => {
    dividerStartSnapshotRef.current = session;
  }, [session]);

  const handleDividerDrag = useCallback(
    (dividerIndex: number, xPct: number) => {
      if (dividerStartSnapshotRef.current) {
        commitHistorySnapshot(dividerStartSnapshotRef.current);
        dividerStartSnapshotRef.current = null;
      }
      setDividerPosition(dividerIndex, xPct, false);
    },
    [commitHistorySnapshot, setDividerPosition]
  );

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-950">
      <div className="no-print flex h-full flex-col overflow-hidden">
        <HeaderBar
          sessions={sessions}
          session={session}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          zoom={zoom}
          isDark={isDark}
          colorBy={colorBy}
          presentationMode={presentationMode}
          onToggleDark={() => setIsDark((d) => !d)}
          onTogglePresentationMode={() => setPresentationMode((p) => !p)}
          onColorByChange={setColorBy}
          onSwitchSession={(id) => {
            setSelectedIssueId(null);
            switchSession(id);
          }}
          onCreateSession={(name, withSample) => {
            setSelectedIssueId(null);
            createNewSession(name, { withSampleData: withSample });
          }}
          onDuplicateSession={() => {
            setSelectedIssueId(null);
            duplicateCurrentSession();
          }}
          onDeleteSession={(id) => {
            setSelectedIssueId(null);
            deleteSession(id);
          }}
          onSessionNameChange={setSessionName}
          onToggleBlindMode={toggleBlindMode}
          onToggleShowDividers={toggleShowDividers}
          onSelectPreset={applyScalePreset}
          onUpdateBucketLabel={updateBucketLabel}
          onAddBucket={() => addBucket()}
          onRemoveBucket={removeBucket}
          onToggleBucketSplitZone={toggleBucketSplitZone}
          onUndo={undo}
          onRedo={redo}
          onZoomChange={setZoom}
          onOpenInsights={() => setInsightsModalOpen(true)}
          onOpenImport={() => setImportModalOpen(true)}
          onOpenExport={() => setExportModalOpen(true)}
        />

        <CalibrationCanvas
          session={session}
          zoom={zoom}
          colorBy={colorBy}
          selectedIssueId={selectedIssueId}
          draggingIssueId={dragState?.active ? dragState.issue.id : null}
          hoverDropX={hoverDropX}
          canvasRef={canvasRef}
          onCardPointerDown={handleCardPointerDown}
          onToggleAnchor={toggleAnchor}
          onDividerDrag={handleDividerDrag}
          onDividerDragStart={handleDividerDragStart}
          onUpdateBucketLabel={updateBucketLabel}
        />

        {!presentationMode && (
          <UnplacedDeck
            issues={session.issues}
            blindMode={session.blindMode}
            colorBy={colorBy}
            selectedIssueId={selectedIssueId}
            draggingIssueId={dragState?.active ? dragState.issue.id : null}
            isDropTargetActive={isOverDeck}
            deckRef={deckRef}
            onCardPointerDown={handleCardPointerDown}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            onPlaceIssue={placeIssue}
            onSkipIssue={skipIssue}
            onAddCard={() => setAddModalOpen(true)}
            onUnplaceAll={unplaceAllIssues}
            onRestoreSkipped={restoreSkippedIssue}
          />
        )}

        <IssueDetailDrawer
          issue={selectedIssue}
          session={session}
          onClose={() => setSelectedIssueId(null)}
          onToggleAnchor={toggleAnchor}
          onUpdateIssue={updateIssue}
          onPlaceIssue={placeIssue}
          onUnplaceIssue={unplaceIssue}
          onSkipIssue={skipIssue}
          onDeleteIssue={deleteIssue}
        />

        <CsvImportModal
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          onImportIssues={importIssues}
          onLoadSample={loadSampleSession}
          onLoadSessionJson={loadSessionSnapshot}
        />

        <AddIssueModal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onAdd={addManualIssue}
        />

        <ExportModal
          isOpen={exportModalOpen}
          session={session}
          onClose={() => setExportModalOpen(false)}
        />

        <InsightsModal
          isOpen={insightsModalOpen}
          session={session}
          onClose={() => setInsightsModalOpen(false)}
          onRevealHistory={() => {
            if (session.blindMode) toggleBlindMode();
          }}
        />

        {/* Floating Drag Ghost */}
        {dragState?.active && (
          <div
            style={{
              left: `${dragState.centerX}px`,
              top: `${dragState.centerY}px`,
            }}
            className="pointer-events-none fixed z-[100] -translate-x-1/2 -translate-y-1/2"
          >
            <IssueMiniCard
              issue={dragState.issue}
              blindMode={session.blindMode}
              colorBy={colorBy}
              variant="canvas"
              isGhost
            />
          </div>
        )}
      </div>

      {/* Print / Save-as-PDF Baseline Poster */}
      <PrintPosterView session={session} />
    </div>
  );
}
