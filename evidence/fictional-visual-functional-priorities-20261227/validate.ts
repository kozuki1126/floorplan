import { STORE_TEMPLATES, ZONE_KINDS, zoneKindLabel } from '../data/templates';
import { FIXTURE_KINDS } from '../data/fixtures';
import { findAssetPreset, mm } from '../data/fixtureAssets';
import { obstacleKindLabel } from '../data/obstacles';
import type { Ceiling, Fixture, FixtureKind, FixtureTypeDefinition, Level, MaterialDefinition, Obstacle, Opening, Point, StoreProject, ValidationIssue, ValidationResult, VerticalConnection, Wall, Zone, ZoneKind } from '../types';
import { convexPolygonsOverlap, fixtureBounds, fixturePolygon, orientedFixtureFront, overlapArea, pointToPolygonBoundaryDistance, polygonBounds, polygonDistance, polygonInsidePolygon, polygonInsideProjectFootprint, polygonIntersectionArea, projectFootprintBoundaryRings, rectContains, rectInsidePolygon, rectInsideProjectFootprint, rectsOverlap, shellArea, zoneArea, zonePolygon } from './geometry';
import { isYh650Reference, hasValidYh650WallReference, isJtsb116lhReference, hasValidJtsb116lhWallReference, isGk2509s3Reference, hasValidGk2509s3WallReference, isBkw62kOpenReference, hasValidBkw62kWallReference, byfpVisibleNominal, hasValidDirectCeilingReferenceHost, isByfpVisibleReference, hasGroundedSsc05msdReference, isSsc05msdReference, hasGroundedCimbaliM26Reference, isCimbaliM26Reference, hasGroundedMih02cReference, isMih02cReference, hasGroundedMod2Reference, isMod2Reference, isKallaxUprightReference, ceilingFootprint2D, fixtureHeight, fixturePlacementBaseElevation, fixturePlacementMode, isSupportFixture, isValidFixtureSupport } from './fixturePlacement';
import { analyzeDesign, scopeAnalysisInput, type AnalysisInput, type AnalysisScopeInfo } from './analysis';
import { levelHeight } from './levels';
import { customerSeatCapacity } from './seating';
import { analyzeRoomConnectivity } from './roomConnectivity';
import { findOpeningSwingClearanceConflicts } from './openingSwingClearance';
import { buildPlanTopology2D } from './planTopology2D';
import { describeFunctionalRequirementSource } from './functionalRequirementReference';

interface RectLike {
  x: number;
  y: number;
  width: number;
  depth: number;
}

const CUSTOMER_KINDS: ZoneKind[] = ['sales', 'display', 'dining', 'produce', 'deli', 'dairy', 'frozen', 'queue', 'entrance', 'checkout', 'service', 'fitting'];
const BACKYARD_KINDS: ZoneKind[] = ['storage', 'staff', 'office', 'receiving', 'restroom', 'kitchen'];

const PENALTY: Record<ValidationIssue['severity'], number> = { error: 16, warn: 6, info: 0 };
const MIN_CUSTOMER_CLEARANCE = 0.75;
const MIN_BACK_CLEARANCE = 0.6;
const MIN_WORK_CLEARANCE = 0.9;
const MAX_REPRESENTATIVE_ISSUES_PER_RULE = 12;

interface ZoneFixtureRequirement {
  anyOf: FixtureKind[];
  label: string;
  ruleId: string;
}

/**
 * Validation is intentionally independent from the auto-layout generator.  This
 * prevents an empty or partially rejected generated plan from receiving a high
 * score merely because no remaining fixtures collide.
 */
const ZONE_FIXTURE_REQUIREMENTS: Partial<Record<ZoneKind, ZoneFixtureRequirement[]>> = {
  checkout: [{ anyOf: ['register'], label: 'レジ', ruleId: 'equipment.fixture.required-checkout' }],
  display: [{ anyOf: ['rack', 'shelf'], label: '陳列什器', ruleId: 'equipment.fixture.required-display' }],
  sales: [{ anyOf: ['shelf', 'rack'], label: '売場什器', ruleId: 'equipment.fixture.required-sales' }],
  kitchen: [
    { anyOf: ['sink'], label: 'シンク', ruleId: 'equipment.fixture.required-kitchen-sink' },
    { anyOf: ['stove'], label: '加熱調理台', ruleId: 'equipment.fixture.required-kitchen-stove' },
  ],
  service: [{ anyOf: ['counter'], label: 'サービスカウンター', ruleId: 'equipment.fixture.required-service' }],
  deli: [{ anyOf: ['counter'], label: '対面販売カウンター', ruleId: 'equipment.fixture.required-deli' }],
  dairy: [{ anyOf: ['fridge'], label: '冷蔵ケース', ruleId: 'equipment.fixture.required-dairy' }],
  frozen: [{ anyOf: ['freezer'], label: '冷凍ケース', ruleId: 'equipment.fixture.required-frozen' }],
  produce: [{ anyOf: ['shelf'], label: '青果陳列什器', ruleId: 'equipment.fixture.required-produce' }],
  storage: [{ anyOf: ['shelf'], label: '保管棚', ruleId: 'equipment.fixture.required-storage' }],
  receiving: [{ anyOf: ['shelf'], label: '荷受棚', ruleId: 'equipment.fixture.required-receiving' }],
};

function fixtureHasOperationalDimensions(fixture: Fixture): boolean {
  const meta = FIXTURE_KINDS[fixture.kind];
  const height = fixture.height ?? meta.height;
  return fixturePlacementMode(fixture) === 'floor'
    && [fixture.width, fixture.depth, height].every(Number.isFinite)
    && fixture.width >= meta.width * 0.75
    && fixture.depth >= meta.depth * 0.75
    && height >= meta.height * 0.6;
}

/** 帳票・外部連携がUIと同じactive階/全館境界で検証を再現するための公開API。 */
export function validateDesignScope(input: AnalysisInput, levelId?: string): { scope: AnalysisScopeInfo; result: ValidationResult } {
  const scoped = scopeAnalysisInput(input, levelId);
  return {
    scope: scoped.scope,
    result: validate(
      scoped.input.project,
      scoped.input.zones,
      scoped.input.fixtures,
      scoped.input.obstacles ?? [],
      {
        walls: scoped.input.walls,
        openings: scoped.input.openings,
        ceilings: scoped.input.ceilings,
        fixtureTypes: scoped.input.fixtureTypes,
        materials: scoped.input.materials,
        levels: scoped.input.levels,
        verticalConnections: scoped.input.verticalConnections,
        verticalFootprintAuditSource: scoped.input.verticalFootprintAuditSource,
        scopeKind: scoped.scope.kind,
      },
    ),
  };
}

export function validate(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[] = [],
  extras: {
    walls?: Wall[];
    openings?: Opening[];
    ceilings?: Ceiling[];
    fixtureTypes?: FixtureTypeDefinition[];
    materials?: MaterialDefinition[];
    levels?: Level[];
    verticalConnections?: VerticalConnection[];
    verticalFootprintAuditSource?: AnalysisInput['verticalFootprintAuditSource'];
    scopeKind?: AnalysisScopeInfo['kind'];
  } = {},
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const fixturePolygons = new Map(fixtures.map((fixture) => [fixture, fixturePolygon(fixture)] as const));
  const fixtureBoundsByFixture = new Map(fixtures.map((fixture) => [fixture, fixtureBounds(fixture)] as const));
  const buildingScope = extras.scopeKind !== 'active-level';
  const template = STORE_TEMPLATES[project.storeType];
  const totalShellArea = shellArea(project);
  const safeShellArea = totalShellArea > 0.001 ? totalShellArea : Math.max(0.001, project.frontage * project.depth);
  if (totalShellArea <= 0.001) {
    issues.push({ severity: 'error', message: '区画ポリゴンの面積が0です。自己交差や重複頂点を修正してください', targetId: project.id, category: 'geometry', ruleId: 'geometry.shell.invalid-polygon' });
  }

  (extras.levels ?? []).forEach((level) => {
    if (level.height < 2.1) {
      issues.push({
        severity: 'error',
        message: `${level.name}の階高${level.height.toFixed(2)}mは安全な有効高さを確保できないおそれがあります（2.10m未満）`,
        levelId: level.id,
        targetId: level.id,
        category: 'geometry',
        ruleId: 'geometry.level.minimum-height',
      });
    } else if (level.height < 2.4) {
      issues.push({
        severity: 'warn',
        message: `${level.name}の階高${level.height.toFixed(2)}mは設備・天井ふところを含む店舗計画として低めです`,
        levelId: level.id,
        targetId: level.id,
        category: 'geometry',
        ruleId: 'geometry.level.low-height',
      });
    }
  });
  const levelById = new Map((extras.levels ?? []).map((level) => [level.id, level]));
  const authoredCeilings = extras.ceilings ?? [];
  (extras.walls ?? []).forEach((wall) => {
    const level = levelById.get(wall.levelId);
    if (wall.baseOffset < -0.001) {
      issues.push({ severity: 'warn', message: `壁「${wall.name}」の下端がFLより${Math.abs(wall.baseOffset).toFixed(2)}m下にあります`, levelId: wall.levelId, targetId: wall.id, targetType: 'wall', category: 'geometry', ruleId: 'geometry.wall.negative-base' });
    }
    if (level && wall.baseOffset + wall.height > level.height + 0.01) {
      issues.push({ severity: 'error', message: `壁「${wall.name}」の上端${(wall.baseOffset + wall.height).toFixed(2)}mが${level.name}の階高${level.height.toFixed(2)}mを超えています`, levelId: wall.levelId, targetId: wall.id, targetType: 'wall', category: 'geometry', ruleId: 'geometry.wall.level-height' });
    }
  });
  const wallById = new Map((extras.walls ?? []).map((wall) => [wall.id, wall]));
  const authoredOpenings = extras.openings ?? [];
  authoredOpenings.forEach((opening) => {
    const host = wallById.get(opening.hostWallId);
    if (!host) {
      issues.push({ severity: 'error', message: `開口「${opening.name}」のホスト壁が見つかりません`, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.host-missing' });
      return;
    }
    const hostLength = Math.hypot(host.end.x - host.start.x, host.end.y - host.start.y);
    const openingStart = opening.offset - opening.width / 2;
    const openingEnd = opening.offset + opening.width / 2;
    if (opening.width <= 0.001 || opening.height <= 0.001) {
      issues.push({ severity: 'error', message: `開口「${opening.name}」の幅または高さが0以下です`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.non-positive-size' });
    } else if (openingStart < -0.001 || openingEnd > hostLength + 0.001) {
      issues.push({ severity: 'error', message: `開口「${opening.name}」がホスト壁の端を越えています`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.wall-bounds' });
    }
    if (opening.sillHeight < -0.001) {
      issues.push({ severity: 'error', message: `開口「${opening.name}」の下端が壁下端より下にあります`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.negative-sill' });
    }
    if (opening.sillHeight + opening.height > host.height + 0.01) {
      issues.push({ severity: 'error', message: `開口「${opening.name}」の上端${(opening.sillHeight + opening.height).toFixed(2)}mがホスト壁高さ${host.height.toFixed(2)}mを超えています`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.wall-height' });
    }
    const validOperation = opening.kind === 'door'
      ? ['swing-in', 'swing-out', 'sliding'].includes(opening.operation)
      : opening.kind === 'window'
        ? ['fixed', 'sliding'].includes(opening.operation)
        : opening.operation === 'none';
    if (!validOperation) {
      issues.push({ severity: 'warn', message: `開口「${opening.name}」の種別と開閉形式が一致していません`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.operation-mismatch' });
    }
  });
  const openingsByWall = new Map<string, Opening[]>();
  authoredOpenings.forEach((opening) => openingsByWall.set(opening.hostWallId, [...(openingsByWall.get(opening.hostWallId) ?? []), opening]));
  openingsByWall.forEach((wallOpenings, wallId) => {
    const host = wallById.get(wallId);
    if (!host) return;
    const ordered = [...wallOpenings].sort((a, b) => a.offset - b.offset || a.sillHeight - b.sillHeight || a.id.localeCompare(b.id));
    ordered.forEach((opening, index) => {
      for (let previousIndex = 0; previousIndex < index; previousIndex += 1) {
        const previous = ordered[previousIndex];
        const horizontalOverlap = Math.min(opening.offset + opening.width / 2, previous.offset + previous.width / 2)
          - Math.max(opening.offset - opening.width / 2, previous.offset - previous.width / 2);
        const verticalOverlap = Math.min(opening.sillHeight + opening.height, previous.sillHeight + previous.height)
          - Math.max(opening.sillHeight, previous.sillHeight);
        if (horizontalOverlap <= 0.001 || verticalOverlap <= 0.001) continue;
        issues.push({ severity: 'error', message: `開口「${opening.name}」が同じ壁の開口「${previous.name}」と重なっています`, levelId: host.levelId, targetId: opening.id, targetType: 'opening', category: 'geometry', ruleId: 'geometry.opening.overlap' });
        break;
      }
    });
  });
  findOpeningSwingClearanceConflicts({
    walls: extras.walls ?? [],
    openings: authoredOpenings,
    fixtures,
    obstacles,
  }).forEach((conflict) => {
    const representedBlockers = conflict.blockers.slice(0, 3)
      .map((blocker) => `${blocker.type === 'fixture' ? '什器' : '障害物'}「${blocker.name}」`)
      .join('、');
    const omittedCount = Math.max(0, conflict.blockers.length - 3);
    issues.push({
      severity: 'warn',
      message: `扉「${conflict.openingName}」の開閉軌跡が${representedBlockers}${omittedCount > 0 ? `ほか${omittedCount}件` : ''}と実形状で干渉しています`,
      levelId: conflict.levelId,
      targetId: conflict.openingId,
      targetType: 'opening',
      category: 'geometry',
      ruleId: 'geometry.opening.swing-clearance',
    });
  });
  if (extras.walls !== undefined || extras.openings !== undefined) {
    const zoneById = new Map(zones.map((zone) => [zone.id, zone]));
    analyzeRoomConnectivity(zones, extras.walls ?? [], extras.openings ?? []).rooms
      .filter((room) => !room.reachable)
      .forEach((room) => {
        const zone = zoneById.get(room.zoneId);
        if (!zone) return;
        const noOpening = room.reason === 'no-passable-opening';
        issues.push({
          severity: 'error',
          message: noOpening
            ? `閉室「${zone.name}」に床まで通れる扉・通路開口がありません。建具と開閉軌跡を設定してください`
            : `閉室「${zone.name}」の開口が他の閉室内だけで終わり、共用動線へ到達できません`,
          levelId: room.levelId,
          targetId: zone.id,
          targetType: 'zone',
          category: noOpening ? 'geometry' : 'egress',
          ruleId: noOpening ? 'geometry.room.passable-opening' : 'egress.room.opening-chain',
          sourceLabel: '国土交通省 建築工事設計図書作成基準',
          sourceUrl: 'https://www.mlit.go.jp/common/001157950.pdf',
        });
      });
  }
  authoredCeilings.forEach((ceiling) => {
    const level = levelById.get(ceiling.levelId);
    if (ceiling.elevation < -0.001) {
      issues.push({ severity: 'error', message: `天井「${ceiling.name}」の下面がFLより${Math.abs(ceiling.elevation).toFixed(2)}m下にあります`, levelId: ceiling.levelId, targetId: ceiling.id, targetType: 'ceiling', category: 'geometry', ruleId: 'geometry.ceiling.below-floor' });
    }
    if (level && ceiling.elevation + ceiling.thickness > level.height + 0.01) {
      issues.push({ severity: 'error', message: `天井「${ceiling.name}」の上端${(ceiling.elevation + ceiling.thickness).toFixed(2)}mが${level.name}の階高${level.height.toFixed(2)}mを超えています`, levelId: ceiling.levelId, targetId: ceiling.id, targetType: 'ceiling', category: 'geometry', ruleId: 'geometry.ceiling.level-height' });
    }
  });

  // 区画外チェック
  zones.forEach((zone) => {
    const topologyIssue = zone.polygon && zone.polygon.length >= 3
      ? buildPlanTopology2D([zone]).issues[0]
      : undefined;
    if (topologyIssue || zoneArea(zone) <= 0.001) {
      issues.push({ severity: 'error', message: `「${zone.name}」のポリゴンが無効です。自己交差、重複頂点、面積0の辺構成を修正してください`, levelId: zone.levelId, targetId: zone.id, targetType: 'zone', category: 'geometry', ruleId: 'geometry.zone.invalid-polygon' });
    }
    const insideShell = polygonInsideProjectFootprint(zonePolygon(zone), project, zone.levelId, 0.015);
    if (!insideShell) {
      issues.push({ severity: 'error', message: `「${zone.name}」が区画からはみ出しています`, targetId: zone.id, targetType: 'zone' });
    }
  });

  // ゾーン重複
  for (let i = 0; i < zones.length; i += 1) {
    for (let j = i + 1; j < zones.length; j += 1) {
      const a = zones[i];
      const b = zones[j];
      if (a.levelId !== b.levelId) continue;
      const overlap = polygonIntersectionArea(zonePolygon(a), zonePolygon(b));
      if (overlap > 0.05) {
        issues.push({
          severity: overlap > Math.min(zoneArea(a), zoneArea(b)) * 0.25 ? 'error' : 'warn',
          message: `「${a.name}」と「${b.name}」が${overlap.toFixed(1)}㎡重なっています`,
          targetId: b.id,
          targetType: 'zone',
        });
      }
    }
  }

  // 必須ゾーン
  if (buildingScope) {
    template.requiredKinds.forEach((kind) => {
      if (!zones.some((zone) => zone.kind === kind)) {
        issues.push({ severity: 'error', message: `必須ゾーン「${zoneKindLabel(kind)}」がありません` });
      }
    });
  }

  // ゾーン用途に必要な什器構成。衝突候補を全て捨てた空配置を高得点にしない。
  zones.forEach((zone) => {
    const zoneShape = zonePolygon(zone);
    const zoneFixtures = fixtures.filter((fixture) => (
      fixture.phase !== 'demolish'
      && fixture.levelId === zone.levelId
      && polygonInsidePolygon(fixturePolygons.get(fixture)!, zoneShape, 0.015)
    ));
    (ZONE_FIXTURE_REQUIREMENTS[zone.kind] ?? []).forEach((requirement) => {
      if (zoneFixtures.some((fixture) => requirement.anyOf.includes(fixture.kind) && fixtureHasOperationalDimensions(fixture))) return;
      issues.push({
        severity: 'error',
        message: describeFunctionalRequirementSource(zone,requirement.ruleId,fixtures) ?? `「${zone.name}」に必要な${requirement.label}が配置されていません`,
        levelId: zone.levelId,
        targetId: zone.id,
        targetType: 'zone',
        category: 'equipment',
        ruleId: requirement.ruleId,
      });
    });
    if (zone.kind === 'dining' && customerSeatCapacity([zone], zoneFixtures) <= 0) {
      issues.push({
        severity: 'error',
        message: `「${zone.name}」に有効な客席什器が配置されていません`,
        levelId: zone.levelId,
        targetId: zone.id,
        targetType: 'zone',
        category: 'equipment',
        ruleId: 'equipment.fixture.required-seating',
      });
    }
  });

  // 出入口の位置
  const entrances = zones.filter((zone) => zone.kind === 'entrance');
  if (entrances.length > 0 && !entrances.some((zone) => zone.y + zone.depth >= project.depth - 0.3)) {
    issues.push({ severity: 'warn', message: '出入口が道路側（下端）に接していません', targetId: entrances[0].id, targetType: 'zone' });
  }
  entrances.forEach((zone) => {
    if (zone.width < 1.2) {
      issues.push({ severity: 'warn', message: `出入口の幅が${zone.width.toFixed(1)}mです（1.2m以上を推奨）`, targetId: zone.id, targetType: 'zone' });
    }
  });

  // 面積バランス。同じ平面を持つ複数階を合算すると比率が100%を超えるため、階ごとに評価する。
  const [minRatio, maxRatio] = template.customerAreaRatio;
  const zoneLevelIds = [...new Set(zones.map((zone) => zone.levelId))];
  zoneLevelIds.forEach((levelId) => {
    const levelZones = zones.filter((zone) => zone.levelId === levelId);
    const levelName = extras.levels?.find((level) => level.id === levelId)?.name ?? levelId;
    const scope = zoneLevelIds.length > 1 ? `${levelName}: ` : '';
    const areaOf = (kinds: ZoneKind[]) => levelZones
      .filter((zone) => kinds.includes(zone.kind))
      .reduce((sum, zone) => sum + zoneArea(zone), 0);
    const customerArea = areaOf(CUSTOMER_KINDS);
    const backyardArea = areaOf(BACKYARD_KINDS);
    const levelShellArea = shellArea(project, levelId);
    const safeLevelShellArea = levelShellArea > 0.001 ? levelShellArea : safeShellArea;
    const customerRatio = customerArea / safeLevelShellArea;
    if (customerRatio < minRatio) {
      issues.push({ severity: 'warn', levelId, message: `${scope}顧客エリア比率が${Math.round(customerRatio * 100)}%と低めです（目安${Math.round(minRatio * 100)}〜${Math.round(maxRatio * 100)}%）` });
    } else if (customerRatio > maxRatio) {
      issues.push({ severity: 'warn', levelId, message: `${scope}顧客エリア比率が${Math.round(customerRatio * 100)}%と高く、バックヤードが不足するおそれがあります` });
    }
    if (backyardArea < safeLevelShellArea * 0.08) {
      issues.push({ severity: 'warn', levelId, message: `${scope}バックヤード系（在庫・スタッフ・事務）の面積が8%未満です` });
    }

    const zonedArea = levelZones.reduce((sum, zone) => sum + zoneArea(zone), 0);
    const freeRatio = 1 - Math.min(1, zonedArea / safeLevelShellArea);
    if (freeRatio < 0.05) {
      issues.push({ severity: 'info', levelId, message: `${scope}ゾーン外の通路余地が${Math.round(freeRatio * 100)}%です。主通路幅${project.aisleWidth.toFixed(1)}mの確保を確認してください` });
    }

    if (project.storeType === 'restaurant' || project.storeType === 'cafe') {
      const kitchen = areaOf(['kitchen']);
      const dining = areaOf(['dining']);
      if (kitchen > 0 && dining > 0 && kitchen < dining * 0.25) {
        issues.push({ severity: 'warn', levelId, message: `${scope}厨房面積が客席の${Math.round((kitchen / dining) * 100)}%です（25%以上を推奨）` });
      }
    }
  });

  // 業態固有チェック
  if (buildingScope && (project.storeType === 'restaurant' || project.storeType === 'cafe')) {
    const seats = customerSeatCapacity(zones, fixtures);
    if (seats > 0) {
      issues.push({ severity: 'info', message: `想定席数は約${seats}席です（回転数×席数で日次${project.expectedCustomers}人の充足を確認）` });
    }
  }
  if (buildingScope && (project.storeType === 'supermarket' || project.storeType === 'convenience')) {
    const checkoutZones = zones.filter((zone) => zone.kind === 'checkout');
    const registers = fixtures.filter((fixture) => (
      fixture.kind === 'register'
      && fixture.phase !== 'demolish'
      && fixtureHasOperationalDimensions(fixture)
      && checkoutZones.some((zone) => (
        zone.levelId === fixture.levelId
        && polygonInsidePolygon(fixturePolygons.get(fixture)!, zonePolygon(zone), 0.015)
      ))
    )).length;
    const requiredRegisters = Math.max(1, Math.ceil(project.expectedCustomers / 400));
    if (checkoutZones.length > 0 && registers < requiredRegisters) {
      issues.push({
        severity: 'error',
        message: `需要${project.expectedCustomers}人/日に対して有効レジ${registers}台です（最低${requiredRegisters}台が必要）`,
        targetId: checkoutZones[0].id,
        targetType: 'zone',
        category: 'equipment',
        ruleId: 'equipment.checkout.capacity-shortfall',
      });
    }
  }

  const fixtureVerticalIntervals = new Map(fixtures.map((fixture) => {
    const storeyHeight = levelHeight(extras.levels ?? [], fixture.levelId, project.ceilingHeight);
    const base = fixturePlacementBaseElevation(fixture, fixtures, storeyHeight, authoredCeilings);
    return [fixture.id, { min: base, max: base + Math.max(0, fixtureHeight(fixture)) }] as const;
  }));
  const physicalWalls = (extras.walls ?? []).filter((wall) => wall.phase !== 'demolish');
  const implicitShellFootprintCache = new Map<string, Point[][]>();
  const wallPolygonBoundsCache = new Map<Point[], RectLike>();
  const wallPolygonBounds = (polygon: Point[]) => {
    let bounds = wallPolygonBoundsCache.get(polygon);
    if (!bounds) {
      bounds = polygonBounds(polygon);
      wallPolygonBoundsCache.set(polygon, bounds);
    }
    return bounds;
  };

  // 什器チェック
  fixtures.forEach((fixture) => {
    const bounds = fixtureBoundsByFixture.get(fixture)!;
    const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
    // Only the exact registered BYFP56D room-visible reference is legitimately 8mm thick.
    // Its dimension validity is independent from authored ceiling host admission.
    if (![fixture.width, fixture.depth].every((value) => Number.isFinite(value) && value >= 0.02)
      || !Number.isFinite(height) || (height < 0.02 && !byfpVisibleNominal(fixture))) {
      issues.push({
        severity: 'error',
        message: `什器「${fixture.name}」の幅・奥行・高さが有効な実寸ではありません`,
        levelId: fixture.levelId,
        targetId: fixture.id,
        targetType: 'fixture',
        category: 'geometry',
        ruleId: 'geometry.fixture.invalid-dimensions',
      });
    }
    const placementMode = fixturePlacementMode(fixture);
    const fixturePolygonPoints = fixturePolygons.get(fixture)!;
    const fixtureInsideShell = polygonInsideProjectFootprint(fixturePolygonPoints, project, fixture.levelId, 0.015);
    if (!fixtureInsideShell) {
      issues.push({ severity: 'error', message: `什器「${fixture.name}」が区画からはみ出しています`, targetId: fixture.id, targetType: 'fixture' });
    }
    const ownerZone = zones.find((zone) => zone.levelId === fixture.levelId && rectContains(zone, bounds, 0.02));
    if (ownerZone?.polygon && !rectInsidePolygon(bounds, zonePolygon(ownerZone), 0.015)) {
      issues.push({
        severity: 'warn',
        message: `什器「${fixture.name}」が「${ownerZone.name}」の不整形欠け部分にかかっています`,
        targetId: fixture.id,
        targetType: 'fixture',
      });
    }
    const fixtureCeilingHeight = levelHeight(extras.levels ?? [], fixture.levelId, project.ceilingHeight);
    const byfpHostUnconfirmed=isByfpVisibleReference(fixture)&&fixture.phase!=='demolish'
      && ((extras.levels!==undefined&&!extras.levels.some(level=>level.id===fixture.levelId))
        || !hasValidDirectCeilingReferenceHost(fixture,fixtureCeilingHeight,authoredCeilings));
    if(byfpHostUnconfirmed){
      issues.push({
        severity:'warn',
        message:`天井直付パネル「${fixture.name}」の取付面が未確認です（FL未確認・仮表示）。登録外形と、全体を覆う同一階の天井面を確認してください`,
        levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',
        category:'equipment',ruleId:'equipment.byfp.ceiling-host-unconfirmed',
      });
    }
    // SSC geometric support is independent of strict registered model size; use the same canonical chain as FL and UI.
    if(isSsc05msdReference(fixture)&&fixture.phase!=='demolish'&&!hasGroundedSsc05msdReference(fixture,fixtures)){
      issues.push({severity:'warn',message:`卓上機器「${fixture.name}」の全外形の支持面が未確認です（FL未確認・仮表示）。同一階の既知高支持面、外形包含、支持参照を確認してください`,
        levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.ssc.surface-host-unconfirmed'});
    }
    // MOD-2 exact nominal identity is separate from a grounded geometric whole-envelope support.
    if(isMih02cReference(fixture)&&fixture.phase!=='demolish'&&!hasGroundedMih02cReference(fixture,fixtures)){
      issues.push({severity:'warn',message:`卓上IH機器「${fixture.name}」の全固定参考外形の支持面が未確認です（FL未確認・仮表示）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.mih02c.surface-host-unconfirmed'});
    }
    if(isMod2Reference(fixture)&&fixture.phase!=='demolish'&&!hasGroundedMod2Reference(fixture,fixtures)){
      issues.push({severity:'warn',message:`卓上機器「${fixture.name}」の全外形の支持面が未確認です（FL未確認・仮表示）。同一階の既知高支持面、外形包含、支持参照を確認してください`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.mod2.surface-host-unconfirmed'});
    }
    // Cimbali full-envelope support is geometric and independent of exact nominal model identity.
    if(isCimbaliM26Reference(fixture)&&fixture.phase!=='demolish'&&!hasGroundedCimbaliM26Reference(fixture,fixtures)){
      issues.push({severity:'warn',message:`卓上機器「${fixture.name}」の全外形の支持面が未確認です（FL未確認・仮表示）。同一階の既知高支持面、外形包含、支持参照を確認してください`,
        levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.cimbali.surface-host-unconfirmed'});
    }
    if(isGk2509s3Reference(fixture)&&fixture.phase!=='demolish'){
      const hostValid=(extras.levels===undefined||extras.levels.some(level=>level.id===fixture.levelId))
        &&hasValidGk2509s3WallReference(fixture,extras.walls??[],fixtureCeilingHeight,authoredCeilings,authoredOpenings);
      if(!hostValid)issues.push({severity:'warn',message:`水平壁付参考機器「${fixture.name}」の明示下端または壁参照が未確認です（FL未確認・仮表示）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.gk2509s3.wall-host-unconfirmed'});
      issues.push({severity:'warn',message:`水平壁付参考機器「${fixture.name}」の実固定・気流・電気・施工は未確認です`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.gk2509s3.installation-unverified'});
    }
    if(isJtsb116lhReference(fixture)&&fixture.phase!=='demolish'){
      const hostValid=(extras.levels===undefined||extras.levels.some(level=>level.id===fixture.levelId))
        &&hasValidJtsb116lhWallReference(fixture,extras.walls??[],fixtureCeilingHeight,authoredCeilings,authoredOpenings);
      if(!hostValid)issues.push({severity:'warn',message:`壁付手乾燥機参考「${fixture.name}」の明示下端または壁参照が未確認です（FL未確認・仮表示）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.jtsb116lh.wall-host-unconfirmed'});
      issues.push({severity:'warn',message:`壁付手乾燥機参考「${fixture.name}」の手の適合・実固定・気流・水・電気・施工は未確認です`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.jtsb116lh.installation-unverified'});
    }
    if(isYh650Reference(fixture)&&fixture.phase!=='demolish'){
      const hostValid=(extras.levels===undefined||extras.levels.some(level=>level.id===fixture.levelId))
        &&hasValidYh650WallReference(fixture,extras.walls??[],fixtureCeilingHeight,authoredCeilings,authoredOpenings);
      if(!hostValid)issues.push({severity:'warn',message:`壁付空紙巻器参考「${fixture.name}」の明示下端または壁参照が未確認です（FL未確認・仮表示）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.yh650.wall-host-unconfirmed'});
      issues.push({severity:'warn',message:`壁付空紙巻器参考「${fixture.name}」の紙適合・切断・実固定・衛生・荷重・施工は未確認です`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.yh650.installation-unverified'});
    }
    if(isBkw62kOpenReference(fixture)&&fixture.phase!=='demolish'){
      const hostValid=(extras.levels===undefined||extras.levels.some(level=>level.id===fixture.levelId))
        &&hasValidBkw62kWallReference(fixture,extras.walls??[],fixtureCeilingHeight,authoredCeilings,authoredOpenings);
      if(!hostValid)issues.push({severity:'warn',message:`壁付参考什器「${fixture.name}」の明示下端または壁参照が未確認です（FL未確認・仮表示）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.bkw62k.wall-host-unconfirmed'});
      issues.push({severity:'warn',message:`壁付参考什器「${fixture.name}」は壁固定・下地補強必須です（実固定・安全・アクセス未確認）`,levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.bkw62k.wall-fixing-required'});
    }
    // Manufacturer-mandated fixation is not established by reference geometry or proximity to a wall.
    if(isKallaxUprightReference(fixture)&&fixture.phase!=='demolish'){
      issues.push({severity:'warn',message:`収納棚「${fixture.name}」はメーカー指定で壁固定必須です（固定状態未確認）。壁への近接や床置き外形では固定・耐荷重・施工の証明になりません`,
        levelId:fixture.levelId,targetId:fixture.id,targetType:'fixture',category:'equipment',ruleId:'equipment.kallax.wall-fixing-required'});
    }
    const baseElevation = fixturePlacementBaseElevation(fixture, fixtures, fixtureCeilingHeight, authoredCeilings);
    if (baseElevation + height > fixtureCeilingHeight + 0.001) {
      issues.push({
        severity: 'error',
        message: `什器「${fixture.name}」の上端${(baseElevation + height).toFixed(3)}mが天井高${fixtureCeilingHeight.toFixed(1)}mに収まりません`,
        targetId: fixture.id,
        targetType: 'fixture',
        category: 'geometry',
        ruleId: 'geometry.fixture.level-height',
      });
    }
    const fixtureInterval = fixtureVerticalIntervals.get(fixture.id)!;
    authoredCeilings.forEach((ceiling) => {
      if (fixture.phase === 'demolish') return;
      if (ceiling.levelId !== fixture.levelId) return;
      if (polygonIntersectionArea(fixturePolygonPoints, ceilingFootprint2D(ceiling)) <= 0.0001) return;
      const ceilingInterval = { min: ceiling.elevation, max: ceiling.elevation + Math.max(0, ceiling.thickness) };
      if (!verticalIntervalsOverlap(fixtureInterval, ceilingInterval)) return;
      issues.push({
        severity: 'error',
        message: `什器「${fixture.name}」が天井「${ceiling.name}」と高さ方向に干渉しています`,
        levelId: fixture.levelId,
        targetId: fixture.id,
        targetType: 'fixture',
        category: 'geometry',
        ruleId: 'geometry.fixture.ceiling-collision',
      });
    });
    if (fixture.phase !== 'demolish') {
      const fixtureFootprint = fixturePolygonPoints;
      const levelWalls = physicalWalls.filter((wall) => wall.levelId === fixture.levelId);
      const verticallyRelevantWalls = levelWalls.filter((wall) => verticalIntervalsOverlap(
        fixtureInterval,
        { min: wall.baseOffset, max: wall.baseOffset + Math.max(0, wall.height) },
      ));
      const solidWallFootprints = verticallyRelevantWalls.flatMap((wall) => wallSolidFootprintsAtHeight(wall, extras.openings ?? [], fixtureInterval));
      const implicitCacheKey = `${fixture.levelId}:${fixtureInterval.min.toFixed(3)}:${fixtureInterval.max.toFixed(3)}:${fixtureCeilingHeight.toFixed(3)}`;
      let implicitShellFootprints = implicitShellFootprintCache.get(implicitCacheKey);
      if (!implicitShellFootprints) {
        implicitShellFootprints = implicitShellWallFootprints(
          project,
          projectFootprintBoundaryRings(project, fixture.levelId),
          zones,
          fixture.levelId,
          fixtureInterval,
          fixtureCeilingHeight,
        );
        implicitShellFootprintCache.set(implicitCacheKey, implicitShellFootprints);
      }
      if (placementMode === 'wall') {
        const attachedToSolidWall = solidWallFootprints.some((wallPolygon) => polygonDistance(fixtureFootprint, wallPolygon) <= 0.12);
        const levelShellRings = projectFootprintBoundaryRings(project, fixture.levelId);
        const nearAuthoredShellWallPlane = verticallyRelevantWalls.some((wall) => (
          levelShellRings.some((ring) => wallFollowsShellBoundary(wall, ring))
          && polygonDistance(fixtureFootprint, wallFootprint(wall)) <= 0.12
        ));
        const attachedToShell = !nearAuthoredShellWallPlane
          && implicitShellFootprints.some((wallPolygon) => polygonDistance(fixtureFootprint, wallPolygon) <= 0.12);
        if (!attachedToSolidWall && !attachedToShell) {
          issues.push({
            severity: 'error',
            message: `壁付什器「${fixture.name}」が壁面に接していません`,
            levelId: fixture.levelId,
            targetId: fixture.id,
            targetType: 'fixture',
            category: 'geometry',
            ruleId: 'geometry.fixture.wall-host',
          });
        }
      } else if ([...solidWallFootprints, ...implicitShellFootprints]
        .some((wallPolygon) => (
          rectsOverlap(bounds, wallPolygonBounds(wallPolygon))
          && polygonIntersectionArea(fixtureFootprint, wallPolygon) > 0.0001
        ))) {
        issues.push({
          severity: 'warn',
          message: `什器「${fixture.name}」が壁体と高さ方向を含めて干渉しています`,
          levelId: fixture.levelId,
          targetId: fixture.id,
          targetType: 'fixture',
          category: 'geometry',
          ruleId: 'geometry.fixture.wall-collision',
        });
      }
    }
    if (placementMode === 'surface' && !fixture.supportFixtureId) {
      issues.push({
        severity: 'info',
        message: `卓上機器「${fixture.name}」の設置先が未指定です`,
        targetId: fixture.id,
        targetType: 'fixture',
      });
    } else if (fixture.supportFixtureId) {
      const support = fixtures.find((item) => item.id === fixture.supportFixtureId);
      if (!support || !isSupportFixture(support) || !isValidFixtureSupport(fixtures, fixture, support)) {
        issues.push({
          severity: 'error',
          message: `什器「${fixture.name}」の支持関係が不正です（同一階・支持可能什器・フットプリント包含・循環なしが必要）`,
          targetId: fixture.id,
          targetType: 'fixture',
          category: 'equipment',
          ruleId: 'equipment.support.invalid',
        });
      }
    }
    if (placementMode === 'ceiling' && !byfpHostUnconfirmed && baseElevation < 2.05) {
      issues.push({
        severity: 'warn',
        message: `天井設置什器「${fixture.name}」の下面高さが${baseElevation.toFixed(2)}mです（機器高${mm(height)}mm）`,
        targetId: fixture.id,
        targetType: 'fixture',
        category: 'geometry',
        ruleId: 'geometry.fixture.ceiling-clearance',
      });
    } else if (placementMode === 'wall' && baseElevation < 1.2) {
      issues.push({
        severity: 'warn',
        message: `壁付什器「${fixture.name}」の下端高さが${baseElevation.toFixed(2)}mです。取付高さを確認してください`,
        targetId: fixture.id,
        targetType: 'fixture',
        category: 'geometry',
        ruleId: 'geometry.fixture.wall-mount-height',
      });
    }
    const preset = findAssetPreset(fixture.assetPresetId);
    if (preset) {
      const dw = Math.abs(mm(fixture.width) - preset.widthMm);
      const dd = Math.abs(mm(fixture.depth) - preset.depthMm);
      const dh = Math.abs(mm(height) - preset.heightMm);
      if (Math.max(dw, dd, dh) >= 50) {
        issues.push({
          severity: 'info',
          message: `什器「${fixture.name}」は公称寸法から最大${Math.max(dw, dd, dh)}mm調整されています`,
          targetId: fixture.id,
          targetType: 'fixture',
        });
      }
    }
    const host = zones.find((zone) => zone.levelId === fixture.levelId && rectContains(zone, bounds, 0.15));
    if (!host && zones.length > 0) {
      issues.push({ severity: 'info', message: `什器「${fixture.name}」はどのゾーンにも属していません（通路上の可能性）`, targetId: fixture.id, targetType: 'fixture' });
    }
    const enclosingKind = host?.kind;
    if (enclosingKind && ZONE_KINDS[enclosingKind].enclosed && ['table2', 'table4', 'sofa'].includes(fixture.kind)) {
      issues.push({ severity: 'warn', message: `客席什器「${fixture.name}」が${zoneKindLabel(enclosingKind)}内にあります`, targetId: fixture.id, targetType: 'fixture' });
    }
  });
  interface BoundedViolationBucket {
    category: NonNullable<ValidationIssue['category']>;
    count: number;
    represented: number;
  }
  let rawBoundedPenalty = 0;
  let representedBoundedPenalty = 0;
  const boundedViolationBuckets = new Map<string, BoundedViolationBucket>();
  const shouldRepresentViolation = (
    ruleId: string,
    severity: ValidationIssue['severity'],
    category: NonNullable<ValidationIssue['category']> = 'geometry',
  ): boolean => {
    const bucket = boundedViolationBuckets.get(ruleId) ?? { category, count: 0, represented: 0 };
    bucket.count += 1;
    rawBoundedPenalty += PENALTY[severity];
    const shouldRepresent = bucket.represented < MAX_REPRESENTATIVE_ISSUES_PER_RULE;
    if (shouldRepresent) {
      bucket.represented += 1;
      representedBoundedPenalty += PENALTY[severity];
    }
    boundedViolationBuckets.set(ruleId, bucket);
    return shouldRepresent;
  };
  const indexedFixtures = fixtures
    .filter((fixture) => fixture.phase !== 'demolish')
    .map((fixture) => {
      const bounds = fixtureBoundsByFixture.get(fixture)!;
      const normalizedRotation = Math.abs(((fixture.rotation % 90) + 90) % 90);
      return {
        fixture,
        bounds,
        polygon: normalizedRotation < 0.0001 || Math.abs(normalizedRotation - 90) < 0.0001
          ? undefined
          : fixturePolygons.get(fixture),
        axisAligned: normalizedRotation < 0.0001 || Math.abs(normalizedRotation - 90) < 0.0001,
      };
    });
  const fixturesByLevel = new Map<string, typeof indexedFixtures>();
  const maximumFixtureWidthByLevel = new Map<string, number>();
  indexedFixtures.forEach((entry) => {
    const levelEntries = fixturesByLevel.get(entry.fixture.levelId) ?? [];
    levelEntries.push(entry);
    fixturesByLevel.set(entry.fixture.levelId, levelEntries);
    maximumFixtureWidthByLevel.set(
      entry.fixture.levelId,
      Math.max(maximumFixtureWidthByLevel.get(entry.fixture.levelId) ?? 0, entry.bounds.width),
    );
  });
  fixturesByLevel.forEach((levelFixtures) => {
    levelFixtures.sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y || a.fixture.id.localeCompare(b.fixture.id));
    for (let sortedIndex = 0; sortedIndex < levelFixtures.length; sortedIndex += 1) {
      const a = levelFixtures[sortedIndex];
      for (let nextIndex = sortedIndex + 1; nextIndex < levelFixtures.length; nextIndex += 1) {
        const b = levelFixtures[nextIndex];
        if (b.bounds.x > a.bounds.x + a.bounds.width + MIN_WORK_CLEARANCE) break;
        if (isStackedPair(a.fixture, b.fixture)) continue;
        const intervalA = fixtureVerticalIntervals.get(a.fixture.id);
        const intervalB = fixtureVerticalIntervals.get(b.fixture.id);
        if (intervalA && intervalB && !verticalIntervalsOverlap(intervalA, intervalB)) continue;
        const required = fixtureClearance(a.fixture, b.fixture);
        const dx = Math.max(0, b.bounds.x - (a.bounds.x + a.bounds.width), a.bounds.x - (b.bounds.x + b.bounds.width));
        const dy = Math.max(0, b.bounds.y - (a.bounds.y + a.bounds.depth), a.bounds.y - (b.bounds.y + b.bounds.depth));
        const broadPhaseDistance = Math.hypot(dx, dy);
        if (broadPhaseDistance >= required) continue;
        const aabbOverlap = dx === 0 && dy === 0 && rectsOverlap(a.bounds, b.bounds);
        const collides = aabbOverlap && (a.axisAligned && b.axisAligned
          ? true
          : convexPolygonsOverlap(
            a.polygon ?? fixturePolygons.get(a.fixture)!,
            b.polygon ?? fixturePolygons.get(b.fixture)!,
          ));
        if (collides) {
          if (shouldRepresentViolation('geometry.fixture.collision', 'warn')) {
            issues.push({
              severity: 'warn',
              message: `什器「${a.fixture.name}」と「${b.fixture.name}」が実形状で干渉しています`,
              targetId: b.fixture.id,
              targetType: 'fixture',
              category: 'geometry',
              ruleId: 'geometry.fixture.collision',
              diagnosticId: fixturePairDiagnosticId('geometry.fixture.collision', b.fixture.levelId, a.fixture.id, b.fixture.id),
            });
          }
          continue;
        }
        const clearance = a.axisAligned && b.axisAligned
          ? broadPhaseDistance
          : polygonDistance(
            a.polygon ?? fixturePolygons.get(a.fixture)!,
            b.polygon ?? fixturePolygons.get(b.fixture)!,
          );
        if (clearance < required) {
          if (shouldRepresentViolation('geometry.fixture.clearance', 'warn')) {
            issues.push({
              severity: 'warn',
              message: `什器「${a.fixture.name}」と「${b.fixture.name}」の実離隔が${clearance.toFixed(2)}mです（${required.toFixed(2)}m以上を推奨）`,
              targetId: b.fixture.id,
              targetType: 'fixture',
              category: 'geometry',
              ruleId: 'geometry.fixture.clearance',
              diagnosticId: fixturePairDiagnosticId('geometry.fixture.clearance', b.fixture.levelId, a.fixture.id, b.fixture.id),
            });
          }
        }
      }
    }
  });

  // 障害物（柱・シャフト・既存設備・使用不可領域）との干渉
  obstacles.forEach((obstacle) => {
    const obstacleInterval = obstacleVerticalInterval(obstacle.kind, levelHeight(extras.levels ?? [], obstacle.levelId, project.ceilingHeight));
    const opening = obstacle.kind === 'door' || obstacle.kind === 'window';
    const clearanceFootprint = opening
      ? clearanceRect(obstacle, obstacle.kind === 'door' ? 1.0 : 0.45)
      : obstacle;
    if (!rectInsideProjectFootprint(obstacle, project, obstacle.levelId, 0.015)) {
      issues.push({ severity: 'warn', message: `${obstacleKindLabel(obstacle.kind)}「${obstacle.name}」が区画外にあります`, levelId: obstacle.levelId, targetId: obstacle.id, targetType: 'obstacle', category: 'geometry', ruleId: 'geometry.obstacle.outside-shell' });
    }
    const levelFixtures = fixturesByLevel.get(obstacle.levelId) ?? [];
    const minimumFixtureX = clearanceFootprint.x - (maximumFixtureWidthByLevel.get(obstacle.levelId) ?? 0);
    let low = 0;
    let high = levelFixtures.length;
    while (low < high) {
      const midpoint = (low + high) >>> 1;
      if (levelFixtures[midpoint].bounds.x < minimumFixtureX) low = midpoint + 1;
      else high = midpoint;
    }
    for (let index = low; index < levelFixtures.length; index += 1) {
      const { fixture, bounds } = levelFixtures[index];
      if (bounds.x >= clearanceFootprint.x + clearanceFootprint.width) break;
      if (!rectsOverlap(bounds, clearanceFootprint)) continue;
      const fixtureInterval = fixtureVerticalIntervals.get(fixture.id);
      const overlapsHeight = !fixtureInterval || verticalIntervalsOverlap(fixtureInterval, obstacleInterval);
      if (!overlapsHeight) continue;
      if (overlapArea(bounds, obstacle) > 0.02) {
        const ruleId = opening ? 'geometry.fixture.opening-blocked' : 'geometry.fixture.obstacle-collision';
        if (shouldRepresentViolation(ruleId, 'warn')) {
          issues.push({
            severity: 'warn',
            message: opening
              ? `什器「${fixture.name}」が${obstacleKindLabel(obstacle.kind)}「${obstacle.name}」を塞いでいます`
              : `什器「${fixture.name}」が${obstacleKindLabel(obstacle.kind)}「${obstacle.name}」と干渉しています`,
            targetId: fixture.id,
            targetType: 'fixture',
            category: 'geometry',
            ruleId,
          });
        }
      }
      if (opening && shouldRepresentViolation('geometry.fixture.opening-clearance', 'warn')) {
        issues.push({
          severity: 'warn',
          message: `什器「${fixture.name}」が${obstacleKindLabel(obstacle.kind)}「${obstacle.name}」前の有効スペースに近すぎます`,
          targetId: fixture.id,
          targetType: 'fixture',
          category: 'geometry',
          ruleId: 'geometry.fixture.opening-clearance',
        });
      }
    }
    if (obstacle.kind === 'blocked') {
      zones.forEach((zone) => {
        if (zone.levelId !== obstacle.levelId) return;
        if (overlapArea(zone, obstacle) > 0.1) {
          issues.push({
            severity: 'info',
            message: `ゾーン「${zone.name}」が使用不可領域「${obstacle.name}」に${overlapArea(zone, obstacle).toFixed(1)}㎡かかっています`,
            targetId: zone.id,
            targetType: 'zone',
            category: 'geometry',
            ruleId: 'geometry.zone.blocked-overlap',
          });
        }
      });
    }
  });
  boundedViolationBuckets.forEach((bucket, ruleId) => {
    if (bucket.count <= bucket.represented) return;
    issues.push({
      severity: 'info',
      message: `${ruleId}を${bucket.count}件検出しました。代表${bucket.represented}件を表示し、採点には全件を反映しています`,
      category: bucket.category,
      ruleId: `${ruleId}.summary`,
    });
  });

  // 天井高
  if (project.ceilingHeight < 2.1) {
    issues.push({ severity: 'error', message: `天井高${project.ceilingHeight.toFixed(1)}mは店舗用途として低すぎます` });
  }

  // 作業・サービス余地
  const serviceFrontHitsObstacle = (fixture: Fixture, footprint: Point[]) => obstacles.some((obstacle) => {
    if (obstacle.levelId !== fixture.levelId || obstacle.kind === 'window') return false;
    const obstacleFootprint: Point[] = [
      { x: obstacle.x, y: obstacle.y },
      { x: obstacle.x + obstacle.width, y: obstacle.y },
      { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.depth },
      { x: obstacle.x, y: obstacle.y + obstacle.depth },
    ];
    return convexPolygonsOverlap(footprint, obstacleFootprint);
  });
  fixtures.forEach((fixture) => {
    if (fixture.phase === 'demolish') return;
    const host = zones.find((zone) => zone.levelId === fixture.levelId && rectContains(zone, fixtureBoundsByFixture.get(fixture)!, 0.2));
    if (fixture.kind === 'register') {
      const frontSpace = orientedFixtureFront(fixture, 0.9);
      const frontInsideShell = polygonInsideProjectFootprint(frontSpace, project, fixture.levelId, 0.015);
      const fixtureCenter = { x: fixture.x + fixture.width / 2, y: fixture.y + fixture.depth / 2 };
      const frontCenter = frontSpace.reduce((sum, point) => ({ x: sum.x + point.x / frontSpace.length, y: sum.y + point.y / frontSpace.length }), { x: 0, y: 0 });
      const approach = zones
        .filter((zone) => zone.levelId === fixture.levelId && (zone.kind === 'entrance' || zone.kind === 'queue'))
        .map((zone) => ({ x: zone.x + zone.width / 2, y: zone.y + zone.depth / 2 }))
        .sort((a, b) => Math.hypot(a.x - fixtureCenter.x, a.y - fixtureCenter.y) - Math.hypot(b.x - fixtureCenter.x, b.y - fixtureCenter.y))[0];
      const frontVector = { x: frontCenter.x - fixtureCenter.x, y: frontCenter.y - fixtureCenter.y };
      const approachVector = approach ? { x: approach.x - fixtureCenter.x, y: approach.y - fixtureCenter.y } : undefined;
      const directionScale = approachVector
        ? Math.hypot(frontVector.x, frontVector.y) * Math.hypot(approachVector.x, approachVector.y)
        : 0;
      let facesApproach = true;
      if (approachVector && directionScale > 0.0001) {
        facesApproach = (
          (frontVector.x * approachVector.x + frontVector.y * approachVector.y) / directionScale
        ) > 0.5;
      }
      if (!facesApproach || !frontInsideShell) {
        issues.push({
          severity: 'warn',
          message: `レジ「${fixture.name}」の接客面が入口・待機列側を向いていません`,
          targetId: fixture.id,
          targetType: 'fixture',
          category: 'equipment',
          ruleId: 'equipment.checkout.front-direction',
        });
      }
      if (!frontInsideShell || fixtures.some((other) => other.phase !== 'demolish'
        && other.levelId === fixture.levelId
        && other.id !== fixture.id
        && !isStackedPair(fixture, other)
        && fixtureIntervalsOverlap(fixtureVerticalIntervals, fixture, other)
        && convexPolygonsOverlap(frontSpace, fixturePolygons.get(other)!))
        || serviceFrontHitsObstacle(fixture, frontSpace)) {
        issues.push({ severity: 'warn', message: `レジ「${fixture.name}」前の接客・待機スペースが不足しています`, targetId: fixture.id, targetType: 'fixture', category: 'equipment', ruleId: 'equipment.checkout.front-clearance' });
      }
    }
    if (['sink', 'stove', 'counter'].includes(fixture.kind) && host?.kind === 'kitchen') {
      const workSpace = orientedFixtureFront(fixture, MIN_WORK_CLEARANCE);
      if (!polygonInsidePolygon(workSpace, zonePolygon(host), 0.05)
        || serviceFrontHitsObstacle(fixture, workSpace)) {
        issues.push({ severity: 'error', message: `厨房機器「${fixture.name}」前の作業余地が${MIN_WORK_CLEARANCE.toFixed(1)}m未満です`, targetId: fixture.id, targetType: 'fixture', category: 'equipment', ruleId: 'equipment.kitchen.workfront' });
      }
    }
    if (['fridge', 'freezer'].includes(fixture.kind)) {
      const serviceSpace = orientedFixtureFront(fixture, 0.9);
      // Wall-line cold storage normally opens into an adjacent sales aisle, not back into its owner bay.
      const serviceOutsideShell = !polygonInsideProjectFootprint(serviceSpace, project, fixture.levelId, 0.015);
      if (serviceOutsideShell || fixtures.some((other) => other.phase !== 'demolish'
        && other.levelId === fixture.levelId
        && other.id !== fixture.id
        && !isStackedPair(fixture, other)
        && fixtureIntervalsOverlap(fixtureVerticalIntervals, fixture, other)
        && convexPolygonsOverlap(serviceSpace, fixturePolygons.get(other)!))
        || serviceFrontHitsObstacle(fixture, serviceSpace)) {
        issues.push({ severity: 'warn', message: `冷設「${fixture.name}」前の扉開閉・商品補充スペースを確認してください`, targetId: fixture.id, targetType: 'fixture', category: 'equipment', ruleId: 'equipment.cold-storage.front-clearance' });
      }
    }
  });

  const designAnalysis = analyzeDesign({ project, zones, fixtures, obstacles, ...extras });
  issues.push(...designAnalysis.issues);
  const wallLevelById = new Map((extras.walls ?? []).map((wall) => [wall.id, wall.levelId]));
  const targetLevelByKey = new Map<string, string>([
    ...zones.map((item) => [`zone:${item.id}`, item.levelId] as const),
    ...fixtures.map((item) => [`fixture:${item.id}`, item.levelId] as const),
    ...obstacles.map((item) => [`obstacle:${item.id}`, item.levelId] as const),
    ...(extras.walls ?? []).map((item) => [`wall:${item.id}`, item.levelId] as const),
    ...(extras.ceilings ?? []).map((item) => [`ceiling:${item.id}`, item.levelId] as const),
    ...(extras.openings ?? []).flatMap((item) => {
      const levelId = wallLevelById.get(item.hostWallId);
      return levelId ? [[`opening:${item.id}`, levelId] as const] : [];
    }),
  ]);
  const scopedIssues = issues.map((issue) => {
    const key = issue.targetId && issue.targetType ? `${issue.targetType}:${issue.targetId}` : undefined;
    return issue.levelId || !key || !targetLevelByKey.has(key) ? issue : { ...issue, levelId: targetLevelByKey.get(key) };
  });
  const representedPenalty = scopedIssues.reduce((sum, issue) => sum + PENALTY[issue.severity], 0);
  const score = Math.max(0, Math.min(100, Math.round(100 - representedPenalty - rawBoundedPenalty + representedBoundedPenalty)));
  return { issues: scopedIssues, score };
}

/**
 * Stable authored pair identity, independent of display names, distance rounding
 * and input permutation. The legacy target remains b (the inspected fixture).
 * Encode UTF-16 code units injectively; no delimiter ambiguity or hash collision
 * within this new pair namespace, including imported unusual identifier strings.
 * Only represented pair diagnostics receive this ID; counts, scoring and shapes
 * are untouched. Old transient pair IDs intentionally change on revalidation.
 */
export function fixturePairDiagnosticId(
  ruleId: 'geometry.fixture.collision' | 'geometry.fixture.clearance',
  levelId: string,
  firstFixtureId: string,
  secondFixtureId: string,
): string {
  const pair = [firstFixtureId, secondFixtureId].sort();
  const encode = (value: string) => {
    let result = '';
    for (let index = 0; index < value.length; index += 1) {
      result += value.charCodeAt(index).toString(16).padStart(4, '0');
    }
    return result;
  };
  return 'fixture_pair_' + [ruleId, levelId, ...pair].map(encode).join('_');
}

function fixtureClearance(a: Fixture, b: Fixture): number {
  if ([a.kind, b.kind].some((kind) => ['sink', 'stove', 'counter', 'fridge', 'freezer'].includes(kind))) return MIN_WORK_CLEARANCE;
  if ([a.kind, b.kind].some((kind) => ['shelf', 'rack', 'register'].includes(kind))) return MIN_CUSTOMER_CLEARANCE;
  return MIN_BACK_CLEARANCE;
}

function isStackedPair(a: Fixture, b: Fixture): boolean {
  return a.supportFixtureId === b.id || b.supportFixtureId === a.id;
}

function verticalIntervalsOverlap(a: { min: number; max: number }, b: { min: number; max: number }, tolerance = 0.001): boolean {
  return a.max > b.min + tolerance && b.max > a.min + tolerance;
}

function fixtureIntervalsOverlap(intervals: Map<string, { min: number; max: number }>, a: Fixture, b: Fixture): boolean {
  const intervalA = intervals.get(a.id);
  const intervalB = intervals.get(b.id);
  return !intervalA || !intervalB || verticalIntervalsOverlap(intervalA, intervalB);
}

function obstacleVerticalInterval(kind: Obstacle['kind'], storeyHeight: number): { min: number; max: number } {
  const fullHeight = Math.max(0, storeyHeight);
  if (kind === 'door') return { min: 0, max: Math.min(fullHeight, 2.1) };
  if (kind === 'window') return { min: Math.min(fullHeight, 0.7), max: Math.min(fullHeight, 1.8) };
  if (kind === 'equipment') return { min: 0, max: Math.min(fullHeight, 1.1) };
  return { min: 0, max: fullHeight };
}

function wallFootprint(wall: Wall): Point[] {
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  return wallSegmentFootprint(wall, 0, length);
}

function implicitShellWallFootprints(
  project: StoreProject,
  shellRings: Point[][],
  zones: Zone[],
  levelId: string,
  vertical: { min: number; max: number },
  storeyHeight: number,
): Point[][] {
  const thickness = 0.16;
  if (project.footprint || (project.shellPolygon && project.shellPolygon.length >= 3)) {
    return shellRings.flatMap((shell) => shell.flatMap((point, index) => {
      const next = shell[(index + 1) % shell.length];
      return Math.hypot(next.x - point.x, next.y - point.y) > 0.001
        ? [lineSegmentFootprint(point, next, thickness)]
        : [];
    }));
  }

  const frontage = Math.max(0, project.frontage);
  const depth = Math.max(0, project.depth);
  const footprints = [
    lineSegmentFootprint({ x: 0, y: 0 }, { x: frontage, y: 0 }, thickness),
    lineSegmentFootprint({ x: frontage, y: 0 }, { x: frontage, y: depth }, thickness),
    lineSegmentFootprint({ x: 0, y: 0 }, { x: 0, y: depth }, thickness),
  ];
  const entrance = zones.find((zone) => (
    zone.levelId === levelId
    && zone.kind === 'entrance'
    && zone.y + zone.depth >= depth * 0.85
  ));
  if (!entrance) {
    footprints.push(lineSegmentFootprint({ x: 0, y: depth }, { x: frontage, y: depth }, thickness));
    return footprints;
  }
  const gapStart = Math.max(0, Math.min(frontage, entrance.x));
  const gapEnd = Math.max(0, Math.min(frontage, entrance.x + entrance.width));
  if (gapStart > 0.001) {
    footprints.push(lineSegmentFootprint({ x: 0, y: depth }, { x: gapStart, y: depth }, thickness));
  }
  if (frontage - gapEnd > 0.001) {
    footprints.push(lineSegmentFootprint({ x: gapEnd, y: depth }, { x: frontage, y: depth }, thickness));
  }
  const headerCenter = Math.min(2.28, Math.max(0, storeyHeight) - 0.1);
  const headerInterval = { min: headerCenter - 0.07, max: headerCenter + 0.07 };
  if (gapEnd - gapStart > 0.001 && verticalIntervalsOverlap(vertical, headerInterval)) {
    footprints.push([
      { x: gapStart, y: depth - 0.14 },
      { x: gapEnd, y: depth - 0.14 },
      { x: gapEnd, y: depth + 0.1 },
      { x: gapStart, y: depth + 0.1 },
    ]);
  }
  return footprints;
}

function wallSolidFootprintsAtHeight(
  wall: Wall,
  openings: Opening[],
  vertical: { min: number; max: number },
): Point[][] {
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  if (length <= 0.001) return [];
  const voids = openings
    .filter((opening) => opening.hostWallId === wall.id)
    .map((opening) => ({
      start: Math.max(0, Math.min(length, opening.offset - opening.width / 2)),
      end: Math.max(0, Math.min(length, opening.offset + opening.width / 2)),
      min: wall.baseOffset + opening.sillHeight,
      max: wall.baseOffset + opening.sillHeight + opening.height,
    }))
    .filter((opening) => (
      opening.end - opening.start > 0.001
      && opening.max - opening.min > 0.001
      && verticalIntervalsOverlap(opening, vertical, 0.005)
    ));
  const breakpoints = [...new Set([0, length, ...voids.flatMap((opening) => [opening.start, opening.end])])]
    .sort((a, b) => a - b);
  const cuts: Array<{ start: number; end: number }> = [];
  for (let index = 1; index < breakpoints.length; index += 1) {
    const start = breakpoints[index - 1];
    const end = breakpoints[index];
    if (end - start <= 0.001) continue;
    const midpoint = (start + end) / 2;
    const verticalVoids = voids
      .filter((opening) => midpoint >= opening.start - 0.001 && midpoint <= opening.end + 0.001)
      .map((opening) => ({ min: opening.min, max: opening.max }))
      .sort((a, b) => a.min - b.min);
    let coveredUntil = vertical.min;
    for (const opening of verticalVoids) {
      if (opening.max < coveredUntil - 0.005) continue;
      if (opening.min > coveredUntil + 0.005) break;
      coveredUntil = Math.max(coveredUntil, opening.max);
      if (coveredUntil >= vertical.max - 0.005) break;
    }
    if (coveredUntil >= vertical.max - 0.005) cuts.push({ start, end });
  }
  const merged: Array<{ start: number; end: number }> = [];
  cuts.forEach((cut) => {
    const last = merged[merged.length - 1];
    if (last && cut.start <= last.end + 0.001) last.end = Math.max(last.end, cut.end);
    else merged.push({ ...cut });
  });
  const solid: Array<{ start: number; end: number }> = [];
  let cursor = 0;
  merged.forEach((cut) => {
    if (cut.start - cursor > 0.001) solid.push({ start: cursor, end: cut.start });
    cursor = Math.max(cursor, cut.end);
  });
  if (length - cursor > 0.001) solid.push({ start: cursor, end: length });
  return solid.map((interval) => wallSegmentFootprint(wall, interval.start, interval.end));
}

function wallSegmentFootprint(wall: Wall, startDistance: number, endDistance: number): Point[] {
  return lineSegmentFootprint(wall.start, wall.end, wall.thickness, startDistance, endDistance);
}

function lineSegmentFootprint(
  segmentStart: Point,
  segmentEnd: Point,
  thickness: number,
  startDistance = 0,
  endDistance = Math.hypot(segmentEnd.x - segmentStart.x, segmentEnd.y - segmentStart.y),
): Point[] {
  const dx = segmentEnd.x - segmentStart.x;
  const dy = segmentEnd.y - segmentStart.y;
  const length = Math.max(0.000001, Math.hypot(dx, dy));
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const half = Math.max(0.0025, thickness / 2);
  const start = { x: segmentStart.x + ux * startDistance, y: segmentStart.y + uy * startDistance };
  const end = { x: segmentStart.x + ux * endDistance, y: segmentStart.y + uy * endDistance };
  return [
    { x: start.x + nx * half, y: start.y + ny * half },
    { x: end.x + nx * half, y: end.y + ny * half },
    { x: end.x - nx * half, y: end.y - ny * half },
    { x: start.x - nx * half, y: start.y - ny * half },
  ];
}

function wallFollowsShellBoundary(wall: Wall, shell: Point[], tolerance = 0.15): boolean {
  return [0, 0.25, 0.5, 0.75, 1].every((ratio) => pointToPolygonBoundaryDistance({
    x: wall.start.x + (wall.end.x - wall.start.x) * ratio,
    y: wall.start.y + (wall.end.y - wall.start.y) * ratio,
  }, shell) <= tolerance);
}

function clearanceRect(rect: RectLike, clearance: number): RectLike {
  return { x: rect.x - clearance, y: rect.y - clearance, width: rect.width + clearance * 2, depth: rect.depth + clearance * 2 };
}
