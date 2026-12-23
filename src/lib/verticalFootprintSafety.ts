import type { Fixture, Obstacle, Opening, Point, StoreProject, Wall } from '../types';
import { fixturePolygon, orientedSegmentRect, polygonInsideProjectFootprint, polygonIntersectionArea } from './geometry';
import { fixturePlacementMode } from './fixturePlacement';
import {
  resolveVerticalLevelFootprints,
  type VerticalConnectionDesign,
  type VerticalLevelFootprintRole,
} from './verticalCirculationDesign';

const POSITIVE_AREA_M2 = 1e-9;

export type VerticalFootprintSafetyRuleId =
  | 'geometry.vertical.resolved-footprint.outside'
  | 'geometry.vertical.resolved-footprint.fixture-collision'
  | 'geometry.vertical.resolved-footprint.obstacle-collision'
  | 'geometry.vertical.resolved-footprint.wall-collision';

export interface VerticalFootprintSafetyDiagnostic {
  id: string;
  severity: 'error';
  ruleId: VerticalFootprintSafetyRuleId;
  levelId: string;
  sourceConnectionId: string;
  sourceFootprintId: string;
  sourceRole: VerticalLevelFootprintRole;
  sourceSelection: {
    type: 'vertical-connection';
    id: string;
    relatedIds?: string[];
  };
  blocker?: {
    type: 'fixture' | 'obstacle' | 'wall';
    id: string;
  };
  overlapAreaMm2: number;
}

export interface VerticalFootprintSafetyInput {
  project: StoreProject;
  designs: readonly VerticalConnectionDesign[];
  fixtures?: readonly Fixture[];
  obstacles?: readonly Obstacle[];
  walls?: readonly Wall[];
  openings?: readonly Opening[];
  levelId?: string;
}

/**
 * Pure safety audit over the resolver-authored per-level footprints. Shaft envelopes, floor
 * landings and EV lobbies must remain inside each level footprint and require unobstructed
 * positive area against non-demolition floor fixtures, physical obstacles and solid wall segments.
 */
export function analyzeVerticalFootprintSafety(input: VerticalFootprintSafetyInput): VerticalFootprintSafetyDiagnostic[] {
  const footprints = resolveVerticalLevelFootprints(input.designs)
    .filter((footprint) => !input.levelId || footprint.levelId === input.levelId);
  const diagnostics: VerticalFootprintSafetyDiagnostic[] = [];
  footprints.forEach((source) => {
    const sourcePolygon = source.footprint.polygon.map(mmPointToMetres);
    if (!polygonInsideProjectFootprint(sourcePolygon, input.project, source.levelId, 0)) {
      diagnostics.push(diagnostic(source, 'geometry.vertical.resolved-footprint.outside'));
    }

    (input.fixtures ?? [])
      .filter((fixture) => (
        fixture.levelId === source.levelId
        && fixture.phase !== 'demolish'
        && fixturePlacementMode(fixture) === 'floor'
      ))
      .forEach((fixture) => {
        const area = polygonIntersectionArea(sourcePolygon, fixturePolygon(fixture));
        if (area <= POSITIVE_AREA_M2) return;
        diagnostics.push(diagnostic(source, 'geometry.vertical.resolved-footprint.fixture-collision', {
          type: 'fixture',
          id: fixture.id,
        }, area));
      });

    (input.obstacles ?? [])
      .filter((obstacle) => obstacle.levelId === source.levelId && !['door', 'window'].includes(obstacle.kind))
      .forEach((obstacle) => {
        const area = polygonIntersectionArea(sourcePolygon, rectanglePolygon(obstacle));
        if (area <= POSITIVE_AREA_M2) return;
        diagnostics.push(diagnostic(source, 'geometry.vertical.resolved-footprint.obstacle-collision', {
          type: 'obstacle',
          id: obstacle.id,
        }, area));
      });

    (input.walls ?? [])
      .filter((wall) => wall.levelId === source.levelId && wall.phase !== 'demolish')
      .forEach((wall) => {
        const area = solidWallFootprintsAtFloor(wall, input.openings ?? [])
          .reduce((sum, wallPolygon) => sum + polygonIntersectionArea(sourcePolygon, wallPolygon), 0);
        if (area <= POSITIVE_AREA_M2) return;
        diagnostics.push(diagnostic(source, 'geometry.vertical.resolved-footprint.wall-collision', {
          type: 'wall',
          id: wall.id,
        }, area));
      });
  });
  return diagnostics.sort((first, second) => first.id.localeCompare(second.id));
}

function diagnostic(
  source: ReturnType<typeof resolveVerticalLevelFootprints>[number],
  ruleId: VerticalFootprintSafetyRuleId,
  blocker?: VerticalFootprintSafetyDiagnostic['blocker'],
  overlapAreaM2 = 0,
): VerticalFootprintSafetyDiagnostic {
  return {
    id: `vfs_${fnv1a(`${ruleId}|${source.levelId}|${source.sourceConnectionId}|${source.id}|${blocker?.type ?? ''}|${blocker?.id ?? ''}`)}`,
    severity: 'error',
    ruleId,
    levelId: source.levelId,
    sourceConnectionId: source.sourceConnectionId,
    sourceFootprintId: source.id,
    sourceRole: source.sourceRole,
    sourceSelection: { type: 'vertical-connection', id: source.sourceConnectionId },
    blocker,
    overlapAreaMm2: overlapAreaM2 > POSITIVE_AREA_M2 ? Math.max(1, Math.round(overlapAreaM2 * 1_000_000)) : 0,
  };
}

function solidWallFootprintsAtFloor(wall: Wall, openings: readonly Opening[]): Point[][] {
  const slice = { min: 0, max: 0.05 };
  const wallVertical = { min: wall.baseOffset, max: wall.baseOffset + Math.max(0, wall.height) };
  if (wallVertical.max <= slice.min || wallVertical.min >= slice.max) return [];
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  if (length <= 0.001) return [];
  const cuts = openings
    .filter((opening) => opening.hostWallId === wall.id)
    .flatMap((opening) => {
      const openingMin = wall.baseOffset + opening.sillHeight;
      const openingMax = openingMin + opening.height;
      if (openingMin > slice.min + 0.001 || openingMax < slice.max - 0.001) return [];
      return [{
        start: Math.max(0, Math.min(length, opening.offset - opening.width / 2)),
        end: Math.max(0, Math.min(length, opening.offset + opening.width / 2)),
      }];
    })
    .filter((cut) => cut.end - cut.start > 0.001)
    .sort((first, second) => first.start - second.start);
  const merged: Array<{ start: number; end: number }> = [];
  cuts.forEach((cut) => {
    const previous = merged[merged.length - 1];
    if (previous && cut.start <= previous.end + 0.001) previous.end = Math.max(previous.end, cut.end);
    else merged.push({ ...cut });
  });
  const solids: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  merged.forEach((cut) => {
    if (cut.start - cursor > 0.001) solids.push({ start: cursor, end: cut.start });
    cursor = Math.max(cursor, cut.end);
  });
  if (length - cursor > 0.001) solids.push({ start: cursor, end: length });
  const ux = (wall.end.x - wall.start.x) / length;
  const uy = (wall.end.y - wall.start.y) / length;
  return solids.map((solid) => orientedSegmentRect(
    { x: wall.start.x + ux * solid.start, y: wall.start.y + uy * solid.start },
    { x: wall.start.x + ux * solid.end, y: wall.start.y + uy * solid.end },
    Math.max(0.005, wall.thickness),
  ));
}

function rectanglePolygon(rectangle: Pick<Obstacle, 'x' | 'y' | 'width' | 'depth'>): Point[] {
  return [
    { x: rectangle.x, y: rectangle.y },
    { x: rectangle.x + rectangle.width, y: rectangle.y },
    { x: rectangle.x + rectangle.width, y: rectangle.y + rectangle.depth },
    { x: rectangle.x, y: rectangle.y + rectangle.depth },
  ];
}

function mmPointToMetres(point: { xMm: number; yMm: number }): Point {
  return { x: point.xMm / 1_000, y: point.yMm / 1_000 };
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
