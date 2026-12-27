import Papa from 'papaparse';
import type { CsvColumnMapping, IssueCard } from '../types';

export interface CsvParsePreview {
  headers: string[];
  rows: Record<string, string>[];
  /** Maps canonical base header name (e.g. "Labels") to all deduplicated column names belonging to it. */
  duplicateGroups: Record<string, string[]>;
  totalRows: number;
  suggestedMapping: CsvColumnMapping;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

/**
 * Parses ISO dates, standard JS dates, and common Jira CSV dates like "14/Oct/25 2:30 PM" or "14/Oct/2025 14:30".
 */
export function parseFlexibleDate(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match Jira format: DD/MMM/YY(YY) [HH:MM [AM/PM]]
  const jiraMatch = trimmed.match(
    /^(\d{1,2})\/([A-Za-z]{3})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?/i
  );
  if (jiraMatch) {
    const day = Number(jiraMatch[1]);
    const monthIdx = MONTH_MAP[jiraMatch[2].toLowerCase()];
    let year = Number(jiraMatch[3]);
    if (year < 100) {
      year += year >= 70 ? 1900 : 2000;
    }
    let hours = jiraMatch[4] ? Number(jiraMatch[4]) : 0;
    const minutes = jiraMatch[5] ? Number(jiraMatch[5]) : 0;
    const meridiem = jiraMatch[6]?.toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;

    if (monthIdx !== undefined) {
      const d = new Date(year, monthIdx, day, hours, minutes);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return null;
}

export function computeCycleDays(createdRaw?: string, resolvedRaw?: string): number | null {
  const start = parseFlexibleDate(createdRaw);
  const end = parseFlexibleDate(resolvedRaw);
  if (!start || !end) return null;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return null;
  return Math.max(0.5, Number((diffMs / (1000 * 60 * 60 * 24)).toFixed(1)));
}

function findHeader(headers: string[], patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = headers.find((h) => pattern.test(h.trim()));
    if (match) return match;
  }
  return null;
}

export function suggestColumnMapping(headers: string[]): CsvColumnMapping {
  return {
    key: findHeader(headers, [
      /^issue\s*key$/i,
      /^key$/i,
      /^ticket(\s*id)?$/i,
      /^issue\s*id$/i,
      /^id$/i,
    ]),
    summary: findHeader(headers, [/^summary$/i, /^title$/i, /^name$/i, /^issue$/i, /^subject$/i]),
    description: findHeader(headers, [/^description$/i, /^details$/i, /^body$/i]),
    issueType: findHeader(headers, [/^issue\s*type$/i, /^type$/i, /^category$/i, /^kind$/i]),
    labels: findHeader(headers, [/^labels?$/i, /^tags?$/i, /^component\/?s?$/i]),
    assignee: findHeader(headers, [/^assignee$/i, /^owner$/i, /^developer$/i]),
    originalPoints: findHeader(headers, [
      /custom\s*field\s*\(\s*story\s*points?\s*(estimate)?\s*\)/i,
      /^story\s*points?(\s*estimate)?$/i,
      /^points?$/i,
      /^estimate$/i,
      /^sp$/i,
    ]),
    createdAt: findHeader(headers, [/^created$/i, /^created\s*date$/i, /^started$/i, /^start\s*date$/i]),
    resolvedAt: findHeader(headers, [
      /^resolved$/i,
      /^resolved\s*date$/i,
      /^completed$/i,
      /^done\s*date$/i,
      /^closed$/i,
    ]),
    cycleTimeDays: findHeader(headers, [
      /^cycle\s*time(\s*\(?days\)?)?$/i,
      /^lead\s*time(\s*\(?days\)?)?$/i,
      /^days$/i,
      /^elapsed(\s*days)?$/i,
    ]),
  };
}

/**
 * Parses CSV or TSV text while preserving duplicate column names (common in Jira CSV exports like multiple "Labels" columns).
 */
export function parseCsvPreview(csvText: string): CsvParsePreview {
  const result = Papa.parse<string[]>(csvText.trim(), {
    header: false,
    skipEmptyLines: 'greedy',
  });

  const rawRows = result.data;
  if (!rawRows || rawRows.length === 0) {
    return {
      headers: [],
      rows: [],
      duplicateGroups: {},
      totalRows: 0,
      suggestedMapping: suggestColumnMapping([]),
    };
  }

  const rawHeaderRow = rawRows[0].map((h, i) => (h?.trim() ? h.trim() : `Column ${i + 1}`));
  const seenCounts = new Map<string, number>();
  const uniqueHeaders: string[] = [];
  const duplicateGroups: Record<string, string[]> = {};

  for (const base of rawHeaderRow) {
    const count = (seenCounts.get(base) ?? 0) + 1;
    seenCounts.set(base, count);
    const colName = count === 1 ? base : `${base} (${count})`;
    uniqueHeaders.push(colName);
    if (!duplicateGroups[base]) {
      duplicateGroups[base] = [colName];
    } else {
      duplicateGroups[base].push(colName);
    }
  }

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < rawRows.length; r++) {
    const cells = rawRows[r];
    if (!cells || cells.every((c) => !c || !c.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < uniqueHeaders.length; c++) {
      obj[uniqueHeaders[c]] = (cells[c] ?? '').trim();
    }
    rows.push(obj);
  }

  // Present deduplicated primary headers in mapping suggestions (prefer first occurrence)
  const suggestedMapping = suggestColumnMapping(uniqueHeaders);

  return {
    headers: uniqueHeaders,
    rows,
    duplicateGroups,
    totalRows: rows.length,
    suggestedMapping,
  };
}

function parseOptionalNumber(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function buildIssuesFromCsv(
  preview: CsvParsePreview,
  mapping: CsvColumnMapping
): IssueCard[] {
  const issues: IssueCard[] = [];

  for (let i = 0; i < preview.rows.length; i++) {
    const row = preview.rows[i];
    const summary = mapping.summary ? row[mapping.summary] ?? '' : '';
    const key = mapping.key ? row[mapping.key] ?? '' : '';

    // Skip rows missing both summary and key
    if (!summary && !key) continue;

    // Collect labels from mapped column AND any duplicate columns of the same base name (e.g. Jira's repeated "Labels")
    const labelsSet = new Set<string>();
    if (mapping.labels) {
      const baseName = mapping.labels.replace(/\s+\(\d+\)$/, '');
      const cols = preview.duplicateGroups[baseName] ?? [mapping.labels];
      for (const col of cols) {
        const val = row[col];
        if (!val) continue;
        val
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((lbl) => labelsSet.add(lbl));
      }
    }

    const createdAt = mapping.createdAt ? row[mapping.createdAt] || undefined : undefined;
    const resolvedAt = mapping.resolvedAt ? row[mapping.resolvedAt] || undefined : undefined;
    const directCycle = mapping.cycleTimeDays
      ? parseOptionalNumber(row[mapping.cycleTimeDays])
      : null;
    const cycleTimeDays =
      directCycle !== null ? directCycle : computeCycleDays(createdAt, resolvedAt);

    const originalPoints = mapping.originalPoints
      ? parseOptionalNumber(row[mapping.originalPoints])
      : null;

    issues.push({
      id: `csv-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      key: key || `ITEM-${i + 1}`,
      summary: summary || `(Untitled ${key || `Item ${i + 1}`})`,
      description: mapping.description ? row[mapping.description] || undefined : undefined,
      issueType: mapping.issueType ? row[mapping.issueType] || 'Story' : 'Story',
      labels: Array.from(labelsSet),
      assignee: mapping.assignee ? row[mapping.assignee] || undefined : undefined,
      originalPoints,
      createdAt,
      resolvedAt,
      cycleTimeDays,
      placement: { status: 'unplaced' },
      isAnchor: false,
      notes: '',
    });
  }

  return issues;
}
