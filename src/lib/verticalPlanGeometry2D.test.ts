import { describe, expect, it } from 'vitest';
import type { Level, VerticalConnection } from '../types';
import { pointToPolygonDistance, polygonDistance, polygonIntersectionArea } from './geometry';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { resolveVerticalPlanDiagnosticMm, resolveVerticalPlanGeometryMm } from './verticalPlanGeometry2D';

const LEVELS: Level[] = [
  { id: 'level-0', name: '1F', elevation: 0, height: 3.6, locked: false },
  { id: 'level-1', name: '2F', elevation: 3.6, height: 3.4, locked: false },
  { id: 'level-2', name: '3F', elevation: 7, height: 3.2, locked: false },
];

function stair(patch: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'stair-main', name: 'Main stair', kind: 'stair',
    fromLevelId: 'level-0', toLevelId: 'level-2',
    from: { x: 3.1254, y: 4.2346 }, to: { x: 3.1254, y: 4.2346 },
    width: 2.5, depth: 4,
    stairSpecification: {
      clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18,
      riserCount: 40, landingDepth: 1.2, guardHeight: 1.1,
    },
    direction: 'both', accessible: false, locked: false,
    ...patch,
  };
}

function elevator(patch: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'elevator-main', name: 'Main elevator', kind: 'elevator',
    fromLevelId: 'level-0', toLevelId: 'level-2',
    from: { x: 6, y: 4 }, to: { x: 6.02, y: 4 },
    width: 2.2, depth: 2.4,
    elevatorSpecification: {
      shaftWidth: 2.2, shaftDepth: 2.4, carClearWidth: 1.4,
      carClearDepth: 1.3, doorClearWidth: 1, frontClearDepth: 1.5,
    },
    direction: 'both', accessible: true, locked: false,
    ...patch,
  };
}

describe('shared 2D vertical plan geometry', () => {
  it('projects a 1F-to-3F stair on the intermediate 2F with an UP/DN two-flight symbol', () => {
    const connection = stair();
    const designResult = deriveVerticalConnectionDesign(connection, LEVELS);
    const ground = resolveVerticalPlanGeometryMm(connection, designResult, 'level-0', LEVELS);
    const middle = resolveVerticalPlanGeometryMm(connection, designResult, 'level-1', LEVELS);
    const top = resolveVerticalPlanGeometryMm(connection, designResult, 'level-2', LEVELS);

    expect(designResult.ok).toBe(true);
    expect(ground).toMatchObject({ kind: 'stair', travel: 'up', travelLabel: 'UP', servedLevelIndex: 0, servedLevelCount: 3 });
    expect(middle).toMatchObject({ kind: 'stair', travel: 'both', travelLabel: 'UP/DN', servedLevelIndex: 1, servedLevelCount: 3 });
    expect(top).toMatchObject({ kind: 'stair', travel: 'down', travelLabel: 'DN', servedLevelIndex: 2, servedLevelCount: 3 });
    expect(middle?.adjacentLevelNames).toEqual({ down: '1F', up: '3F' });
    if (middle?.kind !== 'stair') throw new Error('expected stair projection');
    expect(middle.flights).toHaveLength(2);
    expect(middle.direction.arrowheads.map((head) => head.travel)).toEqual(['up', 'down']);
    expect(middle.envelope.polygon).toEqual([
      { xMm: 1_875, yMm: 2_235 }, { xMm: 4_375, yMm: 2_235 },
      { xMm: 4_375, yMm: 6_235 }, { xMm: 1_875, yMm: 6_235 },
    ]);
    expect(allNumbers(middle).every(Number.isInteger)).toBe(true);
  });

  it('uses elevation and canTravelDown rather than endpoint role for a reverse-authored 3F-to-1F connector', () => {
    const connection = stair({
      fromLevelId: 'level-2', toLevelId: 'level-0',
      from: { x: 3.1254, y: 4.2346 }, to: { x: 3.1254, y: 4.2346 },
      direction: 'from-to',
    });
    const designResult = deriveVerticalConnectionDesign(connection, LEVELS);
    const projections = LEVELS.map((level) => resolveVerticalPlanGeometryMm(connection, designResult, level.id, LEVELS));

    expect(designResult.ok && designResult.design.travel).toEqual({ canTravelUp: false, canTravelDown: true, sourceDirection: 'from-to' });
    expect(projections.map((projection) => projection?.travelLabel)).toEqual(['DN', 'DN', 'DN']);
    expect(projections.map((projection) => projection?.travel)).toEqual(['down', 'down', 'down']);
    expect(projections[1]).toMatchObject({ adjacentLevelNames: { down: '1F' } });
  });

  it('rotates shaft, landing, flights, treads and arrows by the same -90 degree design transform', () => {
    const connection = stair({ from: { x: 3, y: 4 }, to: { x: 6, y: 4 } });
    const designResult = deriveVerticalConnectionDesign(connection, LEVELS);
    const geometry = resolveVerticalPlanGeometryMm(connection, designResult, 'level-1', LEVELS);

    expect(geometry).toMatchObject({ kind: 'stair', point: { xMm: 4_543, yMm: 4_000 } });
    if (geometry?.kind !== 'stair') throw new Error('expected stair projection');
    expect(geometry.envelope.rotationMilliDegrees).toBe(-90_000);
    expect(geometry.requiredShaft.rotationMilliDegrees).toBe(-90_000);
    expect(geometry.intermediateLanding!.rotationMilliDegrees).toBe(-90_000);
    expect(geometry.flights.every((flight) => flight.footprint.rotationMilliDegrees === -90_000)).toBe(true);
    expect(geometry.flights.flatMap((flight) => flight.treads).every((tread) => tread.start.xMm === tread.end.xMm)).toBe(true);
    expect(geometry.direction.path[0].yMm).toBe(geometry.direction.path[1].yMm);
    expect(allNumbers(geometry).every(Number.isInteger)).toBe(true);
  });

  it('keeps each flight in edge contact with the +localY resolver landing without positive-area overlap at ±90 degrees', () => {
    const cases: VerticalConnection[] = [
      stair({ id: 'stair-minus-90', from: { x: 3, y: 4 }, to: { x: 6, y: 4 } }),
      stair({
        id: 'stair-plus-90-reverse',
        fromLevelId: 'level-2', toLevelId: 'level-0',
        from: { x: 6, y: 4 }, to: { x: 3, y: 4 },
        direction: 'from-to',
      }),
    ];
    cases.forEach((connection, index) => {
      const result = deriveVerticalConnectionDesign(connection, LEVELS);
      const geometry = resolveVerticalPlanGeometryMm(connection, result, 'level-1', LEVELS);
      if (geometry?.kind !== 'stair') throw new Error('expected stair projection');
      expect(geometry.envelope.rotationMilliDegrees).toBe(index === 0 ? -90_000 : 90_000);
      expect(geometry.travelLabel).toBe(index === 0 ? 'UP/DN' : 'DN');
      const landing = metresPolygon(geometry.intermediateLanding!.polygon);
      geometry.flights.forEach((flight) => {
        const footprint = metresPolygon(flight.footprint.polygon);
        expect(polygonIntersectionArea(landing, footprint), `${connection.id}:${flight.id}:overlap`).toBeCloseTo(0, 10);
        expect(polygonDistance(landing, footprint), `${connection.id}:${flight.id}:contact`).toBeCloseTo(0, 6);
      });
      const landingCenter = geometry.intermediateLanding!.center;
      const localPositiveSide = index === 0
        ? landingCenter.xMm > geometry.point.xMm
        : landingCenter.xMm < geometry.point.xMm;
      expect(localPositiveSide).toBe(true);
    });
  });

  it('keeps every unequal-run U-path node inside its corresponding flight or landing at 0 and -90 degrees', () => {
    [
      { connection: stair({ id: 'unequal-standard' }), activeLevelId: 'level-1', rotationMilliDegrees: 0, travelLabel: 'UP/DN' },
      { connection: stair({ id: 'unequal-minus-90', from: { x: 3, y: 4 }, to: { x: 6, y: 4 } }), activeLevelId: 'level-1', rotationMilliDegrees: -90_000, travelLabel: 'UP/DN' },
      {
        connection: stair({
          id: 'unequal-plus-90-reverse', fromLevelId: 'level-2', toLevelId: 'level-0',
          from: { x: 6, y: 4 }, to: { x: 3, y: 4 }, direction: 'from-to',
        }),
        activeLevelId: 'level-2', rotationMilliDegrees: 90_000, travelLabel: 'DN',
      },
    ].forEach(({ connection, activeLevelId, rotationMilliDegrees, travelLabel }) => {
      const result = deriveVerticalConnectionDesign(connection, LEVELS);
      const geometry = resolveVerticalPlanGeometryMm(connection, result, activeLevelId, LEVELS);
      if (geometry?.kind !== 'stair') throw new Error('expected stair projection');
      expect(geometry.flights.map((flight) => flight.runMm)).toEqual([2_520, 2_240]);
      expect(geometry.envelope.rotationMilliDegrees).toBe(rotationMilliDegrees);
      expect(geometry.travelLabel).toBe(travelLabel);
      const pathOwners = [geometry.flights[0].footprint, geometry.intermediateLanding!, geometry.intermediateLanding!, geometry.flights[1].footprint];
      geometry.direction.path.forEach((point, index) => {
        expect(
          pointToPolygonDistance(metresPoint(point), metresPolygon(pathOwners[index].polygon)),
          `${connection.id}:path[${index}]`,
        ).toBeCloseTo(0, 6);
      });
    });
  });

  it('fails closed for fatal stair designs while exposing a stable geometry-free diagnostic', () => {
    const levels: Level[] = [
      { id: 'fallback-low', name: '1F', elevation: 0, height: 3.74, locked: false },
      { id: 'fallback-high', name: '2F', elevation: 3.74, height: 3.2, locked: false },
    ];
    const fallbackSpecification = {
      clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.18,
      riserCount: 22, landingDepth: 0.5, guardHeight: 1.1,
    };
    [
      {
        connection: stair({ id: 'invalid-fallback', fromLevelId: 'fallback-low', toLevelId: 'fallback-high', from: { x: 4, y: 4 }, to: { x: 4, y: 4 }, stairSpecification: fallbackSpecification }),
        activeLevelId: 'fallback-low', expectedPoint: { xMm: 4_000, yMm: 4_000 },
      },
      {
        connection: stair({ id: 'invalid-fallback-minus-90', fromLevelId: 'fallback-low', toLevelId: 'fallback-high', from: { x: 4, y: 4 }, to: { x: 6, y: 4 }, stairSpecification: fallbackSpecification }),
        activeLevelId: 'fallback-low', expectedPoint: { xMm: 4_000, yMm: 4_000 },
      },
      {
        connection: stair({ id: 'invalid-fallback-plus-90-reverse', fromLevelId: 'fallback-high', toLevelId: 'fallback-low', from: { x: 6, y: 4 }, to: { x: 4, y: 4 }, direction: 'from-to', stairSpecification: fallbackSpecification }),
        activeLevelId: 'fallback-high', expectedPoint: { xMm: 6_000, yMm: 4_000 },
      },
    ].forEach(({ connection, activeLevelId, expectedPoint }) => {
      const result = deriveVerticalConnectionDesign(connection, levels);
      const geometry = resolveVerticalPlanGeometryMm(connection, result, activeLevelId, levels);
      const diagnostic = resolveVerticalPlanDiagnosticMm(connection, result, activeLevelId, levels);
      expect(result.ok).toBe(false);
      expect(result.proposal).toMatchObject({
        kind: 'stair', depthMm: 4_000,
        connectionPatch: { stairSpecification: { treadDepth: 0.28, landingDepth: 1.2 } },
      });
      expect(geometry).toBeNull();
      expect(diagnostic).toEqual({
        id: `${connection.id}:diagnostic:${activeLevelId}`,
        sourceConnectionId: connection.id,
        levelId: activeLevelId,
        point: expectedPoint,
        issueCodes: expect.arrayContaining(['stair.landing.too-shallow']),
      });
    });
  });

  it('does not leak a low-rise one-flight proposal into plan geometry when exact FL headroom is fatal', () => {
    const levels: Level[] = [
      { id: 'low', name: 'Lower', elevation: 0, height: 2.4, locked: false },
      { id: 'high', name: 'Upper', elevation: 0.5, height: 3, locked: false },
    ];
    const connection = stair({
      id: 'straight-stair',
      fromLevelId: 'low',
      toLevelId: 'high',
      from: { x: 3, y: 4 },
      to: { x: 3, y: 4 },
      width: 2,
      depth: 2,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.168,
        riserCount: 3, landingDepth: 1.2, guardHeight: 1.1,
      },
    });
    const result = deriveVerticalConnectionDesign(connection, levels);
    const geometry = resolveVerticalPlanGeometryMm(connection, result, 'low', levels);

    expect(result.ok).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'stair.headroom.insufficient', fatal: true }));
    expect(result.proposal).toMatchObject({ kind: 'stair', flightRiserCounts: [3] });
    expect(geometry).toBeNull();
  });

  it('returns the resolver-authored rotated EV lobby polygon on the intermediate floor', () => {
    const connection = elevator();
    const designResult = deriveVerticalConnectionDesign(connection, LEVELS);
    const geometry = resolveVerticalPlanGeometryMm(connection, designResult, 'level-1', LEVELS);

    expect(designResult.ok).toBe(true);
    expect(geometry).toMatchObject({ kind: 'elevator', travel: 'both', travelLabel: 'UP/DN', servedLevelIndex: 1 });
    if (!designResult.ok || designResult.design.kind !== 'elevator' || geometry?.kind !== 'elevator' || geometry.stopKind !== 'served') throw new Error('expected served elevator design');
    const authoredLobby = designResult.design.landings.find((landing) => landing.levelId === 'level-1');
    expect(authoredLobby).toBeDefined();
    expect(geometry.envelope.rotationMilliDegrees).toBe(-90_000);
    expect(geometry.lobby.rotationMilliDegrees).toBe(-90_000);
    expect(geometry.lobby.polygon).toEqual(authoredLobby?.footprint.polygon);
    expect(geometry.lobby.center.xMm).toBeGreaterThan(geometry.point.xMm);
    expect(geometry.callPanel).toMatchObject({
      id: `${designResult.design.id}:landing-device:level-1:call-panel`,
      role: 'call-panel',
      mountingHeightMm: 1_050,
      floorLabel: '2F',
      rotationMilliDegrees: -90_000,
    });
    expect(geometry.floorIndicator).toMatchObject({
      id: `${designResult.design.id}:landing-device:level-1:floor-indicator`,
      role: 'floor-indicator',
      floorLabel: '2F',
      mountingHeightMm: 2_175,
      rotationMilliDegrees: -90_000,
    });
    expect(geometry.callPanel.point).not.toEqual(geometry.floorIndicator.point);
    expect(geometry).toMatchObject({
      stopId: designResult.design.stops.find((stop) => stop.levelId === 'level-1')?.id,
      doorClearHeightMm: 2_100,
      sillDepthMm: 160,
      sillGapMm: 30,
      pitDepthMm: 1_400,
      overrunHeightMm: 3_800,
    });
    expect(allNumbers(geometry).every(Number.isInteger)).toBe(true);
  });

  it('projects a non-stop traversed EV floor as shaft-only geometry without inventing a stop, car, lobby or door', () => {
    const connection = elevator({
      id: 'express-elevator',
      servedLevelIds: ['level-0', 'level-2'],
    });
    const designResult = deriveVerticalConnectionDesign(connection, LEVELS);
    const middle = resolveVerticalPlanGeometryMm(connection, designResult, 'level-1', LEVELS);
    const ground = resolveVerticalPlanGeometryMm(connection, designResult, 'level-0', LEVELS);

    expect(designResult.ok).toBe(true);
    expect(middle).toMatchObject({
      kind: 'elevator',
      stopKind: 'pass-through',
      levelId: 'level-1',
      servedLevelIndex: -1,
      servedLevelCount: 2,
      traversedLevelIndex: 1,
      traversedLevelCount: 3,
      point: { xMm: 6_010, yMm: 4_000 },
      travel: 'both',
      travelLabel: 'UP/DN',
    });
    expect(ground).toMatchObject({ kind: 'elevator', stopKind: 'served', servedLevelIndex: 0 });
    if (middle?.kind !== 'elevator' || middle.stopKind !== 'pass-through') throw new Error('expected pass-through shaft');
    expect('car' in middle).toBe(false);
    expect('lobby' in middle).toBe(false);
    expect('doorOpening' in middle).toBe(false);
    expect(middle.envelope.center).toEqual(middle.point);
    expect(middle.envelope.id).toContain('served-level');
    expect(allNumbers(middle).every(Number.isInteger)).toBe(true);
  });

  it('keeps ids and drawing geometry stable under source noise that quantizes to the same millimetre', () => {
    const baseConnection = stair({ from: { x: 3.1254, y: 4.2346 }, to: { x: 3.1254, y: 4.2346 } });
    const noisyConnection = stair({ from: { x: 3.12549, y: 4.23451 }, to: { x: 3.12549, y: 4.23451 } });
    const base = resolveVerticalPlanGeometryMm(baseConnection, deriveVerticalConnectionDesign(baseConnection, LEVELS), 'level-1', LEVELS);
    const noisy = resolveVerticalPlanGeometryMm(noisyConnection, deriveVerticalConnectionDesign(noisyConnection, LEVELS), 'level-1', LEVELS);
    expect(noisy).toEqual(base);
  });
});

function allNumbers(value: unknown): number[] {
  if (typeof value === 'number') return [value];
  if (Array.isArray(value)) return value.flatMap(allNumbers);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allNumbers);
  return [];
}

function metresPolygon(polygon: readonly { xMm: number; yMm: number }[]) {
  return polygon.map((point) => ({ x: point.xMm / 1_000, y: point.yMm / 1_000 }));
}

function metresPoint(point: { xMm: number; yMm: number }) {
  return { x: point.xMm / 1_000, y: point.yMm / 1_000 };
}
