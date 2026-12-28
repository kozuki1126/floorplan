import { createDefaultProject, ZONE_KINDS } from '../data/templates';
import { FIXTURE_KINDS } from '../data/fixtures';
import { OBSTACLE_KINDS } from '../data/obstacles';
import { createDefaultLevel, DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS } from '../data/architecture';
import {
  createRound12GoldenInitialLayoutSource,
  inspectInitialLayoutRepairEligibility,
} from './initialLayout';
import { MAX_LEVEL_ELEVATION, MAX_LEVEL_HEIGHT, MIN_LEVEL_ELEVATION, MIN_LEVEL_HEIGHT, normalizeLevelPatch } from './levels';
import { normalizeFixtureSupportGraph, normalizeFixtureWallHosts } from './fixturePlacement';
import {W900_TRIAL} from './w900TrialDescriptor';
import { normalizeFacadeSpecification } from './facadeSettings';
import { validateFacadeAccentTintSourceV1 } from './facadeAccentTintV1';
import { sanitizeZoneFrontWallAuthorityV1 } from './zoneFrontWallAuthorityV1';
import { sanitizeTenantContextV1 } from './tenantContextV1';
import { inspectTenantFrontageLayoutsV1 } from './tenantFrontageLayoutsV1';
import { sanitizeVentilationMountReferencesV1 } from './ventilationMountReferencesV1';
import { parseTenantServiceReferenceMetadataV1 } from './tenantServiceReferenceMetadataV1';
import { normalizeFootprintModelV4, normalizeProjectFootprintV4, validateFootprintModelV4 } from './projectFootprintV4';
import {
  hasMeaningfulVerticalRise,
  normalizeElevatorSpecification,
  normalizeStairSpecification,
  normalizeVerticalAccessibility,
} from './verticalConnections';
import type {
  AssetModel,
  Ceiling,
  Fixture,
  FixturePlacementMode,
  FixtureShapeKey,
  FixtureTypeDefinition,
  FloorFinish,
  FloorplanDocument,
  Level,
  MaterialDefinition,
  Obstacle,
  ObstacleKind,
  Opening,
  OpeningKind,
  Snapshot,
  StoreProject,
  StoreType,
  Underlay,
  VerticalConnection,
  ViewSettings,
  Wall,
  Zone,
  ZoneKind,
} from '../types';
import { uid } from '../types';
import { sanitizePlanningReference } from './planningReservationReference';
import { CEILING_MOUNT_UNSUPPORTED_MESSAGE, hasUnsupportedCeilingMountFixtures, hasUnsupportedCeilingMountDocument, hasUnsupportedCeilingMountSnapshots, rawContainsUnsupportedCeilingMount, type ProtectedCeilingMountRecord } from './ceilingMountIngressProtection';

const AUTOSAVE_KEY = 'floorplan.autosave.v4';
const SNAPSHOT_KEY = 'floorplan.snapshots.v4';
const LEGACY_KEYS = ['floorplan.autosave.v3', 'floorplan.autosave.v2', 'storedraft.autosave.v1', 'storedraft-studio.autosave'];
const LEGACY_SNAPSHOT_KEYS = ['floorplan.snapshots.v3', 'floorplan.snapshots.v2', 'storedraft.snapshots.v1', 'storedraft-studio.snapshots'];
const FIXTURE_PLACEMENT_MODES: FixturePlacementMode[] = ['floor', 'surface', 'ceiling', 'wall'];
const FIXTURE_SHAPE_KEYS: FixtureShapeKey[] = [
  'pos-compact', 'pos-flat', 'pos-self-checkout', 'pos-checkout-lane-tower', 'worktable-open', 'cart-in-bagging-two-open-bays-reference', 'refrigerated-island-four-side-open-reference', 'worktable-no-backguard-removable-slat-reference', 'worktable-backguard-shelf-open', 'worktable-backguard-shelf-open-width-variant', 'cabinet-solid', 'checkout-flat-open-storage-reference', 'checkout-cutaway-open-reference', 'checkout-smalltop-open-reference', 'checkout-w900-flat-open-isolated-reference', 'spiral-mixer-closed-empty-reference', 'gas-fryer-open-empty-closed-controls-reference', 'stand-seven-rail-open-bay-reference', 'induction-floor-single-plate-tall-backguard-static-reference', 'freezer-single-glass-door-six-shelf-closed-reference', 'shelf-back-open-two-box-sliding-storage-reference', 'ticket-vender-64keys-closed-static-reference', 'rollbox-cage-deployed-closed-bar-reference', 'noodle-boiler-auto-lift-closed-shutter-reference', 'proofer-ten-rail-closed-reference', 'cart-in-disinfection-cabinet-ramp-reference', 'linear-led-base-light-surface', 'pos-compact-15-integrated-printer', 'pos-flat-12-fixed18', 'pos-portrait-156-fixed20',
  'sink-single', 'sink-single-bg950-reference', 'sink-double-bg950-reference', 'sink-drainboard-right-backguard', 'sink-multi', 'sink-triple-backguard-open', 'stove-tabletop', 'stove-range', 'gas-table-four-ring-backguard-nominal', 'fridge-vertical', 'blast-chiller-handleless-split-closed',
  'fridge-counter', 'showcase-island', 'showcase-island-open-glass', 'refrigerated-open-three-shelf-glass-sides-reference', 'hot-storage-glass-double-closed', 'showcase-glass', 'shelf-open', 'cabinet-open-three-drawers', 'rack-five-level-open-medium', 'frameless-glass-counter-closed', 'bookcase-six-bay-anchoring-reference', 'shelf-gondola', 'gondola-single-two-shelves', 'gondola-single-mesh-base', 'gondola-double-net-empty-static', 'gondola-double-board-empty-static', 'gondola-single-board-empty-static', 'showcase-three-glass-mirror-closed', 'combi-oven-static-glass-closed', 'espresso-two-group-static', 'coffee-grinder-empty-hopper-static', 'induction-single-raised-rear-static', 'shelf-cube-eight-open-upright', 'basket-stand-three-tier-open', 'cleaning-locker-single-door-closed', 'chest-freezer-lid-closed', 'wire-wagon-single-lowest-reference',
  'shelf-glass', 'lateral-glass-showcase-closed', 'aircon-cassette', 'aircon-wall', 'aircon-wall-closed-rounded', 'baby-seat-wall-open-reference', 'air-curtain-wall-horizontal-static', 'hand-dryer-wall-open-static', 'paper-holder-dual-empty-wall-static', 'aircon-wall-dual-side-pods', 'table-light', 'dining-table-rounded-splayed', 'washbasin-vessel', 'toilet-tankless-closed', 'chair-counter-high', 'aircon-cassette-panel', 'ceiling-cassette-compact-panel-visible', 'ice-maker-undercounter', 'microwave-counter', 'dishwasher-undercounter', 'rice-cooker-closed', 'water-dispenser-counter', 'digital-scale-counter', 'fryer-counter', 'electric-griddle-countertop', 'rice-cart-low', 'dish-cupboard-closed', 'combi-oven-closed', 'cold-worktable-closed', 'coldtable-double-right-doors-left-unit-closed', 'cold-freezer-worktable-closed', 'coldtable-single-left-unit-closed', 'showcase-sliding-glass-left-unit-closed', 'fridge-four-door-split-freezer-closed', 'fridge-four-door-single-refrigerator-closed', 'handwash-dispenser-stand', 'dual-inlet-wastebin', 'tea-dispenser-counter', 'knife-board-cabinet-closed', 'open-lift-dish-dispenser', 'x-frame-dust-cart-open', 'umbrella-stand-octo-open', 'guide-pole-belt-stowed', 'sign-brilliant-c-blank', 'bakery-rack-cart-empty', 'stand-support-chair-min600', 'three-seat-plywood-bench', 'shopping-cart-two-tier-empty', 'shopping-basket-perforated-folded', 'garment-rack-h-base-min1160', 'fitting-room-curtainless-open-top', 'shoe-mirror-stool-dual-ended', 'signage-digital-a-frame-open', 'sink-double-no-backguard',
];

export type DocumentExtras = Pick<
  FloorplanDocument,
  'levels' | 'verticalConnections' | 'walls' | 'openings' | 'ceilings' | 'fixtureTypes' | 'materials' | 'assets' | 'underlays' | 'viewSettings'
>;

export type PersistenceFailureReason = 'quota' | 'unavailable' | 'protected-recovery';
export type PersistenceResult = { ok: true } | { ok: false; reason: PersistenceFailureReason };
export type SnapshotPersistenceResult =
  | { ok: true; snapshots: Snapshot[]; truncated: boolean }
  | { ok: false; reason: PersistenceFailureReason };

export function makeDocument(
  project: StoreProject,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  extras?: Partial<DocumentExtras>,
): FloorplanDocument {
  if(hasUnsupportedCeilingMountFixtures(fixtures))throw new Error(CEILING_MOUNT_UNSUPPORTED_MESSAGE);
  const sourceLevels = extras?.levels?.length ? extras.levels : [createDefaultLevel(project)];
  if (sourceLevels.some((level) => level.id.trim().length === 0)) throw new Error('Blank level id is not allowed');
  if (hasAmbiguousLevelIds(sourceLevels)) throw new Error('Duplicate levels id is not allowed');
  assertUniqueDocumentIds({
    zones,
    fixtures,
    obstacles,
    walls: extras?.walls ?? [],
    openings: extras?.openings ?? [],
    ceilings: extras?.ceilings ?? [],
    fixtureTypes: extras?.fixtureTypes ?? [],
    materials: extras?.materials ?? [],
    assets: extras?.assets ?? [],
    underlays: extras?.underlays ?? [],
    verticalConnections: extras?.verticalConnections ?? [],
  });
  const levels = normalizeLevelIds(sourceLevels.map((level) => ({
    ...level,
    ...normalizeLevelPatch({ elevation: level.elevation, height: level.height }),
  })));
  const levelIds = new Set(levels.map((level) => level.id));
  const serviceReferences = parseTenantServiceReferenceMetadataV1(project);
  if (!serviceReferences.ok) throw new Error('Invalid tenant service references: ' + serviceReferences.issue + (serviceReferences.field ? ' (' + serviceReferences.field + (serviceReferences.index === undefined ? '' : '[' + serviceReferences.index + ']') + ')' : ''));
  const { tenantContext: rawTenantContext, tenantFrontageLayouts: rawTenantFrontageLayouts, ventilationMountReferencesV1: rawVentilationMountReferences, tenantServiceReferenceLinksV1: _rawTenantServiceLinks, tenantAirReturnHandoffReferencesV1: _rawTenantAirReturns, planningReference: rawPlanningReference, ...baseProject } = project;
  const tenantContext = rawTenantContext === undefined ? undefined : sanitizeTenantContextV1(rawTenantContext, levelIds);
  if (rawTenantContext !== undefined && !tenantContext) throw new Error('Invalid tenant context');
  const frontages = inspectTenantFrontageLayoutsV1(rawTenantFrontageLayouts, tenantContext ?? undefined, levels);
  if (!frontages.ok) throw new Error('Invalid tenant frontage layouts: ' + frontages.issue);
  const ventilation = sanitizeVentilationMountReferencesV1(rawVentilationMountReferences);
  if (!ventilation.ok) throw new Error('Invalid ventilation mount references: ' + ventilation.issue);
  const planningReference = sanitizePlanningReference(rawPlanningReference);
  const accentTint = validateFacadeAccentTintSourceV1(project.facade?.authoredAccentTintV1, project.facade?.accentColor);
  if (!accentTint.ok) throw new Error('Invalid facade accent tint: ' + accentTint.reason);
  const projectWithFacade = { ...baseProject, ...(tenantContext ? { tenantContext } : {}), ...(frontages.layouts === undefined ? {} : { tenantFrontageLayouts: frontages.layouts }), ...(ventilation.references === undefined ? {} : { ventilationMountReferencesV1: ventilation.references }), ...serviceReferences.metadata, ...(planningReference ? { planningReference } : {}), facade: normalizeFacadeSpecification(project.facade) };
  const footprint = normalizeProjectFootprintV4(projectWithFacade, { knownLevelIds: [...levelIds] });
  if (!footprint.ok) throw new Error(`Invalid project footprint: ${footprint.issues.map((issue) => issue.code).join(', ')}`);
  const normalizedProject = normalizeProjectPolygon({ ...projectWithFacade, footprint: footprint.model });
  const verticalConnections = normalizeVerticalConnections(extras?.verticalConnections ?? [], levels, normalizedProject);
  const withLevel = <T extends { levelId: string }>(item: T): T => {
    if (!levelIds.has(item.levelId)) throw new Error(`Unknown level id is not allowed: ${item.levelId}`);
    return item;
  };
  const leveledFixtures = fixtures.map(withLevel);
  const normalizedFixtures = normalizeFixtureWallHosts(normalizeFixtureSupports(leveledFixtures),extras?.walls??[],levels,extras?.ceilings??[],extras?.openings??[]);
  return {
    app: 'floorplan',
    version: 4,
    project: normalizedProject,
    levels,
    verticalConnections,
    zones: zones.map(withLevel).map(normalizeZonePolygon),
    walls: (extras?.walls ?? []).map(withLevel),
    openings: extras?.openings ?? [],
    ceilings: (extras?.ceilings ?? []).map(withLevel).map(normalizeCeilingGeometry),
    fixtures: normalizedFixtures,
    fixtureTypes: extras?.fixtureTypes ?? [],
    obstacles: obstacles.map(withLevel),
    materials: extras?.materials ?? DEFAULT_MATERIALS.map((item) => ({ ...item })),
    assets: extras?.assets ?? [],
    underlays: (extras?.underlays ?? []).map(withLevel),
    viewSettings: extras?.viewSettings ?? structuredClone(DEFAULT_VIEW_SETTINGS),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Select the same authoritative key as the existing loaders, without migration/write.
 * A protected declaration at the selected key stops fallbacks. Lower-priority data behind
 * a valid primary is not overwritten and does not obstruct normal use.
 * A failed read is never permission to overwrite the possibly protected key.
 */
function inspectCeilingMountStorage(kind:'autosave'|'snapshots'):{status:'safe'}|{status:'unavailable'}|{status:'protected';record:ProtectedCeilingMountRecord}{
  const keys=kind==='autosave'?[AUTOSAVE_KEY,...LEGACY_KEYS]:[SNAPSHOT_KEY,...LEGACY_SNAPSHOT_KEYS];
  const priorOrdinary:string[]=[];
  // Most writes only need the small structural raw scan; full parser precedence
  // is needed only when a protected declaration (or unreadable key) is encountered.
  const hasEarlierSelectedOrdinary=()=>priorOrdinary.some(raw=>{
    try{return kind==='autosave'?parseDocument(raw)!==null:parseSnapshotCollection(raw)!==null;}
    catch{return false;}
  });
  for(const key of keys){
    let raw:string|null;
    try{raw=localStorage.getItem(key);}catch{return hasEarlierSelectedOrdinary()?{status:'safe'}:{status:'unavailable'};}
    if(!raw)continue;
    if(rawContainsUnsupportedCeilingMount(raw,kind)){
      if(hasEarlierSelectedOrdinary())return {status:'safe'};
      return {status:'protected',record:{kind,key,raw}};
    }
    priorOrdinary.push(raw);
  }
  return {status:'safe'};
}
export function readProtectedCeilingMountRecovery():ProtectedCeilingMountRecord[]{
  const records:ProtectedCeilingMountRecord[]=[];
  for(const kind of ['autosave','snapshots'] as const){const r=inspectCeilingMountStorage(kind);if(r.status==='protected')records.push(r.record);}
  return records;
}
/** Even an unselected legacy protected record may reference a shared asset blob.
 * Destructive asset purge must preserve that possibly still recoverable source too.
 */
export function hasAnyProtectedCeilingMountRecord():boolean{
  for(const [kind,keys] of [['autosave',[AUTOSAVE_KEY,...LEGACY_KEYS]],['snapshots',[SNAPSHOT_KEY,...LEGACY_SNAPSHOT_KEYS]]] as const){
    for(const key of keys){try{const raw=localStorage.getItem(key);if(raw&&rawContainsUnsupportedCeilingMount(raw,kind))return true;}catch{/* Existing ordinary unreadable storage behavior. */}}
  }
  return false;
}
function ceilingMountWriteFailure(kind:'autosave'|'snapshots'):PersistenceFailureReason|null{
  const r=inspectCeilingMountStorage(kind);return r.status==='protected'?'protected-recovery':r.status==='unavailable'?'unavailable':null;
}
export function saveAutosave(document: FloorplanDocument): PersistenceResult {
  if(hasUnsupportedCeilingMountDocument(document))return {ok:false,reason:'protected-recovery'};
  const blocked=ceilingMountWriteFailure('autosave');if(blocked)return {ok:false,reason:blocked};
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(document));
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: persistenceFailureReason(error) };
  }
}

export function loadAutosave(): FloorplanDocument | null {
  for (const key of [AUTOSAVE_KEY, ...LEGACY_KEYS]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      if(rawContainsUnsupportedCeilingMount(raw,'autosave'))return null;
      const document = parseDocument(raw);
      if (document) {
        if (key !== AUTOSAVE_KEY) {
          // Legacy data remains recoverable at its old key; v4 receives a best-effort migrated copy.
          if(!ceilingMountWriteFailure('autosave'))try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(document)); } catch { /* read-only/quota */ }
        }
        return document;
      }
    } catch {
      // SecurityErrorや壊れたデータは読み飛ばし、既定ドキュメントでの起動を継続する。
    }
  }
  return null;
}

export function loadSnapshots(): Snapshot[] {
  for (const key of [SNAPSHOT_KEY, ...LEGACY_SNAPSHOT_KEYS]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      if(rawContainsUnsupportedCeilingMount(raw,'snapshots'))return [];
      const snapshots = parseSnapshotCollection(raw);
      if (snapshots === null) continue;
      // A valid explicit empty list at a newer key is authoritative over every older fallback key.
      if (snapshots.length === 0) return [];
      if (key !== SNAPSHOT_KEY) {
        // 旧キーは破壊せず、v3へコピーする。保存不可でも読み出した内容は利用できる。
        if(!ceilingMountWriteFailure('snapshots'))try { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots.slice(0, 20))); } catch { /* read-only storage */ }
      }
      return snapshots.slice(0, 20);
    } catch {
      // 壊れたキーだけ読み飛ばし、次のlegacy候補を試す。
    }
  }
  return [];
}

function parseSnapshotCollection(raw: string): Snapshot[] | null {
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)||hasUnsupportedCeilingMountSnapshots(parsed)) return null;
  return parsed.flatMap((item, index): Snapshot[] => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    const candidate = record.document ?? record.data ?? record;
    const document = parseDocument(JSON.stringify(candidate));
    if (!document) return [];
    return [{
      id: typeof record.id === 'string' ? record.id : `migrated_snapshot_${index + 1}`,
      label: typeof record.label === 'string' ? record.label : '移行済みスナップショット',
      savedAt: typeof record.savedAt === 'string' ? record.savedAt : document.updatedAt,
      document,
    }];
  });
}

export function saveSnapshots(snapshots: Snapshot[]): SnapshotPersistenceResult {
  if(hasUnsupportedCeilingMountSnapshots(snapshots))return {ok:false,reason:'protected-recovery'};
  const blocked=ceilingMountWriteFailure('snapshots');if(blocked)return {ok:false,reason:blocked};
  const primary = snapshots.slice(0, 20);
  try {
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(primary));
    return { ok: true, snapshots: primary, truncated: primary.length !== snapshots.length };
  } catch (primaryError) {
    // 容量超過時は古いものを削って再試行
    const compact = snapshots.slice(0, 5);
    const blockedBeforeRetry=ceilingMountWriteFailure('snapshots');if(blockedBeforeRetry)return {ok:false,reason:blockedBeforeRetry};
    try {
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(compact));
      return { ok: true, snapshots: compact, truncated: compact.length !== snapshots.length };
    } catch (compactError) {
      const reason = persistenceFailureReason(compactError) === 'quota' || persistenceFailureReason(primaryError) === 'quota' ? 'quota' : 'unavailable';
      return { ok: false, reason };
    }
  }
}

function persistenceFailureReason(error: unknown): PersistenceFailureReason {
  if (error && typeof error === 'object' && 'name' in error && (error as { name?: unknown }).name === 'QuotaExceededError') return 'quota';
  return 'unavailable';
}

/**
 * JSON文字列からドキュメントを復元する。
 * v4ネイティブに加え、v1〜v3を読み込み、旧単一shellをv4 footprintへ移行する。
 */
export function parseDocument(raw: string): FloorplanDocument | null {
  const data = JSON.parse(raw);
  if(hasUnsupportedCeilingMountDocument(data))return null;
  if (!data || typeof data !== 'object') return null;
  const body = 'document' in data && data.document ? data.document : data;
  if (!body || typeof body !== 'object') return null;
  const marker = body as Record<string, unknown>;
  if (marker.app !== undefined && marker.app !== 'floorplan') return null;
  if (marker.version !== undefined && ![1, 2, 3, 4].includes(marker.version as number)) return null;
  if (marker.version === 4 && hasInvalidNativeV4Shape(marker)) return null;
  if (hasInvalidW900RawPlacement(marker)) return null;
  const isStrictDocument = marker.version === 3 || marker.version === 4;
  if (hasInvalidExplicitLevelIds(marker, isStrictDocument)) return null;
  if (marker.version === 4) {
    const rawProject = body.project && typeof body.project === 'object' && !Array.isArray(body.project)
      ? body.project as Record<string, unknown>
      : undefined;
    if (!rawProject || rawProject.footprint === undefined
      || validateFootprintModelV4(rawProject.footprint).length > 0) return null;
  }
  const sanitizedProject = sanitizeProject(body.project, marker.version === 4);
  if (!sanitizedProject) return null;
  if (marker.version === 4 && sanitizedProject.footprint === undefined) return null;
  if (isStrictDocument && hasInvalidExplicitV3Polygons(marker, sanitizedProject)) return null;
  const parsedLevels: Level[] = Array.isArray(body.levels) ? (body.levels as unknown[]).map(sanitizeLevel).filter(isPresent) : [];
  if (hasAmbiguousLevelIds(parsedLevels)) return null;
  const levels = normalizeLevelIds(parsedLevels.length > 0 ? parsedLevels : [createDefaultLevel(sanitizedProject)]);
  const levelIds = new Set(levels.map((level) => level.id));
  if (sanitizedProject.tenantContext !== undefined && !sanitizeTenantContextV1(sanitizedProject.tenantContext, levelIds)) return null;
  const rawTenantFrontageLayouts = (body.project as Record<string,unknown> | undefined)?.tenantFrontageLayouts;
  const frontages = inspectTenantFrontageLayoutsV1(rawTenantFrontageLayouts, sanitizedProject.tenantContext, levels);
  if (!frontages.ok) return null;
  const rawVentilationMountReferences = (body.project as Record<string,unknown> | undefined)?.ventilationMountReferencesV1;
  const ventilation = sanitizeVentilationMountReferencesV1(rawVentilationMountReferences);
  if (!ventilation.ok) return null;
  const serviceReferences = marker.version === 4 ? parseTenantServiceReferenceMetadataV1(body.project) : { ok: true as const, metadata: {} };
  if (!serviceReferences.ok) return null;
  const normalizedFootprint = normalizeProjectFootprintV4(sanitizedProject, { knownLevelIds: [...levelIds] });
  if (!normalizedFootprint.ok) return null;
  const project: StoreProject = { ...sanitizedProject, ...(frontages.layouts === undefined ? {} : { tenantFrontageLayouts: frontages.layouts }), ...(ventilation.references === undefined ? {} : { ventilationMountReferencesV1: ventilation.references }), ...serviceReferences.metadata, footprint: normalizedFootprint.model };
  const fallbackLevelId = levels[0].id;
  if (hasInvalidLevelReferences(marker, levelIds, isStrictDocument)) return null;
  const rawVerticalConnections = marker.verticalConnections;
  if (rawVerticalConnections !== undefined && !Array.isArray(rawVerticalConnections)) return null;
  const verticalConnectionItems = Array.isArray(rawVerticalConnections) ? rawVerticalConnections : [];
  const verticalConnections = verticalConnectionItems.map((item) => sanitizeVerticalConnection(item, levels, project)).filter(isPresent);
  if (verticalConnections.length !== verticalConnectionItems.length || hasDuplicateIds(verticalConnections)) return null;
  const zones = Array.isArray(body.zones) ? body.zones.map((item: unknown) => sanitizeZone(item, levelIds, fallbackLevelId)).filter((z: Zone | null): z is Zone => z !== null) : [];
  if (hasDuplicateIds(zones)) return null;
  const parsedFixtures: Fixture[] = Array.isArray(body.fixtures)
    ? body.fixtures.map((item: unknown) => sanitizeFixture(item, levelIds, fallbackLevelId, marker.version===4)).filter((f: Fixture | null): f is Fixture => f !== null)
    : [];
  if (hasDuplicateIds(parsedFixtures)) return null;
  const fixtures = normalizeFixtureSupports(parsedFixtures);
  const obstacles = Array.isArray(body.obstacles)
    ? body.obstacles.map((item: unknown) => sanitizeObstacle(item, levelIds, fallbackLevelId)).filter((o: Obstacle | null): o is Obstacle => o !== null)
    : [];
  if (hasDuplicateIds(obstacles)) return null;
  const walls: Wall[] = Array.isArray(body.walls) ? (body.walls as unknown[]).map((item) => sanitizeWall(item, levelIds, fallbackLevelId)).filter(isPresent) : [];
  if (hasDuplicateIds(walls)) return null;
  const wallIds = new Set(walls.map((wall) => wall.id));
  const openings: Opening[] = Array.isArray(body.openings) ? (body.openings as unknown[]).map((item) => sanitizeOpening(item, wallIds)).filter(isPresent) : [];
  if (hasDuplicateIds(openings)) return null;
  const ceilings: Ceiling[] = Array.isArray(body.ceilings) ? (body.ceilings as unknown[]).map((item) => sanitizeCeiling(item, levelIds, fallbackLevelId)).filter(isPresent) : [];
  if (hasDuplicateIds(ceilings)) return null;
  const fixtureTypes: FixtureTypeDefinition[] = Array.isArray(body.fixtureTypes) ? (body.fixtureTypes as unknown[]).map(sanitizeFixtureType).filter(isPresent) : [];
  if (hasDuplicateIds(fixtureTypes)) return null;
  const materials: MaterialDefinition[] = Array.isArray(body.materials) ? (body.materials as unknown[]).map(sanitizeMaterial).filter(isPresent) : DEFAULT_MATERIALS.map((item) => ({ ...item }));
  if (hasDuplicateIds(materials)) return null;
  const assets: AssetModel[] = Array.isArray(body.assets) ? (body.assets as unknown[]).map(sanitizeAsset).filter(isPresent) : [];
  if (hasDuplicateIds(assets)) return null;
  const assetIds = new Set(assets.map((asset) => asset.id));
  const underlays: Underlay[] = Array.isArray(body.underlays) ? (body.underlays as unknown[]).map((item) => sanitizeUnderlay(item, assetIds, levelIds, fallbackLevelId)).filter(isPresent) : [];
  if (hasDuplicateIds(underlays)) return null;
  return {
    ...makeDocument(project, zones, fixtures, obstacles, {
      levels,
      verticalConnections,
      walls,
      openings,
      ceilings,
      fixtureTypes,
      materials,
      assets,
      underlays,
      viewSettings: sanitizeViewSettings(body.viewSettings),
    }),
    updatedAt: typeof body.updatedAt === 'string' ? body.updatedAt : new Date().toISOString(),
  };
}

// W900 is a new isolated v4 reference, not a legacy migration target.  Reject
// prohibited raw host/support/adjustment claims before generic normalizers can
// erase them and accidentally turn an invalid draft into an admitted Near.
function hasInvalidW900RawPlacement(body: Record<string,unknown>): boolean {
  const records=(value:unknown):Record<string,unknown>[]=>Array.isArray(value)?value.filter((v):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)):[];
  const fixtures=records(body.fixtures);
  const trials=fixtures.filter(f=>f.assetPresetId===W900_TRIAL.presetId||f.shapeKey===W900_TRIAL.shapeKey);
  if(!trials.length)return false;
  if(body.version!==4)return true;
  const valid=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
  const prohibited=['supportFixtureId','hostWallId','hostWallSide','wallMountBaseElevation','adjustment'] as const;
  const ids=new Set(trials.map(f=>f.id));
  if(fixtures.some(f=>ids.has(f.supportFixtureId)))return true;
  const types=records(body.fixtureTypes),assets=records(body.assets);
  return trials.some(f=>{
    if(prohibited.some(k=>Object.prototype.hasOwnProperty.call(f,k)))return true;
    // Valid edited non-nominal sizes remain editable and persist exactly;
    // the authenticated runtime identity/size gate still rejects them.
    if(!valid(f.x,-500,500)||!valid(f.y,-500,500)||!valid(f.width,.001,60)||!valid(f.depth,.001,60)||!valid(f.height,.001,20)||!(typeof f.rotation==='number'&&Number.isFinite(f.rotation)&&f.rotation>=0&&f.rotation<360))return true;
    if(f.phase!==undefined&&f.phase!=='new'&&f.phase!=='existing'&&f.phase!=='demolish')return true;
    const linked=types.filter(t=>t.id===f.fixtureTypeId).map(t=>t.assetModelId);
    // Generic asset sanitizer String(mimeType) must not coerce a malformed
    // trial-linked MIME object/array into an authenticated asset descriptor.
    return assets.some(a=>linked.includes(a.id)&&typeof a.mimeType!=='string');
  });
}

function normalizeLevelIds(levels: Level[]): Level[] {
  return levels.map((level) => {
    const id = level.id.trim() || 'level';
    return id === level.id ? level : { ...level, id };
  });
}

function hasDuplicateIds(items: Array<{ id: string }>): boolean {
  return new Set(items.map((item) => item.id)).size !== items.length;
}

function hasAmbiguousLevelIds(levels: Level[]): boolean {
  const normalized = levels.map((level) => level.id.trim() || 'level');
  return new Set(normalized).size !== normalized.length;
}

function hasInvalidLevelReferences(body: Record<string, unknown>, levelIds: Set<string>, requireLevelId: boolean): boolean {
  const collections = ['zones', 'fixtures', 'obstacles', 'walls', 'ceilings', 'underlays'] as const;
  return collections.some((name) => {
    const items = body[name];
    if (!Array.isArray(items)) return false;
    return items.some((item) => {
      if (!item || typeof item !== 'object') return false;
      const record = item as Record<string, unknown>;
      if (!Object.prototype.hasOwnProperty.call(record, 'levelId')) return requireLevelId;
      return typeof record.levelId !== 'string' || !levelIds.has(record.levelId);
    });
  });
}

function hasInvalidExplicitLevelIds(body: Record<string, unknown>, requireLevelId: boolean): boolean {
  if (!Array.isArray(body.levels)) return false;
  return body.levels.some((item) => {
    if (!item || typeof item !== 'object') return requireLevelId;
    const record = item as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, 'id')) return requireLevelId;
    return typeof record.id !== 'string' || record.id.trim().length === 0;
  });
}

const V4_ID_COLLECTIONS = [
  'levels',
  'verticalConnections',
  'zones',
  'walls',
  'openings',
  'ceilings',
  'fixtures',
  'fixtureTypes',
  'obstacles',
  'materials',
  'assets',
  'underlays',
] as const;

/** Native v4 is an exchange contract, not a migration input. Missing arrays or
 * stable IDs must fail closed instead of acquiring wall-clock/random `uid`s. */
function hasInvalidNativeV4Shape(body: Record<string, unknown>): boolean {
  if (body.app !== 'floorplan'
    || typeof body.updatedAt !== 'string'
    || !Number.isFinite(Date.parse(body.updatedAt))) return true;
  if (!body.project || typeof body.project !== 'object' || Array.isArray(body.project)) return true;
  const projectId = (body.project as Record<string, unknown>).id;
  if (typeof projectId !== 'string' || projectId.trim().length === 0) return true;
  if (!body.viewSettings || typeof body.viewSettings !== 'object' || Array.isArray(body.viewSettings)) return true;
  return V4_ID_COLLECTIONS.some((name) => {
    const items = body[name];
    if (!Array.isArray(items)) return true;
    return items.some((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return true;
      const id = (item as Record<string, unknown>).id;
      return typeof id !== 'string' || id.trim().length === 0;
    });
  });
}

function hasInvalidExplicitV3Polygons(body: Record<string, unknown>, project: StoreProject): boolean {
  const projectSource = body.project;
  if (projectSource && typeof projectSource === 'object') {
    const record = projectSource as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(record, 'shellPolygon')
      && !isStrictPolygon(record.shellPolygon, project.frontage, project.depth)) return true;
  }

  const invalidZone = Array.isArray(body.zones) && body.zones.some((item) => {
    if (!item || typeof item !== 'object') return false;
    const record = item as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, 'polygon')) return false;
    const width = num(record.width, 2, 0.2, 500);
    const depth = num(record.depth, 2, 0.2, 500);
    return !isStrictPolygon(record.polygon, width, depth);
  });
  if (invalidZone) return true;

  return Array.isArray(body.ceilings) && body.ceilings.some((item) => {
    if (!item || typeof item !== 'object') return false;
    const record = item as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, 'polygon')) return false;
    const width = num(record.width, 3, 0.2, 500);
    const depth = num(record.depth, 3, 0.2, 500);
    return !isStrictPolygon(record.polygon, width, depth);
  });
}

function isStrictPolygon(value: unknown, maxX: number, maxY: number): boolean {
  if (!Array.isArray(value)) return false;
  const points: Array<{ x: number; y: number }> = [];
  for (const point of value) {
    if (!point || typeof point !== 'object') return false;
    const record = point as Record<string, unknown>;
    if (typeof record.x !== 'number' || !Number.isFinite(record.x)
      || typeof record.y !== 'number' || !Number.isFinite(record.y)
      || record.x < 0 || record.x > maxX || record.y < 0 || record.y > maxY) return false;
    points.push({ x: record.x, y: record.y });
  }
  return isSimplePolygon(points);
}

function normalizeFixtureSupports(fixtures: Fixture[]): Fixture[] {
  return normalizeFixtureSupportGraph(fixtures);
}

function assertUniqueDocumentIds(collections: Record<string, Array<{ id: string }>>): void {
  Object.entries(collections).forEach(([name, items]) => {
    if (hasDuplicateIds(items)) throw new Error(`Duplicate ${name} id is not allowed`);
  });
}

function normalizeVerticalConnections(connections: VerticalConnection[], levels: Level[], project: StoreProject): VerticalConnection[] {
  return connections.map((connection) => {
    const normalized = sanitizeVerticalConnection(connection, levels, project);
    if (!normalized) throw new Error(`Invalid vertical connection is not allowed: ${connection.id}`);
    return normalized;
  });
}

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, n));
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

const STORE_TYPES: StoreType[] = ['restaurant', 'cafe', 'apparel', 'retail', 'convenience', 'supermarket'];
const FLOOR_FINISHES: FloorFinish[] = ['concrete', 'oak', 'terrazzo', 'dark-tile'];

function sanitizeProject(value: unknown, allowPlanningReference = false): StoreProject | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const storeType = STORE_TYPES.includes(v.storeType as StoreType) ? (v.storeType as StoreType) : 'restaurant';
  const defaults = createDefaultProject(storeType);
  const frontage = num(v.frontage, defaults.frontage, 3, 120);
  const depth = num(v.depth, defaults.depth, 3, 120);
  const shellPolygon = Array.isArray(v.shellPolygon)
    ? v.shellPolygon
        .map((point) => {
          if (!point || typeof point !== 'object') return null;
          const p = point as Record<string, unknown>;
          return { x: num(p.x, 0, 0, frontage), y: num(p.y, 0, 0, depth) };
        })
        .filter((point): point is { x: number; y: number } => point !== null)
    : undefined;
  // Tenant context is a native-v4 extension: legacy documents cannot silently discard it.
  if ((v.tenantContext !== undefined || v.tenantFrontageLayouts !== undefined || v.ventilationMountReferencesV1 !== undefined || Object.hasOwn(v,'tenantServiceReferenceLinksV1') || Object.hasOwn(v,'tenantAirReturnHandoffReferencesV1')) && !allowPlanningReference) return null;
  const tenantContext = v.tenantContext === undefined ? undefined : sanitizeTenantContextV1(v.tenantContext);
  if (v.tenantContext !== undefined && !tenantContext) return null;
  const planningReference = allowPlanningReference ? sanitizePlanningReference(v.planningReference) : undefined;
  const rawFacade = v.facade && typeof v.facade === 'object' && !Array.isArray(v.facade) ? v.facade as Record<string, unknown> : undefined;
  if (rawFacade?.authoredAccentTintV1 !== undefined && !allowPlanningReference) return null;
  const accentTint = validateFacadeAccentTintSourceV1(rawFacade?.authoredAccentTintV1, rawFacade?.accentColor);
  if (!accentTint.ok) return null;
  const footprint = v.footprint === undefined ? undefined : normalizeFootprintModelV4(v.footprint);
  if (footprint && !footprint.ok) return null;
  return {
    id: str(v.id, defaults.id),
    name: str(v.name, defaults.name),
    storeType,
    frontage,
    depth,
    shellPolygon: shellPolygon && isSimplePolygon(shellPolygon) ? shellPolygon : undefined,
    footprint: footprint?.ok ? footprint.model : undefined,
    ceilingHeight: num(v.ceilingHeight, defaults.ceilingHeight, 1.8, 12),
    floorElevation: num(v.floorElevation, defaults.floorElevation, 0, 2),
    floorFinish: FLOOR_FINISHES.includes(v.floorFinish as FloorFinish) ? v.floorFinish as FloorFinish : defaults.floorFinish,
    facade: normalizeFacadeSpecification(
      v.facade && typeof v.facade === 'object' && !Array.isArray(v.facade)
        ? v.facade as Partial<NonNullable<StoreProject['facade']>>
        : undefined,
    ),
    expectedCustomers: num(v.expectedCustomers, defaults.expectedCustomers, 0, 100000),
    staffCount: num(v.staffCount, defaults.staffCount, 0, 1000),
    budgetYen: num(v.budgetYen, defaults.budgetYen, 0, 10_000_000_000),
    aisleWidth: num(v.aisleWidth, defaults.aisleWidth, 0.6, 6),
    notes: str(v.notes, ''),
    ...(planningReference ? { planningReference } : {}),
    ...(tenantContext ? { tenantContext } : {}),
  };
}

function sanitizeZone(value: unknown, levelIds: Set<string>, fallbackLevelId: string): Zone | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const kind = (typeof v.kind === 'string' && v.kind in ZONE_KINDS ? v.kind : 'custom') as ZoneKind;
  const frontWallAuthorityV1 = sanitizeZoneFrontWallAuthorityV1(v.frontWallAuthorityV1);
  const width = num(v.width, 2, 0.2, 500);
  const depth = num(v.depth, 2, 0.2, 500);
  const polygon = Array.isArray(v.polygon)
    ? v.polygon
        .map((point) => {
          if (!point || typeof point !== 'object') return null;
          const p = point as Record<string, unknown>;
          const x = num(p.x, 0, 0, width);
          const y = num(p.y, 0, 0, depth);
          return { x, y };
        })
        .filter((point): point is { x: number; y: number } => point !== null)
    : undefined;
  return {
    id: str(v.id, uid('zone')),
    name: str(v.name, ZONE_KINDS[kind].label),
    kind,
    levelId: typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId,
    x: num(v.x, 0, -500, 500),
    y: num(v.y, 0, -500, 500),
    width,
    depth,
    polygon: polygon && isSimplePolygon(polygon) ? polygon : undefined,
    ...(frontWallAuthorityV1 ? { frontWallAuthorityV1 } : {}),
    color: str(v.color, ZONE_KINDS[kind].color),
    locked: Boolean(v.locked),
    required: Boolean(v.required),
    notes: str(v.notes, ''),
  };
}

function sanitizeFixture(value: unknown, levelIds: Set<string>, fallbackLevelId: string, preserveNativeRotation:boolean): Fixture | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const kind = (typeof v.kind === 'string' && v.kind in FIXTURE_KINDS ? v.kind : 'custom') as Fixture['kind'];
  const meta = FIXTURE_KINDS[kind];
  const declaredWallHost = typeof v.hostWallId === 'string' && (v.hostWallSide === -1 || v.hostWallSide === 1);
  const validMountHeight = v.wallMountBaseElevation === undefined || (typeof v.wallMountBaseElevation==='number'&&Number.isFinite(v.wallMountBaseElevation)&&v.wallMountBaseElevation>=0);
  const hasWallHost = declaredWallHost && validMountHeight;
  const rotation = num(v.rotation, 0, 0, declaredWallHost ? 360 : 359);
  // v4 authored geometry is canonical, not an edit gesture. Do not round a valid
  // imported heading; legacy migration and invalid geometric input keep old safeguards.
  const inRange=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
  const validGeometry=inRange(v.x,-500,500)&&inRange(v.y,-500,500)&&inRange(v.width,.001,60)&&inRange(v.depth,.001,60)&&(v.height===undefined||inRange(v.height,.001,20));
  const nativeAngle=preserveNativeRotation&&validGeometry&&typeof v.rotation==='number'&&Number.isFinite(v.rotation)?(v.rotation>=0&&v.rotation<360?v.rotation:((v.rotation%360)+360)%360):null;
  return {
    id: str(v.id, uid('fix')),
    name: str(v.name, meta.label),
    kind,
    levelId: typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId,
    assetPresetId: typeof v.assetPresetId === 'string' ? v.assetPresetId : undefined,
    ...(v.adjustment&&typeof v.adjustment==='object'&&!Array.isArray(v.adjustment)&&['countertop-height','gap-filler','custom-dimension'].includes(String((v.adjustment as Record<string,unknown>).kind))?{adjustment:{kind:(v.adjustment as Record<string,unknown>).kind as NonNullable<Fixture['adjustment']>['kind'],reason:typeof (v.adjustment as Record<string,unknown>).reason==='string'?String((v.adjustment as Record<string,unknown>).reason).slice(0,500):'',...(typeof (v.adjustment as Record<string,unknown>).referencePresetId==='string'?{referencePresetId:String((v.adjustment as Record<string,unknown>).referencePresetId).slice(0,160)}:{})}}:{}),

    manufacturer: typeof v.manufacturer === 'string' ? v.manufacturer : undefined,
    model: typeof v.model === 'string' ? v.model : undefined,
    sourceUrl: typeof v.sourceUrl === 'string' ? v.sourceUrl : undefined,
    shapeKey: typeof v.shapeKey === 'string' && FIXTURE_SHAPE_KEYS.includes(v.shapeKey as FixtureShapeKey) ? v.shapeKey as FixtureShapeKey : undefined,
    placementMode: typeof v.placementMode === 'string' && FIXTURE_PLACEMENT_MODES.includes(v.placementMode as FixturePlacementMode) ? v.placementMode as FixturePlacementMode : undefined,
    supportFixtureId: typeof v.supportFixtureId === 'string' ? v.supportFixtureId : undefined,
    hostWallId: hasWallHost ? v.hostWallId as string : undefined,
    hostWallSide: hasWallHost ? v.hostWallSide as -1|1 : undefined,
    wallMountBaseElevation: validMountHeight ? v.wallMountBaseElevation as number|undefined : undefined,
    x: num(v.x, 0, -500, 500),
    y: num(v.y, 0, -500, 500),
    width: num(v.width, meta.width, 0.001, 60),
    depth: num(v.depth, meta.depth, 0.001, 60),
    height: num(v.height, meta.height, 0.001, 20),
    rotation: nativeAngle ?? (declaredWallHost ? rotation % 360 : Math.round(rotation / 30) * 30 % 360),
    color: str(v.color, meta.color),
    fixtureTypeId: typeof v.fixtureTypeId === 'string' ? v.fixtureTypeId : undefined,
    phase: v.phase === 'existing' || v.phase === 'demolish' ? v.phase : 'new',
    unitCostYen: typeof v.unitCostYen === 'number' ? num(v.unitCostYen, 0, 0, 1_000_000_000) : undefined,
    locked: Boolean(v.locked),
  };
}

function sanitizeObstacle(value: unknown, levelIds: Set<string>, fallbackLevelId: string): Obstacle | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const kind = (typeof v.kind === 'string' && v.kind in OBSTACLE_KINDS ? v.kind : 'column') as ObstacleKind;
  return {
    id: str(v.id, uid('obs')),
    name: str(v.name, OBSTACLE_KINDS[kind].label),
    kind,
    levelId: typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId,
    x: num(v.x, 0, -500, 500),
    y: num(v.y, 0, -500, 500),
    width: num(v.width, 0.6, 0.1, 500),
    depth: num(v.depth, 0.6, 0.1, 500),
    locked: Boolean(v.locked),
  };
}

function sanitizeLevel(value: unknown): Level | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  return {
    id: str(v.id, uid('level')),
    name: str(v.name, '階'),
    elevation: num(v.elevation, 0, MIN_LEVEL_ELEVATION, MAX_LEVEL_ELEVATION),
    height: num(v.height, 3, MIN_LEVEL_HEIGHT, MAX_LEVEL_HEIGHT),
    locked: Boolean(v.locked),
  };
}

function sanitizeVerticalConnection(value: unknown, levels: Level[], project: StoreProject): VerticalConnection | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const levelIds = new Set(levels.map((level) => level.id));
  if (typeof v.id !== 'string' || v.id.trim().length === 0
    || typeof v.name !== 'string'
    || (v.kind !== 'stair' && v.kind !== 'elevator')
    || typeof v.fromLevelId !== 'string' || !levelIds.has(v.fromLevelId)
    || typeof v.toLevelId !== 'string' || !levelIds.has(v.toLevelId)
    || v.fromLevelId === v.toLevelId
    || !hasMeaningfulVerticalRise(levels, v.fromLevelId, v.toLevelId)
    || !isStrictPoint(v.from, project.frontage, project.depth)
    || !isStrictPoint(v.to, project.frontage, project.depth)
    || !['both', 'from-to', 'to-from'].includes(String(v.direction))
    || (v.servedLevelIds !== undefined && (!Array.isArray(v.servedLevelIds) || v.servedLevelIds.some((id) => typeof id !== 'string')))
    || typeof v.accessible !== 'boolean'
    || typeof v.locked !== 'boolean') return null;
  const stairSpecification = v.kind === 'stair' ? normalizeStairSpecification(v.stairSpecification) : undefined;
  const elevatorSpecification = v.kind === 'elevator' ? normalizeElevatorSpecification(v.elevatorSpecification) : undefined;
  return {
    id: v.id,
    name: v.name,
    kind: v.kind,
    fromLevelId: v.fromLevelId,
    toLevelId: v.toLevelId,
    from: v.from as VerticalConnection['from'],
    to: v.to as VerticalConnection['to'],
    ...(typeof v.width === 'number' && Number.isFinite(v.width) ? { width: num(v.width, 1.2, 0.6, 12) } : {}),
    ...(typeof v.depth === 'number' && Number.isFinite(v.depth) ? { depth: num(v.depth, 1.2, 0.6, 24) } : {}),
    ...(stairSpecification ? { stairSpecification } : {}),
    ...(elevatorSpecification ? { elevatorSpecification } : {}),
    ...(Array.isArray(v.servedLevelIds) ? { servedLevelIds: [...v.servedLevelIds] as string[] } : {}),
    direction: v.direction as VerticalConnection['direction'],
    accessible: normalizeVerticalAccessibility(v.kind, v.accessible),
    locked: v.locked,
  };
}

function isStrictPoint(value: unknown, maxX: number, maxY: number): value is { x: number; y: number } {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return typeof point.x === 'number' && Number.isFinite(point.x) && point.x >= 0 && point.x <= maxX
    && typeof point.y === 'number' && Number.isFinite(point.y) && point.y >= 0 && point.y <= maxY;
}

function sanitizeWall(value: unknown, levelIds: Set<string>, fallbackLevelId: string): Wall | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const start = sanitizePoint(v.start, -500, 500);
  const end = sanitizePoint(v.end, -500, 500);
  if (!start || !end || Math.hypot(end.x - start.x, end.y - start.y) < 0.05) return null;
  const levelId = typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId;
  return {
    id: str(v.id, uid('wall')),
    name: str(v.name, '壁'),
    levelId,
    start,
    end,
    thickness: num(v.thickness, 0.12, 0.03, 2),
    height: num(v.height, 2.7, 0.2, 30),
    baseOffset: num(v.baseOffset, 0, -10, 30),
    materialId: typeof v.materialId === 'string' ? v.materialId : undefined,
    phase: v.phase === 'existing' || v.phase === 'demolish' ? v.phase : 'new',
    locked: Boolean(v.locked),
  };
}

function sanitizeOpening(value: unknown, wallIds: Set<string>): Opening | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.hostWallId !== 'string' || !wallIds.has(v.hostWallId)) return null;
  const kind: OpeningKind = v.kind === 'window' || v.kind === 'passage' ? v.kind : 'door';
  return {
    id: str(v.id, uid('opening')),
    name: str(v.name, kind === 'window' ? '窓' : kind === 'passage' ? '開口' : '扉'),
    kind,
    hostWallId: v.hostWallId,
    offset: num(v.offset, 1, 0, 1000),
    width: num(v.width, kind === 'window' ? 1.6 : 0.9, 0.2, 30),
    height: num(v.height, kind === 'window' ? 1.2 : 2.1, 0.2, 20),
    sillHeight: num(v.sillHeight, kind === 'window' ? 0.9 : 0, 0, 20),
    handing: v.handing === 'right' ? 'right' : 'left',
    operation: ['swing-in', 'swing-out', 'sliding', 'fixed', 'none'].includes(String(v.operation))
      ? v.operation as Opening['operation']
      : kind === 'door' ? 'swing-in' : kind === 'window' ? 'fixed' : 'none',
    opensToward: v.opensToward === 'positive-normal' || v.opensToward === 'negative-normal'
      ? v.opensToward
      : undefined,
    leafCount: v.leafCount === 2 ? 2 : v.leafCount === 1 ? 1 : undefined,
    locked: Boolean(v.locked),
  };
}

function sanitizeCeiling(value: unknown, levelIds: Set<string>, fallbackLevelId: string): Ceiling | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const levelId = typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId;
  const width = num(v.width, 3, 0.2, 500);
  const depth = num(v.depth, 3, 0.2, 500);
  const polygon = Array.isArray(v.polygon) ? v.polygon.map((point) => {
    if (!point || typeof point !== 'object') return null;
    const p = point as Record<string, unknown>;
    return { x: num(p.x, 0, 0, width), y: num(p.y, 0, 0, depth) };
  }).filter(isPresent) : undefined;
  return {
    id: str(v.id, uid('ceiling')),
    name: str(v.name, '天井'),
    levelId,
    x: num(v.x, 0, -500, 500),
    y: num(v.y, 0, -500, 500),
    width,
    depth,
    polygon: polygon && isSimplePolygon(polygon) ? polygon : undefined,
    elevation: num(v.elevation, 2.7, 0.2, 30),
    thickness: num(v.thickness, 0.06, 0.005, 2),
    materialId: typeof v.materialId === 'string' ? v.materialId : undefined,
    locked: Boolean(v.locked),
  };
}

function isSimplePolygon(points: Array<{ x: number; y: number }>): boolean {
  if (points.length < 3 || Math.abs(signedArea(points)) < 0.000001) return false;
  for (let first = 0; first < points.length; first += 1) {
    const firstNext = (first + 1) % points.length;
    if (Math.hypot(points[firstNext].x - points[first].x, points[firstNext].y - points[first].y) < 0.000001) return false;
    for (let second = first + 1; second < points.length; second += 1) {
      const secondNext = (second + 1) % points.length;
      if (first === second || firstNext === second || secondNext === first) continue;
      if (segmentsIntersect(points[first], points[firstNext], points[second], points[secondNext])) return false;
    }
  }
  return true;
}

function normalizeProjectPolygon(project: StoreProject): StoreProject {
  if (!project.shellPolygon) return project;
  const shellPolygon = project.shellPolygon.map((point) => ({
    x: Math.min(project.frontage, Math.max(0, point.x)),
    y: Math.min(project.depth, Math.max(0, point.y)),
  }));
  return { ...project, shellPolygon: isSimplePolygon(shellPolygon) ? shellPolygon : undefined };
}

function normalizeZonePolygon(zone: Zone): Zone {
  if (!zone.polygon) return zone;
  const polygon = zone.polygon.map((point) => ({
    x: Math.min(zone.width, Math.max(0, point.x)),
    y: Math.min(zone.depth, Math.max(0, point.y)),
  }));
  return { ...zone, polygon: isSimplePolygon(polygon) ? polygon : undefined };
}

function normalizeCeilingGeometry(ceiling: Ceiling): Ceiling {
  const normalized = {
    ...ceiling,
    elevation: Math.min(30, Math.max(0.2, Number.isFinite(ceiling.elevation) ? ceiling.elevation : 2.7)),
    thickness: Math.min(2, Math.max(0.005, Number.isFinite(ceiling.thickness) ? ceiling.thickness : 0.06)),
  };
  if (!ceiling.polygon) return normalized;
  const polygon = ceiling.polygon.map((point) => ({
    x: Math.min(ceiling.width, Math.max(0, point.x)),
    y: Math.min(ceiling.depth, Math.max(0, point.y)),
  }));
  return { ...normalized, polygon: isSimplePolygon(polygon) ? polygon : undefined };
}

function signedArea(points: Array<{ x: number; y: number }>): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function segmentsIntersect(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, d: { x: number; y: number }): boolean {
  const orientation = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  const crosses = ((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0));
  if (crosses) return true;
  const onSegment = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) =>
    q.x >= Math.min(p.x, r.x) - 1e-9 && q.x <= Math.max(p.x, r.x) + 1e-9
    && q.y >= Math.min(p.y, r.y) - 1e-9 && q.y <= Math.max(p.y, r.y) + 1e-9;
  return (Math.abs(o1) <= 1e-9 && onSegment(a, c, b))
    || (Math.abs(o2) <= 1e-9 && onSegment(a, d, b))
    || (Math.abs(o3) <= 1e-9 && onSegment(c, a, d))
    || (Math.abs(o4) <= 1e-9 && onSegment(c, b, d));
}

function sanitizeFixtureType(value: unknown): FixtureTypeDefinition | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  return {
    id: str(v.id, uid('fixture_type')),
    name: str(v.name, '什器タイプ'),
    manufacturer: typeof v.manufacturer === 'string' ? v.manufacturer : undefined,
    model: typeof v.model === 'string' ? v.model : undefined,
    width: num(v.width, 1, 0.001, 60),
    depth: num(v.depth, 1, 0.001, 60),
    height: num(v.height, 1, 0.001, 20),
    assetModelId: typeof v.assetModelId === 'string' ? v.assetModelId : undefined,
    unitCostYen: typeof v.unitCostYen === 'number' ? num(v.unitCostYen, 0, 0, 1_000_000_000) : undefined,
    frontClearance: num(v.frontClearance, 0.9, 0, 10),
    sideClearance: num(v.sideClearance, 0.1, 0, 10),
    utilities: Array.isArray(v.utilities) ? v.utilities.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const utility = item as Record<string, unknown>;
      const kind = String(utility.kind);
      if (!['power', 'water', 'drain', 'gas', 'exhaust', 'refrigerant', 'data'].includes(kind)) return [];
      return [{ kind: kind as FixtureTypeDefinition['utilities'][number]['kind'], label: str(utility.label, kind), capacity: typeof utility.capacity === 'number' ? utility.capacity : undefined, unit: typeof utility.unit === 'string' ? utility.unit : undefined }];
    }) : [],
  };
}

function sanitizeMaterial(value: unknown): MaterialDefinition | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const category = String(v.category);
  return {
    id: str(v.id, uid('material')),
    name: str(v.name, 'マテリアル'),
    category: ['floor', 'wall', 'ceiling', 'fixture', 'glass', 'metal', 'custom'].includes(category) ? category as MaterialDefinition['category'] : 'custom',
    baseColor: str(v.baseColor, '#b8b8b8'),
    roughness: num(v.roughness, 0.7, 0, 1),
    metalness: num(v.metalness, 0, 0, 1),
    opacity: num(v.opacity, 1, 0, 1),
    textureScale: num(v.textureScale, 1, 0.01, 100),
    baseColorAssetId: typeof v.baseColorAssetId === 'string' ? v.baseColorAssetId : undefined,
    normalAssetId: typeof v.normalAssetId === 'string' ? v.normalAssetId : undefined,
    unitCostYen: typeof v.unitCostYen === 'number' ? num(v.unitCostYen, 0, 0, 100_000_000) : undefined,
  };
}

function sanitizeAsset(value: unknown): AssetModel | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const mimeType = String(v.mimeType);
  if (!['model/gltf-binary', 'image/png', 'image/jpeg', 'application/pdf', 'image/svg+xml'].includes(mimeType)) return null;
  return {
    id: str(v.id, uid('asset')),
    name: str(v.name, 'アセット'),
    mimeType: mimeType as AssetModel['mimeType'],
    storageKey: str(v.storageKey, ''),
    byteLength: num(v.byteLength, 0, 0, 2_000_000_000),
    updatedAt: str(v.updatedAt, new Date().toISOString()),
  };
}

function sanitizeUnderlay(value: unknown, assetIds: Set<string>, levelIds: Set<string>, fallbackLevelId: string): Underlay | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (typeof v.assetModelId !== 'string' || !assetIds.has(v.assetModelId)) return null;
  return {
    id: str(v.id, uid('underlay')),
    name: str(v.name, '下図'),
    levelId: typeof v.levelId === 'string' && levelIds.has(v.levelId) ? v.levelId : fallbackLevelId,
    assetModelId: v.assetModelId,
    x: num(v.x, 0, -500, 500),
    y: num(v.y, 0, -500, 500),
    scale: num(v.scale, 1, 0.0001, 10000),
    rotation: num(v.rotation, 0, -3600, 3600),
    opacity: num(v.opacity, 0.45, 0, 1),
    visible: v.visible !== false,
    locked: v.locked !== false,
  };
}

function sanitizeViewSettings(value: unknown): ViewSettings {
  if (!value || typeof value !== 'object') return structuredClone(DEFAULT_VIEW_SETTINGS);
  const v = value as Record<string, unknown>;
  const layers = v.layers && typeof v.layers === 'object' ? v.layers as Record<string, unknown> : {};
  const section = v.sectionBox && typeof v.sectionBox === 'object' ? v.sectionBox as Record<string, unknown> : {};
  const defaults = DEFAULT_VIEW_SETTINGS;
  return {
    template: ['work', 'coordination', 'presentation', 'walkthrough'].includes(String(v.template)) ? v.template as ViewSettings['template'] : defaults.template,
    projection: v.projection === 'orthographic' ? 'orthographic' : 'perspective',
    layers: {
      spaces: layers.spaces !== false,
      walls: layers.walls !== false,
      openings: layers.openings !== false,
      ceilings: Boolean(layers.ceilings),
      fixtures: layers.fixtures !== false,
      obstacles: layers.obstacles !== false,
      annotations: layers.annotations !== false,
      underlays: layers.underlays !== false,
    },
    sectionBox: {
      enabled: Boolean(section.enabled),
      minX: num(section.minX, defaults.sectionBox.minX, -1000, 1000),
      maxX: num(section.maxX, defaults.sectionBox.maxX, -1000, 1000),
      minY: num(section.minY, defaults.sectionBox.minY, -1000, 1000),
      maxY: num(section.maxY, defaults.sectionBox.maxY, -1000, 1000),
      minZ: num(section.minZ, defaults.sectionBox.minZ, -1000, 1000),
      maxZ: num(section.maxZ, defaults.sectionBox.maxZ, -1000, 1000),
    },
    showShadows: v.showShadows !== false,
    showEdges: v.showEdges !== false,
    showGrid: v.showGrid !== false,
    exposure: num(v.exposure, defaults.exposure, 0.2, 4),
  };
}

function sanitizePoint(value: unknown, min: number, max: number): { x: number; y: number } | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  return { x: num(v.x, 0, min, max), y: num(v.y, 0, min, max) };
}

export function createInitialDocument(): FloorplanDocument {
  const saved = loadAutosave();
  if (saved) return saved;
  return makeRound12GoldenInitialDocument();
}

/**
 * Explicit repair path. Untouched legacy starters are eligible by default; an authored document
 * requires the opt-in replacement flag plus a separate UI confirmation/recovery snapshot. The
 * source document is never mutated or silently replaced.
 */
export function createInitialDocumentRepairProposal(
  document: Readonly<FloorplanDocument>,
  options: { allowAuthoredReferenceReplacement?: boolean } = {},
): FloorplanDocument | null {
  const eligibility = inspectInitialLayoutRepairEligibility(document);
  if (eligibility.reason === 'already-golden') return null;
  if (!eligibility.eligible && !options.allowAuthoredReferenceReplacement) return null;
  return makeRound12GoldenInitialDocument();
}

function makeRound12GoldenInitialDocument(): FloorplanDocument {
  const source = createRound12GoldenInitialLayoutSource();
  return makeDocument(source.project, source.zones, source.fixtures, source.obstacles, {
    levels: source.levels,
    verticalConnections: source.verticalConnections,
    walls: source.walls,
    openings: source.openings,
  });
}
