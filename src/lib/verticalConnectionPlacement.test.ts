import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { Fixture, FootprintSetV4, Level, Obstacle, Point, StoreProject, VerticalConnection, Wall } from '../types';
import { fixtureBounds, polygonInsideProjectFootprint } from './geometry';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import {
  findVerticalConnectionPlacement,
  verticalConnectionPlacementFootprintsFromDesign,
} from './verticalConnectionPlacement';

const LEVELS: Level[] = [
  { id: 'ground', name: '1F', elevation: 0, height: 3, locked: false },
  { id: 'upper', name: '2F', elevation: 3, height: 3, locked: false },
];

function project(frontage = 12, depth = 10): StoreProject {
  return { ...createDefaultProject('retail'), frontage, depth, shellPolygon: undefined, footprint: undefined };
}

function elevator(
  id: string,
  center: Point,
  overrides: Partial<VerticalConnection> = {},
): VerticalConnection {
  return {
    id,
    name: id,
    kind: 'elevator',
    fromLevelId: 'ground',
    toLevelId: 'upper',
    from: { ...center },
    to: { ...center },
    width: 2,
    depth: 2,
    elevatorSpecification: {
      shaftWidth: 2,
      shaftDepth: 2,
      carClearWidth: 1.4,
      carClearDepth: 1.4,
      doorClearWidth: 0.9,
      frontClearDepth: 1.5,
    },
    direction: 'both',
    accessible: true,
    locked: false,
    ...overrides,
  };
}

function rectangleSet(id: string, x: number, y: number, width: number, depth: number, holes: Point[][] = []): FootprintSetV4 {
  return {
    id,
    regions: [{
      id: `${id}-region`,
      outer: {
        id: `${id}-outer`,
        points: [
          { x, y },
          { x: x + width, y },
          { x: x + width, y: y + depth },
          { x, y: y + depth },
        ],
      },
      holes: holes.map((points, index) => ({ id: `${id}-hole-${index}`, points })),
    }],
  };
}

function envelopePolygon(center: Point, width: number, depth: number): Point[] {
  return [
    { x: center.x - width / 2, y: center.y - depth / 2 },
    { x: center.x + width / 2, y: center.y - depth / 2 },
    { x: center.x + width / 2, y: center.y + depth / 2 },
    { x: center.x - width / 2, y: center.y + depth / 2 },
  ];
}

describe('deterministic vertical connection placement', () => {
  it('moves a second connector away from the centre with at least 300 mm clear separation', () => {
    const existing = elevator('existing', { x: 6, y: 5 });
    const input = {
      project: project(),
      levels: LEVELS,
      existingConnections: [existing],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    } as const;

    const first = findVerticalConnectionPlacement(input);
    const repeated = findVerticalConnectionPlacement(input);

    expect(first).toEqual(repeated);
    expect(first).toMatchObject({ found: true, usedFallback: false, reason: 'placed', clearanceMm: 300 });
    expect(first.point).not.toEqual({ x: 6, y: 5 });
    expect(Number.isInteger(first.point.x * 1_000)).toBe(true);
    expect(Number.isInteger(first.point.y * 1_000)).toBe(true);
    expect(
      Math.abs(first.point.x - 6) >= 2.3
      || Math.abs(first.point.y - 5) >= 2.3,
    ).toBe(true);
  });

  it('uses the persisted full stair envelope, not just its anchor point', () => {
    const existing = elevator('wide-stair', { x: 6, y: 5 }, {
      kind: 'stair',
      width: 2.5,
      depth: 3.44,
      accessible: false,
      elevatorSpecification: undefined,
      stairSpecification: {
        clearWidth: 1.2,
        treadDepth: 0.28,
        riserHeight: 0.167,
        riserCount: 18,
        landingDepth: 1.2,
        guardHeight: 1.1,
      },
    });
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [existing],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });

    expect(result.found).toBe(true);
    expect(
      Math.abs(result.point.x - 6) >= 2.55
      || Math.abs(result.point.y - 5) >= 3.02,
    ).toBe(true);
  });

  it('reserves shaft occupancy at each drifted served-level endpoint instead of the averaged design centre', () => {
    const existing = elevator('drifted-stair', { x: 2, y: 5 }, {
      kind: 'stair',
      from: { x: 2, y: 5 },
      to: { x: 8, y: 5 },
      width: 3,
      depth: 4,
      accessible: false,
      elevatorSpecification: undefined,
      stairSpecification: {
        clearWidth: 1.2,
        treadDepth: 0.28,
        riserHeight: 0.167,
        riserCount: 18,
        landingDepth: 1.2,
        guardHeight: 1.1,
      },
    });
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [existing],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 8, y: 7.4 },
    });

    expect(result.found).toBe(true);
    expect(result.point).not.toEqual({ x: 8, y: 7.4 });
    expect(Number.isInteger(result.point.x * 1_000) && Number.isInteger(result.point.y * 1_000)).toBe(true);
  });

  it('derives a missing legacy envelope from the connector design/proposal', () => {
    const legacy = elevator('legacy', { x: 6, y: 5 }, { width: undefined, depth: undefined });
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [legacy],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });

    expect(result.found).toBe(true);
    expect(Math.abs(result.point.x - 6) >= 2.3 || Math.abs(result.point.y - 5) >= 2.3).toBe(true);
  });

  it('keeps the full envelope inside both per-level v4 footprints and outside a courtyard', () => {
    const floorplan = project();
    const courtyard = [
      { x: 5, y: 4 },
      { x: 7, y: 4 },
      { x: 7, y: 6 },
      { x: 5, y: 6 },
    ];
    floorplan.footprint = {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: rectangleSet('base', 0, 0, 12, 10, [courtyard]),
      levelOverrides: [{
        id: 'upper-override',
        levelId: 'upper',
        footprint: rectangleSet('upper-set', 2, 1, 8, 8, [courtyard]),
      }],
    };

    const result = findVerticalConnectionPlacement({
      project: floorplan,
      levels: LEVELS,
      existingConnections: [],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });
    const polygon = envelopePolygon(result.point, 2, 2);

    expect(result.found).toBe(true);
    expect(result.point).not.toEqual({ x: 6, y: 5 });
    expect(polygonInsideProjectFootprint(polygon, floorplan, 'ground', 0.001)).toBe(true);
    expect(polygonInsideProjectFootprint(polygon, floorplan, 'upper', 0.001)).toBe(true);
  });

  it('avoids the conservative integer-mm AABB of a rotated fixture on a served floor', () => {
    const sofa: Fixture = {
      id: 'rotated-sofa',
      name: 'Rotated sofa',
      kind: 'sofa',
      levelId: 'ground',
      x: 5,
      y: 4,
      width: 2,
      depth: 1,
      rotation: 45,
      color: '#777777',
      locked: false,
    };
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [],
      fixtures: [sofa],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 4.5 },
    });
    const blocker = fixtureBounds(sofa);
    const candidate = {
      left: result.point.x - 1,
      right: result.point.x + 1,
      top: result.point.y - 1,
      bottom: result.point.y + 1,
    };

    expect(result.found).toBe(true);
    expect(result.point).not.toEqual({ x: 6, y: 4.5 });
    expect(
      candidate.right <= blocker.x
      || candidate.left >= blocker.x + blocker.width
      || candidate.bottom <= blocker.y
      || candidate.top >= blocker.y + blocker.depth,
    ).toBe(true);
  });

  it('keeps an elevator lobby clearance footprint clear of a fixture even when the shaft itself is clear', () => {
    const proposed = elevator('proposed', { x: 6, y: 5 });
    const designResult = deriveVerticalConnectionDesign(proposed, LEVELS);
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) return;
    const relativeFootprintsMm = verticalConnectionPlacementFootprintsFromDesign(designResult.design);
    const chair: Fixture = {
      id: 'lobby-chair',
      name: 'Lobby chair',
      kind: 'sofa',
      levelId: 'ground',
      x: 5.4,
      y: 6.1,
      width: 1.2,
      depth: 1,
      rotation: 0,
      color: '#777777',
      locked: false,
    };
    const common = {
      project: project(),
      levels: LEVELS,
      existingConnections: [],
      fixtures: [chair],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    } as const;
    const shaftOnly = findVerticalConnectionPlacement(common);
    const withLobby = findVerticalConnectionPlacement({ ...common, relativeFootprintsMm });

    expect(shaftOnly).toMatchObject({ found: true, point: { x: 6, y: 5 } });
    expect(withLobby.found).toBe(true);
    expect(withLobby.point).not.toEqual({ x: 6, y: 5 });
    const lobby = relativeFootprintsMm.find((footprint) => footprint.id.includes('lobby'));
    expect(lobby).toMatchObject({ offsetYmm: 1_750, widthMm: 2_000, depthMm: 1_500 });
    if (!lobby) return;
    const lobbyBounds = {
      left: withLobby.point.x + lobby.offsetXmm / 1_000 - lobby.widthMm / 2_000,
      right: withLobby.point.x + lobby.offsetXmm / 1_000 + lobby.widthMm / 2_000,
      top: withLobby.point.y + lobby.offsetYmm / 1_000 - lobby.depthMm / 2_000,
      bottom: withLobby.point.y + lobby.offsetYmm / 1_000 + lobby.depthMm / 2_000,
    };
    expect(
      lobbyBounds.right <= chair.x
      || lobbyBounds.left >= chair.x + chair.width
      || lobbyBounds.bottom <= chair.y
      || lobbyBounds.top >= chair.y + chair.depth,
    ).toBe(true);
  });

  it('moves the shaft centre so every lobby rectangle remains inside the served-floor footprint', () => {
    const proposed = elevator('edge-elevator', { x: 6, y: 8.5 });
    const designResult = deriveVerticalConnectionDesign(proposed, LEVELS);
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) return;
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 8.5 },
      relativeFootprintsMm: verticalConnectionPlacementFootprintsFromDesign(designResult.design),
    });

    expect(result.found).toBe(true);
    expect(result.point.y).toBeLessThanOrEqual(7.5);
  });

  it('applies 300 mm connector clearance to existing elevator lobby footprints', () => {
    const existing = elevator('existing-with-lobby', { x: 6, y: 5 });
    const proposed = elevator('new-with-lobby', { x: 6, y: 8 });
    const designResult = deriveVerticalConnectionDesign(proposed, LEVELS);
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) return;
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [existing],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 8 },
      clearance: 0.3,
      relativeFootprintsMm: verticalConnectionPlacementFootprintsFromDesign(designResult.design),
    });

    expect(result.found).toBe(true);
    expect(result.point).not.toEqual({ x: 6, y: 8 });
  });

  it('exports stair shaft and floor/intermediate landing occupancy from the resolver design', () => {
    const stairConnection: VerticalConnection = {
      ...elevator('stair-design', { x: 6, y: 5 }),
      kind: 'stair',
      width: 3,
      depth: 4,
      accessible: false,
      elevatorSpecification: undefined,
      stairSpecification: {
        clearWidth: 1.2,
        treadDepth: 0.28,
        riserHeight: 0.17,
        riserCount: 18,
        landingDepth: 1.2,
        guardHeight: 1.1,
      },
    };
    const designResult = deriveVerticalConnectionDesign(stairConnection, LEVELS);
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) return;
    const footprints = verticalConnectionPlacementFootprintsFromDesign(designResult.design);

    expect(footprints.some((footprint) => footprint.id === 'shaft-required')).toBe(true);
    expect(footprints.filter((footprint) => footprint.id !== 'shaft-required')).toHaveLength(3);
    expect(footprints.every((footprint) => Number.isInteger(footprint.offsetXmm) && Number.isInteger(footprint.offsetYmm))).toBe(true);
  });

  it('avoids obstacles only when their level is served by the new connection', () => {
    const threeLevels = [
      ...LEVELS,
      { id: 'third', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const obstacle = (levelId: string): Obstacle => ({
      id: `column-${levelId}`,
      name: 'Column',
      kind: 'column',
      levelId,
      x: 5,
      y: 4,
      width: 2,
      depth: 2,
      locked: false,
    });
    const unrelated = findVerticalConnectionPlacement({
      project: project(),
      levels: threeLevels,
      existingConnections: [],
      obstacles: [obstacle('third')],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });
    const upperBlocked = findVerticalConnectionPlacement({
      project: project(),
      levels: threeLevels,
      existingConnections: [],
      obstacles: [obstacle('upper')],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });

    expect(unrelated).toMatchObject({ found: true, point: { x: 6, y: 5 } });
    expect(upperBlocked.found).toBe(true);
    expect(upperBlocked.point).not.toEqual({ x: 6, y: 5 });
  });

  it('reserves wall thickness plus at least 150 mm construction clearance on each side', () => {
    const wall: Wall = {
      id: 'partition',
      name: 'Partition',
      levelId: 'ground',
      start: { x: 6, y: 0 },
      end: { x: 6, y: 10 },
      thickness: 0.2,
      height: 3,
      baseOffset: 0,
      phase: 'new',
      locked: false,
    };
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [],
      walls: [wall],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
      wallConstructionClearance: 0.05,
    });

    expect(result.found).toBe(true);
    // Protected wall interval is x=5.75..6.25; a 2 m envelope must finish before or start after it.
    expect(result.point.x <= 4.75 || result.point.x >= 7.25).toBe(true);
  });

  it('keeps the clamped fallback when served-floor fixtures consume every valid candidate', () => {
    const blockingFixture: Fixture = {
      id: 'full-floor-fixture',
      name: 'Full floor blocker',
      kind: 'custom',
      levelId: 'ground',
      x: 0,
      y: 0,
      width: 4,
      depth: 4,
      rotation: 0,
      color: '#777777',
      locked: false,
    };
    const result = findVerticalConnectionPlacement({
      project: project(4, 4),
      levels: LEVELS,
      existingConnections: [],
      fixtures: [blockingFixture],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 2, y: 2 },
    });

    expect(result).toMatchObject({
      found: false,
      usedFallback: true,
      reason: 'no-valid-grid-candidate',
      point: { x: 2, y: 2 },
    });
  });

  it('does not reserve space for a connector that serves entirely different floors', () => {
    const fourLevels: Level[] = [
      ...LEVELS,
      { id: 'third', name: '3F', elevation: 6, height: 3, locked: false },
      { id: 'fourth', name: '4F', elevation: 9, height: 3, locked: false },
    ];
    const upperOnly = elevator('upper-only', { x: 6, y: 5 }, { fromLevelId: 'third', toLevelId: 'fourth' });
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: fourLevels,
      existingConnections: [upperOnly],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });

    expect(result).toMatchObject({ found: true, point: { x: 6, y: 5 } });
  });

  it('falls back to the safely clamped legacy centre when level footprints have no common envelope', () => {
    const floorplan = project();
    floorplan.footprint = {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: rectangleSet('base', 0, 0, 4, 4),
      levelOverrides: [{
        id: 'upper-override',
        levelId: 'upper',
        footprint: rectangleSet('upper-set', 8, 6, 4, 4),
      }],
    };
    const result = findVerticalConnectionPlacement({
      project: floorplan,
      levels: LEVELS,
      existingConnections: [],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });

    expect(result).toMatchObject({
      found: false,
      usedFallback: true,
      reason: 'no-common-bounds',
      point: { x: 6, y: 5 },
    });
  });

  it('is stable after sub-millimetre input noise and existing-connection reordering', () => {
    const connections = [
      elevator('first', { x: 6, y: 5 }),
      elevator('second', { x: 9, y: 5 }),
    ];
    const base = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: connections,
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 5 },
    });
    const noisy = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [...connections].reverse(),
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2.0004,
      depth: 1.9996,
      preferredCenter: { x: 6.0004, y: 4.9996 },
    });

    expect(noisy.point).toEqual(base.point);
    expect(noisy.reason).toBe(base.reason);
  });
});
