import type { Fixture, Obstacle, Opening, Point, Wall } from '../types';
import { fixturePolygon, polygonBounds, polygonIntersectionArea, rectsOverlap } from './geometry';
import { buildOpeningPlanGeometry } from './openingGeometry2D';

const DEFAULT_MINIMUM_INTERSECTION_AREA_M2 = 1e-6;
const SWING_BLOCKING_OBSTACLE_KINDS = new Set<Obstacle['kind']>(['column', 'equipment', 'blocked']);

export type OpeningSwingBlockerType = 'fixture' | 'obstacle';

export interface OpeningSwingBlockerConflict {
  id: string;
  name: string;
  type: OpeningSwingBlockerType;
  kind: Fixture['kind'] | Obstacle['kind'];
  levelId: string;
  /** Door leaves whose swept sectors overlap this blocker. */
  leafIndices: number[];
  /** Sum of positive overlap areas across the affected leaf sectors. */
  intersectionAreaM2: number;
}

export interface OpeningSwingClearanceConflict {
  openingId: string;
  openingName: string;
  hostWallId: string;
  levelId: string;
  blockers: OpeningSwingBlockerConflict[];
}

export interface OpeningSwingClearanceInput {
  walls: readonly Wall[];
  openings: readonly Opening[];
  fixtures: readonly Fixture[];
  obstacles: readonly Obstacle[];
  /** Positive area threshold keeps edge/corner contact from becoming a collision. */
  minimumIntersectionAreaM2?: number;
}

interface IndexedBlocker {
  id: string;
  name: string;
  type: OpeningSwingBlockerType;
  kind: Fixture['kind'] | Obstacle['kind'];
  levelId: string;
  polygon: Point[];
  bounds: ReturnType<typeof polygonBounds>;
}

function obstaclePolygon(obstacle: Obstacle): Point[] {
  return [
    { x: obstacle.x, y: obstacle.y },
    { x: obstacle.x + obstacle.width, y: obstacle.y },
    { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.depth },
    { x: obstacle.x, y: obstacle.y + obstacle.depth },
  ];
}

function validFootprint(polygon: Point[]): boolean {
  return polygon.length >= 3 && polygon.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}

/**
 * Finds plan-view blockers that occupy the authoritative swept sectors emitted by
 * buildOpeningPlanGeometry. Walls are intentionally not blockers here: the host wall
 * bounds each sector and its shared boundary must never report as a clearance clash.
 */
export function findOpeningSwingClearanceConflicts({
  walls,
  openings,
  fixtures,
  obstacles,
  minimumIntersectionAreaM2 = DEFAULT_MINIMUM_INTERSECTION_AREA_M2,
}: OpeningSwingClearanceInput): OpeningSwingClearanceConflict[] {
  const minimumArea = Math.max(0, Number.isFinite(minimumIntersectionAreaM2) ? minimumIntersectionAreaM2 : DEFAULT_MINIMUM_INTERSECTION_AREA_M2);
  const wallById = new Map(walls.map((wall) => [wall.id, wall] as const));
  const blockersByLevel = new Map<string, IndexedBlocker[]>();
  const addBlocker = (blocker: Omit<IndexedBlocker, 'bounds'>) => {
    if (!validFootprint(blocker.polygon)) return;
    const bounds = polygonBounds(blocker.polygon);
    if (bounds.width <= 0 || bounds.depth <= 0) return;
    const entries = blockersByLevel.get(blocker.levelId) ?? [];
    entries.push({ ...blocker, bounds });
    blockersByLevel.set(blocker.levelId, entries);
  };

  fixtures
    .filter((fixture) => fixture.phase !== 'demolish')
    .forEach((fixture) => addBlocker({
      id: fixture.id,
      name: fixture.name,
      type: 'fixture',
      kind: fixture.kind,
      levelId: fixture.levelId,
      polygon: fixturePolygon(fixture),
    }));
  obstacles
    .filter((obstacle) => SWING_BLOCKING_OBSTACLE_KINDS.has(obstacle.kind))
    .forEach((obstacle) => addBlocker({
      id: obstacle.id,
      name: obstacle.name,
      type: 'obstacle',
      kind: obstacle.kind,
      levelId: obstacle.levelId,
      polygon: obstaclePolygon(obstacle),
    }));

  return openings.flatMap((opening): OpeningSwingClearanceConflict[] => {
    const host = wallById.get(opening.hostWallId);
    if (!host) return [];
    const geometry = buildOpeningPlanGeometry(host, opening);
    if (!geometry || geometry.swingEnvelopes.length === 0) return [];
    const blockers = blockersByLevel.get(host.levelId) ?? [];
    const collisions = new Map<string, OpeningSwingBlockerConflict>();

    geometry.swingEnvelopes.forEach((envelope, leafIndex) => {
      const envelopeBounds = polygonBounds(envelope);
      blockers.forEach((blocker) => {
        if (!rectsOverlap(envelopeBounds, blocker.bounds)) return;
        const intersectionAreaM2 = polygonIntersectionArea(envelope, blocker.polygon);
        if (!(intersectionAreaM2 > minimumArea)) return;
        const key = `${blocker.type}:${blocker.id}`;
        const existing = collisions.get(key);
        if (existing) {
          existing.leafIndices.push(leafIndex);
          existing.intersectionAreaM2 += intersectionAreaM2;
        } else {
          collisions.set(key, {
            id: blocker.id,
            name: blocker.name,
            type: blocker.type,
            kind: blocker.kind,
            levelId: blocker.levelId,
            leafIndices: [leafIndex],
            intersectionAreaM2,
          });
        }
      });
    });

    return collisions.size === 0 ? [] : [{
      openingId: opening.id,
      openingName: opening.name,
      hostWallId: host.id,
      levelId: host.levelId,
      blockers: [...collisions.values()],
    }];
  });
}
