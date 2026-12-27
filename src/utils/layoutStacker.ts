import type { IssueCard } from '../types';

export interface CardLayoutPosition {
  id: string;
  /** Exact pixel X on the calibration line corresponding to placement.x (0..100). */
  axisPx: number;
  /** Visual center pixel X of the card (matches axisPx except clamped at the outer edges). */
  centerPx: number;
  leftPx: number;
  row: number;
}

export interface StackLayoutResult {
  positions: Map<string, CardLayoutPosition>;
  maxRows: number;
}

/**
 * Deterministic collision-free vertical stacker for cards along the 0..100 horizontal line.
 * Keeps every card horizontally aligned with its exact drop coordinate on the axis,
 * clamping only at the outermost canvas edges so cards never clip off-screen.
 */
export function computeStackedLayout(
  placedIssues: IssueCard[],
  canvasWidthPx: number,
  cardWidthPx = 176,
  horizontalGapPx = 12,
  edgePaddingPx = 8
): StackLayoutResult {
  const positions = new Map<string, CardLayoutPosition>();
  if (placedIssues.length === 0 || canvasWidthPx <= 0) {
    return { positions, maxRows: 0 };
  }

  const minCenter = edgePaddingPx + cardWidthPx / 2;
  const maxCenter = Math.max(minCenter, canvasWidthPx - edgePaddingPx - cardWidthPx / 2);

  // Sort deterministically by x, then anchors first (so anchors sit near the axis), then key
  const sorted = [...placedIssues].sort((a, b) => {
    const ax = a.placement.x ?? 50;
    const bx = b.placement.x ?? 50;
    if (Math.abs(ax - bx) > 0.001) return ax - bx;
    if (a.isAnchor !== b.isAnchor) return a.isAnchor ? -1 : 1;
    return a.key.localeCompare(b.key);
  });

  // Track occupied visual center X values per row
  const rowCenters: number[][] = [];
  const minDistance = cardWidthPx + horizontalGapPx;

  for (const issue of sorted) {
    const xPct = Math.max(0, Math.min(100, issue.placement.x ?? 50));
    const axisPx = (xPct / 100) * canvasWidthPx;
    const centerPx = Math.max(minCenter, Math.min(maxCenter, axisPx));

    let assignedRow = 0;
    while (true) {
      const existing = rowCenters[assignedRow];
      if (!existing) {
        rowCenters[assignedRow] = [centerPx];
        break;
      }
      const collides = existing.some((otherX) => Math.abs(otherX - centerPx) < minDistance);
      if (!collides) {
        existing.push(centerPx);
        break;
      }
      assignedRow++;
    }

    positions.set(issue.id, {
      id: issue.id,
      axisPx,
      centerPx,
      leftPx: centerPx - cardWidthPx / 2,
      row: assignedRow,
    });
  }

  return {
    positions,
    maxRows: rowCenters.length,
  };
}
