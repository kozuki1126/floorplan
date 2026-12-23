import { describe, expect, it } from 'vitest';
import type { ElevatorSpecification, Level, StairSpecification, VerticalConnection } from '../types';
import {
  deriveVerticalCirculationDesign,
  deriveVerticalConnectionDesign,
  findVerticalRequiredFootprintConflicts,
  resolveVerticalLevelFootprints,
} from './verticalCirculationDesign';

const STAIR_SPECIFICATION: StairSpecification = {
  clearWidth: 1.2,
  treadDepth: 0.28,
  riserHeight: 0.17,
  riserCount: 20,
  landingDepth: 1.2,
  guardHeight: 1.1,
};

const ELEVATOR_SPECIFICATION: ElevatorSpecification = {
  shaftWidth: 2,
  shaftDepth: 2,
  carClearWidth: 1.4,
  carClearDepth: 1.4,
  doorClearWidth: 0.9,
  frontClearDepth: 1.5,
};

function levels(...elevations: number[]): Level[] {
  return elevations.map((elevation, index) => ({
    id: `level-${index}`,
    name: `${index + 1}F`,
    elevation,
    height: index < elevations.length - 1 ? elevations[index + 1] - elevation : 3,
    locked: false,
  }));
}

function stair(overrides: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'main-stair',
    name: 'Main stair',
    kind: 'stair',
    fromLevelId: 'level-0',
    toLevelId: 'level-1',
    from: { x: 5, y: 5 },
    to: { x: 5, y: 5 },
    width: 3,
    depth: 4,
    stairSpecification: { ...STAIR_SPECIFICATION },
    direction: 'both',
    accessible: false,
    locked: false,
    ...overrides,
  };
}

function elevator(overrides: Partial<VerticalConnection> = {}): VerticalConnection {
  return {
    id: 'main-elevator',
    name: 'Main elevator',
    kind: 'elevator',
    fromLevelId: 'level-0',
    toLevelId: 'level-1',
    from: { x: 8, y: 4 },
    to: { x: 8, y: 4 },
    width: 2,
    depth: 2,
    elevatorSpecification: { ...ELEVATOR_SPECIFICATION },
    direction: 'both',
    accessible: true,
    locked: false,
    ...overrides,
  };
}

describe('vertical circulation design kernel', () => {
  it('derives exact-rise U-return stair flights, landings, headroom and an integer-mm footprint', () => {
    const result = deriveVerticalConnectionDesign(stair(), levels(0, 3));

    expect(result.ok).toBe(true);
    if (!result.ok || result.design.kind !== 'stair') return;
    expect(result.design).toMatchObject({
      kind: 'stair',
      constructionType: 'steel-stringer',
      totalRiseMm: 3_000,
      riserCount: 18,
      actualRiserMm: 167,
      treadMm: 280,
      totalRunMm: 5_680,
      layout: 'u-return',
    });
    expect(result.design.segments).toHaveLength(1);
    expect(result.design.segments[0].flights.map((flight) => flight.riserCount)).toEqual([9, 9]);
    expect(result.design.segments[0].flights.map((flight) => flight.runMm)).toEqual([2_240, 2_240]);
    expect(result.design.segments[0].flights.flatMap((flight) => flight.riserScheduleMm)
      .reduce((sum, value) => sum + value, 0)).toBe(3_000);
    expect(result.design.shaft.requiredFootprint).toMatchObject({ widthMm: 2_500, depthMm: 3_440 });
    expect(result.design.shaft.requiredFootprint.polygon.every((point) => Number.isInteger(point.xMm) && Number.isInteger(point.yMm))).toBe(true);
    expect(result.design.landings.map((landing) => landing.kind)).toEqual(['floor', 'intermediate', 'floor']);
    expect(result.design.segments[0].headroom).toMatchObject({
      requiredMm: 2_100,
      availableStoryHeightMm: 3_000,
      structuralAllowanceMm: 200,
      availableClearHeightMm: 2_800,
      marginMm: 700,
      availableOpeningLengthMm: 2_240,
      requiredOpeningLengthMm: 1_120,
      firstOpenRiserIndex: 5,
    });
    expect(result.issues.map((issue) => issue.code)).toContain('stair.riser-count.recalculated');
  });

  it('uses adjacent FL elevations, not stale editable level height, for every headroom value', () => {
    const staleLowHeight = levels(0, 3);
    staleLowHeight[0].height = 2;
    const exactThreeMetres = deriveVerticalConnectionDesign(stair(), staleLowHeight);

    expect(exactThreeMetres.ok).toBe(true);
    expect(exactThreeMetres.issues).toContainEqual(expect.objectContaining({
      code: 'vertical.level.height.mismatch',
      levelId: 'level-0',
    }));
    if (!exactThreeMetres.ok || exactThreeMetres.design.kind !== 'stair') return;
    expect(exactThreeMetres.design.segments[0].headroom).toMatchObject({
      availableStoryHeightMm: 3_000,
      structuralAllowanceMm: 200,
      availableClearHeightMm: 2_800,
      marginMm: 700,
      requiredOpeningLengthMm: 1_120,
      firstOpenRiserIndex: 5,
    });

    const staleHighHeight = levels(0, 2);
    staleHighHeight[0].height = 3;
    const exactTwoMetres = deriveVerticalConnectionDesign(stair(), staleHighHeight);
    expect(exactTwoMetres.ok).toBe(false);
    expect(exactTwoMetres.issues).toContainEqual(expect.objectContaining({
      code: 'stair.headroom.insufficient',
      fatal: true,
      levelId: 'level-0',
    }));
  });

  it('fails closed for the current undersized stair envelope while returning an auto-calculated replacement patch', () => {
    const result = deriveVerticalConnectionDesign(stair({
      width: 1.2,
      depth: 1.8,
      stairSpecification: {
        constructionType: 'rc-waist-slab',
        clearWidth: 1.1,
        treadDepth: 0.26,
        riserHeight: 0.175,
        riserCount: 20,
        landingDepth: 1.1,
        guardHeight: 1.1,
      },
    }), levels(0, 3));

    expect(result.ok).toBe(false);
    expect(result.design).toBeUndefined();
    expect(result.issues.map((issue) => issue.code)).toContain('stair.envelope.insufficient');
    expect(result.proposal).toMatchObject({
      kind: 'stair',
      widthMm: 2_500,
      depthMm: 3_440,
      riserCount: 18,
      connectionPatch: {
        width: 2.5,
        depth: 3.44,
        accessible: false,
        stairSpecification: { constructionType: 'rc-waist-slab' },
      },
    });
  });

  it('preserves RC versus steel construction identity through exact design and auto-proposal derivation', () => {
    const rc = deriveVerticalConnectionDesign(stair({
      stairSpecification: { ...STAIR_SPECIFICATION, constructionType: 'rc-waist-slab' },
    }), levels(0, 3));
    expect(rc.ok && rc.design.kind === 'stair' ? rc.design.constructionType : undefined).toBe('rc-waist-slab');

    const legacy = deriveVerticalConnectionDesign(stair({
      stairSpecification: { ...STAIR_SPECIFICATION, constructionType: undefined },
    }), levels(0, 3));
    expect(legacy.ok && legacy.design.kind === 'stair' ? legacy.design.constructionType : undefined).toBe('steel-stringer');
  });

  it('fails closed for the current undersized elevator symbol and proposes a shaft/car/door/lobby that fits', () => {
    const result = deriveVerticalConnectionDesign(elevator({ width: 1.1, depth: 1.1 }), levels(0, 3));

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('elevator.envelope.insufficient');
    expect(result.proposal).toMatchObject({
      kind: 'elevator',
      widthMm: 2_000,
      depthMm: 2_000,
      connectionPatch: {
        width: 2,
        depth: 2,
        accessible: true,
        elevatorSpecification: {
          shaftWidth: 2,
          shaftDepth: 2,
          carClearWidth: 1.4,
          carClearDepth: 1.4,
          doorClearWidth: 0.9,
          frontClearDepth: 1.5,
        },
      },
    });
  });

  it('serves every intermediate floor with aligned elevator lobbies and verified accessible connectivity', () => {
    const buildingLevels = levels(0, 3, 6);
    const connection = elevator({ toLevelId: 'level-2' });
    const result = deriveVerticalConnectionDesign(connection, buildingLevels);

    expect(result.ok).toBe(true);
    if (!result.ok || result.design.kind !== 'elevator') return;
    expect(result.design.servedElevationsMm).toEqual([0, 3_000, 6_000]);
    expect(result.design.landings).toHaveLength(3);
    expect(result.design.lobby.landingIds).toHaveLength(3);
    expect(result.design.accessible).toBe(true);
    expect(result.design.shaft).toMatchObject({ baseElevationMm: 0, heightMm: 6_000 });
    expect(result.issues.map((issue) => issue.code)).toContain('vertical.intermediate-levels.inferred');

    const report = deriveVerticalCirculationDesign([connection], buildingLevels);
    expect(report.ok).toBe(true);
    expect(report.evacuation.disconnectedLevelIds).toEqual([]);
    expect(report.accessibility.disconnectedLevelIds).toEqual([]);
  });

  it('separates EV stops from traversed shaft floors while preserving stable integer-mm pit, overrun, door and sill contracts', () => {
    const buildingLevels = levels(0, 3, 6);
    const connection = elevator({
      toLevelId: 'level-2',
      servedLevelIds: ['level-2', 'level-0'],
      elevatorSpecification: {
        ...ELEVATOR_SPECIFICATION,
        doorClearHeight: 2.1,
        carClearHeight: 2.3,
        pitDepth: 1.4,
        overrunHeight: 3.8,
        sillDepth: 0.16,
        sillGap: 0.03,
      },
    });
    const result = deriveVerticalConnectionDesign(connection, buildingLevels);

    expect(result.ok).toBe(true);
    if (!result.ok || result.design.kind !== 'elevator') return;
    expect(result.design.traversedLevels.map((level) => level.levelId)).toEqual(['level-0', 'level-1', 'level-2']);
    expect(result.design.servedLevels.map((level) => level.levelId)).toEqual(['level-0', 'level-2']);
    expect(result.design.stops.map((stop) => [stop.levelId, stop.role])).toEqual([
      ['level-0', 'terminal-low'],
      ['level-2', 'terminal-high'],
    ]);
    expect(result.design).toMatchObject({
      shaftVerticalExtent: { baseElevationMm: -1_400, topElevationMm: 9_800, heightMm: 11_200 },
      pit: { depthMm: 1_400, baseElevationMm: -1_400, topElevationMm: 0 },
      overrun: { heightMm: 3_800, baseElevationMm: 6_000, topElevationMm: 9_800 },
      car: { heightMm: 2_300 },
      door: { clearHeightMm: 2_100, headerHeightMm: 150, sillDepthMm: 160, sillGapMm: 30 },
    });
    expect(result.design.pit.id).toContain(':pit:level-0');
    expect(result.design.overrun.id).toContain(':overrun:level-2');
    expect(new Set(result.design.stops.flatMap((stop) => [stop.id, stop.doorId, stop.sillId])).size).toBe(6);
    expect(Object.values(result.design.shaftVerticalExtent).every(Number.isInteger)).toBe(true);

    const report = deriveVerticalCirculationDesign([connection], buildingLevels);
    expect(report.evacuation.disconnectedLevelIds).toEqual(['level-1']);
    expect(report.accessibility.disconnectedLevelIds).toEqual(['level-1']);
  });

  it('fails closed for malformed stop schedules, skipped stair landings and an EV door that cannot fit below its overrun', () => {
    const buildingLevels = levels(0, 3, 6);
    const duplicateStop = deriveVerticalConnectionDesign(elevator({
      toLevelId: 'level-2',
      servedLevelIds: ['level-0', 'level-0', 'missing'],
    }), buildingLevels);
    expect(duplicateStop.ok).toBe(false);
    expect(duplicateStop.issues.map((issue) => issue.code)).toEqual(expect.arrayContaining([
      'vertical.stop.duplicate',
      'vertical.stop.invalid',
      'vertical.stop.endpoint-missing',
    ]));

    const skippedStair = deriveVerticalConnectionDesign(stair({
      toLevelId: 'level-2',
      servedLevelIds: ['level-0', 'level-2'],
    }), buildingLevels);
    expect(skippedStair.ok).toBe(false);
    expect(skippedStair.issues).toContainEqual(expect.objectContaining({
      code: 'stair.stop.intermediate-required',
      fatal: true,
      levelId: 'level-1',
    }));

    const noDoorHeadroom = deriveVerticalConnectionDesign(elevator({
      elevatorSpecification: {
        ...ELEVATOR_SPECIFICATION,
        doorClearHeight: 2.1,
        carClearHeight: 2.3,
        pitDepth: 1.4,
        overrunHeight: 2.2,
        sillDepth: 0.16,
        sillGap: 0.03,
      },
    }), levels(0, 3));
    expect(noDoorHeadroom.ok).toBe(false);
    expect(noDoorHeadroom.issues).toContainEqual(expect.objectContaining({
      code: 'elevator.door.headroom',
      fatal: true,
      levelId: 'level-1',
    }));
  });

  it('keeps ids and geometry stable under sub-millimetre source noise', () => {
    const base = deriveVerticalConnectionDesign(stair(), levels(0, 3));
    const noisy = deriveVerticalConnectionDesign(stair({
      from: { x: 5.0004, y: 4.9996 },
      to: { x: 5.0004, y: 4.9996 },
    }), levels(0, 3.0004));

    expect(base.ok).toBe(true);
    expect(noisy.ok).toBe(true);
    if (!base.ok || !noisy.ok) return;
    expect(noisy.design.id).toBe(base.design.id);
    expect(noisy.design.shaft.requiredFootprint).toEqual(base.design.shaft.requiredFootprint);
    expect(noisy.design.landings.map((landing) => landing.id)).toEqual(base.design.landings.map((landing) => landing.id));
  });

  it('does not materialize malformed coordinates, missing levels or impossible headroom', () => {
    const invalidPoint = deriveVerticalConnectionDesign(stair({ from: { x: Number.NaN, y: 0 } }), levels(0, 3));
    const missingLevel = deriveVerticalConnectionDesign(stair({ toLevelId: 'missing' }), levels(0, 3));
    const lowLevels = levels(0, 2);
    lowLevels[0].height = 2;
    const noHeadroom = deriveVerticalConnectionDesign(stair({ depth: 3.5 }), lowLevels);

    expect(invalidPoint.ok).toBe(false);
    expect(invalidPoint.issues.map((issue) => issue.code)).toContain('vertical.point.invalid');
    expect(missingLevel.ok).toBe(false);
    expect(missingLevel.issues.map((issue) => issue.code)).toContain('vertical.level.missing');
    expect(noHeadroom.ok).toBe(false);
    expect(noHeadroom.issues.map((issue) => issue.code)).toContain('stair.headroom.insufficient');
  });

  it('audits one-way evacuation and step-free reachability using the same derived graph', () => {
    const report = deriveVerticalCirculationDesign([
      elevator({ direction: 'from-to' }),
    ], levels(0, 3));

    expect(report.ok).toBe(true);
    expect(report.evacuation).toMatchObject({ reachableLevelIds: ['level-0'], disconnectedLevelIds: ['level-1'] });
    expect(report.accessibility).toMatchObject({ reachableLevelIds: ['level-0'], disconnectedLevelIds: ['level-1'] });
    expect(report.issues.map((issue) => issue.code)).toEqual(expect.arrayContaining([
      'vertical.direction.one-way',
      'vertical.egress.disconnected',
      'vertical.accessible.disconnected',
    ]));
  });

  it('fails closed only for positive-area required-footprint overlap on the same served level', () => {
    const buildingLevels = levels(0, 3);
    const stairResult = deriveVerticalConnectionDesign(stair(), buildingLevels);
    const elevatorResult = deriveVerticalConnectionDesign(elevator({
      from: { x: 5, y: 5 },
      to: { x: 5, y: 5 },
    }), buildingLevels);
    expect(stairResult.ok).toBe(true);
    expect(elevatorResult.ok).toBe(true);
    if (!stairResult.ok || !elevatorResult.ok) return;

    const conflicts = findVerticalRequiredFootprintConflicts([elevatorResult.design, stairResult.design]);
    expect(conflicts).toHaveLength(2);
    expect(conflicts.map((conflict) => conflict.levelId)).toEqual(['level-0', 'level-1']);
    conflicts.forEach((conflict) => expect(conflict).toMatchObject({
      ruleId: 'geometry.vertical.required-footprint-overlap',
      severity: 'error',
      sourceConnectionIds: ['main-elevator', 'main-stair'],
      sourceSelection: { type: 'vertical-connection', id: 'main-elevator', relatedIds: ['main-stair'] },
      overlapAreaMm2: 4_000_000,
      clearanceMm: 0,
    }));
    expect(conflicts.every((conflict) => /^vfc_[a-z0-9]+$/.test(conflict.id))).toBe(true);
  });

  it('permits touching footprints, warns below 300 mm, and stays stable under sub-millimetre noise', () => {
    const buildingLevels = levels(0, 3);
    const stairResult = deriveVerticalConnectionDesign(stair(), buildingLevels);
    expect(stairResult.ok).toBe(true);
    if (!stairResult.ok) return;
    const elevatorDesignAt = (x: number) => {
      const result = deriveVerticalConnectionDesign(elevator({
        from: { x, y: 5 },
        to: { x, y: 5 },
      }), buildingLevels);
      expect(result.ok).toBe(true);
      return result.ok ? result.design : undefined;
    };
    const touching = elevatorDesignAt(7.5);
    const gap299A = elevatorDesignAt(7.7994);
    const gap299B = elevatorDesignAt(7.79949);
    const gap300 = elevatorDesignAt(7.8);
    if (!touching || !gap299A || !gap299B || !gap300) return;

    const touchingConflicts = findVerticalRequiredFootprintConflicts([stairResult.design, touching]);
    expect(touchingConflicts).toHaveLength(2);
    expect(touchingConflicts.every((conflict) => (
      conflict.ruleId === 'geometry.vertical.required-footprint-clearance'
      && conflict.severity === 'warning'
      && conflict.overlapAreaMm2 === 0
      && conflict.clearanceMm === 0
    ))).toBe(true);

    const noisyA = findVerticalRequiredFootprintConflicts([stairResult.design, gap299A]);
    const noisyB = findVerticalRequiredFootprintConflicts([gap299B, stairResult.design]);
    expect(noisyA).toEqual(noisyB);
    expect(noisyA.every((conflict) => conflict.clearanceMm === 299)).toBe(true);
    expect(findVerticalRequiredFootprintConflicts([stairResult.design, gap300])).toEqual([]);
  });

  it('audits elevator lobby-to-shaft overlap and 300 mm cross-role clearance on every shared level', () => {
    const buildingLevels = levels(0, 3);
    const elevatorDesignAt = (id: string, y: number) => {
      const result = deriveVerticalConnectionDesign(elevator({
        id,
        from: { x: 5, y },
        to: { x: 5, y },
      }), buildingLevels);
      expect(result.ok).toBe(true);
      return result.ok ? result.design : undefined;
    };
    const first = elevatorDesignAt('ev-lobby-source', 5);
    const overlapping = elevatorDesignAt('ev-shaft-overlap', 8);
    const gap299 = elevatorDesignAt('ev-shaft-gap-299', 8.799);
    const gap300 = elevatorDesignAt('ev-shaft-gap-300', 8.8);
    if (!first || !overlapping || !gap299 || !gap300) return;

    const overlaps = findVerticalRequiredFootprintConflicts([overlapping, first]);
    expect(overlaps).toHaveLength(2);
    expect(overlaps.every((conflict) => (
      conflict.ruleId === 'geometry.vertical.required-footprint-overlap'
      && conflict.overlapAreaMm2 === 1_000_000
    ))).toBe(true);

    const clearance = findVerticalRequiredFootprintConflicts([gap299, first]);
    expect(clearance).toHaveLength(2);
    expect(clearance.every((conflict) => (
      conflict.ruleId === 'geometry.vertical.required-footprint-clearance'
      && conflict.clearanceMm === 299
    ))).toBe(true);
    expect(findVerticalRequiredFootprintConflicts([first, gap300])).toEqual([]);
  });

  it('materializes shaft envelopes at every served point and exposes only level-bound floor landings and lobbies', () => {
    const buildingLevels = levels(0, 3);
    const elevatorResult = deriveVerticalConnectionDesign(elevator({
      from: { x: 4, y: 5 },
      to: { x: 4.01, y: 5 },
    }), buildingLevels);
    const stairResult = deriveVerticalConnectionDesign(stair(), buildingLevels);
    expect(elevatorResult.ok).toBe(true);
    expect(stairResult.ok).toBe(true);
    if (!elevatorResult.ok || !stairResult.ok) return;

    expect(elevatorResult.design.shaft.envelopeFootprint.center.xMm).toBe(4_005);
    const elevatorFootprints = resolveVerticalLevelFootprints([elevatorResult.design]);
    expect(elevatorFootprints).toHaveLength(4);
    const shafts = elevatorFootprints.filter((footprint) => footprint.sourceRole === 'shaft-envelope');
    expect(shafts.map((footprint) => [footprint.levelId, footprint.footprint.center.xMm])).toEqual([
      ['level-0', 4_000],
      ['level-1', 4_010],
    ]);
    expect(shafts[0].footprint.polygon[0].xMm).toBe(elevatorResult.design.shaft.envelopeFootprint.polygon[0].xMm - 5);
    expect(shafts[1].footprint.polygon[0].xMm).toBe(elevatorResult.design.shaft.envelopeFootprint.polygon[0].xMm + 5);
    expect(elevatorFootprints.filter((footprint) => footprint.sourceRole === 'lobby').map((footprint) => footprint.levelId))
      .toEqual(['level-0', 'level-1']);
    expect(elevatorFootprints.every((footprint) => /^vcd_|_lobby_/.test(footprint.id))).toBe(true);

    const stairFootprints = resolveVerticalLevelFootprints([stairResult.design]);
    expect(stairFootprints.filter((footprint) => footprint.sourceRole === 'shaft-envelope')).toHaveLength(2);
    expect(stairFootprints.filter((footprint) => footprint.sourceRole === 'floor-landing')).toHaveLength(2);
    expect(stairResult.design.kind === 'stair' ? stairResult.design.landings.length : 0).toBe(3);
    expect(stairFootprints).toHaveLength(4);
  });
});
