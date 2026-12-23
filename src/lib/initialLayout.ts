import { FIXTURE_KINDS } from '../data/fixtures';
import { createDefaultProject, STORE_TEMPLATES, ZONE_KINDS } from '../data/templates';
import { generateZoneArchitecture } from '../data/zoneArchitecture';
import type {
  Fixture,
  FloorplanDocument,
  Level,
  Obstacle,
  Opening,
  StoreProject,
  VerticalConnection,
  Wall,
  Zone,
} from '../types';
import { shellPolygon } from './geometry';
import { analyzeDesign, type AnalysisInput } from './analysis';
import { validateDesignScope } from './validate';
import {
  deriveVerticalConnectionDesign,
  type VerticalConnectionDesign,
  type VerticalConnectionAutoProposal,
} from './verticalCirculationDesign';
import {
  findVerticalConnectionPlacement,
  verticalConnectionPlacementFootprintsFromDesign,
} from './verticalConnectionPlacement';
import {
  DEFAULT_ELEVATOR_SPECIFICATION,
  DEFAULT_STAIR_SPECIFICATION,
} from './verticalConnections';

export const ROUND12_GOLDEN_LAYOUT_POLICY = Object.freeze({
  id: 'round12-multilevel-restaurant-v1',
  minimumBuildingScore: 95,
  requiredLevelCount: 2,
  requiredZoneKinds: ['entrance', 'dining', 'kitchen', 'storage'] as const,
  requiredVerticalKinds: ['stair', 'elevator'] as const,
  /** A saved document is never silently replaced. Repair is an explicit proposal. */
  savedDocumentPolicy: 'preserve-and-propose' as const,
});

export interface InitialLayoutSource {
  project: StoreProject;
  levels: Level[];
  verticalConnections: VerticalConnection[];
  zones: Zone[];
  walls: Wall[];
  openings: Opening[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
}

export interface GoldenBuildingAudit {
  passed: boolean;
  score: number;
  errorRuleIds: string[];
  warningRuleIds: string[];
  routeStatus: ReturnType<typeof analyzeDesign>['routeStatus'];
  verticalRouteStatus: ReturnType<typeof analyzeDesign>['verticalRouteStatus'];
  accessibleVerticalRouteStatus: ReturnType<typeof analyzeDesign>['accessibleVerticalRouteStatus'];
  entranceSightlineDiagnosticCount: number;
  entranceSightlinePositiveEvidenceCount: number;
  unreachableCriticalZoneIds: string[];
  checks: Readonly<Record<string, boolean>>;
}

export interface InitialLayoutRepairEligibility {
  eligible: boolean;
  reason: 'legacy-generated-incomplete' | 'already-golden' | 'user-authored-or-unknown';
}

const GROUND_LEVEL_ID = 'level_ground';
const UPPER_LEVEL_ID = 'level_upper';

/**
 * A deterministic, construction-aware whole-building reference plan. The source deliberately
 * exercises the same stair/EV resolver and placement kernel as the editor instead of embedding
 * hand-tuned render-only geometry.
 */
export function createRound12GoldenInitialLayoutSource(): InitialLayoutSource {
  const project: StoreProject = {
    ...createDefaultProject('restaurant'),
    id: 'project_round12_golden_restaurant',
    name: 'AAA 複層レストラン基準プラン',
    frontage: 12,
    depth: 16,
    ceilingHeight: 3.2,
    expectedCustomers: 180,
    staffCount: 10,
    budgetYen: 80_000_000,
    aisleWidth: 1.5,
    notes: `Golden fixture: ${ROUND12_GOLDEN_LAYOUT_POLICY.id}`,
    facade: {
      ...createDefaultProject('restaurant').facade!,
      style: 'contemporary',
      materialPreset: 'porcelain',
      glassType: 'neutral',
      signText: 'ATELIER TABLE',
      signIllumination: 'backlit',
      signLetterHeight: 0.46,
      preferredBayWidth: 1.5,
      maximumBayWidth: 1.8,
      targetGlazingRatio: 0.64,
      awningProjection: 1.1,
      signBandHeight: 0.78,
      plinthHeight: 0.32,
    },
  };
  const levels: Level[] = [
    { id: GROUND_LEVEL_ID, name: '1階', elevation: 0, height: 4, locked: false },
    { id: UPPER_LEVEL_ID, name: '2階', elevation: 4, height: 4, locked: false },
  ];
  const zones = goldenZones();
  const architecture = generateZoneArchitecture(project, zones);
  const openings = normalizeGoldenRoomOpenings(architecture.walls, architecture.openings);
  const fixtures = goldenFixtures();
  const obstacles: Obstacle[] = [];
  const verticalConnections = resolveGoldenVerticalConnections({
    project,
    levels,
    zones,
    fixtures,
    obstacles,
    walls: architecture.walls,
    openings,
  });
  return {
    project,
    levels,
    verticalConnections,
    zones,
    walls: architecture.walls,
    openings,
    fixtures,
    obstacles,
  };
}

/** Uses the production validation boundary and adds explicit experience/route invariants. */
export function auditRound12GoldenBuilding(input: AnalysisInput): GoldenBuildingAudit {
  const validation = validateDesignScope(input).result;
  const analysis = analyzeDesign({ ...input, scopeKind: 'building' });
  const errors = validation.issues.filter((issue) => issue.severity === 'error');
  const warnings = validation.issues.filter((issue) => issue.severity === 'warn');
  const criticalZones = input.zones.filter((zone) => zone.kind === 'kitchen' || zone.kind === 'storage');
  const reachable = new Set(analysis.reachableZoneIds);
  const unreachableCriticalZoneIds = criticalZones
    .filter((zone) => !reachable.has(zone.id))
    .map((zone) => zone.id)
    .sort();
  const checks = {
    score: validation.score >= ROUND12_GOLDEN_LAYOUT_POLICY.minimumBuildingScore,
    noErrors: errors.length === 0,
    noWarnings: warnings.length === 0,
    wholeBuildingRoute: analysis.routeStatus === 'complete' && analysis.routeCoverage === 1,
    verticalEgress: analysis.verticalRouteStatus === 'complete' && analysis.unreachableLevelIds.length === 0,
    accessibleVerticalRoute: analysis.accessibleVerticalRouteStatus === 'complete'
      && analysis.inaccessibleLevelIds.length === 0,
    entranceSightline: analysis.entranceSightlines.views.length > 0
      && analysis.entranceSightlines.diagnostics.length === 0
      && analysis.entranceSightlines.positiveEvidence.length > 0,
    criticalRoomsReachable: criticalZones.length >= 2 && unreachableCriticalZoneIds.length === 0,
    requiredLevels: (input.levels?.length ?? 0) >= ROUND12_GOLDEN_LAYOUT_POLICY.requiredLevelCount,
    stairAndElevator: ROUND12_GOLDEN_LAYOUT_POLICY.requiredVerticalKinds.every((kind) => (
      input.verticalConnections?.some((connection) => connection.kind === kind)
    )),
  } as const;
  return {
    passed: Object.values(checks).every(Boolean),
    score: validation.score,
    errorRuleIds: stableRuleIds(errors),
    warningRuleIds: stableRuleIds(warnings),
    routeStatus: analysis.routeStatus,
    verticalRouteStatus: analysis.verticalRouteStatus,
    accessibleVerticalRouteStatus: analysis.accessibleVerticalRouteStatus,
    entranceSightlineDiagnosticCount: analysis.entranceSightlines.diagnostics.length,
    entranceSightlinePositiveEvidenceCount: analysis.entranceSightlines.positiveEvidence.length,
    unreachableCriticalZoneIds,
    checks,
  };
}

/**
 * Identifies only the old untouched generator output. This is intentionally an eligibility check,
 * not a migration: callers may offer the golden replacement but must preserve the saved document.
 */
export function inspectInitialLayoutRepairEligibility(
  document: Readonly<FloorplanDocument>,
): InitialLayoutRepairEligibility {
  if (document.project.notes.includes(ROUND12_GOLDEN_LAYOUT_POLICY.id)) {
    return { eligible: false, reason: 'already-golden' };
  }
  const template = STORE_TEMPLATES.restaurant;
  const expectedZoneSignatures = template.zones.map((zone) => legacyTemplateZoneSignature({
    kind: zone.kind,
    x: roundLegacyTemplateMetric(zone.x * template.defaults.frontage),
    y: roundLegacyTemplateMetric(zone.y * template.defaults.depth),
    width: roundLegacyTemplateMetric(zone.w * template.defaults.frontage),
    depth: roundLegacyTemplateMetric(zone.d * template.defaults.depth),
    required: zone.required ?? false,
    notes: zone.notes ?? '',
    name: zone.name ?? ZONE_KINDS[zone.kind].label,
  })).sort();
  const actualZoneSignatures = document.zones.map(legacyTemplateZoneSignature).sort();
  const generatedArchitecture = generateZoneArchitecture(document.project, document.zones);
  const defaultProject = createDefaultProject('restaurant');
  const untouchedLegacyShape = document.project.storeType === 'restaurant'
    && document.project.name === '新規飲食店プラン'
    && document.levels.length === 1
    && document.verticalConnections.length === 0
    && document.fixtures.length === 0
    && document.obstacles.length === 0
    && document.assets.length === 0
    && document.underlays.length === 0
    && document.ceilings.length === 0
    && document.fixtureTypes.length === 0
    && actualZoneSignatures.length === expectedZoneSignatures.length
    && actualZoneSignatures.every((signature, index) => signature === expectedZoneSignatures[index])
    && document.zones.every((zone) => zone.levelId === document.levels[0]?.id)
    && document.project.frontage === template.defaults.frontage
    && document.project.depth === template.defaults.depth
    && document.project.ceilingHeight === template.defaults.ceilingHeight
    && document.project.expectedCustomers === template.defaults.expectedCustomers
    && document.project.staffCount === template.defaults.staffCount
    && document.project.budgetYen === template.defaults.budgetYen
    && document.project.aisleWidth === template.defaults.aisleWidth
    && document.project.floorElevation === 0
    && document.project.floorFinish === 'concrete'
    && document.project.notes === ''
    && JSON.stringify(document.project.facade) === JSON.stringify(defaultProject.facade)
    && architectureSignature(document.walls, document.openings)
      === architectureSignature(generatedArchitecture.walls, generatedArchitecture.openings);
  return untouchedLegacyShape
    ? { eligible: true, reason: 'legacy-generated-incomplete' }
    : { eligible: false, reason: 'user-authored-or-unknown' };
}

function legacyTemplateZoneSignature(zone: Pick<Zone, 'kind' | 'name' | 'x' | 'y' | 'width' | 'depth' | 'required' | 'notes'>): string {
  return [zone.kind, zone.name, zone.x, zone.y, zone.width, zone.depth, Number(zone.required), zone.notes].join('|');
}

function roundLegacyTemplateMetric(value: number): number {
  return Math.round(value * 20) / 20;
}

function architectureSignature(walls: readonly Wall[], openings: readonly Opening[]): string {
  return JSON.stringify({
    walls: [...walls].sort((first, second) => first.id.localeCompare(second.id)),
    openings: [...openings].sort((first, second) => first.id.localeCompare(second.id)),
  });
}

function goldenZones(): Zone[] {
  return [
    zone('ground_kitchen', '厨房', 'kitchen', GROUND_LEVEL_ID, 0.5, 0.5, 5.4, 4),
    zone('ground_storage', 'バックヤード', 'storage', GROUND_LEVEL_ID, 6.1, 0.5, 2.2, 3),
    zone('ground_restroom', 'バリアフリートイレ', 'restroom', GROUND_LEVEL_ID, 9, 3.9, 2.2, 2.2),
    zone('ground_dining', '1階客席', 'dining', GROUND_LEVEL_ID, 0.3, 6.1, 11.4, 7.5),
    zone('ground_entrance', 'メインエントランス', 'entrance', GROUND_LEVEL_ID, 5, 14.4, 2, 1.6, true),
    zone('upper_dining', '2階客席', 'dining', UPPER_LEVEL_ID, 0.5, 1, 10, 11.5),
    zone('upper_storage', '2階バックヤード', 'storage', UPPER_LEVEL_ID, 0.5, 12.5, 4, 3),
    zone('upper_staff', 'スタッフルーム', 'staff', UPPER_LEVEL_ID, 5, 12.5, 2, 2),
  ];
}

function goldenFixtures(): Fixture[] {
  return [
    fixture('ground_sink', 'シンク', 'sink', GROUND_LEVEL_ID, 1.4, 1.1, 180),
    fixture('ground_stove', '加熱調理台', 'stove', GROUND_LEVEL_ID, 3.6, 1.1, 180),
    fixture('ground_storage_shelf', '保管棚', 'shelf', GROUND_LEVEL_ID, 7.2, 1.25, 180),
    fixture('ground_table', '4人テーブル', 'table4', GROUND_LEVEL_ID, 6, 7.6, 0),
    fixture('upper_table', '4人テーブル', 'table4', UPPER_LEVEL_ID, 6, 3, 0),
    fixture('upper_storage_shelf', '2階保管棚', 'shelf', UPPER_LEVEL_ID, 4, 14, 90),
  ];
}

function zone(
  id: string,
  name: string,
  kind: Zone['kind'],
  levelId: string,
  x: number,
  y: number,
  width: number,
  depth: number,
  required = false,
): Zone {
  return {
    id,
    name,
    kind,
    levelId,
    x,
    y,
    width,
    depth,
    color: zoneColor(kind),
    locked: false,
    required,
    notes: '',
  };
}

function fixture(
  id: string,
  name: string,
  kind: Fixture['kind'],
  levelId: string,
  centerX: number,
  centerY: number,
  rotation: number,
): Fixture {
  const meta = FIXTURE_KINDS[kind];
  return {
    id,
    name,
    kind,
    levelId,
    x: centerX - meta.width / 2,
    y: centerY - meta.depth / 2,
    width: meta.width,
    depth: meta.depth,
    height: meta.height,
    rotation,
    color: meta.color,
    locked: false,
  };
}

function resolveGoldenVerticalConnections(
  input: Pick<InitialLayoutSource, 'project' | 'levels' | 'zones' | 'fixtures' | 'obstacles' | 'walls' | 'openings'>,
): VerticalConnection[] {
  const stair = resolveAndPlaceConnection({
    id: 'golden_main_stair',
    name: '主階段 ST-01',
    kind: 'stair',
    fromLevelId: GROUND_LEVEL_ID,
    toLevelId: UPPER_LEVEL_ID,
    from: { x: 2.2, y: 9.3 },
    to: { x: 2.2, y: 9.3 },
    width: 1,
    depth: 1,
    stairSpecification: { ...DEFAULT_STAIR_SPECIFICATION, constructionType: 'rc-waist-slab' },
    direction: 'both',
    accessible: false,
    locked: false,
  }, input, []);
  const elevator = resolveAndPlaceConnection({
    id: 'golden_accessible_ev',
    name: 'バリアフリーEV EV-01',
    kind: 'elevator',
    fromLevelId: GROUND_LEVEL_ID,
    toLevelId: UPPER_LEVEL_ID,
    from: { x: 9.5, y: 9.3 },
    to: { x: 9.5, y: 9.3 },
    width: 1,
    depth: 1,
    elevatorSpecification: { ...DEFAULT_ELEVATOR_SPECIFICATION },
    direction: 'both',
    accessible: true,
    locked: false,
  }, input, [stair]);
  return [stair, elevator];
}

/** Sliding 1.20 m leaves retain room identity without consuming the circulation envelope. */
function normalizeGoldenRoomOpenings(walls: readonly Wall[], openings: readonly Opening[]): Opening[] {
  const wallById = new Map(walls.map((wall) => [wall.id, wall]));
  return openings.map((opening) => {
    if (opening.kind !== 'door') return { ...opening };
    const wall = wallById.get(opening.hostWallId);
    const wallLength = wall ? Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) : 0;
    const width = Math.min(1.2, Math.max(0.8, wallLength - 0.4));
    return {
      ...opening,
      width,
      operation: 'sliding',
      leafCount: 1,
    };
  });
}

function resolveAndPlaceConnection(
  draft: VerticalConnection,
  input: Pick<InitialLayoutSource, 'project' | 'levels' | 'zones' | 'fixtures' | 'obstacles' | 'walls' | 'openings'>,
  existingConnections: VerticalConnection[],
): VerticalConnection {
  const proposal = requireProposal(deriveVerticalConnectionDesign(draft, input.levels), draft);
  const proposed: VerticalConnection = { ...draft, ...proposal.connectionPatch };
  const design = requireDesign(deriveVerticalConnectionDesign(proposed, input.levels), draft.id);
  const placement = findVerticalConnectionPlacement({
    project: input.project,
    levels: input.levels,
    existingConnections,
    fixtures: input.fixtures,
    obstacles: input.obstacles,
    walls: input.walls,
    zones: input.zones,
    openings: input.openings,
    fromLevelId: proposed.fromLevelId,
    toLevelId: proposed.toLevelId,
    width: proposed.width!,
    depth: proposed.depth!,
    preferredCenter: proposed.from,
    relativeFootprintsMm: verticalConnectionPlacementFootprintsFromDesign(design),
    clearance: 0.3,
    gridStep: 0.1,
  });
  if (!placement.found || placement.usedFallback) {
    throw new Error(`Golden vertical placement failed: ${draft.id}:${placement.reason}`);
  }
  return { ...proposed, from: { ...placement.point }, to: { ...placement.point } };
}

function requireProposal(
  result: ReturnType<typeof deriveVerticalConnectionDesign>,
  draft: VerticalConnection,
): VerticalConnectionAutoProposal {
  if (result.proposal) return result.proposal;
  throw new Error(`Golden ${draft.kind} did not produce a construction proposal: ${draft.id}`);
}

function requireDesign(
  result: ReturnType<typeof deriveVerticalConnectionDesign>,
  id: string,
): VerticalConnectionDesign {
  if (result.ok) return result.design;
  throw new Error(`Golden vertical design is invalid after proposal: ${id}`);
}

function stableRuleIds(issues: Array<{ ruleId?: string }>): string[] {
  return [...new Set(issues.map((issue) => issue.ruleId ?? 'unidentified'))].sort();
}

function zoneColor(kind: Zone['kind']): string {
  return ({
    entrance: '#7fb7a8', dining: '#e7a977', kitchen: '#c76f5c', storage: '#a8a29a',
    restroom: '#93c1bd', service: '#9db8d2', staff: '#b5b8ac',
  } as Partial<Record<Zone['kind'], string>>)[kind] ?? '#cfc4ae';
}

/** Stable source signature helper used by tests and repair UI; updatedAt is intentionally absent. */
export function round12GoldenLayoutGeometrySignature(source: InitialLayoutSource): string {
  return JSON.stringify({
    project: {
      id: source.project.id,
      frontage: source.project.frontage,
      depth: source.project.depth,
      shell: shellPolygon(source.project),
    },
    levels: source.levels,
    zones: source.zones,
    walls: source.walls,
    openings: source.openings,
    fixtures: source.fixtures,
    verticalConnections: source.verticalConnections,
  });
}
