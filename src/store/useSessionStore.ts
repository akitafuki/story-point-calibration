import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CalibrationSession, IssueCard, ScaleBucket, ScalePresetId } from '../types';
import { createSampleSession } from '../data/sampleData';
import { clampX, SCALE_PRESETS } from '../utils/calibrationMath';
import { BUCKET_COLOR_CYCLE } from '../utils/bucketStyles';

const MAX_HISTORY = 40;

interface ManualIssueInput {
  key: string;
  summary: string;
  description?: string;
  issueType?: string;
  labels?: string[];
  originalPoints?: number | null;
  cycleTimeDays?: number | null;
}

interface SessionStoreState {
  sessions: CalibrationSession[];
  activeSessionId: string;
  session: CalibrationSession;
  past: CalibrationSession[];
  future: CalibrationSession[];

  // Multi-session actions
  switchSession: (sessionId: string) => void;
  createNewSession: (name: string, options?: { withSampleData?: boolean }) => void;
  duplicateCurrentSession: () => void;
  deleteSession: (sessionId: string) => void;

  // Session & calibration actions
  setSessionName: (name: string) => void;
  toggleBlindMode: () => void;
  toggleShowDividers: () => void;
  placeIssue: (id: string, x: number) => void;
  unplaceIssue: (id: string) => void;
  skipIssue: (id: string) => void;
  restoreSkippedIssue: (id: string) => void;
  unplaceAllIssues: () => void;
  toggleAnchor: (id: string) => void;
  updateIssue: (
    id: string,
    patch: Partial<
      Pick<
        IssueCard,
        'key' | 'summary' | 'description' | 'issueType' | 'notes' | 'originalPoints' | 'cycleTimeDays' | 'labels'
      >
    >
  ) => void;
  addManualIssue: (input: ManualIssueInput) => string;
  deleteIssue: (id: string) => void;
  importIssues: (issues: IssueCard[], mode: 'replace' | 'append') => void;
  setDividerPosition: (dividerIndex: number, x: number, recordHistory?: boolean) => void;
  commitHistorySnapshot: (previousSession: CalibrationSession) => void;
  applyScalePreset: (presetId: ScalePresetId) => void;
  updateBucketLabel: (bucketId: string, label: string) => void;
  addBucket: (label?: string) => void;
  removeBucket: (bucketId: string) => void;
  toggleBucketSplitZone: (bucketId: string) => void;
  loadSampleSession: () => void;
  loadSessionSnapshot: (snapshot: CalibrationSession) => void;
  undo: () => void;
  redo: () => void;
}

function pushHistory(
  past: CalibrationSession[],
  current: CalibrationSession
): CalibrationSession[] {
  const next = [...past, current];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function syncActiveSession(
  sessions: CalibrationSession[],
  updated: CalibrationSession
): CalibrationSession[] {
  const exists = sessions.some((s) => s.id === updated.id);
  if (!exists) return [updated, ...sessions];
  return sessions.map((s) => (s.id === updated.id ? updated : s));
}

function evenlySpacedDividers(bucketCount: number): number[] {
  if (bucketCount <= 1) return [];
  const step = 100 / bucketCount;
  return Array.from({ length: bucketCount - 1 }, (_, i) =>
    Number(((i + 1) * step).toFixed(1))
  );
}

const initialSession = createSampleSession();

export const useSessionStore = create<SessionStoreState>()(
  persist(
    (set) => ({
      sessions: [initialSession],
      activeSessionId: initialSession.id,
      session: initialSession,
      past: [],
      future: [],

      switchSession: (sessionId) =>
        set((state) => {
          const found = state.sessions.find((s) => s.id === sessionId);
          if (!found || found.id === state.activeSessionId) return state;
          return {
            activeSessionId: found.id,
            session: found,
            past: [],
            future: [],
          };
        }),

      createNewSession: (name, options) =>
        set((state) => {
          const id = `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const base = options?.withSampleData
            ? createSampleSession()
            : {
                ...createSampleSession(),
                issues: [],
              };
          const created: CalibrationSession = {
            ...base,
            id,
            name: name.trim() || `Calibration Session ${state.sessions.length + 1}`,
            updatedAt: new Date().toISOString(),
          };
          return {
            sessions: [created, ...state.sessions],
            activeSessionId: created.id,
            session: created,
            past: [],
            future: [],
          };
        }),

      duplicateCurrentSession: () =>
        set((state) => {
          const id = `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const copy: CalibrationSession = {
            ...state.session,
            id,
            name: `${state.session.name} (Copy)`,
            buckets: state.session.buckets.map((b) => ({ ...b })),
            dividers: [...state.session.dividers],
            issues: state.session.issues.map((i) => ({
              ...i,
              labels: [...i.labels],
              placement: { ...i.placement },
            })),
            updatedAt: new Date().toISOString(),
          };
          return {
            sessions: [copy, ...state.sessions],
            activeSessionId: copy.id,
            session: copy,
            past: [],
            future: [],
          };
        }),

      deleteSession: (sessionId) =>
        set((state) => {
          if (state.sessions.length <= 1) return state;
          const remaining = state.sessions.filter((s) => s.id !== sessionId);
          if (remaining.length === 0) return state;
          const nextActive =
            state.activeSessionId === sessionId ? remaining[0] : state.session;
          return {
            sessions: remaining,
            activeSessionId: nextActive.id,
            session: nextActive,
            past: state.activeSessionId === sessionId ? [] : state.past,
            future: state.activeSessionId === sessionId ? [] : state.future,
          };
        }),

      setSessionName: (name) =>
        set((state) => {
          const next = { ...state.session, name, updatedAt: new Date().toISOString() };
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      toggleBlindMode: () =>
        set((state) => {
          const next = {
            ...state.session,
            blindMode: !state.session.blindMode,
            updatedAt: new Date().toISOString(),
          };
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      toggleShowDividers: () =>
        set((state) => {
          const next = {
            ...state.session,
            showDividers: !state.session.showDividers,
            updatedAt: new Date().toISOString(),
          };
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      placeIssue: (id, x) =>
        set((state) => {
          const clamped = clampX(x);
          const nextIssues = state.session.issues.map((issue) =>
            issue.id === id
              ? { ...issue, placement: { status: 'placed' as const, x: clamped } }
              : issue
          );
          const next = {
            ...state.session,
            issues: nextIssues,
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      unplaceIssue: (id) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) =>
              issue.id === id
                ? { ...issue, placement: { status: 'unplaced' as const }, isAnchor: false }
                : issue
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      skipIssue: (id) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) =>
              issue.id === id
                ? { ...issue, placement: { status: 'skipped' as const }, isAnchor: false }
                : issue
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      restoreSkippedIssue: (id) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) =>
              issue.id === id
                ? { ...issue, placement: { status: 'unplaced' as const } }
                : issue
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      unplaceAllIssues: () =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) => ({
              ...issue,
              placement: { status: 'unplaced' as const },
              isAnchor: false,
            })),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      toggleAnchor: (id) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) =>
              issue.id === id ? { ...issue, isAnchor: !issue.isAnchor } : issue
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      updateIssue: (id, patch) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.map((issue) =>
              issue.id === id ? { ...issue, ...patch } : issue
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      addManualIssue: (input) => {
        const newId = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        set((state) => {
          const nextNum = state.session.issues.length + 1;
          const newIssue: IssueCard = {
            id: newId,
            key: input.key.trim() || `ITEM-${nextNum}`,
            summary: input.summary.trim(),
            description: input.description?.trim() || undefined,
            issueType: input.issueType || 'Story',
            labels: input.labels ?? [],
            originalPoints: input.originalPoints ?? null,
            cycleTimeDays: input.cycleTimeDays ?? null,
            placement: { status: 'unplaced' },
            isAnchor: false,
            notes: '',
          };
          const next = {
            ...state.session,
            issues: [newIssue, ...state.session.issues],
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        });
        return newId;
      },

      deleteIssue: (id) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: state.session.issues.filter((i) => i.id !== id),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      importIssues: (issues, mode) =>
        set((state) => {
          const next = {
            ...state.session,
            issues: mode === 'replace' ? issues : [...state.session.issues, ...issues],
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      setDividerPosition: (dividerIndex, x, recordHistory = false) =>
        set((state) => {
          const dividers = [...state.session.dividers];
          if (dividerIndex < 0 || dividerIndex >= dividers.length) return state;

          const minGap = 6;
          const minAllowed = dividerIndex === 0 ? 5 : dividers[dividerIndex - 1] + minGap;
          const maxAllowed =
            dividerIndex === dividers.length - 1 ? 95 : dividers[dividerIndex + 1] - minGap;
          const clamped = Math.max(minAllowed, Math.min(maxAllowed, Number(x.toFixed(1))));

          dividers[dividerIndex] = clamped;

          const next = {
            ...state.session,
            dividers,
            updatedAt: new Date().toISOString(),
          };

          return {
            past: recordHistory ? pushHistory(state.past, state.session) : state.past,
            future: recordHistory ? [] : state.future,
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      commitHistorySnapshot: (previousSession) =>
        set((state) => ({
          past: pushHistory(state.past, previousSession),
          future: [],
        })),

      applyScalePreset: (presetId) =>
        set((state) => {
          const preset = SCALE_PRESETS[presetId];
          const next = {
            ...state.session,
            presetId,
            buckets: preset.buckets.map((b) => ({ ...b })),
            dividers: [...preset.dividers],
            showDividers: true,
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      updateBucketLabel: (bucketId, label) =>
        set((state) => {
          const numericAttempt = Number(label.trim());
          const next = {
            ...state.session,
            buckets: state.session.buckets.map((b) =>
              b.id === bucketId
                ? {
                    ...b,
                    label,
                    numericValue:
                      label.trim() !== '' && Number.isFinite(numericAttempt)
                        ? numericAttempt
                        : b.numericValue,
                  }
                : b
            ),
            updatedAt: new Date().toISOString(),
          };
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      addBucket: (label) =>
        set((state) => {
          if (state.session.buckets.length >= 9) return state;
          const buckets = [...state.session.buckets];
          const lastIsSplit = buckets[buckets.length - 1]?.isSplitZone;
          const insertIdx = lastIsSplit ? buckets.length - 1 : buckets.length;
          const color = BUCKET_COLOR_CYCLE[insertIdx % BUCKET_COLOR_CYCLE.length];
          const newLabel = label?.trim() || `Size ${insertIdx + 1}`;
          const parsedNum = Number(newLabel);

          const newBucket: ScaleBucket = {
            id: `bucket-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            label: newLabel,
            numericValue: Number.isFinite(parsedNum) ? parsedNum : null,
            color,
          };

          buckets.splice(insertIdx, 0, newBucket);
          const next = {
            ...state.session,
            buckets,
            dividers: evenlySpacedDividers(buckets.length),
            showDividers: true,
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      removeBucket: (bucketId) =>
        set((state) => {
          if (state.session.buckets.length <= 2) return state;
          const idx = state.session.buckets.findIndex((b) => b.id === bucketId);
          if (idx === -1) return state;

          const buckets = state.session.buckets.filter((b) => b.id !== bucketId);
          const dividers = [...state.session.dividers];
          // Remove the divider bordering this bucket
          const divToRemove = idx === 0 ? 0 : idx - 1;
          dividers.splice(divToRemove, 1);

          const next = {
            ...state.session,
            buckets,
            dividers,
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      toggleBucketSplitZone: (bucketId) =>
        set((state) => {
          const next = {
            ...state.session,
            buckets: state.session.buckets.map((b, i) => {
              if (b.id !== bucketId) return b;
              const nextSplit = !b.isSplitZone;
              return {
                ...b,
                isSplitZone: nextSplit,
                color: nextSplit
                  ? 'rose'
                  : BUCKET_COLOR_CYCLE[i % BUCKET_COLOR_CYCLE.length],
              };
            }),
            updatedAt: new Date().toISOString(),
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: next,
            sessions: syncActiveSession(state.sessions, next),
          };
        }),

      loadSampleSession: () =>
        set((state) => {
          const fresh = {
            ...createSampleSession(),
            id: state.session.id,
          };
          return {
            past: pushHistory(state.past, state.session),
            future: [],
            session: fresh,
            sessions: syncActiveSession(state.sessions, fresh),
          };
        }),

      loadSessionSnapshot: (snapshot) =>
        set((state) => {
          const existsWithId = state.sessions.some((s) => s.id === snapshot.id);
          const imported: CalibrationSession = {
            ...snapshot,
            id: existsWithId
              ? `session-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
              : snapshot.id,
            updatedAt: new Date().toISOString(),
          };
          return {
            sessions: [imported, ...state.sessions],
            activeSessionId: imported.id,
            session: imported,
            past: [],
            future: [],
          };
        }),

      undo: () =>
        set((state) => {
          if (state.past.length === 0) return state;
          const previous = state.past[state.past.length - 1];
          return {
            session: previous,
            sessions: syncActiveSession(state.sessions, previous),
            past: state.past.slice(0, -1),
            future: [state.session, ...state.future].slice(0, MAX_HISTORY),
          };
        }),

      redo: () =>
        set((state) => {
          if (state.future.length === 0) return state;
          const next = state.future[0];
          return {
            session: next,
            sessions: syncActiveSession(state.sessions, next),
            past: pushHistory(state.past, state.session),
            future: state.future.slice(1),
          };
        }),
    }),
    {
      name: 'story-point-calibration-session-v1',
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
        session: state.session,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<SessionStoreState> | undefined;
        if (!p) return current;
        // Backwards-compatible migration from single-session storage
        if (p.session && (!Array.isArray(p.sessions) || p.sessions.length === 0)) {
          return {
            ...current,
            session: p.session,
            sessions: [p.session],
            activeSessionId: p.session.id,
          };
        }
        const sessions =
          Array.isArray(p.sessions) && p.sessions.length > 0 ? p.sessions : current.sessions;
        const active =
          sessions.find((s) => s.id === p.activeSessionId) ?? p.session ?? sessions[0];
        return {
          ...current,
          sessions,
          activeSessionId: active.id,
          session: active,
        };
      },
    }
  )
);
