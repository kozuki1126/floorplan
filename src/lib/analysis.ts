import { FIXTURE_KINDS } from '../data/fixtures';
import type { Ceiling, Fixture, FixtureTypeDefinition, Level, MaterialDefinition, Obstacle, Opening, Point, StoreProject, ValidationIssue, VerticalConnection, Wall, Zone } from '../types';
import { fixturePolygon, pointInPolygon, pointInProjectFootprint, pointToPolygonBoundaryDistance, pointToPolygonDistance, polygonArea, projectFootprintBoundaryRings, shellPolygon, zoneCentroid, zonePolygon } from './geometry';
import { fixturePlacementMode } from './fixturePlacement';
import { summarizeManufacturerReferenceBudget,type ManufacturerReferenceBudget } from './manufacturerReferenceBudget';
import { hasMeaningfulVerticalRise } from './verticalConnections';
import { deriveExteriorOpeningPlans2D } from './storefrontPlan2D';
import { deriveVerticalConnectionDesign, findVerticalRequiredFootprintConflicts } from './verticalCirculationDesign';
import { analyzeVerticalFootprintSafety } from './verticalFootprintSafety';
import { deriveFacadeDesign } from './facadeDesign';
import { analyzeEntranceSightlines, type EntranceSightlineAnalysis } from './entranceSightline';

export const STORE_DESIGN_RULE_PACK = {
  id: 'jp-store-design-guidance-2026.1',
  label: '店舗基本設計チェック 2026.1',
  status: '設計支援用（法適合判定ではありません）',
  rules: {
    accessibleDoorWidth: 0.8,
    recommendedEntranceWidth: 1.2,
    wheelchairTurningDiameter: 1.5,
    routeGrid: 0.3,
    routeClearance: 0.35,
  },
} as const;

export interface DesignCostLine {
  category: 'fixture' | 'wall' | 'ceiling';
  label: string;
  quantity: number;
  unit: '台' | '㎡';
  unitPriceYen: number;
  subtotalYen: number;
}

export interface DesignAnalysis {
  reachableZoneIds: string[];
  unreachableZoneIds: string[];
  unevaluatedZoneIds: string[];
  routeCoverage: number;
  routeStatus: 'complete' | 'partial' | 'unevaluated';
  routeEvaluatedZoneCount: number;
  levelRoutes: LevelRouteAnalysis[];
  verticalRouteStatus: 'not-applicable' | 'complete' | 'partial' | 'unevaluated';
  accessibleVerticalRouteStatus: 'not-applicable' | 'complete' | 'partial' | 'unevaluated';
  egressLevelIds: string[];
  unreachableLevelIds: string[];
  inaccessibleLevelIds: string[];
  utilityCounts: Record<string, number>;
  costLines: DesignCostLine[];
  totalCostYen: number;
  /** Separate tax-exclusive official reference subtotal, never added to totalCostYen. */
  manufacturerReferenceBudget: ManufacturerReferenceBudget;
  entranceSightlines: EntranceSightlineAnalysis;
  issues: ValidationIssue[];
  rulePackId: string;
}

export interface AnalysisInput {
  project: StoreProject;
  zones: Zone[];
  fixtures: Fixture[];
  fixtureTypes?: FixtureTypeDefinition[];
  obstacles?: Obstacle[];
  walls?: Wall[];
  openings?: Opening[];
  ceilings?: Ceiling[];
  materials?: MaterialDefinition[];
  levels?: Level[];
  verticalConnections?: VerticalConnection[];
  /** Preserves whole-building resolver inputs while an active-level scope suppresses route graph evaluation. */
  verticalFootprintAuditSource?: {
    levels: Level[];
    verticalConnections: VerticalConnection[];
    levelId?: string;
  };
  /** Omitted inputs are treated as whole-building for backwards-compatible API callers. */
  scopeKind?: AnalysisScopeInfo['kind'];
}

export interface AnalysisScopeInfo {
  kind: 'active-level' | 'building';
  levelId?: string;
  label: string;
  levelCount: number;
}

export interface LevelRouteAnalysis {
  levelId: string;
  levelName: string;
  status: 'evaluated' | 'missing-entrance' | 'blocked-entrance';
  reachableZoneIds: string[];
  unreachableZoneIds: string[];
  unevaluatedZoneIds: string[];
  blockedEntranceZoneIds: string[];
  routeCoverage: number;
}

/**
 * 分析・検証・帳票で同じ階スコープを共有するための公開API。
 * levelIdを省略すると全館、指定するとその階に属する要素だけを返す。
 */
export function scopeAnalysisInput<T extends AnalysisInput>(input: T, levelId?: string): { input: T & { scopeKind: AnalysisScopeInfo['kind'] }; scope: AnalysisScopeInfo } {
  if (!levelId) {
    const levelCount = Math.max(1, input.levels?.length ?? new Set(input.zones.map((zone) => zone.levelId)).size);
    return {
      input: { ...input, scopeKind: 'building' },
      scope: { kind: 'building', label: `全館（${levelCount}階）`, levelCount },
    };
  }
  const level = input.levels?.find((item) => item.id === levelId);
  const walls = (input.walls ?? []).filter((wall) => wall.levelId === levelId);
  const wallIds = new Set(walls.map((wall) => wall.id));
  return {
    input: {
      ...input,
      scopeKind: 'active-level',
      verticalFootprintAuditSource: {
        levels: input.verticalFootprintAuditSource?.levels ?? input.levels ?? [],
        verticalConnections: input.verticalFootprintAuditSource?.verticalConnections ?? input.verticalConnections ?? [],
        levelId,
      },
      levels: level ? [level] : [],
      // 現在階の平面評価では、別階へまたがる辺を切り離す。全館評価だけが階間グラフを使用する。
      verticalConnections: [],
      zones: input.zones.filter((zone) => zone.levelId === levelId),
      fixtures: input.fixtures.filter((fixture) => fixture.levelId === levelId),
      obstacles: (input.obstacles ?? []).filter((obstacle) => obstacle.levelId === levelId),
      walls,
      openings: (input.openings ?? []).filter((opening) => wallIds.has(opening.hostWallId)),
      ceilings: (input.ceilings ?? []).filter((ceiling) => ceiling.levelId === levelId),
    } as T & { scopeKind: AnalysisScopeInfo['kind'] },
    scope: { kind: 'active-level', levelId, label: `現在階: ${level?.name ?? levelId}`, levelCount: 1 },
  };
}

/** 帳票側からも利用できる、スコープ情報付きの決定論的な分析エントリポイント。 */
export function analyzeDesignScope(input: AnalysisInput, levelId?: string): { scope: AnalysisScopeInfo; analysis: DesignAnalysis } {
  const scoped = scopeAnalysisInput(input, levelId);
  return { scope: scoped.scope, analysis: analyzeDesign(scoped.input) };
}

export function analyzeDesign(input: AnalysisInput): DesignAnalysis {
  const { project, zones, fixtures } = input;
  const obstacles = input.obstacles ?? [];
  const walls = input.walls ?? [];
  const openings = input.openings ?? [];
  const fixtureTypes = input.fixtureTypes ?? [];
  const materials = input.materials ?? [];
  const ceilings = input.ceilings ?? [];
  const issues: ValidationIssue[] = [];
  const buildingScope = input.scopeKind !== 'active-level';
  const verticalFootprintAuditSource = input.verticalFootprintAuditSource ?? {
    levels: input.levels ?? [],
    verticalConnections: input.verticalConnections ?? [],
  };
  const verticalFootprintDesigns = verticalFootprintAuditSource.verticalConnections.flatMap((connection) => {
    const result = deriveVerticalConnectionDesign(connection, verticalFootprintAuditSource.levels);
    return result.ok ? [result.design] : [];
  });
  const verticalFootprintConflicts = findVerticalRequiredFootprintConflicts(verticalFootprintDesigns)
    .filter((conflict) => !verticalFootprintAuditSource.levelId || conflict.levelId === verticalFootprintAuditSource.levelId);
  verticalFootprintConflicts.forEach((conflict) => {
    const [firstId, secondId] = conflict.sourceConnectionIds;
    const first = verticalFootprintAuditSource.verticalConnections.find((connection) => connection.id === firstId);
    const second = verticalFootprintAuditSource.verticalConnections.find((connection) => connection.id === secondId);
    const firstLabel = `${first?.kind === 'stair' ? '階段' : 'EV'}「${first?.name ?? firstId}」`;
    const secondLabel = `${second?.kind === 'stair' ? '階段' : 'EV'}「${second?.name ?? secondId}」`;
    issues.push({
      diagnosticId: conflict.id,
      severity: conflict.severity === 'warning' ? 'warn' : 'error',
      message: conflict.severity === 'error'
        ? `${firstLabel}と${secondLabel}の必要実寸外形が${conflict.overlapAreaMm2.toLocaleString('ja-JP')}mm²重複しています`
        : `${firstLabel}と${secondLabel}の必要実寸外形の相互離隔${conflict.clearanceMm}mmは推奨300mm未満です`,
      levelId: conflict.levelId,
      targetId: conflict.sourceSelection.id,
      category: 'geometry',
      ruleId: conflict.ruleId,
      sourceLabel: STORE_DESIGN_RULE_PACK.label,
      sourceSelection: conflict.sourceSelection,
    });
  });
  const verticalFootprintSafetyDiagnostics = analyzeVerticalFootprintSafety({
    project,
    designs: verticalFootprintDesigns,
    fixtures,
    obstacles,
    walls,
    openings,
    levelId: verticalFootprintAuditSource.levelId,
  });
  const entranceSightlines = analyzeEntranceSightlines({
    project,
    zones,
    walls,
    openings,
    obstacles,
    levels: verticalFootprintAuditSource.levels,
    verticalConnections: verticalFootprintAuditSource.verticalConnections,
    levelId: verticalFootprintAuditSource.levelId,
  });
  entranceSightlines.diagnostics.forEach((diagnostic) => {
    const axisLabel = diagnostic.intersectsPrimaryAxis
      ? '主視軸を遮っています'
      : `視野面を${(diagnostic.occludedAreaMm2 / 1_000_000).toFixed(2)}㎡遮っています`;
    const blockerLabel = diagnostic.blocker.type === 'vertical-connection'
      ? `EV「${diagnostic.blocker.name}」`
      : diagnostic.blocker.type === 'wall'
        ? `壁「${diagnostic.blocker.name}」`
        : diagnostic.blocker.type === 'obstacle'
          ? `障害物「${diagnostic.blocker.name}」`
          : `サービス面「${diagnostic.blocker.name}」`;
    const targetType = diagnostic.blocker.type === 'vertical-connection'
      ? undefined
      : diagnostic.blocker.type;
    issues.push({
      diagnosticId: diagnostic.id,
      severity: 'warn',
      message: `${blockerLabel}が入口から${(diagnostic.occlusionDistanceMm / 1_000).toFixed(2)}m、${Math.abs(diagnostic.occlusionAngleMilliDegrees / 1_000).toFixed(1)}°で${axisLabel}`,
      levelId: diagnostic.levelId,
      targetId: diagnostic.blocker.id,
      targetType,
      category: 'experience',
      ruleId: diagnostic.ruleId,
      sourceLabel: STORE_DESIGN_RULE_PACK.label,
      sourceSelection: diagnostic.sourceSelection,
    });
  });
  const blockedAccessibleConnectionIds = new Set<string>();
  verticalFootprintConflicts
    .filter((conflict) => conflict.severity === 'error')
    .forEach((conflict) => conflict.sourceConnectionIds.forEach((connectionId) => blockedAccessibleConnectionIds.add(connectionId)));
  verticalFootprintSafetyDiagnostics.forEach((diagnostic) => blockedAccessibleConnectionIds.add(diagnostic.sourceConnectionId));
  (input.verticalConnections ?? []).forEach((connection) => {
    if (connection.kind !== 'elevator' || !connection.accessible) return;
    const designResult = deriveVerticalConnectionDesign(connection, input.levels ?? []);
    const hasBlockingDesignIssue = !designResult.ok
      || designResult.issues.some((issue) => issue.severity === 'error')
      || !designResult.design.accessible;
    if (hasBlockingDesignIssue) blockedAccessibleConnectionIds.add(connection.id);
  });
  const route = analyzeRoutesByLevel(
    project,
    zones,
    fixtures,
    obstacles,
    walls,
    openings,
    input.levels ?? [],
    input.verticalConnections ?? [],
    blockedAccessibleConnectionIds,
  );
  const routeIssues = buildingScope ? route.routeIssues : [];
  verticalFootprintSafetyDiagnostics.forEach((diagnostic) => {
    const connection = verticalFootprintAuditSource.verticalConnections.find((item) => item.id === diagnostic.sourceConnectionId);
    const kindLabel = connection?.kind === 'stair' ? '階段' : 'EV';
    const roleLabel = diagnostic.sourceRole === 'shaft-envelope'
      ? 'シャフト外形'
      : diagnostic.sourceRole === 'floor-landing' ? '床踊場' : '乗降ロビー';
    const blocker = diagnostic.blocker?.type === 'fixture'
      ? fixtures.find((item) => item.id === diagnostic.blocker?.id)
      : diagnostic.blocker?.type === 'obstacle'
        ? obstacles.find((item) => item.id === diagnostic.blocker?.id)
        : diagnostic.blocker?.type === 'wall'
          ? walls.find((item) => item.id === diagnostic.blocker?.id)
          : undefined;
    const blockerLabel = diagnostic.blocker
      ? `${diagnostic.blocker.type === 'fixture' ? '什器' : diagnostic.blocker.type === 'obstacle' ? '障害物' : '壁'}「${blocker?.name ?? diagnostic.blocker.id}」`
      : '';
    issues.push({
      diagnosticId: diagnostic.id,
      severity: 'error',
      message: diagnostic.ruleId === 'geometry.vertical.resolved-footprint.outside'
        ? `${kindLabel}「${connection?.name ?? diagnostic.sourceConnectionId}」の${roleLabel}が対象階の床外形・中庭内に収まりません`
        : `${kindLabel}「${connection?.name ?? diagnostic.sourceConnectionId}」の${roleLabel}が${blockerLabel}と${diagnostic.overlapAreaMm2.toLocaleString('ja-JP')}mm²重複しています`,
      levelId: diagnostic.levelId,
      targetId: diagnostic.sourceConnectionId,
      category: 'geometry',
      ruleId: diagnostic.ruleId,
      sourceLabel: STORE_DESIGN_RULE_PACK.label,
      sourceSelection: diagnostic.sourceSelection,
    });
  });
  (input.levels ?? []).forEach((level) => {
    const levelWalls = walls.filter((wall) => wall.levelId === level.id);
    const levelWallIds = new Set(levelWalls.map((wall) => wall.id));
    const facade = deriveFacadeDesign({
      project,
      level,
      walls: levelWalls,
      openings: openings.filter((opening) => levelWallIds.has(opening.hostWallId)),
    });
    if (!facade.ok) {
      facade.issues.forEach((issue) => issues.push({
        severity: 'error',
        message: `ファサード立面を生成できません: ${issue.message}`,
        levelId: level.id,
        category: 'geometry',
        ruleId: `facade.${issue.code}`,
        sourceLabel: STORE_DESIGN_RULE_PACK.label,
      }));
      return;
    }
    facade.issues.forEach((issue) => issues.push({
      severity: issue.severity === 'error' ? 'error' : 'warn',
      message: `ファサード: ${issue.message}`,
      levelId: level.id,
      category: 'geometry',
      ruleId: `facade.${issue.code}`,
      sourceLabel: STORE_DESIGN_RULE_PACK.label,
    }));
    const glazing = facade.design.primaryFacadeElevation.glazing;
    if (glazing.uncommittedGlazingAreaMm2 > 0) {
      issues.push({
        severity: 'info',
        message: `${level.name}の目標ガラス比${Math.round(glazing.targetGlazingRatio * 100)}%のうち、${(glazing.uncommittedGlazingAreaMm2 / 1_000_000).toFixed(1)}㎡は意匠提案で、施工開口として未確定です`,
        levelId: level.id,
        category: 'recommendation',
        ruleId: 'facade.glazing.uncommitted',
        sourceLabel: STORE_DESIGN_RULE_PACK.label,
      });
    }
  });

  if (buildingScope) {
    route.unreachableZoneIds.forEach((id) => {
      const zone = zones.find((item) => item.id === id);
      if (zone) issues.push({ ...ruleIssue('warn', `入口から「${zone.name}」への連続した動線を確認できません`, 'egress.route.reachability', 'egress', zone.id, 'zone'), levelId: zone.levelId });
    });
    route.levelRoutes.forEach((levelRoute) => {
      levelRoute.blockedEntranceZoneIds.forEach((zoneId) => {
        const entrance = zones.find((zone) => zone.id === zoneId);
        if (entrance && levelRoute.status !== 'blocked-entrance') {
          issues.push({
            ...ruleIssue('warn', `出入口「${entrance.name}」内に通行可能な開始点がありません`, 'egress.route.entrance-blocked', 'egress', entrance.id, 'zone'),
            levelId: levelRoute.levelId,
          });
        }
      });
      if (levelRoute.status === 'missing-entrance' && levelRoute.unevaluatedZoneIds.length > 0) {
        issues.push({ ...ruleIssue('warn', `${levelRoute.levelName}に明示的な出入口がないため、${levelRoute.unevaluatedZoneIds.length}ゾーンの避難動線を評価していません`, 'egress.route.missing-entry', 'egress'), levelId: levelRoute.levelId });
      } else if (levelRoute.status === 'blocked-entrance') {
        issues.push({ ...ruleIssue('error', `${levelRoute.levelName}の出入口内に通行可能な開始点がありません`, 'egress.route.blocked-entry', 'egress'), levelId: levelRoute.levelId });
      }
    });
  } else {
    issues.push(ruleIssue(
      'info',
      '必須構成・需要容量・予算・全館避難は全館スコープで評価します',
      'scope.building-only',
      'recommendation',
    ));
  }

  openings.forEach((opening) => {
    const wall = walls.find((item) => item.id === opening.hostWallId);
    const wallLength = wall ? Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) : 0;
    if (!wall) issues.push(ruleIssue('error', `開口「${opening.name}」のホスト壁がありません`, 'geometry.opening.host', 'geometry', opening.id, 'opening'));
    else if (opening.offset - opening.width / 2 < 0 || opening.offset + opening.width / 2 > wallLength) {
      issues.push(ruleIssue('error', `開口「${opening.name}」が壁端からはみ出しています`, 'geometry.opening.range', 'geometry', opening.id, 'opening'));
    }
    if ((opening.kind === 'door' || opening.kind === 'passage') && opening.width < STORE_DESIGN_RULE_PACK.rules.accessibleDoorWidth) {
      issues.push(ruleIssue('warn', `「${opening.name}」の有効幅が${opening.width.toFixed(2)}mです（バリアフリー動線の計画値0.80mを下回ります）`, 'access.door.clear-width', 'accessibility', opening.id, 'opening'));
    }
  });

  zones.filter((zone) => ['entrance', 'restroom', 'fitting'].includes(zone.kind)).forEach((zone) => {
    if (Math.min(zone.width, zone.depth) < STORE_DESIGN_RULE_PACK.rules.wheelchairTurningDiameter) {
      issues.push(ruleIssue('warn', `「${zone.name}」に直径1.50mの車椅子転回スペースを確保できない可能性があります`, 'access.turning-circle', 'accessibility', zone.id, 'zone'));
    }
  });

  const utilityCounts: Record<string, number> = {};
  const utilityFixturesByLevel = new Map<string, Map<string, Fixture[]>>();
  fixtures.forEach((fixture) => {
    const type = fixtureTypes.find((item) => item.id === fixture.fixtureTypeId);
    const fixtureUtilityKinds = new Set([
      ...(type?.utilities.map((utility) => utility.kind) ?? []),
      ...inferredUtilities(fixture),
    ]);
    fixtureUtilityKinds.forEach((kind) => {
      utilityCounts[kind] = (utilityCounts[kind] ?? 0) + 1;
      const fixturesByLevel = utilityFixturesByLevel.get(kind) ?? new Map<string, Fixture[]>();
      const levelFixtures = fixturesByLevel.get(fixture.levelId) ?? [];
      levelFixtures.push(fixture);
      fixturesByLevel.set(fixture.levelId, levelFixtures);
      utilityFixturesByLevel.set(kind, fixturesByLevel);
    });
  });
  const levelOrder = new Map((input.levels ?? [])
    .slice()
    .sort((first, second) => first.elevation - second.elevation || first.id.localeCompare(second.id))
    .map((level, index) => [level.id, index]));
  [...utilityFixturesByLevel.entries()]
    .sort(([firstKind], [secondKind]) => firstKind.localeCompare(secondKind))
    .forEach(([kind, fixturesByLevel]) => {
      [...fixturesByLevel.entries()]
        .sort(([firstLevel], [secondLevel]) => (
          (levelOrder.get(firstLevel) ?? Number.MAX_SAFE_INTEGER) - (levelOrder.get(secondLevel) ?? Number.MAX_SAFE_INTEGER)
          || firstLevel.localeCompare(secondLevel)
        ))
        .forEach(([levelId, levelFixtures]) => {
          const orderedFixtures = levelFixtures.slice().sort((first, second) => first.id.localeCompare(second.id));
          const primaryFixture = orderedFixtures[0];
          if (!primaryFixture) return;
          const level = input.levels?.find((candidate) => candidate.id === levelId);
          const levelPrefix = level ? `${level.name}の` : '';
          const relatedIds = orderedFixtures.slice(1).map((fixture) => fixture.id);
          const targetSummary = orderedFixtures.length === 1
            ? `対象は「${primaryFixture.name}」です。`
            : `最初の対象は「${primaryFixture.name}」、ほか${orderedFixtures.length - 1}台です。`;
          issues.push({
            ...ruleIssue(
              'info',
              `${levelPrefix}${utilityLabel(kind)}を要する機器が${orderedFixtures.length}台あります。${targetSummary}設備プロットとの接続を確認してください`,
              `equipment.utility.${kind}`,
              'equipment',
              primaryFixture.id,
              'fixture',
            ),
            levelId,
            sourceSelection: {
              type: 'fixture',
              id: primaryFixture.id,
              relatedIds: relatedIds.length > 0 ? relatedIds : undefined,
            },
          });
        });
    });

  const costLines = buildCostLines(fixtures, fixtureTypes, walls, openings, ceilings, materials);
  const totalCostYen = costLines.reduce((sum, line) => sum + line.subtotalYen, 0);
  const manufacturerReferenceBudget=summarizeManufacturerReferenceBudget(fixtures,input.levels?.map(level=>level.id));
  const excludedExistingCount = fixtures.filter((fixture) => fixture.phase === 'existing').length + walls.filter((wall) => wall.phase === 'existing').length;
  const excludedDemolishCount = fixtures.filter((fixture) => fixture.phase === 'demolish').length + walls.filter((wall) => wall.phase === 'demolish').length;
  if (excludedExistingCount + excludedDemolishCount > 0) {
    issues.push(ruleIssue(
      'info',
      `新設取得・仕上概算のため、既存${excludedExistingCount}件と撤去${excludedDemolishCount}件は合計から除外しています（撤去費は別途積算）`,
      'cost.scope.phase-exclusions',
      'cost',
    ));
  }
  if (buildingScope && project.budgetYen > 0 && totalCostYen > project.budgetYen) {
    issues.push(ruleIssue('warn', `新設仕上・新設什器の概算が予算を${Math.round((totalCostYen - project.budgetYen) / 10000).toLocaleString('ja-JP')}万円超過しています`, 'cost.budget', 'cost'));
  }

  const wallLevelById = new Map(walls.map((wall) => [wall.id, wall.levelId]));
  const targetLevelByKey = new Map<string, string>([
    ...zones.map((item) => [`zone:${item.id}`, item.levelId] as const),
    ...fixtures.map((item) => [`fixture:${item.id}`, item.levelId] as const),
    ...obstacles.map((item) => [`obstacle:${item.id}`, item.levelId] as const),
    ...walls.map((item) => [`wall:${item.id}`, item.levelId] as const),
    ...ceilings.map((item) => [`ceiling:${item.id}`, item.levelId] as const),
    ...openings.flatMap((item) => {
      const levelId = wallLevelById.get(item.hostWallId);
      return levelId ? [[`opening:${item.id}`, levelId] as const] : [];
    }),
  ]);
  const scopedIssues = issues.map((issue) => {
    const key = issue.targetId && issue.targetType ? `${issue.targetType}:${issue.targetId}` : undefined;
    return issue.levelId || !key || !targetLevelByKey.has(key) ? issue : { ...issue, levelId: targetLevelByKey.get(key) };
  });

  const verticalFootprintBlocked = verticalFootprintConflicts.some((conflict) => conflict.severity === 'error')
    || verticalFootprintSafetyDiagnostics.length > 0;
  const verticalRouteStatus = buildingScope && verticalFootprintBlocked && route.verticalRouteStatus === 'complete'
    ? 'partial'
    : route.verticalRouteStatus;
  const routeStatus = buildingScope && verticalFootprintBlocked && route.routeStatus === 'complete'
    ? 'partial'
    : route.routeStatus;
  return {
    reachableZoneIds: route.reachableZoneIds,
    unreachableZoneIds: route.unreachableZoneIds,
    unevaluatedZoneIds: route.unevaluatedZoneIds,
    routeCoverage: route.routeCoverage,
    routeStatus,
    routeEvaluatedZoneCount: route.routeEvaluatedZoneCount,
    levelRoutes: route.levelRoutes,
    verticalRouteStatus,
    accessibleVerticalRouteStatus: route.accessibleVerticalRouteStatus,
    egressLevelIds: route.egressLevelIds,
    unreachableLevelIds: route.unreachableLevelIds,
    inaccessibleLevelIds: route.inaccessibleLevelIds,
    utilityCounts,
    costLines,
    totalCostYen,
    manufacturerReferenceBudget,
    entranceSightlines,
    issues: [...scopedIssues, ...routeIssues],
    rulePackId: STORE_DESIGN_RULE_PACK.id,
  };
}

function analyzeRoutesByLevel(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  levels: Level[],
  verticalConnections: VerticalConnection[],
  blockedAccessibleConnectionIds: ReadonlySet<string> = new Set(),
): BuildingRouteAnalysis {
  const entityLevelIds = [...zones, ...fixtures, ...obstacles, ...walls].map((item) => item.levelId);
  const levelIds = [...new Set([...levels.map((level) => level.id), ...entityLevelIds])];
  if (levelIds.length === 0) {
    const route = analyzeRoutes(project, zones, fixtures, obstacles, walls, openings);
    const levelRoute: LevelRouteAnalysis = { levelId: 'level_unspecified', levelName: '対象階', ...route };
    return singleLevelRouteResult([levelRoute], 'level_unspecified');
  }
  const localRoutes = levelIds.map((levelId) => {
    const levelWalls = walls.filter((wall) => wall.levelId === levelId);
    const levelWallIds = new Set(levelWalls.map((wall) => wall.id));
    const route = analyzeRoutes(
      project,
      zones.filter((zone) => zone.levelId === levelId),
      fixtures.filter((fixture) => fixture.levelId === levelId),
      obstacles.filter((obstacle) => obstacle.levelId === levelId),
      levelWalls,
      openings.filter((opening) => levelWallIds.has(opening.hostWallId)),
    );
    return {
      levelId,
      levelName: levels.find((level) => level.id === levelId)?.name ?? levelId,
      ...route,
    } satisfies LevelRouteAnalysis;
  });
  if (levelIds.length === 1) return singleLevelRouteResult(localRoutes, levelIds[0]);
  return analyzeBuildingRoutes(
    project,
    zones,
    fixtures,
    obstacles,
    walls,
    openings,
    levels,
    levelIds,
    verticalConnections,
    localRoutes,
    blockedAccessibleConnectionIds,
  );
}

interface BuildingRouteAnalysis {
  reachableZoneIds: string[];
  unreachableZoneIds: string[];
  unevaluatedZoneIds: string[];
  routeCoverage: number;
  routeStatus: DesignAnalysis['routeStatus'];
  routeEvaluatedZoneCount: number;
  levelRoutes: LevelRouteAnalysis[];
  verticalRouteStatus: DesignAnalysis['verticalRouteStatus'];
  accessibleVerticalRouteStatus: DesignAnalysis['accessibleVerticalRouteStatus'];
  egressLevelIds: string[];
  unreachableLevelIds: string[];
  inaccessibleLevelIds: string[];
  routeIssues: ValidationIssue[];
}

function singleLevelRouteResult(routes: LevelRouteAnalysis[], levelId: string): BuildingRouteAnalysis {
  const reachableZoneIds = routes.flatMap((route) => route.reachableZoneIds);
  const unreachableZoneIds = routes.flatMap((route) => route.unreachableZoneIds);
  const unevaluatedZoneIds = routes.flatMap((route) => route.unevaluatedZoneIds);
  const evaluatedCount = reachableZoneIds.length + unreachableZoneIds.length;
  const hasEntranceDefect = routes.some((route) => route.status === 'blocked-entrance' || route.unevaluatedZoneIds.length > 0 || route.blockedEntranceZoneIds.length > 0);
  return {
    reachableZoneIds,
    unreachableZoneIds,
    unevaluatedZoneIds,
    routeCoverage: evaluatedCount > 0 ? reachableZoneIds.length / evaluatedCount : 0,
    routeStatus: evaluatedCount === 0 ? 'unevaluated' as const : unreachableZoneIds.length === 0 && unevaluatedZoneIds.length === 0 && !hasEntranceDefect ? 'complete' as const : 'partial' as const,
    routeEvaluatedZoneCount: evaluatedCount,
    levelRoutes: routes,
    verticalRouteStatus: 'not-applicable',
    accessibleVerticalRouteStatus: 'not-applicable',
    egressLevelIds: [levelId],
    unreachableLevelIds: [],
    inaccessibleLevelIds: [],
    routeIssues: [],
  };
}

interface GridCell {
  x: number;
  y: number;
  point: Point;
  componentId: string;
}

interface LevelNavigation {
  levelId: string;
  cells: GridCell[];
  entranceComponent: (zone: Zone) => string | undefined;
  zoneComponents: (zone: Zone) => Set<string>;
  pointComponent: (point: Point) => string | undefined;
}

interface VerticalGraphEdge {
  lowerComponent: string;
  upperComponent: string;
  canTravelUp: boolean;
  canTravelDown: boolean;
  accessible: boolean;
}

function analyzeBuildingRoutes(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  levels: Level[],
  levelIds: string[],
  verticalConnections: VerticalConnection[],
  localRoutes: LevelRouteAnalysis[],
  blockedAccessibleConnectionIds: ReadonlySet<string>,
): BuildingRouteAnalysis {
  const levelById = new Map(levels.map((level) => [level.id, level]));
  const levelOrder = [...levelIds].sort((left, right) => {
    const leftIndex = levelIds.indexOf(left);
    const rightIndex = levelIds.indexOf(right);
    return (levelById.get(left)?.elevation ?? leftIndex * 1_000) - (levelById.get(right)?.elevation ?? rightIndex * 1_000);
  });
  const lowestElevation = levelById.get(levelOrder[0])?.elevation;
  const egressLevelIds = lowestElevation === undefined
    ? [levelOrder[0]]
    : levelOrder.filter((levelId) => Math.abs((levelById.get(levelId)?.elevation ?? Number.POSITIVE_INFINITY) - lowestElevation) < 0.001);
  const egressLevels = new Set(egressLevelIds);
  const levelIdSet = new Set(levelIds);
  const navigationByLevel = new Map(levelIds.map((levelId) => {
    const levelWalls = walls.filter((wall) => wall.levelId === levelId);
    const wallIds = new Set(levelWalls.map((wall) => wall.id));
    return [levelId, createLevelNavigation(
      project,
      levelId,
      fixtures.filter((fixture) => fixture.levelId === levelId),
      obstacles.filter((obstacle) => obstacle.levelId === levelId),
      levelWalls,
      openings.filter((opening) => wallIds.has(opening.hostWallId)),
    )] as const;
  }));

  const routeIssues: ValidationIssue[] = [];
  const rootComponents = new Set<string>();
  const blockedEgressEntranceIds = new Set<string>();
  zones.filter((zone) => zone.kind === 'entrance' && egressLevels.has(zone.levelId)).forEach((entrance) => {
    const levelWalls = walls.filter((wall) => wall.levelId === entrance.levelId);
    const levelWallIds = new Set(levelWalls.map((wall) => wall.id));
    const reachesExteriorOpening = deriveExteriorOpeningPlans2D({
      project,
      zones: zones.filter((zone) => zone.levelId === entrance.levelId),
      walls: levelWalls,
      openings: openings.filter((opening) => levelWallIds.has(opening.hostWallId)),
      levelId: entrance.levelId,
    }).some((plan) => plan.role === 'entrance' && plan.zoneId === entrance.id);
    const component = navigationByLevel.get(entrance.levelId)?.entranceComponent(entrance);
    if (component && reachesExteriorOpening) rootComponents.add(component);
    else blockedEgressEntranceIds.add(entrance.id);
  });

  const graphEdges: VerticalGraphEdge[] = [];
  verticalConnections.forEach((connection) => {
    const malformed = verticalConnectionDefect(connection, levelIdSet, levels, project);
    if (malformed) {
      routeIssues.push(verticalIssue(
        'error',
        `階間接続「${connection?.name || connection?.id || '名称未設定'}」を評価できません（${malformed.reason}）`,
        malformed.ruleId,
        connection?.id,
        levelIdSet.has(connection?.fromLevelId) ? connection.fromLevelId : undefined,
      ));
      return;
    }
    const constructionDesign = deriveVerticalConnectionDesign(connection, levels);
    constructionDesign.issues.forEach((issue) => {
      routeIssues.push(verticalIssue(
        issue.severity === 'warning' ? 'warn' : issue.severity,
        `${connection.kind === 'stair' ? '階段' : 'EV'}「${connection.name}」: ${verticalConstructionIssueMessage(issue.code, issue.message)}`,
        issue.code,
        connection.id,
        issue.levelId ?? connection.fromLevelId,
        issue.code.includes('accessib') ? 'accessibility' : 'egress',
      ));
    });
    if (connection.kind === 'stair' && connection.accessible) {
      routeIssues.push(verticalIssue(
        'warn',
        `階段「${connection.name}」は車椅子対応の階間経路として扱えません。EVを指定してください`,
        'access.vertical.stair-not-accessible',
        connection.id,
        connection.fromLevelId,
        'accessibility',
      ));
    }
    if (!constructionDesign.ok) return;
    const design = constructionDesign.design;
    const servedStops = design.servedLevels.map((servedLevel) => ({
      servedLevel,
      component: navigationByLevel.get(servedLevel.levelId)?.pointComponent({
        x: servedLevel.point.xMm / 1_000,
        y: servedLevel.point.yMm / 1_000,
      }),
    }));
    servedStops.forEach(({ servedLevel, component }) => {
      if (component) return;
      const endpoint = servedLevel.role === 'from' ? '始点' : servedLevel.role === 'to' ? '終点' : '中間停止';
      routeIssues.push(verticalIssue(
        'error',
        `階間接続「${connection.name}」の${levelById.get(servedLevel.levelId)?.name ?? servedLevel.name} ${endpoint}乗降点が通行可能領域に接続されていません`,
        servedLevel.role === 'intermediate' ? 'egress.vertical.stop-blocked' : 'egress.vertical.endpoint-blocked',
        connection.id,
        servedLevel.levelId,
      ));
    });
    const accessible = connection.kind === 'elevator'
      && connection.accessible
      && design.accessible
      && !blockedAccessibleConnectionIds.has(connection.id);
    for (let index = 0; index < servedStops.length - 1; index += 1) {
      const lower = servedStops[index];
      const upper = servedStops[index + 1];
      if (!lower.component || !upper.component) continue;
      graphEdges.push({
        lowerComponent: lower.component,
        upperComponent: upper.component,
        canTravelUp: design.travel.canTravelUp,
        canTravelDown: design.travel.canTravelDown,
        accessible,
      });
    }
  });

  const canReachExit = traverseTowardExit(rootComponents, graphEdges);
  const canReachAccessibleExit = traverseTowardExit(rootComponents, graphEdges.filter((edge) => edge.accessible));
  const undirectedReach = traverseUndirected(rootComponents, graphEdges);
  const levelReached = (reachable: Set<string>, levelId: string) => navigationByLevel.get(levelId)?.cells.some((cell) => reachable.has(cell.componentId)) ?? false;
  const unreachableLevelIds = levelIds.filter((levelId) => !levelReached(canReachExit, levelId));
  const inaccessibleLevelIds = levelIds.filter((levelId) => !levelReached(canReachAccessibleExit, levelId));
  const directionBlockedLevelIds = unreachableLevelIds.filter((levelId) => levelReached(undirectedReach, levelId));
  const targetZones = zones.filter((zone) => zone.kind !== 'entrance');
  const reachableZoneIds = rootComponents.size === 0 ? [] : targetZones.filter((zone) => {
    const components = navigationByLevel.get(zone.levelId)?.zoneComponents(zone) ?? new Set<string>();
    return [...components].some((component) => canReachExit.has(component));
  }).map((zone) => zone.id);
  const accessibleZoneIds = rootComponents.size === 0 ? [] : targetZones.filter((zone) => {
    const components = navigationByLevel.get(zone.levelId)?.zoneComponents(zone) ?? new Set<string>();
    return [...components].some((component) => canReachAccessibleExit.has(component));
  }).map((zone) => zone.id);
  const unevaluatedZoneIds = rootComponents.size === 0 ? targetZones.map((zone) => zone.id) : [];
  const unreachableZoneIds = rootComponents.size === 0 ? [] : targetZones.filter((zone) => !reachableZoneIds.includes(zone.id)).map((zone) => zone.id);
  // Connectivity status describes whether a directed route exists. Construction-quality
  // errors remain blocking validation issues, but do not rewrite a connected graph as disconnected.
  const invalidVerticalModel = routeIssues.some((issue) => (
    issue.severity === 'error' && issue.ruleId?.startsWith('egress.vertical.')
  ));

  if (verticalConnections.length === 0) {
    routeIssues.push(verticalIssue('error', '多階建てですが階段・EVなどの階間接続が登録されていません', 'egress.vertical.missing'));
  }
  directionBlockedLevelIds.forEach((levelId) => {
    routeIssues.push(verticalIssue(
      'error',
      `${levelById.get(levelId)?.name ?? levelId}から外部避難階へ向かう方向が階間接続の一方通行設定で遮断されています`,
      'egress.vertical.one-way',
      undefined,
      levelId,
    ));
  });
  unreachableLevelIds.filter((levelId) => !egressLevels.has(levelId)).forEach((levelId) => {
    routeIssues.push(verticalIssue(
      'error',
      `${levelById.get(levelId)?.name ?? levelId}が外部避難階へ接続されていません`,
      'egress.vertical.disconnected-level',
      undefined,
      levelId,
    ));
  });
  inaccessibleLevelIds.filter((levelId) => !egressLevels.has(levelId)).forEach((levelId) => {
    routeIssues.push(verticalIssue(
      'warn',
      `${levelById.get(levelId)?.name ?? levelId}から外部避難階へのバリアフリー階間経路がありません`,
      'access.vertical.unavailable',
      undefined,
      levelId,
      'accessibility',
    ));
  });

  const reachableSet = new Set(reachableZoneIds);
  const inaccessibleZoneSet = new Set(targetZones.map((zone) => zone.id).filter((id) => !accessibleZoneIds.includes(id)));
  const levelRoutes = localRoutes.map((local): LevelRouteAnalysis => {
    const levelTargets = targetZones.filter((zone) => zone.levelId === local.levelId).map((zone) => zone.id);
    const rootLevel = egressLevels.has(local.levelId);
    const hasRootEntrance = zones.some((zone) => zone.levelId === local.levelId && zone.kind === 'entrance');
    const blockedRoots = rootLevel ? [...blockedEgressEntranceIds].filter((id) => zones.some((zone) => zone.id === id && zone.levelId === local.levelId)) : [];
    const status: LevelRouteAnalysis['status'] = rootComponents.size === 0 && rootLevel
      ? hasRootEntrance ? 'blocked-entrance' : 'missing-entrance'
      : 'evaluated';
    return {
      ...local,
      status,
      reachableZoneIds: levelTargets.filter((id) => reachableSet.has(id)),
      unreachableZoneIds: rootComponents.size === 0 ? [] : levelTargets.filter((id) => !reachableSet.has(id)),
      unevaluatedZoneIds: rootComponents.size === 0 ? levelTargets : [],
      blockedEntranceZoneIds: blockedRoots,
      routeCoverage: rootComponents.size === 0 ? 0 : levelTargets.length > 0 ? levelTargets.filter((id) => reachableSet.has(id)).length / levelTargets.length : levelReached(canReachExit, local.levelId) ? 1 : 0,
    };
  });
  const evaluatedCount = rootComponents.size === 0 ? 0 : targetZones.length;
  const verticalRouteStatus: DesignAnalysis['verticalRouteStatus'] = rootComponents.size === 0
    ? 'unevaluated'
    : unreachableLevelIds.length === 0 && !invalidVerticalModel && verticalConnections.length > 0 ? 'complete' : 'partial';
  const accessibleVerticalRouteStatus: DesignAnalysis['accessibleVerticalRouteStatus'] = rootComponents.size === 0
    ? 'unevaluated'
    : inaccessibleLevelIds.length === 0 && inaccessibleZoneSet.size === 0 ? 'complete' : 'partial';
  const routeStatus: DesignAnalysis['routeStatus'] = rootComponents.size === 0
    ? 'unevaluated'
    : unreachableZoneIds.length === 0 && verticalRouteStatus === 'complete' ? 'complete' : 'partial';

  return {
    reachableZoneIds,
    unreachableZoneIds,
    unevaluatedZoneIds,
    routeCoverage: evaluatedCount > 0 ? reachableZoneIds.length / evaluatedCount : verticalRouteStatus === 'complete' ? 1 : 0,
    routeStatus,
    routeEvaluatedZoneCount: evaluatedCount,
    levelRoutes,
    verticalRouteStatus,
    accessibleVerticalRouteStatus,
    egressLevelIds,
    unreachableLevelIds,
    inaccessibleLevelIds,
    routeIssues,
  };
}

function verticalConstructionIssueMessage(code: string, fallback: string): string {
  if (code.endsWith('.envelope.insufficient')) return '配置外形が必要な実寸形状を収容できません。自動算定を適用してください';
  if (code.includes('riser-count.recalculated')) return '保存段数が実際のFL差と一致しないため再算定されました';
  if (code.includes('headroom.insufficient')) return '必要な頭上クリアランスを確保できません';
  if (code.includes('level.height.mismatch')) return '階高入力と隣接FL差が一致しないため、段数・昇降行程はFL差を正本として算定しています';
  if (code.includes('stop.endpoint-missing')) return '始点階と終点階は必ず停止／接続階に含めてください';
  if (code.includes('stop.duplicate')) return '停止／接続階が重複しています';
  if (code.includes('stop.invalid')) return '停止／接続階が接続範囲外または不正です';
  if (code.includes('stop.intermediate-required')) return '階段は通過する全階に安全な床踊場接続が必要です';
  if (code.includes('tread.too-shallow')) return '踏面が計画基準より小さすぎます';
  if (code.includes('landing.too-shallow')) return '踊場奥行が階段幅または計画基準を下回ります';
  if (code.includes('shaft.car-clearance')) return 'シャフト内にかごと構造・設備余裕が収まりません';
  if (code.includes('shaft.door-clearance')) return '出入口がかご・シャフト幅に収まりません';
  if (code.includes('shaft.misaligned')) return '上下階のシャフト中心が整列していません';
  if (code.includes('door.headroom')) return 'EV出入口高さと上枠を収める垂直余裕がありません';
  if (code.includes('door.height')) return 'EV出入口の有効高さが計画基準を下回ります';
  if (code.includes('car.height')) return 'EVかご内法高さまたは出入口との高さ関係が不適合です';
  if (code.includes('pit.insufficient')) return 'EVピット深さが計画基準を下回ります';
  if (code.includes('overrun.insufficient')) return 'EVオーバーラン高さが計画基準を下回ります';
  if (code.includes('sill.depth')) return 'EV敷居の見込みが計画基準を下回ります';
  if (code.includes('sill.gap')) return 'EV乗場・かご敷居間の隙間が計画基準を超えます';
  if (code.includes('specification.missing')) return '施工仕様が未登録のため既定値で仮評価しています';
  if (code.includes('accessibility')) return 'バリアフリー計画寸法または指定を満たしていません';
  return fallback;
}

function createLevelNavigation(
  project: StoreProject,
  levelId: string,
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
): LevelNavigation {
  const step = STORE_DESIGN_RULE_PACK.rules.routeGrid;
  const cols = Math.max(1, Math.ceil(project.frontage / step));
  const rows = Math.max(1, Math.ceil(project.depth / step));
  const footprintBoundaryRings = projectFootprintBoundaryRings(project, levelId);
  const clearance = STORE_DESIGN_RULE_PACK.rules.routeClearance;
  const blockedFixturePolygons = fixtures
    .filter((fixture) => fixturePlacementMode(fixture) === 'floor' && fixture.phase !== 'demolish')
    .map(fixturePolygon);
  const blockedRects = obstacles
    .filter((obstacle) => !['door', 'window'].includes(obstacle.kind))
    .map((rect) => ({ x: rect.x - clearance, y: rect.y - clearance, width: rect.width + clearance * 2, depth: rect.depth + clearance * 2 }));
  const blocked = (point: Point) => (
    !pointInProjectFootprint(point, project, levelId, 0.005)
    || footprintBoundaryRings.some((ring) => pointToPolygonBoundaryDistance(point, ring) <= clearance)
    || blockedRects.some((rect) => point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.depth)
    || blockedFixturePolygons.some((polygon) => pointToPolygonDistance(point, polygon) <= clearance)
    || walls.some((wall) => wallBlocksRoute(point, wall, openings, clearance, step / 2))
  );
  const center = (x: number, y: number): Point => ({ x: (x + 0.5) * step, y: (y + 0.5) * step });
  const key = (x: number, y: number) => `${x},${y}`;
  const passable = new Set<string>();
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!blocked(center(x, y))) passable.add(key(x, y));
    }
  }
  const componentByCell = new Map<string, string>();
  let componentIndex = 0;
  passable.forEach((cellKey) => {
    if (componentByCell.has(cellKey)) return;
    const componentId = `${levelId}:route-component:${componentIndex}`;
    componentIndex += 1;
    const queue = [cellKey];
    componentByCell.set(cellKey, componentId);
    while (queue.length > 0) {
      const current = queue.shift()!;
      const [x, y] = current.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nextKey = key(x + dx, y + dy);
        if (!passable.has(nextKey) || componentByCell.has(nextKey)) continue;
        componentByCell.set(nextKey, componentId);
        queue.push(nextKey);
      }
    }
  });
  const cells: GridCell[] = [...componentByCell].map(([cellKey, componentId]) => {
    const [x, y] = cellKey.split(',').map(Number);
    return { x, y, point: center(x, y), componentId };
  });
  const nearestCell = (point: Point): GridCell | undefined => {
    if (![point.x, point.y].every(Number.isFinite) || blocked(point)) return undefined;
    const gridX = Math.max(0, Math.min(cols - 1, Math.floor(point.x / step)));
    const gridY = Math.max(0, Math.min(rows - 1, Math.floor(point.y / step)));
    const candidates = cells.filter((candidate) => Math.abs(candidate.x - gridX) <= 1 && Math.abs(candidate.y - gridY) <= 1);
    return candidates.sort((left, right) => Math.hypot(left.point.x - point.x, left.point.y - point.y) - Math.hypot(right.point.x - point.x, right.point.y - point.y))[0];
  };
  const zoneCells = (zone: Zone) => {
    const polygon = zonePolygon(zone);
    return cells.filter((candidate) => pointInPolygon(candidate.point, polygon, 0.005));
  };
  return {
    levelId,
    cells,
    entranceComponent: (zone) => {
      const centroid = zoneCentroid(zone);
      return zoneCells(zone).sort((left, right) => Math.hypot(left.point.x - centroid.x, left.point.y - centroid.y) - Math.hypot(right.point.x - centroid.x, right.point.y - centroid.y))[0]?.componentId;
    },
    zoneComponents: (zone) => new Set(zoneCells(zone).map((cell) => cell.componentId)),
    pointComponent: (point) => nearestCell(point)?.componentId,
  };
}

function verticalConnectionDefect(
  connection: VerticalConnection,
  levelIds: Set<string>,
  levels: Level[],
  project: StoreProject,
): { reason: string; ruleId: string } | null {
  if (!connection || typeof connection !== 'object') return { reason: 'データ形式が不正です', ruleId: 'egress.vertical.malformed' };
  if (typeof connection.id !== 'string' || connection.id.trim().length === 0) return { reason: 'IDがありません', ruleId: 'egress.vertical.malformed' };
  if (connection.kind !== 'stair' && connection.kind !== 'elevator') return { reason: '種別が不正です', ruleId: 'egress.vertical.malformed' };
  if (!levelIds.has(connection.fromLevelId) || !levelIds.has(connection.toLevelId)) return { reason: '参照先の階がありません', ruleId: 'egress.vertical.orphan-level' };
  if (connection.fromLevelId === connection.toLevelId) return { reason: '同じ階同士を接続しています', ruleId: 'egress.vertical.same-level' };
  if (!hasMeaningfulVerticalRise(levels, connection.fromLevelId, connection.toLevelId)) return { reason: '接続階のFL差が小さすぎます', ruleId: 'egress.vertical.zero-rise' };
  const validPoint = (point: Point | undefined, levelId: string) => point && Number.isFinite(point.x) && Number.isFinite(point.y)
    && pointInProjectFootprint(point, project, levelId, 0.005);
  if (!validPoint(connection.from, connection.fromLevelId) || !validPoint(connection.to, connection.toLevelId)) return { reason: '乗降点が階別外形外・中庭内または数値不正です', ruleId: 'egress.vertical.endpoint-invalid' };
  if (!['both', 'from-to', 'to-from'].includes(connection.direction)) return { reason: '通行方向が不正です', ruleId: 'egress.vertical.malformed' };
  if (typeof connection.accessible !== 'boolean') return { reason: 'バリアフリー属性が不正です', ruleId: 'egress.vertical.malformed' };
  return null;
}

function traverseTowardExit(rootComponents: Set<string>, edges: VerticalGraphEdge[]): Set<string> {
  const predecessors = new Map<string, Set<string>>();
  const addTravelEdge = (from: string, to: string) => {
    const sources = predecessors.get(to) ?? new Set<string>();
    sources.add(from);
    predecessors.set(to, sources);
  };
  edges.forEach(({ lowerComponent, upperComponent, canTravelUp, canTravelDown }) => {
    if (canTravelUp) addTravelEdge(lowerComponent, upperComponent);
    if (canTravelDown) addTravelEdge(upperComponent, lowerComponent);
  });
  const reachable = new Set(rootComponents);
  const queue = [...rootComponents];
  while (queue.length > 0) {
    const current = queue.shift()!;
    (predecessors.get(current) ?? []).forEach((predecessor) => {
      if (reachable.has(predecessor)) return;
      reachable.add(predecessor);
      queue.push(predecessor);
    });
  }
  return reachable;
}

function traverseUndirected(rootComponents: Set<string>, edges: VerticalGraphEdge[]): Set<string> {
  const adjacency = new Map<string, Set<string>>();
  const add = (from: string, to: string) => {
    const targets = adjacency.get(from) ?? new Set<string>();
    targets.add(to);
    adjacency.set(from, targets);
  };
  edges.forEach(({ lowerComponent, upperComponent }) => {
    add(lowerComponent, upperComponent);
    add(upperComponent, lowerComponent);
  });
  const reachable = new Set(rootComponents);
  const queue = [...rootComponents];
  while (queue.length > 0) {
    const current = queue.shift()!;
    (adjacency.get(current) ?? []).forEach((next) => {
      if (reachable.has(next)) return;
      reachable.add(next);
      queue.push(next);
    });
  }
  return reachable;
}

function verticalIssue(
  severity: ValidationIssue['severity'],
  message: string,
  ruleId: string,
  targetId?: string,
  levelId?: string,
  category: NonNullable<ValidationIssue['category']> = 'egress',
): ValidationIssue {
  return { severity, message, ruleId, category, targetId, levelId, sourceLabel: STORE_DESIGN_RULE_PACK.label };
}

function analyzeRoutes(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
): Omit<LevelRouteAnalysis, 'levelId' | 'levelName'> {
  const step = STORE_DESIGN_RULE_PACK.rules.routeGrid;
  const cols = Math.max(1, Math.ceil(project.frontage / step));
  const rows = Math.max(1, Math.ceil(project.depth / step));
  const shell = shellPolygon(project);
  const clearance = STORE_DESIGN_RULE_PACK.rules.routeClearance;
  const blockedFixturePolygons = fixtures
    .filter((fixture) => fixturePlacementMode(fixture) === 'floor' && fixture.phase !== 'demolish')
    .map(fixturePolygon);
  const blockedRects = obstacles
    .filter((obstacle) => !['door', 'window'].includes(obstacle.kind))
    .map((rect) => ({ x: rect.x - clearance, y: rect.y - clearance, width: rect.width + clearance * 2, depth: rect.depth + clearance * 2 }));
  const blocked = (point: Point) => (
    !pointInPolygon(point, shell, 0.005)
    || pointToPolygonBoundaryDistance(point, shell) <= clearance
    || blockedRects.some((rect) => point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.depth)
    || blockedFixturePolygons.some((polygon) => pointToPolygonDistance(point, polygon) <= clearance)
    || walls.some((wall) => wallBlocksRoute(point, wall, openings, clearance, step / 2))
  );
  const entrances = zones.filter((zone) => zone.kind === 'entrance');
  const cell = (point: Point) => ({ x: Math.max(0, Math.min(cols - 1, Math.floor(point.x / step))), y: Math.max(0, Math.min(rows - 1, Math.floor(point.y / step))) });
  const center = (x: number, y: number) => ({ x: (x + 0.5) * step, y: (y + 0.5) * step });
  const evaluated = zones.filter((zone) => zone.kind !== 'entrance');
  if (entrances.length === 0) {
    return {
      status: 'missing-entrance',
      reachableZoneIds: [],
      unreachableZoneIds: [],
      unevaluatedZoneIds: evaluated.map((zone) => zone.id),
      blockedEntranceZoneIds: [],
      routeCoverage: 0,
    };
  }
  const seedCells: Array<{ x: number; y: number }> = [];
  const blockedEntranceZoneIds: string[] = [];
  entrances.forEach((entrance) => {
    const entrancePolygon = zonePolygon(entrance);
    const centroid = zoneCentroid(entrance);
    const candidates: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const point = center(x, y);
        if (pointInPolygon(point, entrancePolygon, 0.005) && !blocked(point)) candidates.push({ x, y });
      }
    }
    // 非常に小さい入口でも、重心セルが通行可能なら評価開始点として扱う。
    if (candidates.length === 0) {
      const centroidCell = cell(centroid);
      const centroidGridPoint = center(centroidCell.x, centroidCell.y);
      if (pointInPolygon(centroidGridPoint, entrancePolygon, step / 2 + 0.005) && !blocked(centroidGridPoint)) {
        candidates.push(centroidCell);
      }
    }
    // 入口zoneが壁等をまたいでも両側を同時seedして障害物を飛び越えないよう、入口ごとに1セルだけ選ぶ。
    const seed = candidates.sort((a, b) => {
      const pa = center(a.x, a.y);
      const pb = center(b.x, b.y);
      return Math.hypot(pa.x - centroid.x, pa.y - centroid.y) - Math.hypot(pb.x - centroid.x, pb.y - centroid.y);
    })[0];
    if (seed) seedCells.push(seed);
    else blockedEntranceZoneIds.push(entrance.id);
  });
  if (seedCells.length === 0) {
    return {
      status: 'blocked-entrance',
      reachableZoneIds: [],
      unreachableZoneIds: evaluated.map((zone) => zone.id),
      unevaluatedZoneIds: [],
      blockedEntranceZoneIds,
      routeCoverage: evaluated.length > 0 ? 0 : 1,
    };
  }
  const uniqueSeeds = [...new Map(seedCells.map((seed) => [`${seed.x},${seed.y}`, seed])).values()];
  const queue = [...uniqueSeeds];
  const visited = new Set<string>(uniqueSeeds.map((start) => `${start.x},${start.y}`));
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = current.x + dx;
      const y = current.y + dy;
      const key = `${x},${y}`;
      if (x < 0 || y < 0 || x >= cols || y >= rows || visited.has(key) || blocked(center(x, y))) continue;
      visited.add(key);
      queue.push({ x, y });
    }
  }
  const reachableZoneIds = evaluated.filter((zone) => {
    const target = cell(zoneCentroid(zone));
    const targetPolygon = zonePolygon(zone);
    if (visited.has(`${target.x},${target.y}`) && pointInPolygon(center(target.x, target.y), targetPolygon, 0.005)) return true;
    return [...visited].some((key) => {
      const [x, y] = key.split(',').map(Number);
      const point = center(x, y);
      return pointInPolygon(point, targetPolygon, 0.005);
    });
  }).map((zone) => zone.id);
  const unreachableZoneIds = evaluated.filter((zone) => !reachableZoneIds.includes(zone.id)).map((zone) => zone.id);
  return {
    status: 'evaluated',
    reachableZoneIds,
    unreachableZoneIds,
    unevaluatedZoneIds: [],
    blockedEntranceZoneIds,
    routeCoverage: evaluated.length > 0 ? reachableZoneIds.length / evaluated.length : 1,
  };
}

function wallBlocksRoute(point: Point, wall: Wall, openings: Opening[], clearance: number, gridTolerance: number): boolean {
  if (wall.phase === 'demolish') return false;
  if (wall.baseOffset >= 1.8 || wall.baseOffset + wall.height <= 0.05) return false;
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared <= 0.000001) return false;
  const length = Math.sqrt(lengthSquared);
  const t = Math.max(0, Math.min(1, ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / lengthSquared));
  const distance = Math.hypot(point.x - (wall.start.x + dx * t), point.y - (wall.start.y + dy * t));
  if (distance > wall.thickness / 2 + clearance) return false;
  const offset = t * length;
  const isInPassableOpening = openings.some((opening) => {
    if (opening.hostWallId !== wall.id || opening.kind === 'window' || opening.sillHeight > 0.08 || opening.sillHeight + opening.height < 1.75) return false;
    if (opening.kind === 'door' && opening.operation === 'fixed') return false;
    if (opening.width <= clearance * 2) return false;
    const clearHalfWidth = opening.width / 2 - clearance + gridTolerance;
    return Math.abs(offset - opening.offset) <= clearHalfWidth;
  });
  return !isInPassableOpening;
}

function buildCostLines(fixtures: Fixture[], fixtureTypes: FixtureTypeDefinition[], walls: Wall[], openings: Opening[], ceilings: Ceiling[], materials: MaterialDefinition[]): DesignCostLine[] {
  const lines: DesignCostLine[] = fixtures.filter((fixture) => (fixture.phase ?? 'new') === 'new').map((fixture) => {
    const type = fixtureTypes.find((item) => item.id === fixture.fixtureTypeId);
    const price = fixture.unitCostYen ?? type?.unitCostYen ?? FIXTURE_KINDS[fixture.kind].unitPriceYen;
    return { category: 'fixture', label: fixture.name, quantity: 1, unit: '台', unitPriceYen: price, subtotalYen: price };
  });
  walls.filter((wall) => wall.phase === 'new').forEach((wall) => {
    const material = materials.find((item) => item.id === wall.materialId);
    const grossFaceArea = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) * wall.height;
    const cutoutArea = hostedOpeningUnionArea(wall, openings);
    const area = Math.max(0, grossFaceArea - cutoutArea) * 2;
    const price = material?.unitCostYen ?? 0;
    lines.push({ category: 'wall', label: `${wall.name} / ${material?.name ?? '仕上未設定'}`, quantity: area, unit: '㎡', unitPriceYen: price, subtotalYen: area * price });
  });
  ceilings.forEach((ceiling) => {
    const material = materials.find((item) => item.id === ceiling.materialId);
    const area = ceiling.polygon && ceiling.polygon.length >= 3 ? polygonArea(ceiling.polygon) : ceiling.width * ceiling.depth;
    const price = material?.unitCostYen ?? 0;
    lines.push({ category: 'ceiling', label: `${ceiling.name} / ${material?.name ?? '仕上未設定'}`, quantity: area, unit: '㎡', unitPriceYen: price, subtotalYen: area * price });
  });
  return lines;
}

/** 同一壁上で重複する開口も二重控除しない、片面の開口union面積。 */
function hostedOpeningUnionArea(wall: Wall, openings: Opening[]): number {
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  const rectangles = openings
    .filter((opening) => opening.hostWallId === wall.id)
    .map((opening) => ({
      x1: Math.max(0, opening.offset - opening.width / 2),
      x2: Math.min(length, opening.offset + opening.width / 2),
      y1: Math.max(0, opening.sillHeight),
      y2: Math.min(wall.height, opening.sillHeight + opening.height),
    }))
    .filter((rect) => rect.x2 > rect.x1 && rect.y2 > rect.y1);
  const xs = [...new Set(rectangles.flatMap((rect) => [rect.x1, rect.x2]))].sort((a, b) => a - b);
  let area = 0;
  for (let index = 0; index < xs.length - 1; index += 1) {
    const x1 = xs[index];
    const x2 = xs[index + 1];
    const midpoint = (x1 + x2) / 2;
    const intervals = rectangles
      .filter((rect) => rect.x1 < midpoint && rect.x2 > midpoint)
      .map((rect) => [rect.y1, rect.y2] as const)
      .sort((a, b) => a[0] - b[0]);
    let covered = 0;
    let start = Number.NaN;
    let end = Number.NaN;
    intervals.forEach(([nextStart, nextEnd]) => {
      if (!Number.isFinite(start)) {
        start = nextStart;
        end = nextEnd;
      } else if (nextStart <= end) {
        end = Math.max(end, nextEnd);
      } else {
        covered += end - start;
        start = nextStart;
        end = nextEnd;
      }
    });
    if (Number.isFinite(start)) covered += end - start;
    area += (x2 - x1) * covered;
  }
  return area;
}

function inferredUtilities(fixture: Fixture): string[] {
  if (fixture.kind === 'sink') return ['water', 'drain'];
  if (fixture.kind === 'stove') return ['power', 'gas', 'exhaust'];
  if (['fridge', 'freezer', 'register', 'aircon'].includes(fixture.kind)) return ['power'];
  return [];
}

function utilityLabel(kind: string): string {
  return ({ power: '電源', water: '給水', drain: '排水', gas: 'ガス', exhaust: '排気', refrigerant: '冷媒', data: '通信' } as Record<string, string>)[kind] ?? kind;
}

function ruleIssue(severity: ValidationIssue['severity'], message: string, ruleId: string, category: NonNullable<ValidationIssue['category']>, targetId?: string, targetType?: NonNullable<ValidationIssue['targetType']>): ValidationIssue {
  return { severity, message, ruleId, category, targetId, targetType, sourceLabel: STORE_DESIGN_RULE_PACK.label };
}
