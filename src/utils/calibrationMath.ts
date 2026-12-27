import type { CalibrationSession, IssueCard, ScaleBucket, ScalePresetId } from '../types';

export interface ScalePreset {
  id: ScalePresetId;
  name: string;
  description: string;
  buckets: ScaleBucket[];
  dividers: number[];
}

export const SCALE_PRESETS: Record<ScalePresetId, ScalePreset> = {
  'fibonacci-kanban': {
    id: 'fibonacci-kanban',
    name: 'Fibonacci + Kanban Split',
    description: '1, 2, 3, 5, 8 points plus a red Kanban "Too Big — Split" zone.',
    buckets: [
      { id: 'b-1', label: '1', numericValue: 1, color: 'emerald' },
      { id: 'b-2', label: '2', numericValue: 2, color: 'teal' },
      { id: 'b-3', label: '3', numericValue: 3, color: 'sky' },
      { id: 'b-5', label: '5', numericValue: 5, color: 'indigo' },
      { id: 'b-8', label: '8', numericValue: 8, color: 'amber' },
      { id: 'b-split', label: 'Too Big → Split', numericValue: 13, isSplitZone: true, color: 'rose' },
    ],
    dividers: [15, 32, 50, 68, 84],
  },
  'tshirt-kanban': {
    id: 'tshirt-kanban',
    name: 'T-Shirt Sizes + Split',
    description: 'S, M, L relative buckets plus a Kanban split boundary.',
    buckets: [
      { id: 't-s', label: 'S', numericValue: 2, color: 'emerald' },
      { id: 't-m', label: 'M', numericValue: 3, color: 'sky' },
      { id: 't-l', label: 'L', numericValue: 5, color: 'amber' },
      { id: 't-split', label: 'Too Big → Split', numericValue: 13, isSplitZone: true, color: 'rose' },
    ],
    dividers: [26, 54, 78],
  },
  'pure-kanban': {
    id: 'pure-kanban',
    name: 'Kanban Right-Sizing',
    description: 'Focused on flow predictability: Fast, Right-Sized, or Needs Splitting.',
    buckets: [
      { id: 'k-fast', label: 'Small / Fast', numericValue: 1, color: 'emerald' },
      { id: 'k-right', label: 'Right-Sized', numericValue: 3, color: 'sky' },
      { id: 'k-split', label: 'Too Big → Split', numericValue: 13, isSplitZone: true, color: 'rose' },
    ],
    dividers: [30, 74],
  },
};

export function clampX(x: number): number {
  return Math.max(1, Math.min(99, Number(x.toFixed(2))));
}

export function getBucketIndexForX(x: number, dividers: number[]): number {
  for (let i = 0; i < dividers.length; i++) {
    if (x < dividers[i]) {
      return i;
    }
  }
  return dividers.length;
}

export function getBucketForX(
  x: number,
  buckets: ScaleBucket[],
  dividers: number[]
): ScaleBucket {
  const index = Math.min(getBucketIndexForX(x, dividers), buckets.length - 1);
  return buckets[index];
}

export interface PointDriftResult {
  level: 'none' | 'aligned' | 'minor' | 'major';
  direction?: 'under' | 'over';
  message?: string;
}

const FIB_ORDER = [0, 0.5, 1, 2, 3, 5, 8, 13, 21];

function nearestFibStep(val: number): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < FIB_ORDER.length; i++) {
    const dist = Math.abs(FIB_ORDER[i] - val);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Compares a card's historical story points against its new calibrated bucket.
 */
export function computePointDrift(
  issue: IssueCard,
  buckets: ScaleBucket[],
  dividers: number[]
): PointDriftResult {
  if (
    issue.placement.status !== 'placed' ||
    issue.placement.x === undefined ||
    issue.originalPoints === null ||
    issue.originalPoints === undefined ||
    Number.isNaN(issue.originalPoints)
  ) {
    return { level: 'none' };
  }

  const bucket = getBucketForX(issue.placement.x, buckets, dividers);
  const newVal = bucket.numericValue;
  if (newVal === null || newVal === undefined) {
    return { level: 'none' };
  }

  const oldStep = nearestFibStep(issue.originalPoints);
  const newStep = nearestFibStep(newVal);
  const stepDiff = newStep - oldStep;

  if (stepDiff === 0) {
    return { level: 'aligned', message: 'Matches past estimate' };
  }

  const absDiff = Math.abs(stepDiff);
  const direction = stepDiff > 0 ? 'under' : 'over';

  if (absDiff >= 2 || (bucket.isSplitZone && issue.originalPoints <= 5)) {
    return {
      level: 'major',
      direction,
      message:
        direction === 'under'
          ? `Was ${issue.originalPoints} → now ${bucket.label} (underestimated)`
          : `Was ${issue.originalPoints} → now ${bucket.label} (overestimated)`,
    };
  }

  return {
    level: 'minor',
    direction,
    message: `Was ${issue.originalPoints} → now ${bucket.label}`,
  };
}

export function computePercentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  const clampedIdx = Math.max(0, Math.min(sorted.length - 1, idx));
  return Number(sorted[clampedIdx].toFixed(1));
}

export interface BucketInsight {
  bucket: ScaleBucket;
  count: number;
  anchorCount: number;
  medianCycle: number | null;
  sle85Cycle: number | null;
  minCycle: number | null;
  maxCycle: number | null;
}

export interface MatrixRow {
  oldPointLabel: string;
  sortValue: number;
  countsByBucketId: Record<string, number>;
  total: number;
}

export interface CalibrationInsights {
  placedCount: number;
  anchorCount: number;
  splitZoneCount: number;
  splitZonePct: number;
  overallMedianCycle: number | null;
  overallSle85Cycle: number | null;
  rightSizedSle85Cycle: number | null;
  bucketStats: BucketInsight[];
  matrixRows: MatrixRow[];
  majorDrifts: { issue: IssueCard; drift: PointDriftResult }[];
}

export function computeCalibrationInsights(session: CalibrationSession): CalibrationInsights {
  const placed = session.issues.filter(
    (i) => i.placement.status === 'placed' && i.placement.x !== undefined
  );

  const bucketedIssues = new Map<string, IssueCard[]>();
  for (const b of session.buckets) {
    bucketedIssues.set(b.id, []);
  }

  let splitZoneCount = 0;
  const allCycles: number[] = [];
  const rightSizedCycles: number[] = [];

  for (const issue of placed) {
    const bucket = getBucketForX(issue.placement.x!, session.buckets, session.dividers);
    bucketedIssues.get(bucket.id)?.push(issue);
    if (bucket.isSplitZone) splitZoneCount++;
    if (issue.cycleTimeDays !== null && issue.cycleTimeDays !== undefined) {
      allCycles.push(issue.cycleTimeDays);
      if (!bucket.isSplitZone) {
        rightSizedCycles.push(issue.cycleTimeDays);
      }
    }
  }

  const bucketStats: BucketInsight[] = session.buckets.map((bucket) => {
    const items = bucketedIssues.get(bucket.id) ?? [];
    const cycles = items
      .map((i) => i.cycleTimeDays)
      .filter((d): d is number => d !== null && d !== undefined);
    return {
      bucket,
      count: items.length,
      anchorCount: items.filter((i) => i.isAnchor).length,
      medianCycle: computePercentile(cycles, 50),
      sle85Cycle: computePercentile(cycles, 85),
      minCycle: cycles.length > 0 ? Math.min(...cycles) : null,
      maxCycle: cycles.length > 0 ? Math.max(...cycles) : null,
    };
  });

  // Build Old Points vs New Bucket matrix
  const matrixMap = new Map<string, MatrixRow>();
  for (const issue of placed) {
    const hasOld = issue.originalPoints !== null && issue.originalPoints !== undefined;
    const label = hasOld ? `${issue.originalPoints} pts` : 'Unpointed';
    const sortValue = hasOld ? issue.originalPoints! : 9999;

    let row = matrixMap.get(label);
    if (!row) {
      row = {
        oldPointLabel: label,
        sortValue,
        countsByBucketId: {},
        total: 0,
      };
      matrixMap.set(label, row);
    }

    const bucket = getBucketForX(issue.placement.x!, session.buckets, session.dividers);
    row.countsByBucketId[bucket.id] = (row.countsByBucketId[bucket.id] ?? 0) + 1;
    row.total++;
  }

  const matrixRows = Array.from(matrixMap.values()).sort((a, b) => a.sortValue - b.sortValue);

  const majorDrifts = placed
    .map((issue) => ({
      issue,
      drift: computePointDrift(issue, session.buckets, session.dividers),
    }))
    .filter((entry) => entry.drift.level === 'major');

  return {
    placedCount: placed.length,
    anchorCount: placed.filter((i) => i.isAnchor).length,
    splitZoneCount,
    splitZonePct: placed.length > 0 ? Math.round((splitZoneCount / placed.length) * 100) : 0,
    overallMedianCycle: computePercentile(allCycles, 50),
    overallSle85Cycle: computePercentile(allCycles, 85),
    rightSizedSle85Cycle: computePercentile(rightSizedCycles, 85),
    bucketStats,
    matrixRows,
    majorDrifts,
  };
}
