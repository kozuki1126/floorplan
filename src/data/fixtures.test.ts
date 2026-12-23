import { describe, expect, it } from 'vitest';
import { analyzeDesign } from '../lib/analysis';
import {
  convexPolygonsOverlap,
  fixturePolygon,
  orientedFixtureFront,
  polygonInsidePolygon,
  polygonIntersectsRect,
  shellPolygon,
  zonePolygon,
} from '../lib/geometry';
import { customerSeatCapacity } from '../lib/seating';
import { findOpeningSwingClearanceConflicts } from '../lib/openingSwingClearance';
import { deriveVerticalConnectionDesign } from '../lib/verticalCirculationDesign';
import {
  findVerticalConnectionPlacement,
  verticalConnectionPlacementFootprintsFromDesign,
} from '../lib/verticalConnectionPlacement';
import { DEFAULT_ELEVATOR_SPECIFICATION } from '../lib/verticalConnections';
import { validate } from '../lib/validate';
import type { FixtureKind, Level, Obstacle, ValidationIssue, VerticalConnection, Zone, ZoneKind } from '../types';
import { autoGenerateFixtures } from './fixtures';
import { createDefaultProject, generateZones, STORE_TEMPLATES, STORE_TYPE_ORDER } from './templates';
import { generateZoneArchitecture } from './zoneArchitecture';

const placementRuleIds = new Set([
  'geometry.fixture.collision',
  'geometry.fixture.clearance',
]);

const expectedKindsByZone: Partial<Record<ZoneKind, FixtureKind[]>> = {
  checkout: ['register'],
  display: ['rack', 'shelf'],
  sales: ['shelf', 'rack'],
  kitchen: ['sink', 'stove'],
  storage: ['shelf'],
  receiving: ['shelf'],
  service: ['counter'],
  deli: ['counter'],
  dairy: ['fridge'],
  frozen: ['freezer'],
  produce: ['shelf'],
};

function generatedSignature(fixtures: ReturnType<typeof autoGenerateFixtures>) {
  return fixtures.map(({ id, name, kind, levelId, x, y, width, depth, height, rotation, color }) => ({
    id, name, kind, levelId, x, y, width, depth, height, rotation, color,
  }));
}

function relevantRuleIds(issues: ValidationIssue[]) {
  return issues
    .map((issue) => issue.ruleId)
    .filter((ruleId): ruleId is string => Boolean(ruleId));
}

function rectangularShell(width: number, depth: number) {
  return [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: depth }, { x: 0, y: depth }];
}

function customZone(id: string, kind: ZoneKind, width: number, depth: number, polygon?: Zone['polygon'], x = 0, y = 0): Zone {
  return {
    id,
    name: id,
    kind,
    levelId: 'level_ground',
    x,
    y,
    width,
    depth,
    polygon,
    color: '#889988',
    locked: false,
    required: true,
    notes: '',
  };
}

function frontBlocker(fixture: ReturnType<typeof autoGenerateFixtures>[number], id: string): Obstacle {
  const front = orientedFixtureFront(fixture, 0.9);
  const center = front.reduce((sum, point) => ({ x: sum.x + point.x / front.length, y: sum.y + point.y / front.length }), { x: 0, y: 0 });
  return {
    id,
    name: id,
    kind: 'column',
    levelId: fixture.levelId,
    x: center.x - 0.1,
    y: center.y - 0.1,
    width: 0.2,
    depth: 0.2,
    locked: true,
  };
}

describe('validation-aware automatic fixture placement', () => {
  it.each(STORE_TYPE_ORDER)('keeps %s auto fixtures outside every generated door swing', (storeType) => {
    const project = createDefaultProject(storeType);
    const zones = generateZones(project, 'level_ground');
    const architecture = generateZoneArchitecture(project, zones);
    const fixtures = autoGenerateFixtures(zones, [], shellPolygon(project), architecture);
    const fixtureConflicts = findOpeningSwingClearanceConflicts({
      ...architecture,
      fixtures,
      obstacles: [],
    }).flatMap((conflict) => conflict.blockers.filter((blocker) => blocker.type === 'fixture'));

    expect(fixtures.length).toBeGreaterThan(0);
    expect(fixtureConflicts, `${storeType} must preserve every authored door swing`).toEqual([]);
  });

  it.each(STORE_TYPE_ORDER)('keeps %s template and generated-layout validation at 90+ with required zones intact', (storeType) => {
    const project = createDefaultProject(storeType);
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const shell = shellPolygon(project);
    const fixtures = autoGenerateFixtures(zones, [], shell);
    const baseline = validate(project, zones, [], [], { levels: [level] });
    const generated = validate(project, zones, fixtures, [], { levels: [level] });
    const analysis = analyzeDesign({ project, zones, fixtures, levels: [level] });
    const generatedRuleIds = relevantRuleIds(generated.issues);
    const serviceFrontCollisions = fixtures
      .filter((fixture) => ['register', 'fridge', 'freezer'].includes(fixture.kind))
      .flatMap((fixture) => fixtures
        .filter((other) => other.id !== fixture.id && convexPolygonsOverlap(orientedFixtureFront(fixture, 0.9), fixturePolygon(other)))
        .map((other) => `${fixture.id}->${other.id}`));

    expect(STORE_TEMPLATES[storeType].requiredKinds.every((kind) => zones.some((zone) => zone.kind === kind))).toBe(true);
    expect(fixtures.length).toBeGreaterThan(0);
    expect(baseline.score).toBeLessThan(90);
    expect(baseline.issues.some((issue) => issue.ruleId?.startsWith('equipment.fixture.required-'))).toBe(true);
    zones.forEach((zone) => {
      const expectedKinds = expectedKindsByZone[zone.kind];
      if (!expectedKinds) return;
      expect(fixtures.some((fixture) => (
        fixture.levelId === zone.levelId
        && expectedKinds.includes(fixture.kind)
        && polygonInsidePolygon(fixturePolygon(fixture), zonePolygon(zone), 0.015)
      )), `${storeType}:${zone.kind} must contain ${expectedKinds.join('/')}`).toBe(true);
    });
    if (storeType === 'restaurant' || storeType === 'cafe') {
      expect(customerSeatCapacity(zones, fixtures)).toBeGreaterThan(0);
    }
    expect(serviceFrontCollisions).toEqual([]);
    expect(generated.issues.filter((issue) => issue.severity !== 'info').map(({ severity, message, ruleId }) => ({ severity, message, ruleId }))).toEqual([]);
    expect(generated.score).toBe(100);
    expect(generatedRuleIds.filter((ruleId) => placementRuleIds.has(ruleId))).toEqual([]);
    expect(generatedRuleIds.filter((ruleId) => ruleId.startsWith('egress.route.'))).toEqual([]);
    expect(analysis.routeStatus).toBe('complete');
    fixtures.filter((fixture) => ['register', 'fridge', 'freezer'].includes(fixture.kind)).forEach((fixture) => {
      const front = orientedFixtureFront(fixture, 0.9);
      expect(polygonInsidePolygon(front, shell, 0.015), `${storeType}:${fixture.kind} front must stay inside shell`).toBe(true);
      if (fixture.kind !== 'register') return;
      const fixtureCenter = { x: fixture.x + fixture.width / 2, y: fixture.y + fixture.depth / 2 };
      const frontCenter = front.reduce((sum, point) => ({ x: sum.x + point.x / front.length, y: sum.y + point.y / front.length }), { x: 0, y: 0 });
      const approach = zones
        .filter((zone) => zone.kind === 'entrance' || zone.kind === 'queue')
        .map((zone) => ({ x: zone.x + zone.width / 2, y: zone.y + zone.depth / 2 }))
        .sort((a, b) => Math.hypot(a.x - fixtureCenter.x, a.y - fixtureCenter.y) - Math.hypot(b.x - fixtureCenter.x, b.y - fixtureCenter.y))[0];
      expect(approach).toBeDefined();
      expect((frontCenter.x - fixtureCenter.x) * (approach.x - fixtureCenter.x)
        + (frontCenter.y - fixtureCenter.y) * (approach.y - fixtureCenter.y)).toBeGreaterThan(0);
    });
  });

  it('produces a collision-free restaurant layout with a complete entrance route', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const fixtures = autoGenerateFixtures(zones, [], shellPolygon(project));
    const result = validate(project, zones, fixtures, [], { levels: [level] });
    const analysis = analyzeDesign({ project, zones, fixtures, levels: [level] });
    const generatedRuleIds = relevantRuleIds(result.issues);

    expect(fixtures.length).toBeGreaterThanOrEqual(10);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(generatedRuleIds.filter((ruleId) => placementRuleIds.has(ruleId))).toEqual([]);
    expect(generatedRuleIds.filter((ruleId) => ruleId.startsWith('egress.route.'))).toEqual([]);
    expect(analysis.routeStatus).toBe('complete');
    expect(analysis.unreachableZoneIds).toEqual([]);
  });

  it('returns byte-for-byte stable authored fixture data for the same zones', () => {
    const project = createDefaultProject('restaurant');
    const zones = generateZones(project, 'level_ground');

    const shell = shellPolygon(project);
    const first = autoGenerateFixtures(zones, [], shell);
    const second = autoGenerateFixtures(zones, [], shell);
    expect(generatedSignature(first)).toEqual(generatedSignature(second));
    expect(new Set(first.map((fixture) => fixture.id)).size).toBe(first.length);
  });

  it('repairs a restaurant sink when a column blocks its default workfront', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const obstacle: Obstacle = {
      id: 'column_sink_front',
      name: 'シンク前柱',
      kind: 'column',
      levelId: level.id,
      x: 0.7,
      y: 1.15,
      width: 0.2,
      depth: 0.2,
      locked: true,
    };
    const fixtures = autoGenerateFixtures(zones, [obstacle], shellPolygon(project));
    const sink = fixtures.find((fixture) => fixture.kind === 'sink');
    const result = validate(project, zones, fixtures, [obstacle], { levels: [level] });

    expect(sink).toBeDefined();
    expect(polygonIntersectsRect(orientedFixtureFront(sink!, 0.9), obstacle)).toBe(false);
    expect(result.issues.filter((issue) => issue.severity !== 'info')).toEqual([]);
    expect(result.score).toBe(100);
  });

  it('crosses fixed-grid cliffs for narrow dining and produce zones', () => {
    const dining = customZone('dining_cliff', 'dining', 4.49, 10);
    const diningFixtures = autoGenerateFixtures([dining], [], rectangularShell(4.49, 10));
    const produce = customZone('produce_cliff', 'produce', 6.29, 10);
    const produceFixtures = autoGenerateFixtures([produce], [], rectangularShell(6.29, 10));

    expect(customerSeatCapacity([dining], diningFixtures)).toBeGreaterThan(0);
    expect(produceFixtures.some((fixture) => fixture.kind === 'shelf')).toBe(true);
    expect(produceFixtures.some((fixture) => fixture.kind === 'freezer')).toBe(false);
  });

  it('samples the full length of a large zone when the target-side half is blocked', () => {
    const dining = customZone('long_partially_blocked_dining', 'dining', 4.49, 30);
    const blocker: Obstacle = {
      id: 'front_half_blocked', name: '前半使用不可', kind: 'blocked', levelId: dining.levelId,
      x: 0, y: 0, width: 4.49, depth: 16, locked: true,
    };
    const fixtures = autoGenerateFixtures([dining], [blocker], rectangularShell(4.49, 30));

    expect(customerSeatCapacity([dining], fixtures)).toBeGreaterThan(0);
    expect(fixtures.every((fixture) => fixture.y >= 16)).toBe(true);
  });

  it.each(['produce', 'deli'] as const)('finds a semantic fixture inside a 20㎡ L-shaped %s zone', (kind) => {
    const polygon = [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 2.5 },
      { x: 2, y: 2.5 },
      { x: 2, y: 5 },
      { x: 0, y: 5 },
    ];
    const zone = customZone(`${kind}_l_shape`, kind, 6, 5, polygon);
    const fixtures = autoGenerateFixtures([zone], [], rectangularShell(6, 5));
    const expectedKind: FixtureKind = kind === 'produce' ? 'shelf' : 'counter';

    expect(fixtures.some((fixture) => fixture.kind === expectedKind)).toBe(true);
    expect(fixtures.every((fixture) => polygonInsidePolygon(fixturePolygon(fixture), zonePolygon(zone), 0.015))).toBe(true);
  });

  it('repairs cafe sink, stove, register and cold-storage fronts after a localized obstruction', () => {
    const cafeProject = createDefaultProject('cafe');
    const cafeZones = generateZones(cafeProject, 'level_ground');
    const cafeShell = shellPolygon(cafeProject);
    const cafeBaseline = autoGenerateFixtures(cafeZones, [], cafeShell);
    const restaurantProject = createDefaultProject('restaurant');
    const restaurantZones = generateZones(restaurantProject, 'level_ground');
    const restaurantShell = shellPolygon(restaurantProject);
    const restaurantBaseline = autoGenerateFixtures(restaurantZones, [], restaurantShell);
    const coldShell = rectangularShell(5.2, 4);
    const coldScenarios = (['dairy', 'frozen'] as const).map((kind) => {
      const zone = customZone(`${kind}_repair`, kind, 4.2, 2.5, undefined, 0.5, 0.5);
      return { zones: [zone], shell: coldShell, fixtures: autoGenerateFixtures([zone], [], coldShell), kind: kind === 'dairy' ? 'fridge' as const : 'freezer' as const };
    });
    const scenarios = [
      { zones: cafeZones, shell: cafeShell, fixtures: cafeBaseline, kind: 'sink' as const },
      { zones: cafeZones, shell: cafeShell, fixtures: cafeBaseline, kind: 'stove' as const },
      { zones: restaurantZones, shell: restaurantShell, fixtures: restaurantBaseline, kind: 'register' as const },
      ...coldScenarios,
    ];

    scenarios.forEach(({ zones, shell, fixtures, kind }) => {
      const baseline = fixtures.find((fixture) => fixture.kind === kind);
      expect(baseline, `${kind} baseline`).toBeDefined();
      const obstacle = frontBlocker(baseline!, `${kind}_front_blocker`);
      const repaired = autoGenerateFixtures(zones, [obstacle], shell);
      const replacement = repaired.find((fixture) => fixture.kind === kind);
      expect(replacement, `${kind} replacement`).toBeDefined();
      expect(polygonIntersectsRect(orientedFixtureFront(replacement!, 0.9), obstacle), `${kind} front clearance`).toBe(false);
    });
  });

  it('repairs the convenience frozen case without entering the implicit shell wall', () => {
    const project = createDefaultProject('convenience');
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const shell = shellPolygon(project);
    const baseline = autoGenerateFixtures(zones, [], shell);
    const freezer = baseline.find((fixture) => fixture.kind === 'freezer');
    expect(freezer).toBeDefined();
    const obstacle = frontBlocker(freezer!, 'convenience_freezer_front');
    const repaired = autoGenerateFixtures(zones, [obstacle], shell);
    const replacement = repaired.find((fixture) => fixture.kind === 'freezer');
    const result = validate(project, zones, repaired, [obstacle], { levels: [level] });

    expect(replacement).toBeDefined();
    expect(polygonIntersectsRect(orientedFixtureFront(replacement!, 0.9), obstacle)).toBe(false);
    expect(result.issues.some((issue) => [
      'geometry.fixture.wall-collision',
      'equipment.cold-storage.front-clearance',
      'equipment.fixture.required-frozen',
    ].includes(issue.ruleId ?? ''))).toBe(false);
  });

  it('preserves the convenience register program or emits a critical shortfall after a local blocker', () => {
    const project = createDefaultProject('convenience');
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const shell = shellPolygon(project);
    const baseline = autoGenerateFixtures(zones, [], shell);
    const register = baseline.find((fixture) => fixture.kind === 'register');
    expect(register).toBeDefined();
    const obstacle = frontBlocker(register!, 'convenience_register_front');
    const repaired = autoGenerateFixtures(zones, [obstacle], shell);
    const result = validate(project, zones, repaired, [obstacle], { levels: [level] });

    const registerCount = repaired.filter((fixture) => fixture.kind === 'register').length;
    const capacityIssue = result.issues.find((issue) => issue.ruleId === 'equipment.checkout.capacity-shortfall');
    if (registerCount < 2) {
      expect(capacityIssue).toEqual(expect.objectContaining({ severity: 'error' }));
      expect(result.score).toBeLessThanOrEqual(84);
    } else {
      expect(capacityIssue).toBeUndefined();
    }
  });

  it('faces a fallback register toward a lateral entrance instead of accepting any positive dot product', () => {
    const checkout = customZone('lateral_checkout', 'checkout', 2, 2, undefined, 6, 4);
    const entrance = customZone('lateral_entrance', 'entrance', 1, 1, undefined, 0, 3.85);
    const fixtures = autoGenerateFixtures([checkout, entrance], [], rectangularShell(10, 10));
    const register = fixtures.find((fixture) => fixture.kind === 'register');
    expect(register).toBeDefined();
    const center = { x: register!.x + register!.width / 2, y: register!.y + register!.depth / 2 };
    const front = orientedFixtureFront(register!, 0.9);
    const frontCenter = front.reduce((sum, point) => ({ x: sum.x + point.x / front.length, y: sum.y + point.y / front.length }), { x: 0, y: 0 });
    const approach = { x: entrance.x + entrance.width / 2, y: entrance.y + entrance.depth / 2 };
    const frontVector = { x: frontCenter.x - center.x, y: frontCenter.y - center.y };
    const approachVector = { x: approach.x - center.x, y: approach.y - center.y };
    const cosine = (frontVector.x * approachVector.x + frontVector.y * approachVector.y)
      / (Math.hypot(frontVector.x, frontVector.y) * Math.hypot(approachVector.x, approachVector.y));

    expect(cosine).toBeGreaterThan(0.5);
  });

  it('reports a checkout shortfall when its only correct customer-facing direction exits the shell', () => {
    const checkout = customZone('front_edge_checkout', 'checkout', 2, 1, undefined, 1, 3);
    const entrance = customZone('front_edge_entrance', 'entrance', 1, 0.3, undefined, 1.5, 3.7);
    const shell = rectangularShell(4, 4);
    const fixtures = autoGenerateFixtures([checkout, entrance], [], shell);

    expect(fixtures.some((fixture) => fixture.kind === 'register')).toBe(false);
  });

  it('does not place a register whose front bridges a thin concave-shell notch', () => {
    const shell = [
      { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 }, { x: 3.1, y: 6 },
      { x: 3.1, y: 3 }, { x: 2.9, y: 3 }, { x: 2.9, y: 6 }, { x: 0, y: 6 },
    ];
    const checkout = customZone('notched_checkout', 'checkout', 1.3, 0.8, undefined, 2.35, 2.1);
    const entrance = customZone('notched_entrance', 'entrance', 1, 1, undefined, 3.5, 5);
    const fixtures = autoGenerateFixtures([checkout, entrance], [], shell);

    expect(fixtures.some((fixture) => fixture.kind === 'register')).toBe(false);
  });

  it('places shelving in storage and receiving zones', () => {
    const storage = customZone('storage_required', 'storage', 3, 3, undefined, 0.5, 0.5);
    const receiving = customZone('receiving_required', 'receiving', 3, 3, undefined, 4, 0.5);
    const fixtures = autoGenerateFixtures([storage, receiving], [], rectangularShell(7.5, 4));

    [storage, receiving].forEach((zone) => {
      expect(fixtures.some((fixture) => (
        fixture.kind === 'shelf'
        && polygonInsidePolygon(fixturePolygon(fixture), zonePolygon(zone), 0.015)
      )), zone.kind).toBe(true);
    });
  });

  it('reports explicit capacity shortfalls instead of silently passing a fully blocked plan', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones = generateZones(project, level.id);
    const obstacle: Obstacle = {
      id: 'blocked_all_candidates',
      name: '全面使用不可領域',
      kind: 'blocked',
      levelId: level.id,
      x: 0,
      y: 0,
      width: project.frontage,
      depth: project.depth,
      locked: true,
    };
    const fixtures = autoGenerateFixtures(zones, [obstacle], shellPolygon(project));
    const result = validate(project, zones, fixtures, [obstacle], { levels: [level] });

    expect(fixtures).toEqual([]);
    expect(result.issues.some((issue) => issue.ruleId?.startsWith('equipment.fixture.required-'))).toBe(true);
    expect(result.score).toBeLessThan(90);
  });

  it('fails fast when a very large zone is completely covered by one obstacle', () => {
    const storage = customZone('huge_blocked_storage', 'storage', 120, 120);
    const blocker: Obstacle = {
      id: 'huge_blocker', name: '全面使用不可', kind: 'blocked', levelId: storage.levelId,
      x: 0, y: 0, width: 120, depth: 120, locked: true,
    };
    const startedAt = performance.now();
    const fixtures = autoGenerateFixtures([storage], [blocker], rectangularShell(120, 120));
    const elapsedMs = performance.now() - startedAt;

    expect(fixtures).toEqual([]);
    expect(elapsedMs).toBeLessThan(500);
  });

  it('keeps identical XY layouts independent on each level', () => {
    const project = createDefaultProject('restaurant');
    const ground = generateZones(project, 'level_ground');
    const upper = ground.map((zone, index): Zone => ({ ...zone, id: `upper-zone-${index}`, levelId: 'level_upper' }));
    const shell = shellPolygon(project);
    const groundFixtures = autoGenerateFixtures(ground, [], shell);
    const stackedFixtures = autoGenerateFixtures([...ground, ...upper], [], shell);
    const stackedGround = stackedFixtures.filter((fixture) => fixture.levelId === 'level_ground');
    const stackedUpper = stackedFixtures.filter((fixture) => fixture.levelId === 'level_upper');
    const geometry = (fixtures: typeof stackedFixtures) => fixtures.map(({ kind, x, y, width, depth, rotation }) => ({ kind, x, y, width, depth, rotation }));

    expect(geometry(stackedGround)).toEqual(geometry(groundFixtures));
    expect(geometry(stackedUpper)).toEqual(geometry(groundFixtures));
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false },
      { id: 'level_upper', name: '2階', elevation: project.ceilingHeight, height: project.ceilingHeight, locked: false },
    ];
    const seedPoint = { x: project.frontage / 2, y: project.depth / 2 };
    const elevatorSeed: VerticalConnection = {
      id: 'fixture-test-elevator',
      name: '中央EV',
      kind: 'elevator',
      fromLevelId: 'level_ground',
      toLevelId: 'level_upper',
      from: seedPoint,
      to: seedPoint,
      width: DEFAULT_ELEVATOR_SPECIFICATION.shaftWidth,
      depth: DEFAULT_ELEVATOR_SPECIFICATION.shaftDepth,
      elevatorSpecification: { ...DEFAULT_ELEVATOR_SPECIFICATION, carClearDepth: 1.4 },
      direction: 'both',
      accessible: true,
      locked: false,
    };
    const elevatorDesign = deriveVerticalConnectionDesign(elevatorSeed, levels);
    if (!elevatorDesign.ok) throw new Error('Expected the fixture-test elevator design to resolve');
    const placement = findVerticalConnectionPlacement({
      project,
      levels,
      existingConnections: [],
      fixtures: stackedFixtures,
      fromLevelId: elevatorSeed.fromLevelId,
      toLevelId: elevatorSeed.toLevelId,
      width: elevatorSeed.width!,
      depth: elevatorSeed.depth!,
      preferredCenter: seedPoint,
      relativeFootprintsMm: verticalConnectionPlacementFootprintsFromDesign(elevatorDesign.design),
    });
    expect(placement.found).toBe(true);
    const verticalConnections: VerticalConnection[] = [{
      ...elevatorSeed,
      from: placement.point,
      to: placement.point,
    }];
    const result = validate(project, [...ground, ...upper], stackedFixtures, [], { levels, verticalConnections });
    const analysis = analyzeDesign({
      project,
      zones: [...ground, ...upper],
      fixtures: stackedFixtures,
      levels,
      verticalConnections,
    });
    expect(result.issues.filter((issue) => placementRuleIds.has(issue.ruleId ?? ''))).toEqual([]);
    expect(analysis.routeStatus).toBe('complete');
    expect(analysis.verticalRouteStatus).toBe('complete');
    expect(analysis.accessibleVerticalRouteStatus).toBe('complete');
    expect(analysis.unreachableZoneIds).toEqual([]);
  });
});
