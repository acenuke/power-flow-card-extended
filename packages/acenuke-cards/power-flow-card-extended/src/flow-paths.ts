export type Point = { x: number; y: number };

/**
 * Path length (in px) that a dot travels in exactly `duration` seconds.
 * Durations from computeFlowRate are expressed per this reference length so that
 * two flows carrying the same power move at the same visual speed, whatever
 * the length of their path.
 */
export const REFERENCE_PATH_LENGTH = 100;

/** Distance between two consecutive dots on the same path, in px. */
export const DOT_SPACING = 140;

/** Remove duplicate and collinear points so corner rounding never divides by zero. */
export const cleanPoints = (points: Point[]): Point[] => {
  if (points.length < 2) return points;
  const deduped: Point[] = [points[0]!];
  for (const curr of points.slice(1)) {
    const prev = deduped[deduped.length - 1]!;
    if (Math.abs(curr.x - prev.x) < 0.1 && Math.abs(curr.y - prev.y) < 0.1) continue;
    deduped.push(curr);
  }
  if (deduped.length < 3) return deduped;
  const result: Point[] = [deduped[0]!];
  for (let i = 1; i < deduped.length - 1; i++) {
    const prev = result[result.length - 1]!;
    const curr = deduped[i]!;
    const next = deduped[i + 1]!;
    const isCollinearX = Math.abs(prev.x - curr.x) < 0.1 && Math.abs(curr.x - next.x) < 0.1;
    const isCollinearY = Math.abs(prev.y - curr.y) < 0.1 && Math.abs(curr.y - next.y) < 0.1;
    if (isCollinearX || isCollinearY) continue;
    result.push(curr);
  }
  result.push(deduped[deduped.length - 1]!);
  return result;
};

/** Stepped (orthogonal) path through `points` with rounded corners. */
export const drawRoundedSteppedPath = (points: Point[], radius = 8): string => {
  const pts = cleanPoints(points);
  if (pts.length < 2) return "";
  let d = `M ${pts[0]!.x},${pts[0]!.y}`;
  for (let i = 1; i < pts.length; i++) {
    const pPrev = pts[i - 1]!;
    const pCurr = pts[i]!;
    const pNext = pts[i + 1];
    if (!pNext) {
      d += ` L ${pCurr.x},${pCurr.y}`;
      continue;
    }
    const dx1 = pCurr.x - pPrev.x;
    const dy1 = pCurr.y - pPrev.y;
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = pNext.x - pCurr.x;
    const dy2 = pNext.y - pCurr.y;
    const len2 = Math.hypot(dx2, dy2);
    const r = Math.min(radius, len1 / 2, len2 / 2);
    const xStart = pCurr.x - (dx1 / len1) * r;
    const yStart = pCurr.y - (dy1 / len1) * r;
    const xEnd = pCurr.x + (dx2 / len2) * r;
    const yEnd = pCurr.y + (dy2 / len2) * r;
    d += ` L ${xStart},${yStart} Q ${pCurr.x},${pCurr.y} ${xEnd},${yEnd}`;
  }
  return d;
};

/** Length of the polyline through `points` (a close upper bound of the rounded path length). */
export const polylineLength = (points: Point[]): number => {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  }
  return length;
};

/**
 * Timing for the dots of one path: the time to travel the whole path at the speed
 * implied by `baseDuration`, and how many evenly spaced dots keep the density constant.
 */
export const dotTiming = (
  baseDuration: number,
  pathLength: number
): { duration: number; count: number } => {
  const length = Math.max(pathLength, 1);
  const duration = Math.round(((baseDuration * length) / REFERENCE_PATH_LENGTH) * 100) / 100;
  const count = Math.max(1, Math.min(4, Math.round(length / DOT_SPACING)));
  return { duration, count };
};
