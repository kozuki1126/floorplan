import { describe, expect, it } from 'vitest';
import { autoGenerateFixtures, createFixture } from '../data/fixtures';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';
import { createObstacle } from '../data/obstacles';
import { createDefaultProject, generateZones } from '../data/templates';
import { createCeiling, createDefaultLevel, createOpening, createWall } from '../data/architecture';
import type { Fixture, Level, Obstacle, Opening, StoreProject, VerticalConnection, Zone } from '../types';
import { orientedFixtureFront, pointInPolygon, polygonInsidePolygon, shellPolygon } from './geometry';
import { fixturePairDiagnosticId, validate, validateDesignScope } from './validate';
import { validationIssueStableId, validationIssueSourceSelection } from './validationFocus';

const STRICT_PERFORMANCE = import.meta.env.VITE_FLOORPLAN_STRICT_PERF === '1';

function zone(id: string, name: string, levelId: string): Zone {
  return {
    id,
    name,
    kind: 'sales',
    levelId,
    x: 1,
    y: 1,
    width: 2,
    depth: 2,
    color: '#668899',
    locked: false,
    required: false,
    notes: '',
  };
}

describe('represented fixture pair diagnostic identity', () => {
  it('is canonical under fixture permutation and distinct for each rule, level and both source ids', () => {
    const c='geometry.fixture.collision' as const, d='geometry.fixture.clearance' as const;
    const id=(level:string,a:string,b:string)=>fixturePairDiagnosticId(c,level,a,b);
    expect(id('1階','a','b')).toBe(id('1階','b','a'));
    const distinct=[id('1階','a','b'),id('1階','a','c'),id('2階','a','b'),fixturePairDiagnosticId(d,'1階','a','b'),
      id('1階','a_b','c'),id('1階','a','b_c'),id('1階','a\uD800','b'),id('1階','a\uFFFD','b')];
    expect(new Set(distinct).size).toBe(distinct.length);
    expect(distinct.every(x=>/^fixture_pair_[0-9a-f_]+$/.test(x))).toBe(true);
  });
  it.each(['geometry.fixture.collision','geometry.fixture.clearance'] as const)('preserves two distinct same-message %s rows and b focus across input permutations', ruleId => {
    const project={...createDefaultProject('retail'),frontage:10,depth:10};
    const base={...createFixture('shelf',2,2),levelId:'level_ground',rotation:0,width:1,depth:1,height:1,placementMode:'floor' as const,name:'同名棚'};
    const collision=ruleId==='geometry.fixture.collision';
    const fixtures: Fixture[]=[{...base,id:'pair-a',x:2,y:2},{...base,id:'pair-b',x:2,y:collision?2:3},{...base,id:'pair-c',x:collision?2:3.2,y:collision?2:2.5}];
    const get=(xs:Fixture[])=>validate(project,[],xs);
    const original=get(fixtures),permuted=get([fixtures[2],fixtures[0],fixtures[1]]);
    const pairRows=(r:ReturnType<typeof validate>)=>r.issues.filter(x=>x.ruleId===ruleId);
    const rows=pairRows(original),sameTarget=rows.filter(x=>x.targetId==='pair-c');
    expect(rows).toHaveLength(3);
    expect(sameTarget).toHaveLength(2);
    expect(new Set(sameTarget.map(x=>x.message)).size).toBe(1);
    expect(sameTarget[0].message).toBe(collision?'什器「同名棚」と「同名棚」が実形状で干渉しています':'什器「同名棚」と「同名棚」の実離隔が0.20mです（0.75m以上を推奨）');
    expect(rows.every(x=>x.severity==='warn'&&x.category==='geometry'&&x.levelId==='level_ground'&&x.targetType==='fixture')).toBe(true);
    expect(new Set(rows.map(validationIssueStableId)).size).toBe(3);
    expect(new Set(sameTarget.map(validationIssueStableId))).toEqual(new Set([
      fixturePairDiagnosticId(ruleId,'level_ground','pair-a','pair-c'),
      fixturePairDiagnosticId(ruleId,'level_ground','pair-b','pair-c'),
    ]));
    expect(sameTarget.map(validationIssueSourceSelection)).toEqual([{type:'fixture',id:'pair-c'},{type:'fixture',id:'pair-c'}]);
    expect(pairRows(permuted)).toEqual(rows);
    expect(permuted.score).toBe(original.score);
  });
});

describe('multi-level validation', () => {
  it('rejects a non-zero-area self-intersecting zone polygon', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const invalid: Zone = {
      ...zone('self-cross', '自己交差室', 'level_ground'),
      kind: 'storage',
      x: 1,
      y: 1,
      width: 6,
      depth: 6,
      polygon: [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 0, y: 6 }, { x: 4, y: 6 }],
    };
    const result = validate(project, [invalid], []);

    expect(result.issues).toContainEqual(expect.objectContaining({
      targetId: invalid.id,
      ruleId: 'geometry.zone.invalid-polygon',
      severity: 'error',
    }));
  });

  it.each([500, 1000])('bounds representative output while scoring all %i-fixture dense-pair violations', (count) => {
    const project = createDefaultProject('retail');
    const base = { ...createFixture('shelf', 5, 5), x: 4.1, y: 4.1 };
    const fixtures: Fixture[] = Array.from({ length: count }, (_, index) => ({
      ...base,
      id: `dense_${index}`,
      name: `密集棚${index}`,
    }));
    const expectedPairs = (count * (count - 1)) / 2;
    const runs: Array<{ elapsedMs: number; result: ReturnType<typeof validate> }> = [];
    for (let run = 0; run < (count === 500 ? 3 : 1); run += 1) {
      const startedAt = performance.now();
      const result = validate(project, [], fixtures);
      runs.push({ elapsedMs: performance.now() - startedAt, result });
    }
    const result = runs[runs.length - 1].result;
    const representatives = result.issues.filter((issue) => issue.ruleId === 'geometry.fixture.collision');
    const summary = result.issues.find((issue) => issue.ruleId === 'geometry.fixture.collision.summary');

    const strictLimitMs = count === 1000 ? 800 : 300;
    const parallelRegressionLimitMs = count === 1000 ? 2_500 : 1_200;
    if (STRICT_PERFORMANCE) {
      console.info(`[strict-perf] dense-${count}: ${runs.map(({ elapsedMs }) => elapsedMs.toFixed(1)).join(', ')} ms`);
    }
    runs.forEach(({ elapsedMs }) => expect(elapsedMs).toBeLessThan(
      STRICT_PERFORMANCE ? strictLimitMs : parallelRegressionLimitMs,
    ));
    expect(representatives.length).toBeLessThanOrEqual(12);
    expect(result.issues.length).toBeLessThan(100);
    expect(summary?.message).toContain(`${expectedPairs}`);
    expect(result.score).toBe(0);
  });

  it.each([100, 500, 1000])('bounds 100-obstacle × %i-fixture output while counting every collision', (count) => {
    const columns = 25;
    const rows = Math.ceil(count / columns);
    const project = {
      ...createDefaultProject('retail'),
      frontage: 45,
      depth: Math.max(12, rows * 1.7 + 2),
    };
    const fixtures: Fixture[] = Array.from({ length: count }, (_, index) => ({
      ...createFixture('custom', 1.5 + (index % columns) * 1.7, 1.5 + Math.floor(index / columns) * 1.7),
      id: `obstacle_dense_fixture_${index}`,
      name: `障害物密集検証什器${index}`,
      width: 1,
      depth: 1,
    }));
    const obstacles: Obstacle[] = Array.from({ length: 100 }, (_, index) => ({
      id: `dense_obstacle_${index}`,
      name: `全面障害物${index}`,
      kind: 'blocked',
      levelId: 'level_ground',
      x: 0.1,
      y: 0.1,
      width: project.frontage - 0.2,
      depth: project.depth - 0.2,
      locked: true,
    }));
    const startedAt = performance.now();
    const result = validate(project, [], fixtures, obstacles);
    const elapsedMs = performance.now() - startedAt;
    const expectedCollisions = count * obstacles.length;
    const representatives = result.issues.filter((issue) => issue.ruleId === 'geometry.fixture.obstacle-collision');
    const summary = result.issues.find((issue) => issue.ruleId === 'geometry.fixture.obstacle-collision.summary');
    const strictLimitMs = count === 1000 ? 800 : count === 500 ? 500 : 300;
    const parallelRegressionLimitMs = count === 1000 ? 5_000 : count === 500 ? 3_000 : 1_500;

    if (STRICT_PERFORMANCE) console.info(`[strict-perf] obstacle-100x${count}: ${elapsedMs.toFixed(1)} ms`);
    expect(elapsedMs).toBeLessThan(STRICT_PERFORMANCE ? strictLimitMs : parallelRegressionLimitMs);
    expect(representatives).toHaveLength(12);
    expect(summary?.message).toContain(`${expectedCollisions}`);
    expect(result.issues.length).toBeLessThan(100);
    expect(result.score).toBe(0);
  });

  it('treats convenience register demand shortfall as a critical capacity error', () => {
    const project = createDefaultProject('convenience');
    const zones = generateZones(project, 'level_ground');
    const generated = autoGenerateFixtures(zones, [], shellPolygon(project));
    const oneRegister = generated.filter((fixture, index, all) => (
      fixture.kind !== 'register' || index === all.findIndex((candidate) => candidate.kind === 'register')
    ));
    const result = validate(project, zones, oneRegister);

    expect(result.issues).toContainEqual(expect.objectContaining({
      severity: 'error',
      ruleId: 'equipment.checkout.capacity-shortfall',
    }));
    expect(result.score).toBeLessThanOrEqual(84);
  });

  it('keeps exact raw-pair score semantics after representative collision issues are capped', () => {
    const project = createDefaultProject('retail');
    const zones = generateZones(project, 'level_ground');
    const generated = autoGenerateFixtures(zones, [], shellPolygon(project));
    const base = {
      ...createFixture('custom', project.frontage / 2, project.depth / 2),
      x: project.frontage / 2 - 0.5,
      y: project.depth / 2 - 0.5,
      width: 1,
      depth: 1,
      height: 0.2,
      placementMode: 'ceiling' as const,
    };
    const cluster: Fixture[] = Array.from({ length: 6 }, (_, index) => ({
      ...base,
      id: `ceiling_cluster_${index}`,
      name: `天井クラスタ${index}`,
    }));
    const result = validate(project, zones, [...generated, ...cluster], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false }],
    });

    expect(result.issues.filter((issue) => issue.ruleId === 'geometry.fixture.collision')).toHaveLength(12);
    expect(result.issues.find((issue) => issue.ruleId === 'geometry.fixture.collision.summary')?.message).toContain('15');
    expect(result.score).toBe(10);
  });

  it('scores an empty generated fixture program as incomplete instead of collision-free', () => {
    const project = createDefaultProject('restaurant');
    const zones = generateZones(project, 'level_ground');
    const result = validate(project, zones, []);
    const requiredRules = result.issues
      .map((issue) => issue.ruleId)
      .filter((ruleId) => ruleId?.startsWith('equipment.fixture.required-'));

    expect(requiredRules).toEqual(expect.arrayContaining([
      'equipment.fixture.required-seating',
      'equipment.fixture.required-kitchen-sink',
      'equipment.fixture.required-kitchen-stove',
      'equipment.fixture.required-checkout',
    ]));
    expect(result.score).toBeLessThan(90);
  });

  it('rejects degenerate fixture dimensions and does not accept a tiny kind label as seating', () => {
    const project = createDefaultProject('restaurant');
    const zones = generateZones(project, 'level_ground');
    const dining = zones.find((item) => item.kind === 'dining')!;
    const tinyTable: Fixture = {
      ...createFixture('table4', dining.x + 0.5, dining.y + 0.5),
      id: 'tiny_table', name: '極小テーブル',
      x: dining.x + 0.2, y: dining.y + 0.2, width: 0.001, depth: 0.001, height: 0.001,
    };
    const result = validate(project, zones, [tinyTable]);

    expect(result.issues).toContainEqual(expect.objectContaining({
      targetId: tinyTable.id,
      ruleId: 'geometry.fixture.invalid-dimensions',
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      targetId: dining.id,
      ruleId: 'equipment.fixture.required-seating',
    }));
    expect(result.score).toBeLessThan(90);
  });

  it('requires real storage and receiving equipment instead of treating empty back rooms as complete', () => {
    const project = createDefaultProject('retail');
    const storage: Zone = {
      id: 'storage', name: '倉庫', kind: 'storage', levelId: 'level_ground',
      x: 1, y: 1, width: 3, depth: 3, color: '#888877', locked: false, required: true, notes: '',
    };
    const receiving: Zone = { ...storage, id: 'receiving', name: '荷受', kind: 'receiving', x: 5 };
    const result = validate(project, [storage, receiving], []);

    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'equipment.fixture.required-storage', targetId: storage.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'equipment.fixture.required-receiving', targetId: receiving.id }));
  });

  it('does not accept a ceiling-mounted kind label as required floor equipment', () => {
    const project = createDefaultProject('retail');
    const checkout: Zone = {
      id: 'checkout_ceiling', name: 'レジ', kind: 'checkout', levelId: 'level_ground',
      x: 1, y: 1, width: 4, depth: 3, color: '#6688aa', locked: false, required: true, notes: '',
    };
    const ceilingRegister: Fixture = {
      ...createFixture('register', 2, 2), id: 'ceiling_register', name: '天井レジ', placementMode: 'ceiling',
    };
    const result = validate(project, [checkout], [ceilingRegister]);

    expect(result.issues).toContainEqual(expect.objectContaining({
      targetId: checkout.id,
      ruleId: 'equipment.fixture.required-checkout',
    }));
  });

  it('scores every real clearance violation instead of truncating after three pairs', () => {
    const project = createDefaultProject('retail');
    const shelf: Fixture = {
      ...createFixture('shelf', 4.9, 4.3), id: 'clearance_shelf', name: '基準棚',
      x: 4, y: 4, width: 1.8, depth: 0.6,
    };
    const positions = [
      { x: 4.1, y: 3.25 }, { x: 5.0, y: 3.25 },
      { x: 4.1, y: 5.15 }, { x: 5.0, y: 5.15 },
      { x: 6.25, y: 4.2 },
    ];
    const neighbors: Fixture[] = positions.map((position, index) => ({
      ...createFixture('custom', position.x + 0.1, position.y + 0.1),
      id: `clearance_neighbor_${index}`, name: `近接什器${index + 1}`,
      ...position, width: 0.2, depth: 0.2, height: 1,
    }));
    const result = validate(project, [], [shelf, ...neighbors]);

    expect(result.issues.filter((issue) => issue.ruleId === 'geometry.fixture.clearance').length).toBeGreaterThanOrEqual(5);
  });

  it('detects an obstacle inside a kitchen workfront without a body collision', () => {
    const project = createDefaultProject('restaurant');
    const kitchen: Zone = {
      id: 'kitchen', name: '厨房', kind: 'kitchen', levelId: 'level_ground',
      x: 1, y: 1, width: 4, depth: 4, color: '#aa7766', locked: false, required: true, notes: '',
    };
    const sink: Fixture = {
      ...createFixture('sink', 2.1, 2.825), id: 'sink', name: 'シンク',
      x: 1.5, y: 2.5, width: 1.2, depth: 0.65, rotation: 0,
    };
    const column = {
      ...createObstacle('column', 2, 2.25), id: 'workfront_column', name: '作業域内の柱',
      x: 1.9, y: 2.15, width: 0.2, depth: 0.2,
    };
    const clearColumn = { ...column, id: 'clear_column', x: 4.4, y: 4.4 };
    const blocked = validate(project, [kitchen], [sink], [column]);
    const clear = validate(project, [kitchen], [sink], [clearColumn]);

    expect(blocked.issues).toContainEqual(expect.objectContaining({
      targetId: sink.id,
      severity: 'error',
      ruleId: 'equipment.kitchen.workfront',
    }));
    expect(clear.issues.some((issue) => issue.targetId === sink.id && issue.ruleId === 'equipment.kitchen.workfront')).toBe(false);
  });

  it('requires a register customer front to face the nearest entrance or queue', () => {
    const project = createDefaultProject('retail');
    const checkout: Zone = {
      id: 'checkout', name: 'レジ', kind: 'checkout', levelId: 'level_ground',
      x: 1, y: 1, width: 4, depth: 2.5, color: '#6688aa', locked: false, required: true, notes: '',
    };
    const entrance: Zone = {
      id: 'entrance', name: '出入口', kind: 'entrance', levelId: 'level_ground',
      x: 1, y: 4.5, width: 2, depth: 1, color: '#66aa88', locked: false, required: true, notes: '',
    };
    const wrong: Fixture = {
      ...createFixture('register', 2.6, 2.35), id: 'register_wrong', name: '逆向きレジ',
      x: 2, y: 2, rotation: 0,
    };
    const right: Fixture = { ...wrong, id: 'register_right', name: '正向きレジ', rotation: 180 };
    const wrongResult = validate(project, [checkout, entrance], [wrong]);
    const rightResult = validate(project, [checkout, entrance], [right]);

    expect(wrongResult.issues).toContainEqual(expect.objectContaining({
      targetId: wrong.id,
      ruleId: 'equipment.checkout.front-direction',
    }));
    expect(rightResult.issues.some((issue) => issue.targetId === right.id && issue.ruleId === 'equipment.checkout.front-direction')).toBe(false);
  });

  it('does not report XY overlaps or collisions between different levels', () => {
    const project = createDefaultProject('retail');
    const firstZone = zone('zone_first', '1階売場', 'level_first');
    const secondZone = zone('zone_second', '2階売場', 'level_second');
    const firstFixture = createFixture('shelf', 3, 3, 'level_first');
    const secondFixture = { ...createFixture('shelf', 3, 3, 'level_second'), id: 'fixture_second' };
    const result = validate(project, [firstZone, secondZone], [firstFixture, secondFixture], [], {
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.6, height: 3, locked: false },
      ],
    });

    expect(result.issues.some((issue) => issue.message.includes('1階売場') && issue.message.includes('2階売場'))).toBe(false);
    expect(result.issues.some((issue) => issue.ruleId === 'geometry.fixture.collision' || issue.ruleId === 'geometry.fixture.clearance')).toBe(false);
  });

  it('does not collide a fixture with an obstacle on another level', () => {
    const project = createDefaultProject('retail');
    const fixture = createFixture('shelf', 3, 3, 'level_second');
    const obstacle = createObstacle('column', 3, 3, 'level_first');
    const result = validate(project, [], [fixture], [obstacle]);

    expect(result.issues.some((issue) => issue.targetId === fixture.id && issue.message.includes('柱'))).toBe(false);
  });

  it('evaluates zone ratios against one shell per level instead of summing floors', () => {
    const project = createDefaultProject('retail');
    const first = { ...zone('first', '1階売場', 'level_first'), x: 0, y: 0, width: project.frontage * 0.6, depth: project.depth };
    const second = { ...zone('second', '2階売場', 'level_second'), x: 0, y: 0, width: project.frontage * 0.6, depth: project.depth };
    const result = validate(project, [first, second], [], [], {
      levels: [
        { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
        { id: 'level_second', name: '2階', elevation: 3.6, height: 3, locked: false },
      ],
    });

    expect(result.issues.some((issue) => issue.message.includes('顧客エリア比率'))).toBe(false);
    expect(result.issues.some((issue) => issue.message.includes('ゾーン外の通路余地'))).toBe(false);
  });

  it('reports each low level height with a stable level id and rule id', () => {
    const project = createDefaultProject('retail');
    const result = validate(project, [], [], [], {
      levels: [
        { id: 'level_low', name: '低層階', elevation: 0, height: 2, locked: false },
        { id: 'level_tight', name: '低め階', elevation: 2, height: 2.3, locked: false },
        { id: 'level_ok', name: '標準階', elevation: 4.3, height: 3, locked: false },
      ],
    });

    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.level.minimum-height', levelId: 'level_low' }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.level.low-height', levelId: 'level_tight' }));
    expect(result.issues.some((issue) => issue.levelId === 'level_ok' && issue.ruleId?.startsWith('geometry.level.'))).toBe(false);
  });

  it('reports an invalid runtime support relation even before save normalization', () => {
    const project = createDefaultProject('retail');
    const shelf = { ...createFixture('shelf', 1, 1), id: 'shelf' };
    const child = { ...createFixture('custom', 1.2, 1.2), id: 'child', placementMode: 'surface' as const, supportFixtureId: shelf.id };
    const result = validate(project, [], [shelf, child], []);

    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: child.id, ruleId: 'equipment.support.invalid' }));
  });

  it('exposes the same active-level validation boundary for reports and UI', () => {
    const project = createDefaultProject('retail');
    const levels = [
      { id: 'level_first', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'level_second', name: '2階', elevation: 3, height: 2, locked: false },
    ];
    const input = { project, levels, zones: [zone('first', '1階売場', 'level_first'), zone('second', '2階売場', 'level_second')], fixtures: [] };
    const firstFloorReport = validateDesignScope(input, 'level_first');
    const secondFloorReport = validateDesignScope(input, 'level_second');

    expect(firstFloorReport.scope.label).toBe('現在階: 1階');
    expect(firstFloorReport.result.issues.some((issue) => issue.levelId === 'level_second')).toBe(false);
    expect(secondFloorReport.result.issues).toContainEqual(expect.objectContaining({ levelId: 'level_second', ruleId: 'geometry.level.minimum-height' }));
    expect(secondFloorReport.result.issues.some((issue) => issue.levelId === 'level_first')).toBe(false);
  });

  it('evaluates global required kinds, demand capacity and egress only for the building scope', () => {
    const project = createDefaultProject('convenience');
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: project.ceilingHeight, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.2, height: project.ceilingHeight, locked: false },
    ];
    const makeZone = (id: string, kind: Zone['kind'], levelId: string, x: number, y: number, width: number, depth: number): Zone => ({
      id, name: id, kind, levelId, x, y, width, depth, color: '#668899', locked: false, required: true, notes: '',
    });
    const zones: Zone[] = [
      makeZone('ground_entrance', 'entrance', 'level_ground', 5, 8, 2, 2),
      makeZone('ground_sales', 'sales', 'level_ground', 0.8, 0.8, 5, 4),
      makeZone('ground_checkout', 'checkout', 'level_ground', 0.8, 5.2, 2.5, 2),
      makeZone('upper_checkout', 'checkout', 'level_upper', 0.8, 5.2, 2.5, 2),
      makeZone('upper_dairy', 'dairy', 'level_upper', 6.5, 0.8, 4, 2),
      makeZone('upper_storage', 'storage', 'level_upper', 6.5, 3.3, 4, 3),
    ];
    const fixtures = autoGenerateFixtures(zones, [], shellPolygon(project));
    const verticalConnections: VerticalConnection[] = [{
      id: 'scope_elevator', name: '中央EV', kind: 'elevator', fromLevelId: 'level_ground', toLevelId: 'level_upper',
      from: { x: 10, y: 8 }, to: { x: 10, y: 8 }, direction: 'both', accessible: true, locked: false,
    }];
    const input = { project, levels, verticalConnections, zones, fixtures };
    const building = validateDesignScope(input);
    const ground = validateDesignScope(input, 'level_ground');
    const upper = validateDesignScope(input, 'level_upper');
    const globalRule = (issue: ReturnType<typeof validate>['issues'][number]) => (
      issue.message.startsWith('必須ゾーン')
      || issue.ruleId === 'equipment.checkout.capacity-shortfall'
      || issue.ruleId?.startsWith('egress.route.')
      || issue.ruleId?.startsWith('egress.vertical.')
      || issue.ruleId === 'cost.budget'
    );

    expect(fixtures.filter((fixture) => fixture.kind === 'register')).toHaveLength(2);
    expect(building.result.issues.filter(globalRule)).toEqual([]);
    [ground, upper].forEach(({ result }) => {
      expect(result.issues.filter(globalRule)).toEqual([]);
      expect(result.issues).toContainEqual(expect.objectContaining({ severity: 'info', ruleId: 'scope.building-only' }));
    });
  });

  it('deducts active-level validation score for overlapping vertical required footprints', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const connector = (id: string, x: number): VerticalConnection => ({
      id,
      name: id,
      kind: 'elevator',
      fromLevelId: 'level_ground',
      toLevelId: 'level_upper',
      from: { x, y: 5 },
      to: { x, y: 5 },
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
    });
    const first = connector('ev_a', 5);
    const overlapping = validateDesignScope({
      project,
      levels,
      verticalConnections: [first, connector('ev_b', 5)],
      zones: [],
      fixtures: [],
    }, 'level_ground').result;
    const separated = validateDesignScope({
      project,
      levels,
      verticalConnections: [first, connector('ev_b', 8)],
      zones: [],
      fixtures: [],
    }, 'level_ground').result;

    expect(overlapping.issues).toContainEqual(expect.objectContaining({
      severity: 'error',
      ruleId: 'geometry.vertical.required-footprint-overlap',
      levelId: 'level_ground',
      targetId: 'ev_a',
      sourceSelection: { type: 'vertical-connection', id: 'ev_a', relatedIds: ['ev_b'] },
    }));
    expect(overlapping.score).toBeLessThanOrEqual(separated.score - 16);
    expect(overlapping.score).toBeLessThan(100);
  });

  it('carries a blocking accessible-EV defect through validation as an unavailable upper-floor route', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
    ];
    const zones: Zone[] = [
      { id: 'entry', name: '入口', kind: 'entrance', levelId: 'level_ground', x: 4.25, y: 11.5, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '' },
      { id: 'upper_sales', name: '2階売場', kind: 'sales', levelId: 'level_upper', x: 1, y: 1, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '' },
    ];
    const connection: VerticalConnection = {
      id: 'undersized_accessible_ev',
      name: '寸法不足EV',
      kind: 'elevator',
      fromLevelId: 'level_ground',
      toLevelId: 'level_upper',
      from: { x: 5, y: 7 },
      to: { x: 5, y: 7 },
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
      direction: 'both',
      accessible: true,
      locked: false,
    };
    const result = validateDesignScope({ project, levels, verticalConnections: [connection], zones, fixtures: [] }).result;

    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'error', ruleId: 'elevator.accessibility.door', targetId: connection.id }),
      expect.objectContaining({ severity: 'warn', ruleId: 'access.vertical.unavailable', levelId: 'level_upper' }),
    ]));
    expect(result.score).toBeLessThan(100);
  });

  it('deducts active-level score when a translated shaft or landing footprint leaves the floor plate', () => {
    const project = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3, height: 3, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'edge-stair', name: '端部階段', kind: 'stair', fromLevelId: 'level_ground', toLevelId: 'level_upper',
      from: { x: 1, y: 5 }, to: { x: 8, y: 5 }, width: 3, depth: 4,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17, riserCount: 18,
        landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const result = validateDesignScope({ project, levels, verticalConnections: [connection], zones: [], fixtures: [] }, 'level_ground').result;

    expect(result.issues).toContainEqual(expect.objectContaining({
      severity: 'error',
      ruleId: 'geometry.vertical.resolved-footprint.outside',
      levelId: 'level_ground',
      targetId: 'edge-stair',
      sourceSelection: { type: 'vertical-connection', id: 'edge-stair' },
    }));
    expect(result.score).toBeLessThan(100);
  });

  it('checks wall and hosted opening vertical extents against their level and host', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, 'level_ground'), baseOffset: 0.2, height: 2.9 };
    const opening = { ...createOpening(wall, 'window'), sillHeight: 1.8, height: 1.3 };
    const result = validate(project, [], [], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [wall],
      openings: [opening],
    });

    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.wall.level-height', targetId: wall.id, levelId: 'level_ground' }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.opening.wall-height', targetId: opening.id, levelId: 'level_ground' }));
  });

  it('rejects orphaned, out-of-wall, overlapping and kind-mismatched openings', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 0, y: 2 }, { x: 4, y: 2 }, 'level_ground'), id: 'host-wall' };
    const base = { ...createOpening(wall, 'door'), offset: 2, width: 1.2 };
    const overlap = { ...base, id: 'overlap', name: 'D-02', offset: 2.25 };
    const outOfBounds = { ...base, id: 'outside', name: 'D-03', offset: 3.8 };
    const mismatched = { ...base, id: 'mismatch', name: 'D-04', offset: 0.7, operation: 'fixed' as const };
    const orphan = { ...base, id: 'orphan', name: 'D-05', hostWallId: 'missing-wall' };
    const result = validate(project, [], [], [], { walls: [wall], openings: [base, overlap, outOfBounds, mismatched, orphan] });

    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.opening.overlap', targetId: overlap.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.opening.wall-bounds', targetId: outOfBounds.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.opening.operation-mismatch', targetId: mismatched.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.opening.host-missing', targetId: orphan.id }));
  });

  it('respects left and right handing when checking a single-door swing envelope', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 2, y: 4 }, { x: 8, y: 4 }, 'level_ground'), id: 'swing_handing_wall' };
    const baseDoor = {
      ...createOpening(wall, 'door'),
      id: 'swing_handing_door',
      name: '開き勝手確認扉',
      offset: 2,
      width: 2,
      opensToward: 'positive-normal' as const,
      leafCount: 1 as const,
    };
    const blocker = (id: string, x: number): Fixture => ({
      ...createFixture('custom', 0, 0, 'level_ground'),
      id,
      name: id,
      x,
      y: 5.55,
      width: 0.15,
      depth: 0.15,
      rotation: 0,
    });
    const leftOnly = blocker('左吊元側什器', 3.05);
    const rightOnly = blocker('右吊元側什器', 4.8);
    const leftDoor = { ...baseDoor, handing: 'left' as const };
    const rightDoor = { ...baseDoor, id: 'swing_handing_door_right', handing: 'right' as const };
    const hasSwingConflict = (fixture: Fixture, opening: Opening) => validate(
      project,
      [],
      [fixture],
      [],
      { walls: [wall], openings: [opening] },
    ).issues.some((issue) => issue.ruleId === 'geometry.opening.swing-clearance' && issue.targetId === opening.id);

    expect(hasSwingConflict(leftOnly, leftDoor)).toBe(true);
    expect(hasSwingConflict(rightOnly, leftDoor)).toBe(false);
    expect(hasSwingConflict(leftOnly, rightDoor)).toBe(false);
    expect(hasSwingConflict(rightOnly, rightDoor)).toBe(true);
  });

  it('checks both leaves of a negative-normal double door against physical obstacle footprints', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 2, y: 4 }, { x: 8, y: 4 }, 'level_ground'), id: 'double_swing_wall' };
    const negativeDoor = {
      ...createOpening(wall, 'door'),
      id: 'negative_double_door',
      name: '負法線両開き扉',
      offset: 2,
      width: 2,
      handing: 'right' as const,
      opensToward: 'negative-normal' as const,
      leafCount: 2 as const,
    };
    const obstacle = (
      id: string,
      kind: Obstacle['kind'],
      x: number,
      y: number,
    ): Obstacle => ({
      ...createObstacle(kind, 0, 0, 'level_ground'),
      id,
      name: id,
      x,
      y,
      width: 0.15,
      depth: 0.15,
    });
    const blockers = [
      obstacle('左扉側の柱', 'column', 3.15, 3.3),
      obstacle('右扉側の設備', 'equipment', 4.7, 3.3),
      obstacle('左扉側の使用不可域', 'blocked', 3.4, 3.3),
    ];
    const positiveDoor = { ...negativeDoor, id: 'positive_double_door', opensToward: 'positive-normal' as const };
    const negativeResult = validate(project, [], [], blockers, { walls: [wall], openings: [negativeDoor] });
    const positiveResult = validate(project, [], [], blockers, { walls: [wall], openings: [positiveDoor] });
    const issue = negativeResult.issues.find((candidate) => candidate.ruleId === 'geometry.opening.swing-clearance');

    expect(issue).toEqual(expect.objectContaining({
      severity: 'warn',
      targetId: negativeDoor.id,
      targetType: 'opening',
      levelId: wall.levelId,
    }));
    blockers.forEach((blocker) => expect(issue?.message).toContain(blocker.name));
    expect(positiveResult.issues.some((candidate) => candidate.ruleId === 'geometry.opening.swing-clearance')).toBe(false);
  });

  it('ignores host-wall contact, AABB-only proximity, and blockers on another level', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 2, y: 4 }, { x: 8, y: 4 }, 'level_ground'), id: 'clear_swing_wall' };
    const door = {
      ...createOpening(wall, 'door'),
      id: 'clear_swing_door',
      name: '非干渉扉',
      offset: 2,
      width: 2,
      handing: 'left' as const,
      opensToward: 'positive-normal' as const,
      leafCount: 1 as const,
    };
    // Its rotated AABB overlaps the sector bounds, while the real slim polygon stays
    // outside the circular swing edge.
    const aabbOnlyFixture: Fixture = {
      ...createFixture('custom', 0, 0, 'level_ground'),
      id: 'aabb_only_fixture',
      name: '外接矩形だけ近い什器',
      x: 4.156,
      y: 5.506,
      width: 0.8,
      depth: 0.1,
      rotation: -45,
    };
    const upperFloorFixture: Fixture = {
      ...createFixture('custom', 0, 0, 'level_upper'),
      id: 'upper_floor_fixture',
      name: '上階什器',
      x: 3.05,
      y: 5.55,
      width: 0.15,
      depth: 0.15,
      rotation: 0,
    };
    const boundaryContact: Obstacle = {
      ...createObstacle('column', 0, 0, 'level_ground'),
      id: 'wall_boundary_contact',
      name: '壁境界接触柱',
      x: 3.5,
      y: 3.8,
      width: 0.4,
      depth: 0.2,
    };
    const result = validate(
      project,
      [],
      [aabbOnlyFixture, upperFloorFixture],
      [boundaryContact],
      { walls: [wall], openings: [door] },
    );

    expect(result.issues.some((issue) => issue.ruleId === 'geometry.opening.swing-clearance')).toBe(false);
  });

  it('keeps freshly created openings within even very short host walls', () => {
    const project = createDefaultProject('retail');
    const wall = createWall(project, { x: 0, y: 0 }, { x: 0.35, y: 0 });
    const opening = createOpening(wall, 'door');

    expect(opening.offset - opening.width / 2).toBeGreaterThanOrEqual(0);
    expect(opening.offset + opening.width / 2).toBeLessThanOrEqual(0.35);
  });

  it('requires every enclosed room to reach circulation through an authored passable opening', () => {
    const project = createDefaultProject('restaurant');
    const level = createDefaultLevel(project);
    const kitchen: Zone = {
      id: 'closed_kitchen', name: '厨房', kind: 'kitchen', levelId: level.id,
      x: 0, y: 0, width: 3, depth: 3, color: '#ccc', locked: false, required: true, notes: '',
    };
    const dining: Zone = {
      id: 'open_dining', name: '客席', kind: 'dining', levelId: level.id,
      x: 3, y: 0, width: 4, depth: 3, color: '#ccc', locked: false, required: true, notes: '',
    };
    const divider = { ...createWall(project, { x: 3, y: 0 }, { x: 3, y: 3 }, level.id), id: 'kitchen_divider' };
    const sealed = validate(project, [kitchen, dining], [], [], { levels: [level], walls: [divider], openings: [] });
    expect(sealed.issues).toContainEqual(expect.objectContaining({
      ruleId: 'geometry.room.passable-opening', targetId: kitchen.id, severity: 'error',
    }));

    const door = { ...createOpening(divider, 'door'), id: 'D-01', offset: 1.5, width: 0.9 };
    const connected = validate(project, [kitchen, dining], [], [], { levels: [level], walls: [divider], openings: [door] });
    expect(connected.issues.some((issue) => issue.targetId === kitchen.id && issue.ruleId?.includes('room.'))).toBe(false);
  });

  it('uses true zone polygon intersection instead of AABB overlap', () => {
    const project = createDefaultProject('retail');
    const first = {
      ...zone('triangle_a', '左三角', 'level_ground'), x: 0, y: 0, width: 4, depth: 4,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 4 }],
    };
    const second = {
      ...zone('triangle_b', '右三角', 'level_ground'), x: 0, y: 0, width: 4, depth: 4,
      polygon: [{ x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
    };

    const result = validate(project, [first, second], []);

    expect(result.issues.some((issue) => issue.message.includes('重なっています'))).toBe(false);
  });

  it('rejects a zone edge that crosses the void of a concave shell even when every vertex is inside', () => {
    const project = {
      ...createDefaultProject('retail'),
      frontage: 4,
      depth: 4,
      shellPolygon: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 3, y: 4 },
        { x: 3, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 4 }, { x: 0, y: 4 },
      ],
    };
    const crossing: Zone = {
      ...zone('crossing', '凹部横断', 'level_ground'),
      x: 0,
      y: 0,
      width: 4,
      depth: 4,
      polygon: [{ x: 0.5, y: 3 }, { x: 3.5, y: 3 }, { x: 2, y: 0.5 }],
    };
    const result = validate(project, [crossing], [], []);

    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: crossing.id, targetType: 'zone', message: expect.stringContaining('区画からはみ出') }));
  });

  it('rejects a register front that bridges a thin concave-shell notch despite all four corners being inside', () => {
    const shell = [
      { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 }, { x: 3.1, y: 6 },
      { x: 3.1, y: 3 }, { x: 2.9, y: 3 }, { x: 2.9, y: 6 }, { x: 0, y: 6 },
    ];
    const project = { ...createDefaultProject('retail'), frontage: 6, depth: 6, shellPolygon: shell };
    const checkout: Zone = {
      id: 'notched_checkout', name: '切欠き前レジ', kind: 'checkout', levelId: 'level_ground',
      x: 2.35, y: 2.1, width: 1.3, depth: 0.8, color: '#6688aa', locked: false, required: true, notes: '',
    };
    const entrance: Zone = {
      id: 'notched_entrance', name: '出入口', kind: 'entrance', levelId: 'level_ground',
      x: 3.5, y: 5, width: 1, depth: 1, color: '#66aa88', locked: false, required: true, notes: '',
    };
    const register: Fixture = {
      ...createFixture('register', 3, 2.5), id: 'notched_register', name: '切欠き横断レジ', rotation: 180,
    };
    const front = orientedFixtureFront(register, 0.9);
    const result = validate(project, [checkout, entrance], [register]);

    expect(front.every((point) => pointInPolygon(point, shell, 0.015))).toBe(true);
    expect(polygonInsidePolygon(front, shell, 0.015)).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({
      targetId: register.id,
      ruleId: 'equipment.checkout.front-clearance',
    }));
  });

  it('reports invalid ceiling elevations and validates computed wall/ceiling fixture mounting heights', () => {
    const project = createDefaultProject('retail');
    const level = { id: 'level_ground', name: '低層階', elevation: 0, height: 2.2, locked: false };
    const ceiling = { ...createCeiling(project), elevation: -0.4, thickness: 0.08 };
    const mounted = (id: string, placementMode: Fixture['placementMode'], height: number): Fixture => ({
      ...createFixture('custom', 1, 1), id, name: id, placementMode, height,
    });
    const ceilingFixture = mounted('ceiling_fixture', 'ceiling', 0.4);
    const wallFixture = mounted('wall_fixture', 'wall', 1.2);

    const result = validate(project, [], [ceilingFixture, wallFixture], [], { levels: [level], ceilings: [ceiling] });

    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.ceiling.below-floor', targetId: ceiling.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.fixture.ceiling-clearance', targetId: ceilingFixture.id }));
    expect(result.issues).toContainEqual(expect.objectContaining({ ruleId: 'geometry.fixture.wall-mount-height', targetId: wallFixture.id }));
  });

  it('reports a tall floor fixture intersecting an authored ceiling volume', () => {
    const project = createDefaultProject('retail');
    const fixture = { ...createFixture('shelf', 1, 1), id: 'tall_fixture', name: '背高什器', height: 2.8 };
    const ceiling = { ...createCeiling(project), id: 'low_ceiling', name: '低天井', elevation: 2.4, thickness: 0.12 };
    const result = validate(project, [], [fixture], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      ceilings: [ceiling],
    });

    expect(result.issues).toContainEqual(expect.objectContaining({
      ruleId: 'geometry.fixture.ceiling-collision',
      targetId: fixture.id,
      levelId: 'level_ground',
    }));
  });

  it('does not report 2D fixture collision or clearance when their vertical volumes are separated', () => {
    const project = createDefaultProject('retail');
    const floorFixture: Fixture = { ...createFixture('shelf', 2, 2), id: 'floor_fixture', name: '床置什器', height: 1 };
    const ceilingFixture: Fixture = {
      ...createFixture('custom', 2, 2), id: 'ceiling_fixture', name: '天井機器', height: 0.26, placementMode: 'ceiling',
    };
    const ceiling = { ...createCeiling(project), elevation: 2.6, thickness: 0.08 };
    const result = validate(project, [], [floorFixture, ceilingFixture], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      ceilings: [ceiling],
    });

    expect(result.issues.some((issue) => (
      issue.ruleId === 'geometry.fixture.collision' || issue.ruleId === 'geometry.fixture.clearance'
    ))).toBe(false);
    expect(result.issues.some((issue) => issue.ruleId === 'geometry.fixture.ceiling-collision' && issue.targetId === ceilingFixture.id)).toBe(false);
  });

  it('does not treat overhead equipment as an obstruction in a register service zone', () => {
    const project = createDefaultProject('retail');
    const register = { ...createFixture('register', 2, 2), id: 'register', name: 'レジ' };
    const overhead: Fixture = {
      ...createFixture('custom', 2, 1.3), id: 'overhead', name: '天井サイン', height: 0.2, placementMode: 'ceiling',
    };
    const ceiling = { ...createCeiling(project), elevation: 2.7, thickness: 0.08 };
    const result = validate(project, [], [register, overhead], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      ceilings: [ceiling],
    });

    expect(result.issues.some((issue) => issue.targetId === register.id && issue.message.includes('接客・待機スペース'))).toBe(false);
  });

  it('applies door obstruction warnings only when the fixture overlaps the door height', () => {
    const project = createDefaultProject('retail');
    const door = { ...createObstacle('door', 2, 2), id: 'legacy_door', name: '既存扉' };
    const overhead: Fixture = {
      ...createFixture('custom', 2, 2), id: 'overhead_sign', name: '天井サイン', height: 0.2, placementMode: 'ceiling',
    };
    const floorFixture: Fixture = {
      ...createFixture('custom', 2, 2), id: 'floor_sign', name: '床置サイン', height: 1, placementMode: 'floor',
    };
    const levels = [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }];
    const overheadResult = validate(project, [], [overhead], [door], { levels });
    const floorResult = validate(project, [], [floorFixture], [door], { levels });

    expect(overheadResult.issues.some((issue) => issue.targetId === overhead.id && issue.message.includes('既存扉'))).toBe(false);
    expect(floorResult.issues.some((issue) => issue.targetId === floorFixture.id && issue.message.includes('既存扉'))).toBe(true);
  });

  it('requires wall-mounted fixtures to touch a solid wall and detects fixture-wall volume collisions', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 4 }, { x: 7, y: 4 }), id: 'host_wall' };
    const mounted: Fixture = {
      ...createFixture('custom', 4, 4), id: 'mounted', name: '壁付サイン', height: 0.3, placementMode: 'wall',
    };
    const floating: Fixture = {
      ...mounted, id: 'floating', name: '浮遊サイン', x: 3.5, y: 2,
    };
    const floorFixture: Fixture = {
      ...createFixture('custom', 4, 4), id: 'floor_fixture', name: '壁貫通什器', height: 1, placementMode: 'floor',
    };
    const extras = {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [wall],
    };

    const mountedResult = validate(project, [], [mounted], [], extras);
    const floatingResult = validate(project, [], [floating], [], extras);
    const collisionResult = validate(project, [], [floorFixture], [], extras);

    expect(mountedResult.issues.some((issue) => issue.targetId === mounted.id && issue.ruleId === 'geometry.fixture.wall-host')).toBe(false);
    expect(floatingResult.issues).toContainEqual(expect.objectContaining({ targetId: floating.id, ruleId: 'geometry.fixture.wall-host' }));
    expect(collisionResult.issues).toContainEqual(expect.objectContaining({ targetId: floorFixture.id, ruleId: 'geometry.fixture.wall-collision' }));
  });

  it('does not report a wall collision when a floor fixture fits entirely inside an opening volume', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 4 }, { x: 7, y: 4 }), id: 'opening_wall' };
    const passage = { ...createOpening(wall, 'passage'), offset: 3, width: 1.2, height: 2.4, sillHeight: 0 };
    const fixture: Fixture = {
      ...createFixture('custom', 4, 4), id: 'through_opening', name: '開口内什器', width: 0.6, depth: 0.3, height: 1,
    };
    const result = validate(project, [], [fixture], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [wall],
      openings: [passage],
    });

    expect(result.issues.some((issue) => issue.targetId === fixture.id && issue.ruleId === 'geometry.fixture.wall-collision')).toBe(false);
  });

  it('treats vertically stacked openings as one continuous void for collision and wall hosting', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 4 }, { x: 7, y: 4 }), id: 'stacked_opening_wall' };
    const floorLower = {
      ...createOpening(wall, 'passage'), id: 'floor_lower_void', offset: 3, width: 1.2, sillHeight: 0, height: 0.6,
    };
    const floorUpper = {
      ...createOpening(wall, 'passage'), id: 'floor_upper_void', offset: 3, width: 1.2, sillHeight: 0.6, height: 0.6,
    };
    const wallLower = {
      ...createOpening(wall, 'passage'), id: 'wall_lower_void', offset: 3, width: 1.2, sillHeight: 2.3, height: 0.3,
    };
    const wallUpper = {
      ...createOpening(wall, 'passage'), id: 'wall_upper_void', offset: 3, width: 1.2, sillHeight: 2.6, height: 0.3,
    };
    const floorFixture: Fixture = {
      ...createFixture('custom', 3.7, 3.9), id: 'stacked_void_floor', name: '連続開口内什器', x: 3.7, y: 3.9, width: 0.6, depth: 0.3, height: 1,
    };
    const wallFixture: Fixture = {
      ...floorFixture, id: 'stacked_void_wall', name: '連続開口内壁付什器', placementMode: 'wall', height: 0.3,
    };
    const extras = {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [wall],
      openings: [floorLower, floorUpper, wallLower, wallUpper],
    };

    const floorResult = validate(project, [], [floorFixture], [], extras);
    const wallResult = validate(project, [], [wallFixture], [], extras);

    expect(floorResult.issues.some((issue) => issue.targetId === floorFixture.id && issue.ruleId === 'geometry.fixture.wall-collision')).toBe(false);
    expect(wallResult.issues).toContainEqual(expect.objectContaining({ targetId: wallFixture.id, ruleId: 'geometry.fixture.wall-host' }));
  });

  it('keeps a valid shell host when a perpendicular authored wall has an opening at the same point', () => {
    const project = createDefaultProject('retail');
    const perpendicular = { ...createWall(project, { x: 0, y: 4 }, { x: project.frontage, y: 4 }), id: 'perpendicular' };
    const voidOpening = { ...createOpening(perpendicular, 'passage'), offset: 0.5, width: 1.2, height: 3, sillHeight: 0 };
    const fixture: Fixture = {
      ...createFixture('custom', 0.5, 4), id: 'shell_mounted', name: '外周壁付サイン', height: 0.3, placementMode: 'wall',
    };
    const result = validate(project, [], [fixture], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [perpendicular],
      openings: [voidOpening],
    });

    expect(result.issues.some((issue) => issue.targetId === fixture.id && issue.ruleId === 'geometry.fixture.wall-host')).toBe(false);
  });

  it('excludes demolition fixtures from final-state wall collision validation', () => {
    const project = createDefaultProject('retail');
    const wall = createWall(project, { x: 1, y: 4 }, { x: 7, y: 4 });
    const fixture: Fixture = {
      ...createFixture('custom', 4, 4), id: 'demolished_fixture', name: '撤去什器', height: 1, phase: 'demolish',
    };
    const result = validate(project, [], [fixture], [], {
      levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }],
      walls: [wall],
    });

    expect(result.issues.some((issue) => issue.targetId === fixture.id && issue.ruleId === 'geometry.fixture.wall-collision')).toBe(false);
  });

  it('matches the rendered 0.16m implicit shell wall volume while preserving the entrance gap', () => {
    const project = createDefaultProject('retail');
    const boundaryFixture: Fixture = {
      ...createFixture('custom', 3, 0.02), id: 'implicit_shell_collision', name: '外周壁内什器', x: 3, y: 0.02, width: 0.8, depth: 0.04, height: 1,
    };
    const clearFixture: Fixture = {
      ...boundaryFixture, id: 'implicit_shell_clear', name: '外周壁離隔什器', y: 0.09,
    };
    const entranceFixture: Fixture = {
      ...boundaryFixture, id: 'implicit_shell_entrance', name: '入口内什器', x: 3.7, y: project.depth - 0.06,
    };
    const headerFixture: Fixture = {
      ...entranceFixture, id: 'implicit_shell_header', name: '入口ヘッダー干渉什器', height: 2.3,
    };
    const wallFixture: Fixture = {
      ...entranceFixture, id: 'implicit_shell_open_host', name: '入口内壁付什器', placementMode: 'wall', height: 0.3,
    };
    const entranceZone: Zone = {
      ...zone('entrance_zone', '出入口', 'level_ground'), kind: 'entrance', x: 3.5, y: project.depth - 1, width: 1.4, depth: 1,
    };
    const levels = [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }];

    const boundaryResult = validate(project, [], [boundaryFixture], [], { levels });
    const clearResult = validate(project, [], [clearFixture], [], { levels });
    const entranceResult = validate(project, [entranceZone], [entranceFixture], [], { levels });
    const headerResult = validate(project, [entranceZone], [headerFixture], [], { levels });
    const wallResult = validate(project, [entranceZone], [wallFixture], [], { levels });

    expect(boundaryResult.issues).toContainEqual(expect.objectContaining({ targetId: boundaryFixture.id, ruleId: 'geometry.fixture.wall-collision' }));
    expect(clearResult.issues.some((issue) => issue.targetId === clearFixture.id && issue.ruleId === 'geometry.fixture.wall-collision')).toBe(false);
    expect(entranceResult.issues.some((issue) => issue.targetId === entranceFixture.id && issue.ruleId === 'geometry.fixture.wall-collision')).toBe(false);
    expect(headerResult.issues).toContainEqual(expect.objectContaining({ targetId: headerFixture.id, ruleId: 'geometry.fixture.wall-collision' }));
    expect(wallResult.issues).toContainEqual(expect.objectContaining({ targetId: wallFixture.id, ruleId: 'geometry.fixture.wall-host' }));
  });

  it('rejects zones, fixtures and obstacles in a v4 courtyard or between detached buildings', () => {
    const complexProject: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 18,
      depth: 10,
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'set-base',
          regions: [
            {
              id: 'main',
              outer: { id: 'main-outer', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }] },
              holes: [{ id: 'courtyard', points: [{ x: 3, y: 2 }, { x: 3, y: 5 }, { x: 6, y: 5 }, { x: 6, y: 2 }] }],
            },
            {
              id: 'annex',
              outer: { id: 'annex-outer', points: [{ x: 12, y: 1 }, { x: 17, y: 1 }, { x: 17, y: 4 }, { x: 12, y: 4 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [],
      },
    };
    const validZone = { ...zone('valid-main', '本棟内', 'level_ground'), x: 0.5, y: 0.5, width: 1, depth: 1 };
    const courtyardZone = { ...zone('inside-courtyard', '中庭内', 'level_ground'), x: 3.4, y: 2.4, width: 1, depth: 1 };
    const gapZone = { ...zone('between-buildings', '棟間', 'level_ground'), x: 10.5, y: 1, width: 1, depth: 1 };
    const courtyardFixture: Fixture = {
      ...createFixture('custom', 3.5, 2.5), id: 'fixture-courtyard', name: '中庭什器', width: 0.5, depth: 0.5, height: 0.5,
    };
    const courtyardObstacle: Obstacle = {
      ...createObstacle('column', 4, 3), id: 'obstacle-courtyard', name: '中庭障害物', width: 0.4, depth: 0.4,
    };
    const result = validate(
      complexProject,
      [validZone, courtyardZone, gapZone],
      [courtyardFixture],
      [courtyardObstacle],
      { levels: [{ id: 'level_ground', name: '1階', elevation: 0, height: 3, locked: false }] },
    );

    expect(result.issues.some((issue) => issue.targetId === validZone.id && issue.message.includes('区画からはみ出'))).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: courtyardZone.id, message: expect.stringContaining('区画からはみ出') }));
    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: gapZone.id, message: expect.stringContaining('区画からはみ出') }));
    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: courtyardFixture.id, message: expect.stringContaining('区画からはみ出') }));
    expect(result.issues).toContainEqual(expect.objectContaining({ targetId: courtyardObstacle.id, ruleId: 'geometry.obstacle.outside-shell' }));
  });
});


describe('BYFP56D exact visible thickness validation',()=>{
  const project=createDefaultProject('retail');
  const exact:Fixture={...createFixtureFromPreset(findAssetPreset('daikin-byfp56d-visible8')!,2,2),id:'byfp-valid',rotation:0,phase:'new'};
  const level:Level={id:exact.levelId,name:'1F',elevation:0,height:3.2,locked:false};
  const host={...createCeiling(project),id:'host',levelId:exact.levelId,x:0,y:0,width:5,depth:5,elevation:2.7005,thickness:.08,locked:false};
  const invalid=(fixture:Fixture,ceilings:typeof host[])=>validate(project,[],[fixture],[],{levels:[level],ceilings}).issues.some(issue=>issue.ruleId==='geometry.fixture.invalid-dimensions'&&issue.targetId===fixture.id);
  it('admits the exact registered 620×620×8mm dimension even when authored ceiling is absent or invalid',()=>{
    expect(exact.height).toBe(.008);
    for(const ceilings of [[host],[],[{...host,width:.1}], [{...host,levelId:'other'}]])expect(invalid(exact,ceilings)).toBe(false);
  });
  it('links BYFP-only unconfirmed host warning to the selected fixture, without estimated FL',()=>{
    const check=(fixture:Fixture,ceilings:typeof host[])=>validate(project,[],[fixture],[],{levels:[level],ceilings}).issues;
    const warnings=(fixture:Fixture,ceilings:typeof host[])=>check(fixture,ceilings).filter(i=>i.ruleId==='equipment.byfp.ceiling-host-unconfirmed');
    expect(warnings(exact,[host])).toHaveLength(0);
    for(const hosts of [[],[{...host,width:.1}],[host,{...host,id:'duplicate'}],[{...host,levelId:'other'}],[host,{...host,id:'conflict',elevation:2.5}],[{...host,elevation:.5,thickness:0}]] ){
      const w=warnings(exact,hosts);expect(w).toHaveLength(1);
      expect(w[0]).toMatchObject({severity:'warn',targetId:exact.id,targetType:'fixture',levelId:exact.levelId,category:'equipment'});
      expect(w[0].message).toContain('FL未確認・仮表示');
      expect(check(exact,hosts).some(i=>i.ruleId==='geometry.fixture.ceiling-clearance')).toBe(false);
    }
    expect(warnings({...exact,placementMode:'floor'},[host])).toHaveLength(1);
    const missingLevel=validate(project,[],[exact],[],{levels:[{...level,id:'other'}],ceilings:[host]}).issues;
    expect(missingLevel).toContainEqual(expect.objectContaining({ruleId:'equipment.byfp.ceiling-host-unconfirmed',targetId:exact.id,levelId:exact.levelId}));
    expect(warnings({...exact,height:.0085},[host])).toHaveLength(1);
    expect(warnings({...exact,phase:'demolish'},[])).toHaveLength(0);
    const legacy=createFixtureFromPreset(findAssetPreset('daikin-cassette-multiflow')!,2,2);
    expect(warnings(legacy,[])).toHaveLength(0);
    expect(warnings(exact,[{...host,elevation:1.9}])).toHaveLength(0);
    expect(check(exact,[{...host,elevation:1.9}]).some(i=>i.ruleId==='geometry.fixture.ceiling-clearance')).toBe(true);
  });
  it('does not exempt edited or spoofed thin references, or unrelated geometry',()=>{
    for(const patch of [{width:.6205},{depth:.6205},{height:.0085},{height:.0075},{manufacturer:'other'},{model:'other'},{shapeKey:'aircon-cassette'},{assetPresetId:'daikin-cassette-multiflow'},{placementMode:'floor'},{kind:'custom'}])expect(invalid({...exact,...patch} as Fixture, [host])).toBe(true);
    const generic:Fixture={...createFixture('custom',2,2),id:'generic',width:.62,depth:.62,height:.008};
    expect(invalid(generic,[host])).toBe(true);
    expect(invalid({...generic,height:.019999},[host])).toBe(true);
    expect(invalid({...generic,height:.02},[host])).toBe(false);
    expect(invalid({...generic,height:.02,width:.019999},[host])).toBe(true);
  });
});


describe('SSC-05MSD grounded surface validation parity',()=>{
  const project=createDefaultProject('retail');
  const desk:Fixture={...createFixture('counter',2,2),id:'ssc-desk',x:0,y:0,width:4,depth:3,height:.8005,rotation:0,placementMode:'floor',phase:'new'};
  const exact:Fixture={...createFixtureFromPreset(findAssetPreset('maruzen-ssc05msd-fixed740625715')!,1,1),id:'ssc',x:1,y:1,rotation:0,supportFixtureId:desk.id,phase:'new'};
  const warnings=(fixture:Fixture,parents:Fixture[])=>validate(project,[],[fixture,...parents]).issues.filter(issue=>issue.ruleId==='equipment.ssc.surface-host-unconfirmed');
  it('uses grounded geometry, not strict registered dimensions, to admit SSC support',()=>{
    expect(warnings(exact,[desk])).toHaveLength(0);
    expect(warnings({...exact,depth:.6255},[desk])).toHaveLength(0);
  });
  it('locates missing, duplicate, overhang, retired, ungrounded and wrong-mode support without invented FL',()=>{
    const cases:Array<[Fixture,Fixture[]]>=[[{...exact,supportFixtureId:undefined},[desk]],[exact,[]],[exact,[desk,{...desk,name:'duplicate'}]],[{...exact,x:4-.74+.0005},[desk]],[exact,[{...desk,phase:'demolish'}]],[exact,[{...desk,placementMode:'surface',supportFixtureId:'missing'}]],[{...exact,placementMode:'floor'},[desk]],[{...exact,placementMode:'wall'},[desk]],[{...exact,placementMode:'ceiling'},[desk]],[exact,[{...desk,levelId:'other'}]]];
    for(const [fixture,parents]of cases){const result=warnings(fixture,parents);expect(result).toHaveLength(1);expect(result[0]).toMatchObject({severity:'warn',targetId:fixture.id,targetType:'fixture',levelId:fixture.levelId,category:'equipment'});expect(result[0].message).toContain('FL未確認・仮表示');}
  });
  it('keeps unrelated MIC and retired SSC free from the new family-specific warning',()=>{
    const mic={...createFixtureFromPreset(findAssetPreset('hoshizaki-mic3a-min403')!,1,1),id:'mic'};
    expect(warnings(mic,[])).toHaveLength(0);expect(warnings({...exact,phase:'demolish'},[])).toHaveLength(0);
  });
});


describe('Cimbali M26 grounded surface validation parity',()=>{
  const project=createDefaultProject('retail');
  const desk:Fixture={...createFixture('counter',2,2),id:'cimbali-desk',x:0,y:0,width:4,depth:3,height:.8005,rotation:0,placementMode:'floor',phase:'new'};
  const exact:Fixture={...createFixtureFromPreset(findAssetPreset('cimbali-m26dt2cptts-handle600')!,1,1),id:'cimbali',x:1,y:1,rotation:0,supportFixtureId:desk.id,phase:'new'};
  const warnings=(fixture:Fixture,parents:Fixture[])=>validate(project,[],[fixture,...parents]).issues.filter(issue=>issue.ruleId==='equipment.cimbali.surface-host-unconfirmed');
  it('keeps geometric support independent of the strict registered handle pose dimensions',()=>{
    expect(warnings(exact,[desk])).toHaveLength(0);
    expect(warnings({...exact,depth:.6005},[desk])).toHaveLength(0);
  });
  it('locates missing, duplicate, half-mm overhang, retired, ungrounded and wrong-mode support without invented FL',()=>{
    const cases:Array<[Fixture,Fixture[]]>=[[{...exact,supportFixtureId:undefined},[desk]],[exact,[]],[exact,[desk,{...desk,name:'duplicate'}]],[{...exact,x:4-.604+.0005},[desk]],[exact,[{...desk,phase:'demolish'}]],[exact,[{...desk,placementMode:'surface',supportFixtureId:'missing'}]],[{...exact,placementMode:'floor'},[desk]],[{...exact,placementMode:'wall'},[desk]],[{...exact,placementMode:'ceiling'},[desk]],[exact,[{...desk,levelId:'other'}]]];
    for(const [fixture,parents]of cases){const result=warnings(fixture,parents);expect(result).toHaveLength(1);expect(result[0]).toMatchObject({severity:'warn',targetId:fixture.id,targetType:'fixture',levelId:fixture.levelId,category:'equipment'});expect(result[0].message).toContain('FL未確認・仮表示');}
  });
  it('keeps legacy MIC and SSC warning families separate and retired Cimbali excluded',()=>{
    const mic={...createFixtureFromPreset(findAssetPreset('hoshizaki-mic3a-min403')!,1,1),id:'mic'};
    const ssc={...createFixtureFromPreset(findAssetPreset('maruzen-ssc05msd-fixed740625715')!,1,1),id:'ssc'};
    expect(warnings(mic,[])).toHaveLength(0);expect(warnings(ssc,[])).toHaveLength(0);
    expect(validate(project,[],[ssc]).issues).toContainEqual(expect.objectContaining({ruleId:'equipment.ssc.surface-host-unconfirmed',targetId:'ssc'}));
    expect(warnings({...exact,phase:'demolish'},[])).toHaveLength(0);
  });
});

describe('KALLAX mandatory wall fixation warning',()=>{
  const project=createDefaultProject('retail');
  const exact:Fixture={...createFixtureFromPreset(findAssetPreset('ikea-kallax-20351884-white-upright')!,2,2),id:'kallax',x:2,y:2,rotation:0,phase:'new'};
  const wall={...createWall(project,{x:1,y:2.39},{x:5,y:2.39},exact.levelId),id:'near-wall'};
  const warnings=(fixture:Fixture,walls=[wall])=>validate(project,[],[fixture],[],{walls}).issues.filter(issue=>issue.ruleId==='equipment.kallax.wall-fixing-required');
  it('requires verification even for an exact floor reference at a nearby wall or an authored wall reference',()=>{
    for(const fixture of [exact,{...exact,hostWallId:wall.id},{...exact,depth:.3905}]){
      const result=warnings(fixture);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({severity:'warn',targetId:exact.id,targetType:'fixture',levelId:exact.levelId,category:'equipment'});
      expect(result[0].message).toContain('壁固定必須');
      expect(result[0].message).toContain('固定状態未確認');
    }
    expect(warnings(exact,[])).toHaveLength(1);
  });
  it('preserves caution when one family identity field or mounting mode is changed',()=>{
    for(const fixture of [{...exact,assetPresetId:undefined},{...exact,shapeKey:'shelf-open' as const},{...exact,placementMode:'wall' as const},{...exact,placementMode:'surface' as const}])
      expect(warnings(fixture)).toHaveLength(1);
  });
  it('does not warn retired KALLAX or unrelated BILLY, METOD or generic shelf',()=>{
    const billy=createFixtureFromPreset(findAssetPreset('ikea-billy-80-202')!,1,1);
    const metod=createFixtureFromPreset(findAssetPreset('ikea-kitchen-cabinet-h80')!,1,1);
    expect(warnings({...exact,phase:'demolish'})).toHaveLength(0);
    for(const fixture of [billy,metod,createFixture('shelf',1,1)])expect(warnings(fixture)).toHaveLength(0);
  });
});
