import { describe, expect, it } from 'vitest';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
import { createWall, createOpening } from '../data/architecture';
import { analyzeDesign, analyzeDesignScope, scopeAnalysisInput } from './analysis';
import type { Ceiling, Fixture, Level, MaterialDefinition, VerticalConnection, Zone } from '../types';

const MULTI_LEVELS: Level[] = [
  { id: 'level_ground', name: '1階', elevation: 0, height: 3.5, locked: false },
  { id: 'level_upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
];

function multiLevelZone(id: string, kind: Zone['kind'], levelId: string, x: number, y: number): Zone {
  return { id, name: id, kind, levelId, x, y, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '' };
}

function verticalConnection(overrides: Partial<VerticalConnection> = {}): VerticalConnection {
  const kind = overrides.kind ?? 'elevator';
  return {
    id: 'vertical_main',
    name: kind === 'elevator' ? '中央EV' : '中央階段',
    kind,
    fromLevelId: 'level_ground',
    toLevelId: 'level_upper',
    from: { x: 5, y: 7 },
    to: { x: 5, y: 7 },
    ...(kind === 'elevator'
      ? {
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
        }
      : {
          stairSpecification: {
            clearWidth: 1.2,
            treadDepth: 0.28,
            riserHeight: 0.17,
            riserCount: 21,
            landingDepth: 1.2,
            guardHeight: 1.1,
          },
        }),
    direction: 'both',
    accessible: true,
    locked: false,
    ...overrides,
  };
}

describe('design rule packs', () => {
  it('keeps utility diagnostics linked to deterministic fixture groups on each level', () => {
    const project = createDefaultProject('restaurant');
    const groundA = { ...createFixture('sink', 2, 2, 'level_ground'), id: 'sink_a', name: '下処理シンク' };
    const groundB = { ...createFixture('sink', 4, 2, 'level_ground'), id: 'sink_b', name: '洗浄シンク' };
    const upper = { ...createFixture('sink', 2, 2, 'level_upper'), id: 'sink_upper', name: '2階手洗い' };
    const result = analyzeDesign({
      project,
      zones: [],
      fixtures: [groundB, upper, groundA],
      levels: MULTI_LEVELS,
    });

    expect(result.utilityCounts.water).toBe(3);
    expect(result.utilityCounts.drain).toBe(3);
    const waterIssues = result.issues.filter((issue) => issue.ruleId === 'equipment.utility.water');
    expect(waterIssues).toHaveLength(2);
    expect(waterIssues[0]).toEqual(expect.objectContaining({
      levelId: 'level_ground',
      targetId: 'sink_a',
      targetType: 'fixture',
      sourceSelection: { type: 'fixture', id: 'sink_a', relatedIds: ['sink_b'] },
      message: expect.stringContaining('1階の給水を要する機器が2台'),
    }));
    expect(waterIssues[1]).toEqual(expect.objectContaining({
      levelId: 'level_upper',
      targetId: 'sink_upper',
      targetType: 'fixture',
      sourceSelection: { type: 'fixture', id: 'sink_upper', relatedIds: undefined },
      message: expect.stringContaining('2階の給水を要する機器が1台'),
    }));
  });

  it('flags narrow hosted doors and carries a versioned rule id', () => {
    const project = createDefaultProject('retail');
    const wall = createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 });
    const opening = { ...createOpening(wall, 'door'), width: 0.7 };
    const result = analyzeDesign({ project, zones: [], fixtures: [], walls: [wall], openings: [opening] });
    expect(result.rulePackId).toContain('2026.1');
    expect(result.issues.some((issue) => issue.ruleId === 'access.door.clear-width')).toBe(true);
  });

  it('keeps route blockers isolated to their own level', () => {
    const project = createDefaultProject('retail');
    const makeZone = (id: string, kind: Zone['kind'], x: number, y: number): Zone => ({
      id,
      name: id,
      kind,
      levelId: 'level_first',
      x,
      y,
      width: 1.5,
      depth: 1.5,
      color: '#668899',
      locked: false,
      required: false,
      notes: '',
    });
    const entrance = makeZone('entrance', 'entrance', project.frontage / 2 - 0.75, project.depth - 1.5);
    const sales = makeZone('sales', 'sales', 1, 1);
    const otherFloorWall = createWall(project, { x: 0, y: project.depth / 2 }, { x: project.frontage, y: project.depth / 2 }, 'level_second');
    const result = analyzeDesign({
      project,
      zones: [entrance, sales],
      fixtures: [],
      obstacles: [{ id: 'other_floor_blocker', name: '2階全面閉鎖', kind: 'blocked', levelId: 'level_second', x: 0, y: 0, width: project.frontage, depth: project.depth, locked: false }],
      walls: [otherFloorWall],
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.6, height: 3, locked: false },
      ],
    });

    expect(result.reachableZoneIds).toContain('sales');
    expect(result.unreachableZoneIds).not.toContain('sales');
  });

  it('blocks routes at authored walls, opens doors and passages, and keeps windows impassable', () => {
    const project = createDefaultProject('retail');
    const makeZone = (id: string, kind: Zone['kind'], y: number): Zone => ({
      id,
      name: id,
      kind,
      levelId: 'level_ground',
      x: project.frontage / 2 - 0.75,
      y,
      width: 1.5,
      depth: 1.5,
      color: '#668899',
      locked: false,
      required: false,
      notes: '',
    });
    const zones = [makeZone('entrance', 'entrance', project.depth - 1.5), makeZone('sales', 'sales', 1)];
    const wall = createWall(project, { x: 0, y: project.depth / 2 }, { x: project.frontage, y: project.depth / 2 });
    const door = createOpening(wall, 'door');
    const passage = { ...createOpening(wall, 'passage'), width: 2.4 };
    const window = { ...createOpening(wall, 'window'), width: 2.4 };
    const fixedDoor = { ...createOpening(wall, 'door'), width: 2.4, operation: 'fixed' as const };

    const sealed = analyzeDesign({ project, zones, fixtures: [], walls: [wall], openings: [] });
    const doored = analyzeDesign({ project, zones, fixtures: [], walls: [wall], openings: [door] });
    const opened = analyzeDesign({ project, zones, fixtures: [], walls: [wall], openings: [passage] });
    const windowed = analyzeDesign({ project, zones, fixtures: [], walls: [wall], openings: [window] });
    const fixed = analyzeDesign({ project, zones, fixtures: [], walls: [wall], openings: [fixedDoor] });
    const demolished = analyzeDesign({ project, zones, fixtures: [], walls: [{ ...wall, phase: 'demolish' }], openings: [] });

    expect(sealed.unreachableZoneIds).toContain('sales');
    expect(doored.reachableZoneIds).toContain('sales');
    expect(opened.reachableZoneIds).toContain('sales');
    expect(windowed.unreachableZoneIds).toContain('sales');
    expect(fixed.unreachableZoneIds).toContain('sales');
    expect(demolished.reachableZoneIds).toContain('sales');
  });

  it('does not invent an external exit on an upper floor and exposes a disconnected-level issue', () => {
    const project = createDefaultProject('retail');
    const makeZone = (id: string, kind: Zone['kind'], levelId: string, x: number, y: number): Zone => ({
      id, name: id, kind, levelId, x, y, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '',
    });
    const upperSales = makeZone('upper_sales', 'sales', 'level_second', 1, 1);
    const result = analyzeDesign({
      project,
      zones: [
        makeZone('ground_entry', 'entrance', 'level_first', project.frontage / 2, project.depth - 1.5),
        makeZone('ground_sales', 'sales', 'level_first', 1, 1),
        upperSales,
      ],
      fixtures: [],
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.5, height: 3, locked: false },
      ],
    });

    expect(result.unevaluatedZoneIds).not.toContain(upperSales.id);
    expect(result.reachableZoneIds).not.toContain(upperSales.id);
    expect(result.unreachableZoneIds).toContain(upperSales.id);
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.vertical.missing' }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.vertical.disconnected-level', levelId: 'level_second' }));
  });

  it('does not let duplicated entrance zones make a two-level building complete without a connector', () => {
    const project = createDefaultProject('retail');
    const zones = [
      multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
      multiLevelZone('ground_sales', 'sales', 'level_ground', 1, 1),
      multiLevelZone('upper_entry_copy', 'entrance', 'level_upper', 4.25, 11.5),
      multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
    ];
    const result = analyzeDesign({ project, levels: MULTI_LEVELS, zones, fixtures: [], verticalConnections: [] });

    expect(result.reachableZoneIds).toContain('ground_sales');
    expect(result.unreachableZoneIds).toContain('upper_sales');
    expect(result.routeStatus).toBe('partial');
    expect(result.verticalRouteStatus).toBe('partial');
    expect(result.unreachableLevelIds).toEqual(['level_upper']);
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.vertical.missing' }));
  });

  it('links floor components through a valid bidirectional connector and preserves accessibility status', () => {
    const project = createDefaultProject('retail');
    const zones = [
      multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
      multiLevelZone('ground_sales', 'sales', 'level_ground', 1, 1),
      multiLevelZone('upper_entry_copy', 'entrance', 'level_upper', 4.25, 11.5),
      multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
    ];
    const result = analyzeDesign({ project, levels: MULTI_LEVELS, zones, fixtures: [], verticalConnections: [verticalConnection()] });

    expect(result.routeStatus).toBe('complete');
    expect(result.verticalRouteStatus).toBe('complete');
    expect(result.accessibleVerticalRouteStatus).toBe('complete');
    expect(result.routeCoverage).toBe(1);
    expect(result.reachableZoneIds).toEqual(expect.arrayContaining(['ground_sales', 'upper_sales']));
    expect(result.unreachableLevelIds).toEqual([]);
    expect(result.issues.some((issue) => issue.ruleId?.startsWith('egress.vertical.'))).toBe(false);
  });

  it('connects every inferred intermediate stop and applies derived up/down travel to each adjacent storey', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      MULTI_LEVELS[0],
      { id: 'level_middle', name: '2階', elevation: 3.5, height: 3.5, locked: false },
      { id: 'level_top', name: '3階', elevation: 7, height: 3.5, locked: false },
    ];
    const zones = [
      multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
      multiLevelZone('middle_sales', 'sales', 'level_middle', 1, 1),
      multiLevelZone('top_sales', 'sales', 'level_top', 1, 1),
    ];
    const connection = verticalConnection({
      id: 'three_stop_ev',
      toLevelId: 'level_top',
      to: { x: 5, y: 7 },
    });

    const bidirectional = analyzeDesign({ project, levels, zones, fixtures: [], verticalConnections: [connection] });
    const towardExit = analyzeDesign({
      project,
      levels,
      zones,
      fixtures: [],
      verticalConnections: [{ ...connection, direction: 'to-from' }],
    });
    const awayFromExit = analyzeDesign({
      project,
      levels,
      zones,
      fixtures: [],
      verticalConnections: [{ ...connection, direction: 'from-to' }],
    });

    expect(bidirectional.verticalRouteStatus).toBe('complete');
    expect(bidirectional.accessibleVerticalRouteStatus).toBe('complete');
    expect(bidirectional.reachableZoneIds).toEqual(expect.arrayContaining(['middle_sales', 'top_sales']));
    expect(towardExit.verticalRouteStatus).toBe('complete');
    expect(towardExit.reachableZoneIds).toEqual(expect.arrayContaining(['middle_sales', 'top_sales']));
    expect(awayFromExit.verticalRouteStatus).toBe('partial');
    expect(awayFromExit.unreachableLevelIds).toEqual(expect.arrayContaining(['level_middle', 'level_top']));
    expect(awayFromExit.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ ruleId: 'egress.vertical.one-way', levelId: 'level_middle' }),
      expect.objectContaining({ ruleId: 'egress.vertical.one-way', levelId: 'level_top' }),
    ]));
  });

  it('uses a nonadjacent stair design as adjacent served-storey edges instead of rejecting the stair tower', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      MULTI_LEVELS[0],
      { id: 'level_middle', name: '2階', elevation: 3.5, height: 3.5, locked: false },
      { id: 'level_top', name: '3階', elevation: 7, height: 3.5, locked: false },
    ];
    const result = analyzeDesign({
      project,
      levels,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('middle_sales', 'sales', 'level_middle', 1, 1),
        multiLevelZone('top_sales', 'sales', 'level_top', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({
        id: 'three_storey_stair',
        name: '中央階段',
        kind: 'stair',
        toLevelId: 'level_top',
        to: { x: 5, y: 7 },
        direction: 'to-from',
        accessible: false,
      })],
    });

    expect(result.verticalRouteStatus).toBe('complete');
    expect(result.reachableZoneIds).toEqual(expect.arrayContaining(['middle_sales', 'top_sales']));
    expect(result.issues).not.toContainEqual(expect.objectContaining({ ruleId: 'egress.vertical.stair.nonadjacent' }));
  });

  it('does not certify an accessible EV whose derived accessibility dimensions contain a blocking error', () => {
    const project = createDefaultProject('retail');
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({
        width: 2,
        depth: 2,
        elevatorSpecification: {
          shaftWidth: 2,
          shaftDepth: 2,
          carClearWidth: 1.4,
          carClearDepth: 1.4,
          doorClearWidth: 0.7,
          frontClearDepth: 1.5,
        },
      })],
    });

    expect(result.verticalRouteStatus).toBe('complete');
    expect(result.accessibleVerticalRouteStatus).toBe('partial');
    expect(result.inaccessibleLevelIds).toContain('level_upper');
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'error', ruleId: 'elevator.accessibility.door', targetId: 'vertical_main' }),
      expect.objectContaining({ severity: 'warn', ruleId: 'access.vertical.unavailable', levelId: 'level_upper' }),
    ]));
  });

  it('removes an accessible EV from the step-free graph when its resolved shaft footprint hits a floor blocker', () => {
    const project = createDefaultProject('retail');
    const cornerBlocker: Fixture = {
      ...createFixture('custom', 5.85, 7.85, 'level_upper'),
      id: 'shaft_corner_blocker',
      name: 'シャフト隅柱',
      width: 0.3,
      depth: 0.3,
    };
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [cornerBlocker],
      verticalConnections: [verticalConnection({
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
      })],
    });

    expect(result.issues).toContainEqual(expect.objectContaining({
      severity: 'error',
      ruleId: 'geometry.vertical.resolved-footprint.fixture-collision',
      targetId: 'vertical_main',
      levelId: 'level_upper',
    }));
    expect(result.verticalRouteStatus).toBe('partial');
    expect(result.accessibleVerticalRouteStatus).toBe('partial');
    expect(result.inaccessibleLevelIds).toContain('level_upper');
  });

  it('removes an accessible EV from the step-free graph when its lobby leaves a served floor plate', () => {
    const project = createDefaultProject('retail');
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({
        from: { x: 8, y: 10.8 },
        to: { x: 8, y: 10.8 },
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
      })],
    });

    expect(result.issues).toContainEqual(expect.objectContaining({
      severity: 'error',
      ruleId: 'geometry.vertical.resolved-footprint.outside',
      targetId: 'vertical_main',
    }));
    expect(result.accessibleVerticalRouteStatus).toBe('partial');
    expect(result.inaccessibleLevelIds).toContain('level_upper');
  });

  it('reports source-linked required-footprint collisions per served level and blocks a complete vertical result', () => {
    const project = createDefaultProject('retail');
    const zones = [
      multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
      multiLevelZone('ground_sales', 'sales', 'level_ground', 1, 1),
      multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
    ];
    const first = verticalConnection({ id: 'ev_a', name: 'EV A' });
    const second = verticalConnection({ id: 'ev_b', name: 'EV B' });
    const input = { project, levels: MULTI_LEVELS, zones, fixtures: [], verticalConnections: [second, first] };

    const building = analyzeDesign(input);
    const conflicts = building.issues.filter((issue) => issue.ruleId === 'geometry.vertical.required-footprint-overlap');
    expect(conflicts).toHaveLength(2);
    expect(conflicts.map((issue) => issue.levelId).sort()).toEqual(['level_ground', 'level_upper']);
    conflicts.forEach((issue) => expect(issue).toMatchObject({
      severity: 'error',
      targetId: 'ev_a',
      category: 'geometry',
      sourceSelection: { type: 'vertical-connection', id: 'ev_a', relatedIds: ['ev_b'] },
      diagnosticId: expect.stringMatching(/^vfc_[a-z0-9]+$/),
    }));
    expect(building.verticalRouteStatus).toBe('partial');
    expect(building.accessibleVerticalRouteStatus).toBe('partial');
    expect(building.inaccessibleLevelIds).toContain('level_upper');
    expect(building.routeStatus).toBe('partial');

    const ground = analyzeDesignScope(input, 'level_ground').analysis;
    const groundConflicts = ground.issues.filter((issue) => issue.ruleId === 'geometry.vertical.required-footprint-overlap');
    expect(groundConflicts).toHaveLength(1);
    expect(groundConflicts[0]).toMatchObject({ levelId: 'level_ground', diagnosticId: conflicts.find((issue) => issue.levelId === 'level_ground')?.diagnosticId });

    const reordered = analyzeDesign({ ...input, verticalConnections: [first, second] });
    expect(reordered.issues.filter((issue) => issue.ruleId === 'geometry.vertical.required-footprint-overlap').map((issue) => issue.diagnosticId).sort())
      .toEqual(conflicts.map((issue) => issue.diagnosticId).sort());
  });

  it('audits translated shaft envelopes and level-bound lobbies in building and active-level scopes', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const stairConnection = verticalConnection({
      id: 'edge-stair',
      name: '端部階段',
      kind: 'stair',
      from: { x: 1, y: 5 },
      to: { x: 8, y: 5 },
      width: 3,
      depth: 4,
      accessible: false,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17, riserCount: 21,
        landingDepth: 1.2, guardHeight: 1.1,
      },
    });
    const shaftInput = { project, levels: MULTI_LEVELS, zones: [], fixtures: [], verticalConnections: [stairConnection] };
    const building = analyzeDesign(shaftInput);
    const ground = analyzeDesignScope(shaftInput, 'level_ground').analysis;
    const upper = analyzeDesignScope(shaftInput, 'level_upper').analysis;
    const outside = (result: typeof building) => result.issues.filter((issue) => issue.ruleId === 'geometry.vertical.resolved-footprint.outside');

    expect(outside(building)).toEqual([
      expect.objectContaining({
        levelId: 'level_ground',
        targetId: 'edge-stair',
        diagnosticId: expect.stringMatching(/^vfs_[a-z0-9]+$/),
        sourceSelection: { type: 'vertical-connection', id: 'edge-stair' },
        message: expect.stringContaining('シャフト外形'),
      }),
    ]);
    expect(outside(ground)).toEqual(outside(building));
    expect(outside(upper)).toEqual([]);

    const lobbyConnection = verticalConnection({
      id: 'edge-ev',
      name: '端部EV',
      from: { x: 5, y: 8.8 },
      to: { x: 5, y: 8.8 },
      width: 2,
      depth: 2,
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
    });
    const lobbyIssues = analyzeDesign({ ...shaftInput, verticalConnections: [lobbyConnection] }).issues
      .filter((issue) => issue.ruleId === 'geometry.vertical.resolved-footprint.outside');
    expect(lobbyIssues).toHaveLength(2);
    expect(lobbyIssues.every((issue) => issue.message.includes('乗降ロビー'))).toBe(true);
    expect(lobbyIssues.map((issue) => issue.levelId).sort()).toEqual(['level_ground', 'level_upper']);
  });

  it('evaluates one-way travel toward the exit rather than treating a connector as an undirected shortcut', () => {
    const project = createDefaultProject('retail');
    const zones = [
      multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
      multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
    ];
    const wrongWay = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones,
      fixtures: [],
      verticalConnections: [verticalConnection({ direction: 'from-to' })],
    });
    const towardExit = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones,
      fixtures: [],
      verticalConnections: [verticalConnection({ direction: 'to-from' })],
    });

    expect(wrongWay.routeStatus).toBe('partial');
    expect(wrongWay.unreachableZoneIds).toContain('upper_sales');
    expect(wrongWay.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.vertical.one-way', levelId: 'level_upper' }));
    expect(towardExit.routeStatus).toBe('complete');
    expect(towardExit.reachableZoneIds).toContain('upper_sales');
  });

  it('reports a separate accessible vertical status when only stairs provide egress', () => {
    const project = createDefaultProject('retail');
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({ kind: 'stair', name: '中央階段', accessible: false })],
    });

    expect(result.routeStatus).toBe('complete');
    expect(result.accessibleVerticalRouteStatus).toBe('partial');
    expect(result.inaccessibleLevelIds).toContain('level_upper');
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'access.vertical.unavailable', levelId: 'level_upper' }));
  });

  it('does not let distinct level IDs at nearly the same FL complete the vertical route', () => {
    const project = createDefaultProject('retail');
    const result = analyzeDesign({
      project,
      levels: [MULTI_LEVELS[0], { ...MULTI_LEVELS[1], elevation: 0.1 }],
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({ kind: 'stair', name: 'ゼロライズ階段', accessible: false })],
    });

    expect(result.verticalRouteStatus).toBe('partial');
    expect(result.unreachableLevelIds).toContain('level_upper');
    expect(result.issues).toContainEqual(expect.objectContaining({
      ruleId: 'egress.vertical.zero-rise',
      targetId: 'vertical_main',
    }));
  });

  it('never treats an accessible-flagged stair as a wheelchair vertical route', () => {
    const project = createDefaultProject('retail');
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection({ kind: 'stair', name: '誤申告階段', accessible: true })],
    });

    expect(result.verticalRouteStatus).toBe('complete');
    expect(result.accessibleVerticalRouteStatus).toBe('partial');
    expect(result.inaccessibleLevelIds).toContain('level_upper');
    expect(result.issues).toContainEqual(expect.objectContaining({
      ruleId: 'access.vertical.stair-not-accessible',
      targetId: 'vertical_main',
    }));
  });

  it('uses stable rule IDs for orphan, malformed, and blocked endpoint defects', () => {
    const project = createDefaultProject('retail');
    const zones = [multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5)];
    const result = analyzeDesign({
      project,
      levels: MULTI_LEVELS,
      zones,
      fixtures: [],
      verticalConnections: [
        verticalConnection({ id: 'orphan', toLevelId: 'missing' }),
        verticalConnection({ id: 'malformed', direction: 'sideways' as VerticalConnection['direction'] }),
        verticalConnection({ id: 'blocked', from: { x: 0, y: 0 }, to: { x: 0, y: 0 } }),
      ],
    });
    const ruleIds = result.issues.map((issue) => issue.ruleId);

    expect(ruleIds).toEqual(expect.arrayContaining([
      'egress.vertical.orphan-level',
      'egress.vertical.malformed',
      'egress.vertical.endpoint-blocked',
    ]));
  });

  it('seeds every passable entrance and does not let one blocked entrance poison the level', () => {
    const project = createDefaultProject('retail');
    const makeZone = (id: string, kind: Zone['kind'], x: number, y: number, width = 1.2, depth = 1.2): Zone => ({
      id, name: id, kind, levelId: 'level_ground', x, y, width, depth, color: '#668899', locked: false, required: false, notes: '',
    });
    const blockedEntrance = makeZone('blocked_entry', 'entrance', 0.3, project.depth - 1.5);
    const openEntrance = makeZone('open_entry', 'entrance', project.frontage - 1.5, project.depth - 1.5);
    const sales = makeZone('sales', 'sales', project.frontage - 2, 1, 1.5, 1.5);
    const result = analyzeDesign({
      project,
      zones: [blockedEntrance, openEntrance, sales],
      fixtures: [],
      obstacles: [{ id: 'entry_blocker', name: '閉鎖', kind: 'blocked', levelId: 'level_ground', x: blockedEntrance.x, y: blockedEntrance.y, width: blockedEntrance.width, depth: blockedEntrance.depth, locked: false }],
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
    });

    expect(result.reachableZoneIds).toContain('sales');
    expect(result.levelRoutes[0].status).toBe('evaluated');
    expect(result.routeStatus).toBe('partial');
    expect(result.issues.some((issue) => issue.ruleId === 'egress.route.blocked-entry')).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.route.entrance-blocked', targetId: 'blocked_entry', levelId: 'level_ground' }));
  });

  it('never seeds a blocked entrance cell', () => {
    const project = createDefaultProject('retail');
    const entrance: Zone = { id: 'entry', name: '入口', kind: 'entrance', levelId: 'level_ground', x: 1, y: project.depth - 1.5, width: 1.2, depth: 1.2, color: '#668899', locked: false, required: true, notes: '' };
    const sales: Zone = { ...entrance, id: 'sales', name: '売場', kind: 'sales', x: 1, y: 1 };
    const result = analyzeDesign({
      project,
      zones: [entrance, sales],
      fixtures: [],
      obstacles: [{ id: 'block', name: '閉鎖', kind: 'blocked', levelId: 'level_ground', x: entrance.x - 0.5, y: entrance.y - 0.5, width: entrance.width + 1, depth: entrance.depth + 1, locked: false }],
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
    });

    expect(result.levelRoutes[0].status).toBe('blocked-entrance');
    expect(result.unreachableZoneIds).toContain('sales');
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'egress.route.blocked-entry', levelId: 'level_ground' }));
  });

  it('applies route clearance to the shell boundary and rejects a sub-diameter edge gap', () => {
    const project = { ...createDefaultProject('retail'), frontage: 3, depth: 6, shellPolygon: undefined };
    const entrance: Zone = { id: 'entry', name: '入口', kind: 'entrance', levelId: 'level_ground', x: 0.4, y: 4.5, width: 1.2, depth: 1.2, color: '#668899', locked: false, required: true, notes: '' };
    const sales: Zone = { ...entrance, id: 'sales', name: '売場', kind: 'sales', y: 0.4 };
    const barrier: Fixture = {
      ...createFixture('custom', 0.6, 2.5),
      id: 'barrier',
      width: 2.4,
      depth: 1,
      height: 1,
      rotation: 0,
      placementMode: 'floor',
    };
    const result = analyzeDesign({ project, zones: [entrance, sales], fixtures: [barrier] });

    expect(result.unreachableZoneIds).toContain(sales.id);
    expect(result.reachableZoneIds).not.toContain(sales.id);
  });

  it('does not treat ceiling-, wall-, or surface-mounted equipment as a floor-route blocker', () => {
    const project = createDefaultProject('retail');
    const entrance: Zone = { id: 'entry', name: '入口', kind: 'entrance', levelId: 'level_ground', x: 1, y: project.depth - 1.5, width: 1.5, depth: 1.2, color: '#668899', locked: false, required: true, notes: '' };
    const sales: Zone = { ...entrance, id: 'sales', name: '売場', kind: 'sales', x: 1, y: 1 };
    const mounted = (id: string, placementMode: Fixture['placementMode']): Fixture => ({
      id,
      name: id,
      kind: placementMode === 'ceiling' ? 'aircon' : 'custom',
      levelId: 'level_ground',
      placementMode,
      x: 0,
      y: 0,
      width: project.frontage,
      depth: project.depth,
      height: 0.3,
      rotation: 0,
      color: '#888888',
      phase: 'new',
      locked: false,
    });
    const result = analyzeDesign({
      project,
      zones: [entrance, sales],
      fixtures: [mounted('ceiling', 'ceiling'), mounted('wall', 'wall'), mounted('surface', 'surface')],
    });

    expect(result.levelRoutes[0].status).toBe('evaluated');
    expect(result.reachableZoneIds).toContain(sales.id);
  });

  it('uses one connected seed per entrance instead of teleporting across a wall that crosses the entrance zone', () => {
    const project = createDefaultProject('retail');
    const entrance: Zone = { id: 'entry', name: '奥行きのある入口', kind: 'entrance', levelId: 'level_ground', x: project.frontage / 2 - 1, y: 4, width: 2, depth: 4, color: '#668899', locked: false, required: true, notes: '' };
    const sales: Zone = { ...entrance, id: 'sales', name: '売場', kind: 'sales', x: project.frontage / 2 - 1, y: 1, depth: 1.5 };
    const wall = createWall(project, { x: 0, y: 5 }, { x: project.frontage, y: 5 });
    const result = analyzeDesign({ project, zones: [entrance, sales], fixtures: [], walls: [wall], openings: [] });

    expect(result.unreachableZoneIds).toContain('sales');
  });

  it('creates a reusable active-level analysis input including only hosted openings on that level', () => {
    const project = createDefaultProject('retail');
    const firstWall = createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, 'level_first');
    const secondWall = createWall(project, { x: 0, y: 4 }, { x: 4, y: 4 }, 'level_second');
    const firstOpening = createOpening(firstWall, 'door');
    const secondOpening = createOpening(secondWall, 'door');
    const scoped = scopeAnalysisInput({
      project,
      zones: [],
      fixtures: [],
      walls: [firstWall, secondWall],
      openings: [firstOpening, secondOpening],
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.5, height: 3, locked: false },
      ],
    }, 'level_second');

    expect(scoped.scope.label).toBe('現在階: 2階');
    expect(scoped.input.scopeKind).toBe('active-level');
    expect(scoped.input.walls).toEqual([secondWall]);
    expect(scoped.input.openings).toEqual([secondOpening]);
  });

  it('delegates upper-floor egress and other building-wide rules to building scope', () => {
    const project = createDefaultProject('retail');
    const input = {
      project,
      levels: MULTI_LEVELS,
      zones: [
        multiLevelZone('ground_entry', 'entrance', 'level_ground', 4.25, 11.5),
        multiLevelZone('ground_sales', 'sales', 'level_ground', 1, 1),
        multiLevelZone('upper_sales', 'sales', 'level_upper', 1, 1),
      ],
      fixtures: [],
      verticalConnections: [verticalConnection()],
    };
    const building = analyzeDesignScope(input);
    const upper = analyzeDesignScope(input, 'level_upper');

    expect(building.scope.kind).toBe('building');
    expect(building.analysis.routeStatus).toBe('complete');
    expect(building.analysis.issues.some((issue) => issue.ruleId === 'scope.building-only')).toBe(false);
    expect(upper.scope.kind).toBe('active-level');
    expect(upper.analysis.issues.some((issue) => issue.ruleId?.startsWith('egress.route.'))).toBe(false);
    expect(upper.analysis.issues.some((issue) => issue.ruleId?.startsWith('egress.vertical.'))).toBe(false);
    expect(upper.analysis.issues).toContainEqual(expect.objectContaining({ severity: 'info', ruleId: 'scope.building-only' }));
  });

  it('uses net wall finish area and the true polygon ceiling area for cost quantities', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 0, y: 2 }, { x: 10, y: 2 }), height: 3, materialId: 'wall_finish' };
    const door = { ...createOpening(wall, 'door'), offset: 4, width: 2, height: 2, sillHeight: 0 };
    const overlappingDoor = { ...door, id: 'door_overlap', offset: 4.5 };
    const ceiling: Ceiling = {
      id: 'ceiling_l', name: 'L天井', levelId: wall.levelId, x: 0, y: 0, width: 4, depth: 3,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 3 }, { x: 0, y: 3 }],
      elevation: 2.8, thickness: 0.08, materialId: 'ceiling_finish', locked: false,
    };
    const material = (id: string): MaterialDefinition => ({ id, name: id, category: id.startsWith('wall') ? 'wall' : 'ceiling', baseColor: '#dddddd', roughness: 0.8, metalness: 0, opacity: 1, textureScale: 1, unitCostYen: 1_000 });
    const result = analyzeDesign({
      project,
      zones: [],
      fixtures: [],
      walls: [wall],
      openings: [door, overlappingDoor],
      ceilings: [ceiling],
      materials: [material('wall_finish'), material('ceiling_finish')],
    });
    const wallCost = result.costLines.find((line) => line.category === 'wall');
    const ceilingCost = result.costLines.find((line) => line.category === 'ceiling');

    // 開口unionは幅2.5m×高さ2m=5㎡。壁仕上は両面なので (30-5)×2=50㎡。
    expect(wallCost).toMatchObject({ quantity: 50, subtotalYen: 50_000 });
    expect(ceilingCost).toMatchObject({ quantity: 8, subtotalYen: 8_000 });
  });

  it('budgets only new work and explicitly reports existing and demolition exclusions', () => {
    const project = createDefaultProject('retail');
    const fixture = (id: string, phase: Fixture['phase'], unitCostYen: number): Fixture => ({
      ...createFixture('custom', 1, 1), id, name: id, phase, unitCostYen,
    });
    const newWall = { ...createWall(project, { x: 0, y: 1 }, { x: 2, y: 1 }), id: 'new_wall', phase: 'new' as const };
    const existingWall = { ...newWall, id: 'existing_wall', phase: 'existing' as const };
    const demolishedWall = { ...newWall, id: 'demolished_wall', phase: 'demolish' as const };

    const result = analyzeDesign({
      project,
      zones: [],
      fixtures: [fixture('new', 'new', 100), fixture('existing', 'existing', 200), fixture('demolish', 'demolish', 300)],
      walls: [newWall, existingWall, demolishedWall],
    });

    expect(result.costLines.filter((line) => line.category === 'fixture').map((line) => line.label)).toEqual(['new']);
    expect(result.costLines.filter((line) => line.category === 'wall')).toHaveLength(1);
    expect(result.totalCostYen).toBe(100);
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'cost.scope.phase-exclusions' }));
  });
});
