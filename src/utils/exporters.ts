import Papa from 'papaparse';
import type { CalibrationSession, IssueCard } from '../types';
import { computePointDrift, getBucketForX } from './calibrationMath';

export function exportSessionToMarkdown(session: CalibrationSession): string {
  const placed = session.issues
    .filter((i) => i.placement.status === 'placed' && i.placement.x !== undefined)
    .sort((a, b) => (a.placement.x ?? 0) - (b.placement.x ?? 0));

  const lines: string[] = [];
  lines.push(`# ${session.name}`);
  lines.push('');
  lines.push(
    `_Generated on ${new Date().toLocaleDateString()} — ${placed.length} calibrated issues (${placed.filter((i) => i.isAnchor).length} anchor stories)._`
  );
  lines.push('');

  lines.push('## Sizing Baseline & Reference Anchors');
  lines.push('');
  lines.push('| Bucket | Calibrated Count | Avg Cycle Time | Reference Anchor Stories |');
  lines.push('| :--- | :---: | :---: | :--- |');

  for (const bucket of session.buckets) {
    const inBucket = placed.filter(
      (issue) => getBucketForX(issue.placement.x!, session.buckets, session.dividers).id === bucket.id
    );
    const anchors = inBucket.filter((i) => i.isAnchor);
    const cycleDays = inBucket
      .map((i) => i.cycleTimeDays)
      .filter((d): d is number => d !== null && d !== undefined);
    const avgCycle =
      cycleDays.length > 0
        ? `${(cycleDays.reduce((a, b) => a + b, 0) / cycleDays.length).toFixed(1)}d`
        : '—';

    const anchorText =
      anchors.length > 0
        ? anchors.map((a) => `**${a.key}**: ${a.summary}`).join('<br/>')
        : inBucket.length > 0
          ? `_(No anchor pinned — ${inBucket.length} placed)_`
          : '_None_';

    const label = bucket.isSplitZone ? `⚠️ ${bucket.label}` : `**${bucket.label}**`;
    lines.push(`| ${label} | ${inBucket.length} | ${avgCycle} | ${anchorText} |`);
  }

  lines.push('');
  lines.push('## Detailed Anchor & Calibration Notes');
  lines.push('');

  for (const bucket of session.buckets) {
    const inBucket = placed.filter(
      (issue) => getBucketForX(issue.placement.x!, session.buckets, session.dividers).id === bucket.id
    );
    if (inBucket.length === 0) continue;

    lines.push(`### ${bucket.isSplitZone ? '⚠️ ' : ''}${bucket.label}`);
    lines.push('');
    for (const issue of inBucket) {
      const star = issue.isAnchor ? '★ **[ANCHOR]** ' : '';
      const meta: string[] = [];
      if (issue.issueType) meta.push(issue.issueType);
      if (issue.originalPoints !== null && issue.originalPoints !== undefined) {
        meta.push(`Old: ${issue.originalPoints} pts`);
      }
      if (issue.cycleTimeDays !== null && issue.cycleTimeDays !== undefined) {
        meta.push(`Cycle: ${issue.cycleTimeDays}d`);
      }
      const metaSuffix = meta.length > 0 ? ` _(${meta.join(' · ')})_` : '';
      lines.push(`- ${star}\`${issue.key}\` — ${issue.summary}${metaSuffix}`);
      if (issue.notes.trim()) {
        lines.push(`  - **Note:** ${issue.notes.trim()}`);
      }
    }
    lines.push('');
  }

  // Variance insights
  const majorDrifts = placed
    .map((issue) => ({
      issue,
      drift: computePointDrift(issue, session.buckets, session.dividers),
    }))
    .filter((item) => item.drift.level === 'major');

  if (majorDrifts.length > 0) {
    lines.push('## Historical Estimate Drift Highlights');
    lines.push('');
    lines.push(
      'Issues where our past story points differed significantly from the team’s new relative baseline:'
    );
    lines.push('');
    for (const { issue, drift } of majorDrifts) {
      const cycleNote =
        issue.cycleTimeDays !== null && issue.cycleTimeDays !== undefined
          ? ` (actual cycle: ${issue.cycleTimeDays}d)`
          : '';
      lines.push(`- \`${issue.key}\` ${issue.summary} — **${drift.message}**${cycleNote}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function exportSessionToCsv(session: CalibrationSession): string {
  const rows = session.issues.map((issue: IssueCard) => {
    const isPlaced = issue.placement.status === 'placed' && issue.placement.x !== undefined;
    const bucket = isPlaced
      ? getBucketForX(issue.placement.x!, session.buckets, session.dividers)
      : null;

    return {
      Key: issue.key,
      Summary: issue.summary,
      'Issue Type': issue.issueType ?? '',
      'Placement Status': issue.placement.status,
      'Calibrated Bucket': bucket ? bucket.label : '',
      'Needs Split': bucket?.isSplitZone ? 'Yes' : 'No',
      'Spectrum Position (0-100)': isPlaced ? Math.round(issue.placement.x!) : '',
      'Is Anchor': issue.isAnchor ? 'Yes' : 'No',
      'Original Points': issue.originalPoints ?? '',
      'Cycle Time (Days)': issue.cycleTimeDays ?? '',
      Labels: issue.labels.join(', '),
      Assignee: issue.assignee ?? '',
      'Facilitator Notes': issue.notes,
    };
  });

  return Papa.unparse(rows);
}

export function exportSessionToJson(session: CalibrationSession): string {
  return JSON.stringify(session, null, 2);
}

export function parseSessionJson(jsonText: string): CalibrationSession {
  const parsed = JSON.parse(jsonText) as Partial<CalibrationSession>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray(parsed.issues) ||
    !Array.isArray(parsed.buckets) ||
    !Array.isArray(parsed.dividers)
  ) {
    throw new Error('Invalid session file: missing issues, buckets, or dividers.');
  }

  return {
    id: parsed.id || `session-${Date.now()}`,
    name: parsed.name || 'Imported Calibration Session',
    blindMode: Boolean(parsed.blindMode),
    showDividers: parsed.showDividers ?? true,
    presetId: parsed.presetId || 'fibonacci-kanban',
    buckets: parsed.buckets,
    dividers: parsed.dividers,
    issues: parsed.issues,
    updatedAt: new Date().toISOString(),
  };
}

export function generateSampleCsvTemplate(): string {
  const sampleRows = [
    {
      'Issue key': 'TEAM-101',
      Summary: 'Update empty-state copy on search results page',
      'Issue Type': 'Task',
      Description: 'Small static copy update and unit test snapshot refresh.',
      'Story Points': 1,
      Labels: 'frontend, quick-win',
      Assignee: 'Alex',
      Created: '2026-10-01',
      Resolved: '2026-10-02',
    },
    {
      'Issue key': 'TEAM-102',
      Summary: 'Add CSV export button to Reports table',
      'Issue Type': 'Story',
      Description: 'Reuse existing formatter to export filtered rows as CSV.',
      'Story Points': 2,
      Labels: 'frontend, reporting',
      Assignee: 'Sam',
      Created: '2026-10-02',
      Resolved: '2026-10-05',
    },
    {
      'Issue key': 'TEAM-103',
      Summary: 'Fix duplicate webhook delivery on retry timeout',
      'Issue Type': 'Bug',
      Description: 'Add idempotency key check and integration test for retries.',
      'Story Points': 2,
      Labels: 'backend, reliability',
      Assignee: 'Jordan',
      Created: '2026-10-03',
      Resolved: '2026-10-10',
    },
    {
      'Issue key': 'TEAM-104',
      Summary: 'Add cursor pagination to Audit Log API',
      'Issue Type': 'Story',
      Description: 'Replace offset pagination with keyset cursor + DB index migration.',
      'Story Points': 5,
      Labels: 'backend, performance',
      Assignee: 'Taylor',
      Created: '2026-10-04',
      Resolved: '2026-10-09',
    },
    {
      'Issue key': 'TEAM-105',
      Summary: 'Rebuild multi-tenant RBAC permission system across all endpoints',
      'Issue Type': 'Story',
      Description: 'Cross-cutting security migration affecting 30+ routes and frontend guards.',
      'Story Points': 5,
      Labels: 'security, migration',
      Assignee: 'Morgan',
      Created: '2026-09-20',
      Resolved: '2026-10-14',
    },
  ];
  return Papa.unparse(sampleRows);
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
