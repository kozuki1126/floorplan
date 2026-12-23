import type {
  FootprintRegionV4,
  FootprintRingV4,
  FootprintSetV4,
  LevelFootprintOverrideV4,
  Point,
  ProjectFootprintV4,
  StoreProject,
} from '../types';

const MILLIMETERS_PER_METER = 1_000;
const MAX_ABSOLUTE_COORDINATE_M = 10_000;
const MAX_REGIONS_PER_SET = 1_024;
const MAX_HOLES_PER_REGION = 1_024;
const MAX_POINTS_PER_RING = 10_000;
const MAX_TOTAL_POINTS = 100_000;

interface QuantizedPointV4 {
  xMm: number;
  yMm: number;
}

interface NormalizedRingInternal {
  source: Record<string, unknown>;
  points: QuantizedPointV4[];
  token: string;
}

interface NormalizedRegionInternal {
  source: Record<string, unknown>;
  sourceRegionId?: string;
  outer: NormalizedRingInternal;
  holes: NormalizedRingInternal[];
  token: string;
}

interface NormalizedSetInternal {
  source: Record<string, unknown>;
  regions: NormalizedRegionInternal[];
  token: string;
}

export type FootprintValidationCodeV4 =
  | 'invalid-schema-version'
  | 'invalid-coordinate-unit'
  | 'malformed-model'
  | 'empty-footprint'
  | 'complexity-limit'
  | 'invalid-level-id'
  | 'unknown-level-id'
  | 'duplicate-level-override'
  | 'invalid-source-region-id'
  | 'unknown-source-region-id'
  | 'legacy-update-unsupported'
  | 'invalid-id'
  | 'duplicate-id'
  | 'non-finite-coordinate'
  | 'coordinate-out-of-range'
  | 'too-few-vertices'
  | 'duplicate-vertex'
  | 'degenerate-ring'
  | 'self-intersection'
  | 'wrong-winding'
  | 'hole-outside-outer'
  | 'hole-intersects-outer'
  | 'holes-intersect'
  | 'regions-intersect'
  | 'regions-overlap';

export interface FootprintValidationIssueV4 {
  code: FootprintValidationCodeV4;
  path: string;
  message: string;
}

export interface FootprintNormalizationOptionsV4 {
  /** 指定時、階別overrideが存在してよいlevelIdをこの集合に限定する。 */
  knownLevelIds?: readonly string[];
}

export type FootprintNormalizationResultV4 =
  | { ok: true; model: ProjectFootprintV4 }
  | { ok: false; issues: FootprintValidationIssueV4[] };

export type ProjectFootprintMigrationResultV4 =
  | { ok: true; model: ProjectFootprintV4; source: 'v4' | 'legacy-shell' }
  | { ok: false; issues: FootprintValidationIssueV4[] };

export type ProjectFootprintUpgradeResultV4 =
  | { ok: true; project: StoreProject; source: 'v4' | 'legacy-shell' }
  | { ok: false; issues: FootprintValidationIssueV4[] };

export type LegacyCompatibleBaseRingUpdateResultV4 =
  | { ok: true; project: StoreProject; model: ProjectFootprintV4 }
  | {
    ok: false;
    reason: 'invalid-footprint' | 'complex-footprint' | 'invalid-ring';
    issues: FootprintValidationIssueV4[];
  };

export type FootprintGeometryKeyResultV4 =
  | { ok: true; key: string }
  | { ok: false; issues: FootprintValidationIssueV4[] };

interface BuildContext {
  issues: FootprintValidationIssueV4[];
  reportWinding: boolean;
  totalPoints: number;
  providedIds: WeakMap<object, string>;
  reservedIds: Set<string>;
  allocatedIds: Set<string>;
}

/**
 * unknown入力を正規化済みv4モデルへ変換する。有効かつ一意な既存IDは編集参照のため保持し、
 * 欠損IDだけをスコープと1mm形状から決定的に生成する。無効な一部だけを救済せず、1件でも問題があれば失敗する。
 */
export function normalizeFootprintModelV4(
  value: unknown,
  options: FootprintNormalizationOptionsV4 = {},
): FootprintNormalizationResultV4 {
  const built = buildFootprintModel(value, options, false, false);
  return built.issues.length > 0 || !built.model
    ? { ok: false, issues: sortIssues(built.issues) }
    : { ok: true, model: built.model };
}

/**
 * 保存済みv4モデルを検証する。正規化APIと異なり、outer=正、hole=負の巻き方向も契約として検査する。
 */
export function validateFootprintModelV4(
  value: unknown,
  options: FootprintNormalizationOptionsV4 = {},
): FootprintValidationIssueV4[] {
  const built = buildFootprintModel(value, options, true, true);
  return sortIssues(built.issues);
}

/**
 * 永続IDとは独立したcanonical geometry key。配列順・始点・巻き方向・ID差を無視し、形状変更時だけ変化する。
 */
export function projectFootprintGeometryKeyV4(
  value: unknown,
  options: FootprintNormalizationOptionsV4 = {},
): FootprintGeometryKeyResultV4 {
  const built = buildFootprintModel(value, options, false, false);
  return built.issues.length > 0 || !built.geometryKey
    ? { ok: false, issues: sortIssues(built.issues) }
    : { ok: true, key: built.geometryKey };
}

/** 旧shellPolygon（未指定時はfrontage/depth矩形）を、穴なし1棟のv4モデルへ明示移行する。 */
export function migrateLegacyProjectFootprintV4(
  project: Pick<StoreProject, 'frontage' | 'depth' | 'shellPolygon'>,
  options: FootprintNormalizationOptionsV4 = {},
): FootprintNormalizationResultV4 {
  if (!Number.isFinite(project.frontage) || !Number.isFinite(project.depth)
    || project.frontage <= 0 || project.depth <= 0
    || Math.abs(project.frontage) > MAX_ABSOLUTE_COORDINATE_M
    || Math.abs(project.depth) > MAX_ABSOLUTE_COORDINATE_M) {
    return { ok: false, issues: [{
      code: 'coordinate-out-of-range',
      path: 'project',
      message: 'frontage/depth must be finite positive dimensions within the v4 coordinate range.',
    }] };
  }
  if (project.shellPolygon !== undefined
    && (!Array.isArray(project.shellPolygon) || project.shellPolygon.length < 3)) {
    return { ok: false, issues: [{
      code: 'too-few-vertices',
      path: 'project.shellPolygon',
      message: 'A legacy shell polygon must contain at least three vertices.',
    }] };
  }
  const outsideLegacyBounds = project.shellPolygon?.findIndex((point) => (
    !Number.isFinite(point.x) || !Number.isFinite(point.y)
    || point.x < 0 || point.x > project.frontage || point.y < 0 || point.y > project.depth
  )) ?? -1;
  if (outsideLegacyBounds >= 0) {
    return { ok: false, issues: [{
      code: 'coordinate-out-of-range',
      path: `project.shellPolygon[${outsideLegacyBounds}]`,
      message: 'Legacy shell coordinates must remain within frontage/depth.',
    }] };
  }
  const points = project.shellPolygon ?? [
    { x: 0, y: 0 },
    { x: project.frontage, y: 0 },
    { x: project.frontage, y: project.depth },
    { x: 0, y: project.depth },
  ];
  return normalizeFootprintModelV4({
    schemaVersion: 4,
    coordinateUnit: 'm',
    base: { regions: [{ outer: { points }, holes: [] }] },
    levelOverrides: [],
  }, options);
}

/** v4があれば検証・正規化し、なければ旧外形を移行する。 */
export function normalizeProjectFootprintV4(
  project: Pick<StoreProject, 'frontage' | 'depth' | 'shellPolygon' | 'footprint'>,
  options: FootprintNormalizationOptionsV4 = {},
): ProjectFootprintMigrationResultV4 {
  if (project.footprint !== undefined) {
    const normalized = normalizeFootprintModelV4(project.footprint, options);
    return normalized.ok
      ? { ok: true, model: normalized.model, source: 'v4' }
      : normalized;
  }
  const migrated = migrateLegacyProjectFootprintV4(project, options);
  return migrated.ok
    ? { ok: true, model: migrated.model, source: 'legacy-shell' }
    : migrated;
}

/** プロジェクトへ正規化済みv4モデルを付与する非破壊アップグレード。旧shellPolygonは互換用に保持する。 */
export function upgradeProjectFootprintV4(
  project: StoreProject,
  options: FootprintNormalizationOptionsV4 = {},
): ProjectFootprintUpgradeResultV4 {
  const normalized = normalizeProjectFootprintV4(project, options);
  return normalized.ok
    ? { ok: true, project: { ...project, footprint: normalized.model }, source: normalized.source }
    : normalized;
}

/**
 * 旧single-ring UIがshellPolygonを編集するとき、v4 base outerも同じtransactionで更新する。
 * set/region/ringの永続IDは保持する。複数棟・hole・階別overrideは旧UIで無損失編集できないため失敗する。
 */
export function updateLegacyCompatibleBaseRingV4(
  project: StoreProject,
  points: readonly Point[],
): LegacyCompatibleBaseRingUpdateResultV4 {
  const current = normalizeProjectFootprintV4(project);
  if (!current.ok) return { ok: false, reason: 'invalid-footprint', issues: current.issues };
  const { model } = current;
  if (model.levelOverrides.length > 0 || model.base.regions.length !== 1
    || model.base.regions[0].holes.length > 0) {
    return {
      ok: false,
      reason: 'complex-footprint',
      issues: [{
        code: 'legacy-update-unsupported',
        path: 'project.footprint',
        message: 'Legacy shell editing is available only for one base region without holes or level overrides.',
      }],
    };
  }

  // Enforce the legacy field contract as well as the v4 topology contract.
  const legacyGeometry = migrateLegacyProjectFootprintV4({
    frontage: project.frontage,
    depth: project.depth,
    shellPolygon: points.map((point) => ({ ...point })),
  });
  if (!legacyGeometry.ok) return { ok: false, reason: 'invalid-ring', issues: legacyGeometry.issues };

  const candidate = structuredClone(model);
  candidate.base.regions[0].outer.points = points.map((point) => ({ ...point }));
  const normalized = normalizeFootprintModelV4(candidate);
  if (!normalized.ok) return { ok: false, reason: 'invalid-ring', issues: normalized.issues };
  const shellPolygon = legacyShellPolygonFromFootprintV4(normalized.model);
  if (!shellPolygon) {
    return {
      ok: false,
      reason: 'complex-footprint',
      issues: [{
        code: 'legacy-update-unsupported',
        path: 'project.footprint',
        message: 'The updated footprint cannot be represented by legacy shellPolygon.',
      }],
    };
  }
  return {
    ok: true,
    model: normalized.model,
    project: { ...project, shellPolygon, footprint: normalized.model },
  };
}

/** 階別overrideがあればそれを、なければbaseを返す。入力モデルは事前に正規化・検証済みであること。 */
export function resolveFootprintSetV4(model: ProjectFootprintV4, levelId: string): FootprintSetV4 {
  return model.levelOverrides.find((override) => override.levelId === levelId)?.footprint ?? model.base;
}

/**
 * 旧単一リング処理への安全な投影。対象階が「1 region・穴なし」の場合だけ外周を返す。
 * 複数棟や中庭を黙って欠落させないため、それ以外はnullで失敗する。
 */
export function legacyShellPolygonFromFootprintV4(model: ProjectFootprintV4, levelId?: string): Point[] | null {
  const footprint = levelId === undefined ? model.base : resolveFootprintSetV4(model, levelId);
  if (footprint.regions.length !== 1 || footprint.regions[0].holes.length !== 0) return null;
  return footprint.regions[0].outer.points.map((point) => ({ ...point }));
}

/** holesを控除した正味建築面積（m²）。 */
export function footprintSetAreaV4(footprint: FootprintSetV4): number {
  return footprint.regions.reduce((total, region) => (
    total + Math.abs(signedAreaMeters(region.outer.points))
      - region.holes.reduce((sum, hole) => sum + Math.abs(signedAreaMeters(hole.points)), 0)
  ), 0);
}

function buildFootprintModel(
  value: unknown,
  options: FootprintNormalizationOptionsV4,
  reportWinding: boolean,
  requireIds: boolean,
): { model?: ProjectFootprintV4; geometryKey?: string; issues: FootprintValidationIssueV4[] } {
  const inspectedIds = inspectProvidedIds(value, requireIds);
  const context: BuildContext = {
    issues: [...inspectedIds.issues],
    reportWinding,
    totalPoints: 0,
    providedIds: inspectedIds.byRecord,
    reservedIds: inspectedIds.reserved,
    allocatedIds: new Set(),
  };
  const record = asRecord(value);
  if (!record) {
    addIssue(context, 'malformed-model', 'footprint', 'Footprint v4 must be an object.');
    return { issues: context.issues };
  }
  if (record.schemaVersion !== 4) {
    addIssue(context, 'invalid-schema-version', 'footprint.schemaVersion', 'Footprint schemaVersion must be 4.');
  }
  if (record.coordinateUnit !== 'm') {
    addIssue(context, 'invalid-coordinate-unit', 'footprint.coordinateUnit', 'Footprint coordinateUnit must be metres (m).');
  }
  const base = normalizeSet(record.base, 'footprint.base', 'base', context);
  if (!Array.isArray(record.levelOverrides)) {
    addIssue(context, 'malformed-model', 'footprint.levelOverrides', 'levelOverrides must be an array.');
  }
  const knownLevelIds = options.knownLevelIds ? new Set(options.knownLevelIds) : undefined;
  const seenLevels = new Set<string>();
  const overrides: Array<{ source: Record<string, unknown>; levelId: string; footprint: NormalizedSetInternal }> = [];
  if (Array.isArray(record.levelOverrides)) {
    record.levelOverrides.forEach((rawOverride, index) => {
      const path = `footprint.levelOverrides[${index}]`;
      const override = asRecord(rawOverride);
      if (!override) {
        addIssue(context, 'malformed-model', path, 'A level override must be an object.');
        return;
      }
      if (typeof override.levelId !== 'string' || override.levelId.length === 0
        || override.levelId.trim() !== override.levelId) {
        addIssue(context, 'invalid-level-id', `${path}.levelId`, 'levelId must be a non-blank, already-trimmed string.');
        return;
      }
      if (seenLevels.has(override.levelId)) {
        addIssue(context, 'duplicate-level-override', `${path}.levelId`, `Duplicate override for level ${override.levelId}.`);
      }
      seenLevels.add(override.levelId);
      if (knownLevelIds && !knownLevelIds.has(override.levelId)) {
        addIssue(context, 'unknown-level-id', `${path}.levelId`, `Unknown level id: ${override.levelId}.`);
      }
      const footprint = normalizeSet(override.footprint, `${path}.footprint`, `level:${override.levelId}`, context);
      if (footprint) overrides.push({ source: override, levelId: override.levelId, footprint });
    });
  }
  if (context.totalPoints > MAX_TOTAL_POINTS) {
    addIssue(context, 'complexity-limit', 'footprint', `Footprint exceeds ${MAX_TOTAL_POINTS} total vertices.`);
  }
  if (context.issues.length > 0 || !base) return { issues: context.issues };

  const sortedOverrides = overrides.sort((a, b) => a.levelId.localeCompare(b.levelId));
  const materializedBase = materializeSet(base, 'base', context);
  const baseRegionIds = new Set(materializedBase.regions.map((region) => region.id));
  const levelOverrides = sortedOverrides
    .map(({ source, levelId, footprint }): LevelFootprintOverrideV4 => ({
      id: allocatePersistentId(source, 'fpo', `${levelId}|${footprint.token}`, context),
      levelId,
      footprint: materializeSet(footprint, `level:${levelId}`, context),
    }));
  levelOverrides.forEach((override, overrideIndex) => {
    override.footprint.regions.forEach((region, regionIndex) => {
      if (region.sourceRegionId && !baseRegionIds.has(region.sourceRegionId)) {
        addIssue(
          context,
          'unknown-source-region-id',
          `footprint.levelOverrides[${overrideIndex}].footprint.regions[${regionIndex}].sourceRegionId`,
          `Unknown base region id: ${region.sourceRegionId}.`,
        );
      }
    });
  });
  if (context.issues.length > 0) return { issues: context.issues };
  const geometryKey = `base:${base.token}@@${sortedOverrides.map(({ levelId, footprint }) => `${levelId}:${footprint.token}`).join('@@')}`;
  return {
    model: {
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: materializedBase,
      levelOverrides,
    },
    geometryKey,
    issues: context.issues,
  };
}

function normalizeSet(
  value: unknown,
  path: string,
  scope: string,
  context: BuildContext,
): NormalizedSetInternal | undefined {
  const record = asRecord(value);
  if (!record || !Array.isArray(record.regions)) {
    addIssue(context, 'malformed-model', path, 'A footprint set must contain a regions array.');
    return undefined;
  }
  if (record.regions.length === 0) {
    addIssue(context, 'empty-footprint', `${path}.regions`, 'A footprint set must contain at least one region.');
    return undefined;
  }
  if (record.regions.length > MAX_REGIONS_PER_SET) {
    addIssue(context, 'complexity-limit', `${path}.regions`, `A footprint set may contain at most ${MAX_REGIONS_PER_SET} regions.`);
    return undefined;
  }
  const regions: NormalizedRegionInternal[] = [];
  record.regions.forEach((rawRegion, regionIndex) => {
    const regionPath = `${path}.regions[${regionIndex}]`;
    const region = asRecord(rawRegion);
    if (!region || !Array.isArray(region.holes)) {
      addIssue(context, 'malformed-model', regionPath, 'A region must contain outer and holes.');
      return;
    }
    const sourceRegionId = region.sourceRegionId;
    if (sourceRegionId !== undefined && (typeof sourceRegionId !== 'string'
      || sourceRegionId.length === 0 || sourceRegionId.trim() !== sourceRegionId)) {
      addIssue(context, 'invalid-source-region-id', `${regionPath}.sourceRegionId`, 'sourceRegionId must be a non-blank, already-trimmed string.');
      return;
    }
    if (sourceRegionId !== undefined && scope === 'base') {
      addIssue(
        context,
        'invalid-source-region-id',
        `${regionPath}.sourceRegionId`,
        'sourceRegionId is permitted only on a level-override region.',
      );
      return;
    }
    if (region.holes.length > MAX_HOLES_PER_REGION) {
      addIssue(context, 'complexity-limit', `${regionPath}.holes`, `A region may contain at most ${MAX_HOLES_PER_REGION} holes.`);
      return;
    }
    const outer = normalizeRing(region.outer, `${regionPath}.outer`, 1, context);
    const holes = region.holes.flatMap((hole, holeIndex) => {
      const normalized = normalizeRing(hole, `${regionPath}.holes[${holeIndex}]`, -1, context);
      return normalized ? [normalized] : [];
    });
    if (!outer || holes.length !== region.holes.length) return;
    validateRegionTopology(outer, holes, regionPath, context);
    const sortedHoles = [...holes].sort((a, b) => a.token.localeCompare(b.token));
    regions.push({
      source: region,
      sourceRegionId: typeof sourceRegionId === 'string' ? sourceRegionId : undefined,
      outer,
      holes: sortedHoles,
      token: `${outer.token}/holes:${sortedHoles.map((hole) => hole.token).join(';')}`,
    });
  });
  if (regions.length !== record.regions.length) return undefined;
  validateSetTopology(regions, path, context);
  const sortedRegions = [...regions].sort((a, b) => a.token.localeCompare(b.token));
  const token = sortedRegions.map((region) => region.token).join('||');
  // scope is intentionally consumed here so malformed empty scope cannot accidentally share IDs.
  if (scope.length === 0) addIssue(context, 'malformed-model', path, 'Footprint scope cannot be empty.');
  return { source: record, regions: sortedRegions, token };
}

function normalizeRing(
  value: unknown,
  path: string,
  desiredWinding: 1 | -1,
  context: BuildContext,
): NormalizedRingInternal | undefined {
  const record = asRecord(value);
  if (!record || !Array.isArray(record.points)) {
    addIssue(context, 'malformed-model', path, 'A ring must contain a points array.');
    return undefined;
  }
  if (record.points.length > MAX_POINTS_PER_RING + 1) {
    addIssue(context, 'complexity-limit', `${path}.points`, `A ring may contain at most ${MAX_POINTS_PER_RING} vertices.`);
    return undefined;
  }
  const quantized: QuantizedPointV4[] = [];
  for (let index = 0; index < record.points.length; index += 1) {
    const point = asRecord(record.points[index]);
    const pointPath = `${path}.points[${index}]`;
    if (!point || typeof point.x !== 'number' || typeof point.y !== 'number'
      || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      addIssue(context, 'non-finite-coordinate', pointPath, 'Ring coordinates must be finite numbers.');
      return undefined;
    }
    if (Math.abs(point.x) > MAX_ABSOLUTE_COORDINATE_M || Math.abs(point.y) > MAX_ABSOLUTE_COORDINATE_M) {
      addIssue(context, 'coordinate-out-of-range', pointPath, `Ring coordinates must be within ±${MAX_ABSOLUTE_COORDINATE_M}m.`);
      return undefined;
    }
    quantized.push({
      xMm: Math.round(point.x * MILLIMETERS_PER_METER),
      yMm: Math.round(point.y * MILLIMETERS_PER_METER),
    });
  }
  if (quantized.length > 1 && samePoint(quantized[0], quantized[quantized.length - 1])) quantized.pop();
  context.totalPoints += quantized.length;
  if (quantized.length < 3) {
    addIssue(context, 'too-few-vertices', `${path}.points`, 'A ring must contain at least three distinct vertices.');
    return undefined;
  }
  const pointKeys = quantized.map(pointToken);
  if (new Set(pointKeys).size !== pointKeys.length) {
    addIssue(context, 'duplicate-vertex', `${path}.points`, 'A ring cannot repeat a vertex after millimetre quantization.');
    return undefined;
  }
  if (quantized.some((point, index) => samePoint(point, quantized[(index + 1) % quantized.length]))) {
    addIssue(context, 'duplicate-vertex', `${path}.points`, 'A ring cannot contain a zero-length edge.');
    return undefined;
  }
  if (quantized.slice(2).every((point) => orientation(quantized[0], quantized[1], point) === 0n)) {
    addIssue(context, 'degenerate-ring', `${path}.points`, 'A ring must enclose positive area.');
    return undefined;
  }
  const simplified = removeForwardCollinearVertices(quantized);
  if (!simplified) {
    addIssue(context, 'self-intersection', `${path}.points`, 'A ring cannot backtrack over an adjacent edge.');
    return undefined;
  }
  if (simplified.length < 3) {
    addIssue(context, 'degenerate-ring', `${path}.points`, 'A ring must enclose positive area.');
    return undefined;
  }
  if (ringSelfIntersects(simplified)) {
    addIssue(context, 'self-intersection', `${path}.points`, 'A ring cannot cross or touch itself.');
    return undefined;
  }
  const area = signedDoubleArea(simplified);
  if (area === 0n) {
    addIssue(context, 'degenerate-ring', `${path}.points`, 'A ring must enclose positive area.');
    return undefined;
  }
  const winding = area > 0n ? 1 : -1;
  if (context.reportWinding && winding !== desiredWinding) {
    addIssue(
      context,
      'wrong-winding',
      `${path}.points`,
      desiredWinding > 0 ? 'An outer ring must have positive winding.' : 'A hole ring must have negative winding.',
    );
  }
  const wound = winding === desiredWinding ? simplified : [...simplified].reverse();
  const canonical = rotateRingToCanonicalStart(wound);
  return { source: record, points: canonical, token: canonical.map(pointToken).join('|') };
}

function validateRegionTopology(
  outer: NormalizedRingInternal,
  holes: NormalizedRingInternal[],
  path: string,
  context: BuildContext,
): void {
  holes.forEach((hole, holeIndex) => {
    const holePath = `${path}.holes[${holeIndex}]`;
    if (ringsTouch(outer.points, hole.points)) {
      addIssue(context, 'hole-intersects-outer', holePath, 'A hole must not cross or touch its outer ring.');
    } else if (hole.points.some((point) => classifyPointInRing(point, outer.points) !== 'inside')) {
      addIssue(context, 'hole-outside-outer', holePath, 'Every hole must be strictly contained by its outer ring.');
    }
  });
  for (let first = 0; first < holes.length; first += 1) {
    for (let second = first + 1; second < holes.length; second += 1) {
      const intersect = ringsTouch(holes[first].points, holes[second].points)
        || classifyPointInRing(holes[first].points[0], holes[second].points) !== 'outside'
        || classifyPointInRing(holes[second].points[0], holes[first].points) !== 'outside';
      if (intersect) {
        addIssue(context, 'holes-intersect', `${path}.holes[${second}]`, 'Holes in one region must not overlap, nest, or touch.');
      }
    }
  }
}

function validateSetTopology(
  regions: NormalizedRegionInternal[],
  path: string,
  context: BuildContext,
): void {
  for (let first = 0; first < regions.length; first += 1) {
    for (let second = first + 1; second < regions.length; second += 1) {
      const firstRings = [regions[first].outer, ...regions[first].holes];
      const secondRings = [regions[second].outer, ...regions[second].holes];
      if (firstRings.some((a) => secondRings.some((b) => ringsTouch(a.points, b.points)))) {
        addIssue(context, 'regions-intersect', `${path}.regions[${second}]`, 'Distinct regions must not cross or touch.');
        continue;
      }
      const firstInsideSecond = regions[first].outer.points.some((point) => pointInRegionMaterial(point, regions[second]));
      const secondInsideFirst = regions[second].outer.points.some((point) => pointInRegionMaterial(point, regions[first]));
      if (firstInsideSecond || secondInsideFirst) {
        addIssue(context, 'regions-overlap', `${path}.regions[${second}]`, 'Distinct regions must not overlap in positive area.');
      }
    }
  }
}

function pointInRegionMaterial(point: QuantizedPointV4, region: NormalizedRegionInternal): boolean {
  if (classifyPointInRing(point, region.outer.points) !== 'inside') return false;
  return region.holes.every((hole) => classifyPointInRing(point, hole.points) === 'outside');
}

function materializeSet(set: NormalizedSetInternal, scope: string, context: BuildContext): FootprintSetV4 {
  const scopeToken = stableHash(scope);
  const regions = set.regions.map((region): FootprintRegionV4 => {
    const outer: FootprintRingV4 = {
      id: allocatePersistentId(region.outer.source, 'fpring_outer', `${scope}|${region.outer.token}`, context),
      points: region.outer.points.map(pointFromMillimeters),
    };
    const holes = region.holes.map((hole): FootprintRingV4 => ({
      id: allocatePersistentId(hole.source, 'fpring_hole', `${scope}|${hole.token}`, context),
      points: hole.points.map(pointFromMillimeters),
    }));
    return {
      id: allocatePersistentId(region.source, 'fpr', `${scope}|${region.token}`, context),
      ...(region.sourceRegionId ? { sourceRegionId: region.sourceRegionId } : {}),
      outer,
      holes,
    };
  });
  return {
    id: allocatePersistentId(set.source, 'fps', `${scopeToken}|${set.token}`, context),
    regions,
  };
}

function inspectProvidedIds(
  value: unknown,
  requireIds: boolean,
): {
  issues: FootprintValidationIssueV4[];
  byRecord: WeakMap<object, string>;
  reserved: Set<string>;
} {
  const issues: FootprintValidationIssueV4[] = [];
  const ids = new Map<string, string>();
  const byRecord = new WeakMap<object, string>();
  const register = (record: Record<string, unknown>, path: string) => {
    const hasId = Object.prototype.hasOwnProperty.call(record, 'id');
    const id = record.id;
    if (!hasId || id === undefined) {
      if (requireIds) issues.push({
        code: 'invalid-id', path, message: 'A persisted v4 geometry object must have an id.',
      });
      return;
    }
    if (typeof id !== 'string' || id.length === 0 || id.trim() !== id) {
      issues.push({ code: 'invalid-id', path, message: 'A v4 geometry id must be a non-blank, already-trimmed string.' });
      return;
    }
    byRecord.set(record, id);
    const firstPath = ids.get(id);
    if (firstPath) {
      issues.push({ code: 'duplicate-id', path, message: `Geometry id ${id} is already used at ${firstPath}.` });
    } else {
      ids.set(id, path);
    }
  };
  const root = asRecord(value);
  if (!root) return { issues, byRecord, reserved: new Set() };
  const visitSet = (rawSet: unknown, path: string) => {
    const set = asRecord(rawSet);
    if (!set) return;
    register(set, `${path}.id`);
    if (!Array.isArray(set.regions)) return;
    set.regions.forEach((rawRegion, index) => {
      const regionPath = `${path}.regions[${index}]`;
      const region = asRecord(rawRegion);
      if (!region) return;
      register(region, `${regionPath}.id`);
      const outer = asRecord(region.outer);
      if (outer) register(outer, `${regionPath}.outer.id`);
      if (Array.isArray(region.holes)) region.holes.forEach((rawHole, holeIndex) => {
        const hole = asRecord(rawHole);
        if (hole) register(hole, `${regionPath}.holes[${holeIndex}].id`);
      });
    });
  };
  visitSet(root.base, 'footprint.base');
  if (Array.isArray(root.levelOverrides)) root.levelOverrides.forEach((rawOverride, index) => {
    const override = asRecord(rawOverride);
    if (!override) return;
    register(override, `footprint.levelOverrides[${index}].id`);
    visitSet(override.footprint, `footprint.levelOverrides[${index}].footprint`);
  });
  return { issues, byRecord, reserved: new Set(ids.keys()) };
}

function allocatePersistentId(
  source: Record<string, unknown>,
  prefix: string,
  token: string,
  context: BuildContext,
): string {
  const provided = context.providedIds.get(source);
  if (provided) {
    context.allocatedIds.add(provided);
    return provided;
  }
  const base = deterministicId(prefix, token);
  let candidate = base;
  let suffix = 2;
  while (context.reservedIds.has(candidate) || context.allocatedIds.has(candidate)) {
    candidate = `${base}_${suffix}`;
    suffix += 1;
  }
  context.allocatedIds.add(candidate);
  return candidate;
}

function removeForwardCollinearVertices(points: QuantizedPointV4[]): QuantizedPointV4[] | undefined {
  const result = points.map((point) => ({ ...point }));
  let changed = true;
  while (changed && result.length >= 3) {
    changed = false;
    for (let index = 0; index < result.length; index += 1) {
      const previous = result[(index - 1 + result.length) % result.length];
      const current = result[index];
      const next = result[(index + 1) % result.length];
      if (orientation(previous, current, next) !== 0n) continue;
      const incomingX = current.xMm - previous.xMm;
      const incomingY = current.yMm - previous.yMm;
      const outgoingX = next.xMm - current.xMm;
      const outgoingY = next.yMm - current.yMm;
      if (incomingX * outgoingX + incomingY * outgoingY <= 0) return undefined;
      result.splice(index, 1);
      changed = true;
      break;
    }
  }
  return result;
}

function ringSelfIntersects(points: QuantizedPointV4[]): boolean {
  for (let first = 0; first < points.length; first += 1) {
    const firstEnd = (first + 1) % points.length;
    for (let second = first + 1; second < points.length; second += 1) {
      const secondEnd = (second + 1) % points.length;
      const adjacent = firstEnd === second || secondEnd === first;
      if (adjacent) continue;
      if (segmentsTouch(points[first], points[firstEnd], points[second], points[secondEnd])) return true;
    }
  }
  return false;
}

function ringsTouch(first: QuantizedPointV4[], second: QuantizedPointV4[]): boolean {
  return first.some((start, firstIndex) => second.some((otherStart, secondIndex) => (
    segmentsTouch(start, first[(firstIndex + 1) % first.length], otherStart, second[(secondIndex + 1) % second.length])
  )));
}

function segmentsTouch(
  a: QuantizedPointV4,
  b: QuantizedPointV4,
  c: QuantizedPointV4,
  d: QuantizedPointV4,
): boolean {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  if (o1 === 0n && pointOnSegment(c, a, b)) return true;
  if (o2 === 0n && pointOnSegment(d, a, b)) return true;
  if (o3 === 0n && pointOnSegment(a, c, d)) return true;
  if (o4 === 0n && pointOnSegment(b, c, d)) return true;
  return (o1 < 0n) !== (o2 < 0n) && (o3 < 0n) !== (o4 < 0n);
}

function classifyPointInRing(
  point: QuantizedPointV4,
  ring: QuantizedPointV4[],
): 'inside' | 'outside' | 'boundary' {
  let winding = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const start = ring[index];
    const end = ring[(index + 1) % ring.length];
    const side = orientation(start, end, point);
    if (side === 0n && pointOnSegment(point, start, end)) return 'boundary';
    if (start.yMm <= point.yMm) {
      if (end.yMm > point.yMm && side > 0n) winding += 1;
    } else if (end.yMm <= point.yMm && side < 0n) {
      winding -= 1;
    }
  }
  return winding === 0 ? 'outside' : 'inside';
}

function pointOnSegment(point: QuantizedPointV4, start: QuantizedPointV4, end: QuantizedPointV4): boolean {
  return point.xMm >= Math.min(start.xMm, end.xMm)
    && point.xMm <= Math.max(start.xMm, end.xMm)
    && point.yMm >= Math.min(start.yMm, end.yMm)
    && point.yMm <= Math.max(start.yMm, end.yMm);
}

function orientation(a: QuantizedPointV4, b: QuantizedPointV4, c: QuantizedPointV4): bigint {
  return BigInt(b.xMm - a.xMm) * BigInt(c.yMm - a.yMm)
    - BigInt(b.yMm - a.yMm) * BigInt(c.xMm - a.xMm);
}

function signedDoubleArea(points: QuantizedPointV4[]): bigint {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + BigInt(point.xMm) * BigInt(next.yMm) - BigInt(next.xMm) * BigInt(point.yMm);
  }, 0n);
}

function signedAreaMeters(points: Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function rotateRingToCanonicalStart(points: QuantizedPointV4[]): QuantizedPointV4[] {
  let bestIndex = 0;
  for (let candidate = 1; candidate < points.length; candidate += 1) {
    for (let offset = 0; offset < points.length; offset += 1) {
      const comparison = comparePoint(
        points[(candidate + offset) % points.length],
        points[(bestIndex + offset) % points.length],
      );
      if (comparison < 0) bestIndex = candidate;
      if (comparison !== 0) break;
    }
  }
  return points.map((_, index) => ({ ...points[(bestIndex + index) % points.length] }));
}

function comparePoint(first: QuantizedPointV4, second: QuantizedPointV4): number {
  return first.xMm - second.xMm || first.yMm - second.yMm;
}

function samePoint(first: QuantizedPointV4, second: QuantizedPointV4): boolean {
  return first.xMm === second.xMm && first.yMm === second.yMm;
}

function pointToken(point: QuantizedPointV4): string {
  return `${point.xMm},${point.yMm}`;
}

function pointFromMillimeters(point: QuantizedPointV4): Point {
  return { x: point.xMm / MILLIMETERS_PER_METER, y: point.yMm / MILLIMETERS_PER_METER };
}

function deterministicId(prefix: string, token: string): string {
  return `${prefix}_${stableHash(token)}`;
}

function stableHash(value: string): string {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ (code + index), 0x85ebca6b);
    second ^= second >>> 13;
  }
  return `${(first >>> 0).toString(36)}${(second >>> 0).toString(36)}`;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function addIssue(
  context: BuildContext,
  code: FootprintValidationCodeV4,
  path: string,
  message: string,
): void {
  context.issues.push({ code, path, message });
}

function sortIssues(issues: FootprintValidationIssueV4[]): FootprintValidationIssueV4[] {
  const unique = new Map<string, FootprintValidationIssueV4>();
  issues.forEach((issue) => unique.set(`${issue.path}|${issue.code}|${issue.message}`, issue));
  return [...unique.values()].sort((first, second) => (
    first.path.localeCompare(second.path)
    || first.code.localeCompare(second.code)
    || first.message.localeCompare(second.message)
  ));
}
