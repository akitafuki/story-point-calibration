import { describe, expect, it } from 'vitest';
import { buildIssuesFromCsv, parseCsvPreview, parseFlexibleDate } from '../csvParser';
import { computeStackedLayout } from '../layoutStacker';
import {
  computeCalibrationInsights,
  computePercentile,
  computePointDrift,
  getBucketForX,
  SCALE_PRESETS,
} from '../calibrationMath';
import {
  exportSessionToCsv,
  exportSessionToJson,
  exportSessionToMarkdown,
  generateSampleCsvTemplate,
  parseSessionJson,
} from '../exporters';
import { getCardAccentStrip } from '../bucketStyles';
import { createSampleSession } from '../../data/sampleData';
import { useSessionStore } from '../../store/useSessionStore';

describe('csvParser', () => {
  it('auto-detects Jira-style CSV headers, merges duplicate Labels, and computes cycle time', () => {
    const csv = [
      'Issue key,Summary,Issue Type,Custom field (Story Points),Labels,Labels,Created,Resolved',
      'PROJ-101,"Fix checkout timeout",Bug,2,backend,urgent,"01/Oct/25 9:00 AM","06/Oct/25 9:00 AM"',
      'PROJ-102,"Update button copy",Task,1,frontend,,"10/Oct/25 10:00 AM","11/Oct/25 10:00 AM"',
    ].join('\n');

    const preview = parseCsvPreview(csv);
    expect(preview.totalRows).toBe(2);
    expect(preview.suggestedMapping.key).toBe('Issue key');
    expect(preview.suggestedMapping.summary).toBe('Summary');
    expect(preview.suggestedMapping.originalPoints).toBe('Custom field (Story Points)');

    const issues = buildIssuesFromCsv(preview, preview.suggestedMapping);
    expect(issues).toHaveLength(2);
    expect(issues[0].key).toBe('PROJ-101');
    expect(issues[0].originalPoints).toBe(2);
    expect(issues[0].labels).toEqual(['backend', 'urgent']);
    expect(issues[0].cycleTimeDays).toBe(5);
    expect(issues[1].cycleTimeDays).toBe(1);
  });

  it('parses both Jira dates and ISO dates', () => {
    expect(parseFlexibleDate('14/Oct/25 2:30 PM')).not.toBeNull();
    expect(parseFlexibleDate('2026-10-14')).not.toBeNull();
    expect(parseFlexibleDate('')).toBeNull();
  });

  it('generates a parseable sample CSV template', () => {
    const csv = generateSampleCsvTemplate();
    const preview = parseCsvPreview(csv);
    expect(preview.totalRows).toBe(5);
    expect(preview.suggestedMapping.key).toBe('Issue key');
    expect(preview.suggestedMapping.originalPoints).toBe('Story Points');
  });
});

describe('layoutStacker', () => {
  it('stacks nearby cards into separate rows without horizontal collision', () => {
    const session = createSampleSession();
    const clustered = session.issues.slice(0, 3).map((issue, idx) => ({
      ...issue,
      placement: { status: 'placed' as const, x: 50 + idx * 0.5 },
    }));

    const { positions, maxRows } = computeStackedLayout(clustered, 1200, 176, 12, 8);
    expect(maxRows).toBe(3);
    const rows = Array.from(positions.values()).map((p) => p.row);
    expect(new Set(rows).size).toBe(3);
  });

  it('places cards at their exact dropped pixel coordinate without shifting along the line', () => {
    const session = createSampleSession();
    const issue = {
      ...session.issues[0],
      placement: { status: 'placed' as const, x: 18.5 },
    };

    const { positions } = computeStackedLayout([issue], 1000, 176, 12, 8);
    const pos = positions.get(issue.id)!;
    expect(pos.axisPx).toBeCloseTo(185, 2);
    expect(pos.centerPx).toBeCloseTo(185, 2);
    expect(pos.leftPx).toBeCloseTo(185 - 88, 2);
  });
});

describe('calibrationMath & insights', () => {
  it('assigns buckets correctly and detects major drift when old estimate disagrees strongly', () => {
    const preset = SCALE_PRESETS['fibonacci-kanban'];
    const splitBucket = getBucketForX(92, preset.buckets, preset.dividers);
    expect(splitBucket.isSplitZone).toBe(true);

    const session = createSampleSession();
    const bigTicket = session.issues.find((i) => i.key === 'ENG-425')!;
    const drift = computePointDrift(bigTicket, preset.buckets, preset.dividers);
    expect(drift.level).toBe('major');
    expect(drift.direction).toBe('under');
  });

  it('computes 85th-percentile SLE and split-zone percentages accurately', () => {
    expect(computePercentile([1, 2, 5, 8, 26], 50)).toBe(5);
    expect(computePercentile([1, 2, 5, 8, 26], 85)).toBe(26);

    const session = createSampleSession();
    const insights = computeCalibrationInsights(session);
    expect(insights.placedCount).toBe(5);
    expect(insights.splitZoneCount).toBe(1);
    expect(insights.splitZonePct).toBe(20);
    expect(insights.rightSizedSle85Cycle).toBe(8);
    expect(insights.matrixRows.length).toBeGreaterThan(0);
  });
});

describe('bucketStyles color-by', () => {
  it('hides old story point accent colors in Blind Mode and reveals them otherwise', () => {
    const session = createSampleSession();
    const issue = session.issues[0];
    expect(getCardAccentStrip(issue, 'originalPoints', true)).toContain('slate');
    expect(getCardAccentStrip(issue, 'originalPoints', false)).toContain('emerald');
    expect(getCardAccentStrip(issue, 'label', true)).not.toContain('slate');
  });
});

describe('sessionStore multi-session & dynamic buckets', () => {
  it('supports adding/removing buckets and switching sessions cleanly', () => {
    const store = useSessionStore.getState();
    const initialCount = store.session.buckets.length;

    store.addBucket('13');
    expect(useSessionStore.getState().session.buckets.length).toBe(initialCount + 1);
    expect(useSessionStore.getState().session.dividers.length).toBe(initialCount);

    const addedBucket = useSessionStore.getState().session.buckets.find((b) => b.label === '13')!;
    store.removeBucket(addedBucket.id);
    expect(useSessionStore.getState().session.buckets.length).toBe(initialCount);

    store.createNewSession('Team Beta');
    expect(useSessionStore.getState().sessions.length).toBeGreaterThanOrEqual(2);
    expect(useSessionStore.getState().session.name).toBe('Team Beta');
  });
});

describe('exporters', () => {
  it('exports Markdown, CSV, and round-trips JSON session snapshots', () => {
    const session = createSampleSession();
    const md = exportSessionToMarkdown(session);
    expect(md).toContain('# Kanban Transition');
    expect(md).toContain('ENG-401');
    expect(md).toContain('Too Big → Split');

    const csv = exportSessionToCsv(session);
    expect(csv).toContain('Calibrated Bucket');
    expect(csv).toContain('ENG-425');

    const json = exportSessionToJson(session);
    const restored = parseSessionJson(json);
    expect(restored.issues).toHaveLength(session.issues.length);
    expect(restored.buckets).toHaveLength(session.buckets.length);
  });
});
