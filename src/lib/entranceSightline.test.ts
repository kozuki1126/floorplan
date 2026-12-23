import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import type { FootprintSetV4, Level, Obstacle, Opening, Point, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import { pointInProjectFootprint } from './geometry';
import { analyzeDesignScope } from './analysis';
import { validateDesignScope } from './validate';
import {
  analyzeEntranceSightlines,
  deriveEntranceSightlineViews,
  ENTRANCE_SIGHTLINE_POLICY,
} from './entranceSightline';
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
  return {
    ...createDefaultProject('retail'),
    id: 'sightline-project',
    frontage,
    depth,
    shellPolygon: undefined,
    footprint: undefined,
  };
}

function zone(
  id: string,
  kind: Zone['kind'],
  x: number,
  y: number,
  width: number,
  depth: number,
  overrides: Partial<Zone> = {},
): Zone {
  return {
    id,
    name: id,
    kind,
    levelId: 'ground',
    x,
    y,
    width,
    depth,
    color: '#cccccc',
    locked: false,
    required: kind === 'entrance',
    notes: '',
    ...overrides,
  };
}

function elevator(id: string, center: Point): VerticalConnection {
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
      carClearDepth: 1.35,
      doorClearWidth: 0.9,
      frontClearDepth: 1.5,
    },
    direction: 'both',
    accessible: true,
    locked: false,
  };
}

function wall(id: string, start: Point, end: Point, overrides: Partial<Wall> = {}): Wall {
  return {
    id,
    name: id,
    levelId: 'ground',
    start,
    end,
    thickness: 0.16,
    height: 3,
    baseOffset: 0,
    phase: 'new',
    locked: false,
    ...overrides,
  };
}

function rectangleSet(id: string, holes: Point[][] = []): FootprintSetV4 {
  return {
    id,
    regions: [{
      id: `${id}-region`,
      outer: { id: `${id}-outer`, points: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }] },
      holes: holes.map((points, index) => ({ id: `${id}-hole-${index}`, points })),
    }],
  };
}

describe('deterministic entrance sightline analysis', () => {
  it('warns with stable source-linked metrics when an EV core faces the principal entrance and returns customer-focus evidence', () => {
    const entrance = zone('main-entry', 'entrance', 5, 8.8, 2, 1.2);
    const sales = zone('hero-display', 'display', 4.5, 5.2, 3, 1.2);
    const input = {
      project: project(),
      zones: [sales, entrance],
      levels: LEVELS,
      verticalConnections: [elevator('ev-facing-entry', { x: 6, y: 6.5 })],
    } as const;

    const first = analyzeEntranceSightlines(input);
    const repeated = analyzeEntranceSightlines(input);
    const diagnostic = first.diagnostics.find((item) => item.blocker.id === 'ev-facing-entry');

    expect(first).toEqual(repeated);
    expect(first.views).toHaveLength(1);
    expect(first.views[0]).toMatchObject({
      entranceSource: 'derived',
      principal: true,
      origin: { xMm: 6000, yMm: 10000 },
      directionMilliDegrees: 270000,
      viewpointHeightMm: 1600,
      rangeMm: 5000,
      halfAngleMilliDegrees: 22500,
    });
    expect(diagnostic).toMatchObject({
      severity: 'warning',
      category: 'experience',
      ruleId: 'entrance.sightline.service-core',
      blocker: { type: 'vertical-connection', id: 'ev-facing-entry', role: 'elevator-core' },
      sourceSelection: { type: 'vertical-connection', id: 'ev-facing-entry' },
      intersectsPrimaryAxis: true,
      occlusionAngleMilliDegrees: 0,
    });
    expect(diagnostic!.id).toMatch(/^esd_/);
    expect(diagnostic!.occlusionDistanceMm).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(diagnostic!.occludedAreaMm2)).toBe(true);
    expect(first.positiveEvidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ focusZoneId: 'hero-display', focusZoneKind: 'display' }),
    ]));
  });

  it('resolves an authored opening and subtracts its 1.6 m clear void from solid-wall occlusion', () => {
    const entrance = zone('authored-entry', 'entrance', 5, 8.8, 2, 1.2);
    const facadeWall = wall('facade-wall', { x: 0, y: 10 }, { x: 12, y: 10 });
    const facadeOpening: Opening = {
      id: 'authored-main-door',
      name: 'Main door',
      kind: 'door',
      hostWallId: facadeWall.id,
      offset: 6,
      width: 2,
      height: 2.3,
      sillHeight: 0,
      handing: 'left',
      operation: 'sliding',
      locked: false,
    };
    const crossWall = wall('cross-wall', { x: 4, y: 7 }, { x: 8, y: 7 });
    const passableOpening: Opening = {
      ...facadeOpening,
      id: 'cross-passage',
      hostWallId: crossWall.id,
      offset: 2,
      width: 4,
      height: 2.1,
      operation: 'none',
      kind: 'passage',
    };

    const clear = analyzeEntranceSightlines({
      project: project(),
      zones: [entrance],
      walls: [facadeWall, crossWall],
      openings: [facadeOpening, passableOpening],
    });
    const blocked = analyzeEntranceSightlines({
      project: project(),
      zones: [entrance],
      walls: [facadeWall, crossWall],
      openings: [facadeOpening],
    });

    expect(clear.views[0].entranceSource).toBe('authored');
    expect(clear.views[0].entranceOpeningId).toBe('authored-main-door');
    expect(clear.diagnostics.some((item) => item.blocker.id === 'facade-wall')).toBe(false);
    expect(clear.diagnostics.some((item) => item.blocker.id === 'cross-wall')).toBe(false);
    expect(blocked.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ blocker: expect.objectContaining({ id: 'cross-wall' }), intersectsPrimaryAxis: true }),
    ]));
  });

  it('uses the inward normal for an oblique entrance and catches a physical obstacle on its primary axis', () => {
    const floorplan = project(10, 10);
    floorplan.shellPolygon = [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 10, y: 8 }, { x: 2, y: 10 }];
    const tangent = { x: -8 / Math.hypot(8, 2), y: 2 / Math.hypot(8, 2) };
    const inward = { x: -2 / Math.hypot(8, 2), y: -8 / Math.hypot(8, 2) };
    const centre = { x: 6, y: 9 };
    const first = { x: centre.x - tangent.x, y: centre.y - tangent.y };
    const second = { x: centre.x + tangent.x, y: centre.y + tangent.y };
    const entrance = zone('oblique-entry', 'entrance', 0, 0, 2, 1.5, {
      polygon: [
        first,
        second,
        { x: second.x + inward.x * 1.5, y: second.y + inward.y * 1.5 },
        { x: first.x + inward.x * 1.5, y: first.y + inward.y * 1.5 },
      ],
    });
    const obstacleCentre = { x: centre.x + inward.x * 2.4, y: centre.y + inward.y * 2.4 };
    const obstacle: Obstacle = {
      id: 'oblique-column',
      name: 'Oblique column',
      kind: 'column',
      levelId: 'ground',
      x: obstacleCentre.x - 0.35,
      y: obstacleCentre.y - 0.35,
      width: 0.7,
      depth: 0.7,
      locked: false,
    };

    const result = analyzeEntranceSightlines({ project: floorplan, zones: [entrance], obstacles: [obstacle] });
    const view = result.views[0];
    const diagnostic = result.diagnostics.find((item) => item.blocker.id === obstacle.id);

    expect(view.directionMilliDegrees).toBeCloseTo(255964, -2);
    expect(diagnostic).toMatchObject({ intersectsPrimaryAxis: true, occlusionAngleMilliDegrees: 0 });
    expect(diagnostic!.occlusionDistanceMm).toBeGreaterThan(1_500);
    expect(diagnostic!.occlusionDistanceMm).toBeLessThan(2_500);
  });

  it('selects authored before derived across multiple entrances and is invariant to entity order', () => {
    const authoredZone = zone('z-authored', 'entrance', 1, 8.8, 2, 1.2);
    const derivedZone = zone('a-derived', 'entrance', 8, 8.8, 2, 1.2);
    const facadePiece = wall('authored-facade-piece', { x: 0, y: 10 }, { x: 4, y: 10 });
    const opening: Opening = {
      id: 'authored-door',
      name: 'Authored door',
      kind: 'door',
      hostWallId: facadePiece.id,
      offset: 2,
      width: 2,
      height: 2.3,
      sillHeight: 0,
      handing: 'left',
      operation: 'sliding',
      locked: false,
    };
    const service = zone('service-face', 'storage', 0, 5, 2, 1);
    const first = analyzeEntranceSightlines({
      project: project(),
      zones: [derivedZone, service, authoredZone],
      walls: [facadePiece],
      openings: [opening],
    });
    const reordered = analyzeEntranceSightlines({
      project: project(),
      zones: [authoredZone, derivedZone, service],
      walls: [facadePiece],
      openings: [opening],
    });

    expect(first).toEqual(reordered);
    expect(first.views).toHaveLength(2);
    expect(first.views.map((view) => [view.entranceZoneId, view.entranceSource, view.principal, view.entranceMark])).toEqual([
      ['z-authored', 'authored', true, 'E01'],
      ['a-derived', 'derived', false, 'E02'],
    ]);
  });

  it('keeps the inward probe inside a courtyard footprint and all canonical metrics integral', () => {
    const floorplan = project();
    const courtyard = [{ x: 4.5, y: 2 }, { x: 7.5, y: 2 }, { x: 7.5, y: 5 }, { x: 4.5, y: 5 }];
    floorplan.footprint = {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: rectangleSet('courtyard-base', [courtyard]),
      levelOverrides: [],
    };
    const entrance = zone('courtyard-entry', 'entrance', 5, 8.8, 2, 1.2);
    const view = deriveEntranceSightlineViews({ project: floorplan, zones: [entrance] })[0];
    const radians = view.directionMilliDegrees / 1_000 * Math.PI / 180;
    const probe = {
      x: (view.origin.xMm + Math.cos(radians) * 500) / 1_000,
      y: (view.origin.yMm + Math.sin(radians) * 500) / 1_000,
    };

    expect(pointInProjectFootprint(probe, floorplan, 'ground', 0.001)).toBe(true);
    expect(view.cone.every((point) => Number.isInteger(point.xMm) && Number.isInteger(point.yMm))).toBe(true);
    expect(view.viewpointHeightMm).toBe(ENTRANCE_SIGHTLINE_POLICY.viewpointHeightMm);
  });

  it('prioritizes a lateral safe placement outside the entrance cone and retains proximity fallback when every safe candidate blocks it', () => {
    const floorplan = project();
    const entrance = zone('placement-entry', 'entrance', 5, 8.8, 2, 1.2);
    const proposed = elevator('proposed-ev', { x: 6, y: 6.5 });
    const design = deriveVerticalConnectionDesign(proposed, LEVELS);
    expect(design.ok).toBe(true);
    if (!design.ok) throw new Error('expected valid elevator design');
    const common = {
      project: floorplan,
      levels: LEVELS,
      existingConnections: [],
      zones: [entrance],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 6, y: 6.5 },
      relativeFootprintsMm: verticalConnectionPlacementFootprintsFromDesign(design.design),
    } as const;

    const lateral = findVerticalConnectionPlacement(common);
    expect(lateral).toMatchObject({ found: true, reason: 'placed' });
    expect(lateral.inspectedCandidateCount).toBeLessThan(5_000);
    expect(Math.abs(lateral.point.x - 6)).toBeGreaterThan(1);
    const placedAnalysis = analyzeEntranceSightlines({
      project: floorplan,
      zones: [entrance],
      levels: LEVELS,
      verticalConnections: [elevator('placed-ev', lateral.point)],
    });
    expect(placedAnalysis.diagnostics.some((item) => item.blocker.id === 'placed-ev')).toBe(false);

    const narrow = project(3.2, 6);
    const narrowEntrance = zone('narrow-entry', 'entrance', 0.6, 4.8, 2, 1.2);
    const narrowResult = findVerticalConnectionPlacement({
      project: narrow,
      levels: LEVELS,
      existingConnections: [],
      zones: [narrowEntrance],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 2,
      depth: 2,
      preferredCenter: { x: 1.6, y: 3 },
    });
    expect(narrowResult).toMatchObject({ found: true, point: { x: 1.6, y: 3 } });
  });

  it('emits the same stable warning through whole-building/current-floor analysis and validation scopes', () => {
    const entrance = zone('scope-entry', 'entrance', 5, 8.8, 2, 1.2);
    const ev = elevator('scope-ev', { x: 6, y: 6.5 });
    const input = {
      project: project(),
      zones: [entrance],
      fixtures: [],
      obstacles: [],
      walls: [],
      openings: [],
      levels: LEVELS,
      verticalConnections: [ev],
    };
    const building = analyzeDesignScope(input).analysis;
    const current = analyzeDesignScope(input, 'ground').analysis;
    const buildingValidation = validateDesignScope(input).result;
    const currentValidation = validateDesignScope(input, 'ground').result;
    const rule = ENTRANCE_SIGHTLINE_POLICY.ruleId;
    const buildingIssue = building.issues.find((issue) => issue.ruleId === rule);
    const currentIssue = current.issues.find((issue) => issue.ruleId === rule);

    expect(buildingIssue).toMatchObject({
      category: 'experience',
      severity: 'warn',
      levelId: 'ground',
      sourceSelection: { type: 'vertical-connection', id: 'scope-ev' },
    });
    expect(currentIssue?.diagnosticId).toBe(buildingIssue?.diagnosticId);
    expect(buildingValidation.issues.find((issue) => issue.ruleId === rule)?.diagnosticId).toBe(buildingIssue?.diagnosticId);
    expect(currentValidation.issues.find((issue) => issue.ruleId === rule)?.diagnosticId).toBe(buildingIssue?.diagnosticId);
    expect(current.entranceSightlines.positiveEvidence).toEqual(building.entranceSightlines.positiveEvidence);
  });

  it('reports only the frontmost surface when a solid wall fully hides an EV and service face', () => {
    const entrance = zone('screened-entry', 'entrance', 5, 8.8, 2, 1.2);
    const screen = wall('front-screen', { x: 3, y: 8.4 }, { x: 9, y: 8.4 });
    const service = zone('hidden-service', 'storage', 5, 4.2, 2, 1.2);
    const result = analyzeEntranceSightlines({
      project: project(),
      zones: [entrance, service],
      walls: [screen],
      levels: LEVELS,
      verticalConnections: [elevator('hidden-ev', { x: 6, y: 5.5 })],
    });
    expect(result.diagnostics.some((item) => item.blocker.id === screen.id)).toBe(true);
    expect(result.diagnostics.some((item) => item.blocker.id === 'hidden-ev')).toBe(false);
    expect(result.diagnostics.some((item) => item.blocker.id === service.id)).toBe(false);
  });

  it('attributes only the sampled visible fraction of a partially screened EV', () => {
    const entrance = zone('partial-entry', 'entrance', 5, 8.8, 2, 1.2);
    const ev = elevator('partial-ev', { x: 6, y: 5.5 });
    const unobstructed = analyzeEntranceSightlines({
      project: project(), zones: [entrance], levels: LEVELS, verticalConnections: [ev],
    });
    const screened = analyzeEntranceSightlines({
      project: project(),
      zones: [entrance],
      walls: [wall('narrow-screen', { x: 5.65, y: 8.4 }, { x: 6.35, y: 8.4 })],
      levels: LEVELS,
      verticalConnections: [ev],
    });
    const full = unobstructed.diagnostics.find((item) => item.blocker.id === ev.id);
    const partial = screened.diagnostics.find((item) => item.blocker.id === ev.id);

    expect(partial).toBeDefined();
    expect(partial!.occludedAreaMm2).toBeGreaterThan(0);
    expect(partial!.occludedAreaMm2).toBeLessThan(full!.occludedAreaMm2);
    expect(partial!.intersectsPrimaryAxis).toBe(false);
  });

  it('uses a stable source tie-break for equal-distance blockers independent of input order', () => {
    const entrance = zone('tie-entry', 'entrance', 5, 8.8, 2, 1.2);
    const first: Obstacle = {
      id: 'a-screen', name: 'A screen', kind: 'column', levelId: 'ground',
      x: 5.5, y: 6, width: 1, depth: 1, locked: false,
    };
    const second: Obstacle = { ...first, id: 'b-screen', name: 'B screen' };
    const forward = analyzeEntranceSightlines({ project: project(), zones: [entrance], obstacles: [second, first] });
    const reverse = analyzeEntranceSightlines({ project: project(), zones: [entrance], obstacles: [first, second] });

    expect(forward).toEqual(reverse);
    expect(forward.diagnostics.map((item) => item.blocker.id)).toEqual(['a-screen']);
  });

  it('does not move a placement laterally when an existing wall fully masks it from the entrance', () => {
    const entrance = zone('masked-placement-entry', 'entrance', 5, 8.8, 2, 1.2);
    const screen = wall('placement-screen', { x: 2, y: 8 }, { x: 10, y: 8 });
    const result = findVerticalConnectionPlacement({
      project: project(),
      levels: LEVELS,
      existingConnections: [],
      zones: [entrance],
      walls: [screen],
      fromLevelId: 'ground',
      toLevelId: 'upper',
      width: 1,
      depth: 1,
      preferredCenter: { x: 6, y: 6 },
    });

    expect(result).toMatchObject({ found: true, reason: 'placed', point: { x: 6, y: 6 } });
  });
});
