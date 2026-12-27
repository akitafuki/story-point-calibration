export type PlacementStatus = 'unplaced' | 'placed' | 'skipped';

export interface IssuePlacement {
  status: PlacementStatus;
  /** Normalized horizontal position along the calibration line (0..100). */
  x?: number;
}

export interface IssueCard {
  id: string;
  key: string;
  summary: string;
  description?: string;
  issueType?: string;
  labels: string[];
  assignee?: string;
  originalPoints?: number | null;
  createdAt?: string;
  resolvedAt?: string;
  cycleTimeDays?: number | null;
  placement: IssuePlacement;
  isAnchor: boolean;
  notes: string;
}

export type BucketColor =
  | 'emerald'
  | 'teal'
  | 'sky'
  | 'indigo'
  | 'amber'
  | 'orange'
  | 'rose';

export interface ScaleBucket {
  id: string;
  label: string;
  numericValue?: number | null;
  isSplitZone?: boolean;
  color: BucketColor;
}

export type ScalePresetId = 'fibonacci-kanban' | 'tshirt-kanban' | 'pure-kanban';

export type ColorByMode = 'issueType' | 'label' | 'originalPoints';

export interface CalibrationSession {
  id: string;
  name: string;
  blindMode: boolean;
  showDividers: boolean;
  presetId: ScalePresetId;
  buckets: ScaleBucket[];
  /** Sorted x positions (0..100), length = buckets.length - 1. */
  dividers: number[];
  issues: IssueCard[];
  updatedAt: string;
}

export interface CsvColumnMapping {
  key: string | null;
  summary: string | null;
  description: string | null;
  issueType: string | null;
  labels: string | null;
  assignee: string | null;
  originalPoints: string | null;
  createdAt: string | null;
  resolvedAt: string | null;
  cycleTimeDays: string | null;
}
