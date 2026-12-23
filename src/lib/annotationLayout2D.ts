import type { Point } from '../types';
import type { Rect } from './geometry';

export interface OpeningAnnotationSeed {
  id: string;
  /** Opening centre in plan metres. */
  anchor: Point;
  tangent: Point;
  normal: Point;
  preferredNormalSign: -1 | 1;
  widthPx: number;
  heightPx?: number;
}

export interface OpeningAnnotationPlacement {
  id: string;
  center: Point;
  bounds: Rect;
  leaderStart: Point;
  leaderEnd: Point;
  displaced: boolean;
}

function intersectionArea(a: Rect, b: Rect, clearance = 0): number {
  const left = Math.max(a.x - clearance, b.x);
  const right = Math.min(a.x + a.width + clearance, b.x + b.width);
  const top = Math.max(a.y - clearance, b.y);
  const bottom = Math.min(a.y + a.depth + clearance, b.y + b.depth);
  return Math.max(0, right - left) * Math.max(0, bottom - top);
}

export function annotationRectsOverlap(a: Rect, b: Rect, clearance = 0): boolean {
  return intersectionArea(a, b, clearance) > 1e-9;
}

function placementBounds(center: Point, widthPx: number, heightPx: number, scale: number): Rect {
  return {
    x: center.x - widthPx / scale / 2,
    y: center.y - 15 / scale,
    width: widthPx / scale,
    depth: heightPx / scale,
  };
}

interface Candidate {
  center: Point;
  bounds: Rect;
  order: number;
  displacementPx: number;
}

/**
 * Deterministic screen-space label packing. It keeps door/window marks legible at fit view,
 * where a nominal 900 mm leaf can be narrower than its fixed-size construction tag.
 */
export function layoutOpeningAnnotations(
  seeds: readonly OpeningAnnotationSeed[],
  scale: number,
  blockers: readonly Rect[] = [],
): Map<string, OpeningAnnotationPlacement> {
  const safeScale = Math.max(1, Number.isFinite(scale) ? scale : 1);
  const placed: Rect[] = [];
  const result = new Map<string, OpeningAnnotationPlacement>();
  const tangentSteps = [0, 1, -1, 2, -2, 3, -3];
  const normalDistancesPx = [18, 44, 70, 96, 126];

  [...seeds].sort((a, b) => a.id.localeCompare(b.id)).forEach((seed) => {
    const widthPx = Math.max(32, seed.widthPx);
    const heightPx = Math.max(38, seed.heightPx ?? 43);
    const tangentStepPx = Math.max(34, widthPx * 0.72);
    const candidates: Candidate[] = [];
    let order = 0;
    ([seed.preferredNormalSign, -seed.preferredNormalSign] as const).forEach((normalSign, sideIndex) => {
      normalDistancesPx.forEach((normalDistancePx) => {
        tangentSteps.forEach((tangentStep) => {
          const tangentDistancePx = tangentStep * tangentStepPx;
          const center = {
            x: seed.anchor.x
              + seed.normal.x * normalSign * normalDistancePx / safeScale
              + seed.tangent.x * tangentDistancePx / safeScale,
            y: seed.anchor.y
              + seed.normal.y * normalSign * normalDistancePx / safeScale
              + seed.tangent.y * tangentDistancePx / safeScale,
          };
          candidates.push({
            center,
            bounds: placementBounds(center, widthPx, heightPx, safeScale),
            order: order += 1,
            displacementPx: Math.hypot(tangentDistancePx, normalDistancePx - 18) + sideIndex * 180,
          });
        });
      });
    });

    const occupied = [...blockers, ...placed];
    const scored = candidates.map((candidate) => ({
      candidate,
      overlap: occupied.reduce((sum, blocker) => sum + intersectionArea(candidate.bounds, blocker, 4 / safeScale), 0),
    }));
    const chosen = scored.find(({ overlap }) => overlap <= 1e-9)?.candidate
      ?? scored.sort((a, b) => a.overlap - b.overlap
        || a.candidate.displacementPx - b.candidate.displacementPx
        || a.candidate.order - b.candidate.order)[0].candidate;
    placed.push(chosen.bounds);

    const dx = chosen.center.x - seed.anchor.x;
    const dy = chosen.center.y - seed.anchor.y;
    const distance = Math.hypot(dx, dy);
    const leaderInset = Math.min(distance, 14 / safeScale);
    const leaderEnd = distance <= 1e-9 ? chosen.center : {
      x: chosen.center.x - dx / distance * leaderInset,
      y: chosen.center.y - dy / distance * leaderInset,
    };
    result.set(seed.id, {
      id: seed.id,
      center: chosen.center,
      bounds: chosen.bounds,
      leaderStart: seed.anchor,
      leaderEnd,
      displaced: chosen.displacementPx > 1,
    });
  });

  return result;
}
