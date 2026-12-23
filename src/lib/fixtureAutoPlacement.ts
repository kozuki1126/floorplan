import type { Fixture, Level, Obstacle, Point, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import { fixturePlacementMode } from './fixturePlacement';
import { fixturePolygon, orientedSegmentRect, polygonInsidePolygon, polygonInsideProjectFootprint, polygonIntersectionArea, zonePolygon } from './geometry';
import { verticalConnectionOccupancyPolygons } from './verticalConnectionPlacement';

export interface FixturePlacementContext {
  project: StoreProject;
  levelId: string;
  levels: readonly Level[];
  fixtures: readonly Fixture[];
  walls: readonly Wall[];
  obstacles: readonly Obstacle[];
  verticalConnections: readonly VerticalConnection[];
  /** When given, positions inside this zone are preferred. */
  hostZone?: Zone;
  /** Search grid in metres. */
  gridStep?: number;
  /**
   * Free space kept around the new fixture, in metres. Defaults to half of a 0.9 m aisle for floor
   * items (so two neighbours leave a walkable passage) and 50 mm for wall/ceiling items; when nothing
   * fits, the search retries with 50 mm before giving up.
   */
  clearance?: number;
  maxCandidates?: number;
}

export interface FixturePlacementResult {
  x: number;
  y: number;
  rotation: number;
  found: boolean;
  /** 'zone' when inside the preferred zone, 'plan' when elsewhere on the level, 'fallback' if no free spot. */
  scope: 'zone' | 'plan' | 'fallback';
}

interface Blocker {
  polygon: Point[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function blocker(polygon: Point[]): Blocker {
  const xs = polygon.map((point) => point.x);
  const ys = polygon.map((point) => point.y);
  return { polygon, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

function rectPolygon(x: number, y: number, width: number, depth: number): Point[] {
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + depth }, { x, y: y + depth }];
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;
/** Top-left corners land on the 50 mm authoring grid, like createFixture. */
const snapCorner = (value: number) => Math.round(value * 20) / 20;

/**
 * Finds the nearest free position for a new floor/wall/ceiling fixture around a preferred centre.
 * A position is free when the fixture (grown by the clearance) lies inside the level footprint,
 * avoids walls, columns/obstacles, stair/EV cores and other fixtures of the same mounting layer.
 * Surface (table-top) items are left to the support-placement logic. Deterministic for a given input.
 */
export function findFreeFixturePlacement(
  fixture: Fixture,
  preferredCenter: Point,
  context: FixturePlacementContext,
): FixturePlacementResult {
  const fallback: FixturePlacementResult = {
    x: round3(snapCorner(preferredCenter.x - fixture.width / 2)),
    y: round3(snapCorner(preferredCenter.y - fixture.depth / 2)),
    rotation: fixture.rotation,
    found: false,
    scope: 'fallback',
  };
  const mode = fixturePlacementMode(fixture);
  if (mode === 'surface') return fallback;
  const { project, levelId } = context;
  const step = context.gridStep ?? 0.25;
  const preferredClearance = context.clearance ?? (mode === 'floor' ? 0.45 : 0.05);
  const clearances = preferredClearance > 0.05 ? [preferredClearance, 0.05] : [preferredClearance];
  const sameLayer = (other: Fixture) => {
    const otherMode = fixturePlacementMode(other);
    if (other.phase === 'demolish' || otherMode === 'surface') return false;
    return mode === 'floor' ? otherMode === 'floor' : otherMode === mode;
  };
  const neighbours = context.fixtures.filter((other) => other.levelId === levelId && other.id !== fixture.id && sameLayer(other));
  // Neighbouring fixtures are grown by the same clearance as the candidate, so two items end up a
  // full aisle (2 × clearance) apart; walls, columns and cores keep a single clearance.
  const grownNeighbours = new Map<number, Blocker[]>();
  const neighbourBlockers = (clearance: number) => {
    let cached = grownNeighbours.get(clearance);
    if (!cached) {
      cached = neighbours.map((other) => blocker(fixturePolygon({
        ...other,
        x: other.x - clearance,
        y: other.y - clearance,
        width: other.width + clearance * 2,
        depth: other.depth + clearance * 2,
      })));
      grownNeighbours.set(clearance, cached);
    }
    return cached;
  };
  const blockers: Blocker[] = [
    ...context.walls.filter((wall) => wall.levelId === levelId && wall.phase !== 'demolish').map((wall) => blocker(orientedSegmentRect(wall.start, wall.end, Math.max(0.04, wall.thickness)))),
    ...(mode === 'ceiling' ? [] : context.obstacles.filter((obstacle) => obstacle.levelId === levelId).map((obstacle) => blocker(rectPolygon(obstacle.x, obstacle.y, obstacle.width, obstacle.depth)))),
    ...(verticalConnectionOccupancyPolygons(context.verticalConnections, context.levels).get(levelId) ?? []).map(blocker),
  ];
  const zoneOutline = context.hostZone ? zonePolygon(context.hostZone) : undefined;

  const fits = (centerX: number, centerY: number, rotation: number, requireZone: boolean, clearance: number): boolean => {
    const grown = { ...fixture, rotation, width: fixture.width + clearance * 2, depth: fixture.depth + clearance * 2, x: centerX - fixture.width / 2 - clearance, y: centerY - fixture.depth / 2 - clearance };
    const body = fixturePolygon({ ...fixture, rotation, x: centerX - fixture.width / 2, y: centerY - fixture.depth / 2 });
    if (!polygonInsideProjectFootprint(body, project, levelId, 0.005)) return false;
    if (requireZone && zoneOutline && !polygonInsidePolygon(body, zoneOutline, 0.005)) return false;
    const polygon = fixturePolygon(grown);
    const xs = polygon.map((point) => point.x);
    const ys = polygon.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    return [...blockers, ...neighbourBlockers(clearance)].every((item) => item.maxX <= minX || item.minX >= maxX || item.maxY <= minY || item.minY >= maxY
      || polygonIntersectionArea(polygon, item.polygon) <= 1e-5);
  };

  const rotations = [fixture.rotation, (fixture.rotation + 90) % 360];
  const radiusLimit = Math.max(project.frontage, project.depth) + 2;
  const maxCandidates = context.maxCandidates ?? 6_000;
  // The selected zone wins over aisle width: try it at every clearance before leaving it.
  const scopes: Array<{ requireZone: boolean; scope: 'zone' | 'plan'; clearance: number }> = [
    ...(zoneOutline ? clearances.map((clearance) => ({ requireZone: true, scope: 'zone' as const, clearance })) : []),
    ...clearances.map((clearance) => ({ requireZone: false, scope: 'plan' as const, clearance })),
  ];
  for (const { requireZone, scope, clearance } of scopes) {
    let inspected = 0;
    for (let ring = 0; ring * step <= radiusLimit && inspected < maxCandidates; ring += 1) {
      const offsets: Array<[number, number]> = [];
      if (ring === 0) offsets.push([0, 0]);
      else {
        for (let index = -ring; index <= ring; index += 1) {
          offsets.push([index, -ring], [index, ring]);
          if (index !== -ring && index !== ring) offsets.push([-ring, index], [ring, index]);
        }
      }
      // Nearest first within a ring; ties broken deterministically.
      offsets.sort((first, second) => Math.hypot(first[0], first[1]) - Math.hypot(second[0], second[1]) || first[1] - second[1] || first[0] - second[0]);
      for (const [dx, dy] of offsets) {
        inspected += 1;
        const cornerX = round3(snapCorner(preferredCenter.x + dx * step - fixture.width / 2));
        const cornerY = round3(snapCorner(preferredCenter.y + dy * step - fixture.depth / 2));
        for (const rotation of rotations) {
          if (fits(cornerX + fixture.width / 2, cornerY + fixture.depth / 2, rotation, requireZone, clearance)) {
            return { x: cornerX, y: cornerY, rotation, found: true, scope };
          }
        }
      }
    }
  }
  return fallback;
}
