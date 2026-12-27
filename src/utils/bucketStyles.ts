import type { BucketColor, ColorByMode, IssueCard } from '../types';

export interface BucketTheme {
  bandBg: string;
  headerBg: string;
  headerText: string;
  badgeBg: string;
  badgeText: string;
  dotBg: string;
  border: string;
}

export const BUCKET_COLOR_CYCLE: BucketColor[] = [
  'emerald',
  'teal',
  'sky',
  'indigo',
  'amber',
  'orange',
];

export const BUCKET_THEMES: Record<BucketColor, BucketTheme> = {
  emerald: {
    bandBg: 'bg-emerald-50/45 dark:bg-emerald-950/20',
    headerBg: 'bg-emerald-50/90 dark:bg-emerald-950/50',
    headerText: 'text-emerald-800 dark:text-emerald-300',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-900/70',
    badgeText: 'text-emerald-800 dark:text-emerald-200',
    dotBg: 'bg-emerald-500',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  teal: {
    bandBg: 'bg-teal-50/45 dark:bg-teal-950/20',
    headerBg: 'bg-teal-50/90 dark:bg-teal-950/50',
    headerText: 'text-teal-800 dark:text-teal-300',
    badgeBg: 'bg-teal-100 dark:bg-teal-900/70',
    badgeText: 'text-teal-800 dark:text-teal-200',
    dotBg: 'bg-teal-500',
    border: 'border-teal-200 dark:border-teal-800',
  },
  sky: {
    bandBg: 'bg-sky-50/45 dark:bg-sky-950/20',
    headerBg: 'bg-sky-50/90 dark:bg-sky-950/50',
    headerText: 'text-sky-800 dark:text-sky-300',
    badgeBg: 'bg-sky-100 dark:bg-sky-900/70',
    badgeText: 'text-sky-800 dark:text-sky-200',
    dotBg: 'bg-sky-500',
    border: 'border-sky-200 dark:border-sky-800',
  },
  indigo: {
    bandBg: 'bg-indigo-50/45 dark:bg-indigo-950/20',
    headerBg: 'bg-indigo-50/90 dark:bg-indigo-950/50',
    headerText: 'text-indigo-800 dark:text-indigo-300',
    badgeBg: 'bg-indigo-100 dark:bg-indigo-900/70',
    badgeText: 'text-indigo-800 dark:text-indigo-200',
    dotBg: 'bg-indigo-500',
    border: 'border-indigo-200 dark:border-indigo-800',
  },
  amber: {
    bandBg: 'bg-amber-50/45 dark:bg-amber-950/20',
    headerBg: 'bg-amber-50/90 dark:bg-amber-950/50',
    headerText: 'text-amber-800 dark:text-amber-300',
    badgeBg: 'bg-amber-100 dark:bg-amber-900/70',
    badgeText: 'text-amber-800 dark:text-amber-200',
    dotBg: 'bg-amber-500',
    border: 'border-amber-200 dark:border-amber-800',
  },
  orange: {
    bandBg: 'bg-orange-50/45 dark:bg-orange-950/20',
    headerBg: 'bg-orange-50/90 dark:bg-orange-950/50',
    headerText: 'text-orange-800 dark:text-orange-300',
    badgeBg: 'bg-orange-100 dark:bg-orange-900/70',
    badgeText: 'text-orange-800 dark:text-orange-200',
    dotBg: 'bg-orange-500',
    border: 'border-orange-200 dark:border-orange-800',
  },
  rose: {
    bandBg: 'split-zone-stripes',
    headerBg: 'bg-rose-50/95 dark:bg-rose-950/60',
    headerText: 'text-rose-800 dark:text-rose-300',
    badgeBg: 'bg-rose-100 dark:bg-rose-900/70',
    badgeText: 'text-rose-800 dark:text-rose-200',
    dotBg: 'bg-rose-500',
    border: 'border-rose-300 dark:border-rose-800',
  },
};

export function getIssueTypeStyle(issueType?: string): {
  strip: string;
  badge: string;
  label: string;
} {
  const normalized = (issueType || 'Story').toLowerCase();
  if (normalized.includes('bug') || normalized.includes('defect')) {
    return {
      strip: 'bg-rose-500',
      badge:
        'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
      label: issueType || 'Bug',
    };
  }
  if (normalized.includes('spike') || normalized.includes('research')) {
    return {
      strip: 'bg-violet-500',
      badge:
        'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800',
      label: issueType || 'Spike',
    };
  }
  if (normalized.includes('task') || normalized.includes('chore') || normalized.includes('tech')) {
    return {
      strip: 'bg-sky-500',
      badge:
        'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
      label: issueType || 'Task',
    };
  }
  return {
    strip: 'bg-emerald-500',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
    label: issueType || 'Story',
  };
}

const LABEL_SWATCHES = [
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-cyan-500',
  'bg-fuchsia-500',
  'bg-rose-500',
  'bg-lime-500',
  'bg-orange-500',
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getCardAccentStrip(
  issue: IssueCard,
  colorBy: ColorByMode,
  blindMode: boolean
): string {
  if (colorBy === 'label') {
    const primaryLabel = issue.labels[0];
    if (!primaryLabel) return 'bg-slate-300 dark:bg-slate-600';
    return LABEL_SWATCHES[hashString(primaryLabel.toLowerCase()) % LABEL_SWATCHES.length];
  }

  if (colorBy === 'originalPoints') {
    if (blindMode) return 'bg-slate-300 dark:bg-slate-600';
    const pts = issue.originalPoints;
    if (pts === null || pts === undefined) return 'bg-slate-300 dark:bg-slate-600';
    if (pts <= 1) return 'bg-emerald-500';
    if (pts <= 2) return 'bg-teal-500';
    if (pts <= 3) return 'bg-sky-500';
    if (pts <= 5) return 'bg-indigo-500';
    if (pts <= 8) return 'bg-amber-500';
    return 'bg-rose-500';
  }

  return getIssueTypeStyle(issue.issueType).strip;
}
