import type {
  FacadeSpecification,
  FacadeStyle,
  Level,
  Opening,
  Point,
  StoreProject,
  Wall,
} from '../types';
import { normalizeFacadeSpecification } from './facadeSettings';
import {
  FACADE_MATERIAL_ROLES,
  facadeMaterialProfileId,
  type FacadeMaterialRole,
} from './facadeMaterialProfiles';
import {
  normalizeProjectFootprintV4,
  projectFootprintGeometryKeyV4,
  resolveFootprintSetV4,
  type FootprintValidationCodeV4,
} from './projectFootprintV4';

const MILLIMETRES_PER_METRE = 1_000;
const NORMAL_SCALE = 1_000_000;
const FRONT_FACING_THRESHOLD = 0.25;
const FRONT_ENVELOPE_TOLERANCE_MM = 1;
const EXTERIOR_ALIGNMENT_TOLERANCE_MM = 20;
const GEOMETRY_TOLERANCE_MM = 2;
const FACADE_EDGE_SIGNATURE_PREFIX = 'facade-edge-signature-v1:';
/** Maximum endpoint drift accepted when resolving one physical facade edge between levels. */
export const FACADE_EDGE_IDENTITY_TOLERANCE_MM = 2;

export type FacadeOrientation =
  | 'north'
  | 'north-east'
  | 'east'
  | 'south-east'
  | 'south'
  | 'south-west'
  | 'west'
  | 'north-west';

export type FacadeDesignIssueCode =
  | 'invalid-project'
  | 'invalid-level'
  | 'invalid-footprint'
  | 'duplicate-id'
  | 'invalid-wall'
  | 'invalid-opening'
  | 'unknown-host-wall'
  | 'opening-outside-wall'
  | 'opening-outside-facade'
  | 'overlapping-openings'
  | 'no-frontage'
  | 'stale-primary-edge-id';

export interface FacadeDesignIssue {
  severity: 'error' | 'warning';
  code: FacadeDesignIssueCode;
  path: string;
  message: string;
  sourceCode?: FootprintValidationCodeV4;
}

/** A plan point whose metre value is always derived from the authoritative integer millimetres. */
export interface FacadePlanPoint {
  x: number;
  y: number;
  xMm: number;
  yMm: number;
}

export interface FacadeNormal {
  x: number;
  y: number;
  xPpm: number;
  yPpm: number;
}

export interface FacadeDesignSettings extends Partial<FacadeSpecification> {}

export interface ResolvedFacadeDesignSettings extends FacadeSpecification {
  preferredBayWidthMm: number;
  maximumBayWidthMm: number;
  awningProjectionMm: number;
  signBandHeightMm: number;
  signLetterHeightMm: number;
  plinthHeightMm: number;
  targetGlazingPermille: number;
}

export interface FacadeEdge {
  id: string;
  /** Level-independent persisted identity for the same millimetre-normalized physical edge. */
  signature: string;
  levelId: string;
  /** Persisted resolved set identity; prevents a consumer from mixing base and level override geometry. */
  footprintSetId: string;
  regionId: string;
  /** Base-region lineage for a level override, when authored. */
  sourceRegionId?: string;
  /** The exact persisted ring that owns this edge. */
  ringId: string;
  /** `courtyard` faces the excluded void; `outer` faces outside the building region. */
  ringRole: 'outer' | 'courtyard';
  /** Kept for saved consumers; for courtyard edges this is the containing region's outer ring. */
  outerRingId: string;
  edgeIndex: number;
  start: FacadePlanPoint;
  end: FacadePlanPoint;
  length: number;
  lengthMm: number;
  outwardNormal: FacadeNormal;
  /** Clockwise bearing from model north (-Y); model +Y therefore reports south/180°. */
  bearingDegrees: number;
  bearingMilliDegrees: number;
  orientation: FacadeOrientation;
  isFrontage: boolean;
  isPrimary: boolean;
  openingProjectionIds: string[];
}

export interface FacadeOpeningProjection {
  id: string;
  sourceOpeningId: string;
  sourceWallId: string;
  sourceWallPhase: Wall['phase'];
  edgeId: string;
  kind: Opening['kind'];
  operation: Opening['operation'];
  start: FacadePlanPoint;
  end: FacadePlanPoint;
  startStation: number;
  startStationMm: number;
  endStation: number;
  endStationMm: number;
  width: number;
  widthMm: number;
  nominalWidth: number;
  nominalWidthMm: number;
  bottom: number;
  bottomMm: number;
  top: number;
  topMm: number;
  height: number;
  heightMm: number;
  sillHeight: number;
  sillHeightMm: number;
  /** Only window is explicit glazing in the current saved schema; door glazing is not guessed. */
  knownGlazing: boolean;
}

export interface FacadeBay {
  id: string;
  edgeId: string;
  index: number;
  startStation: number;
  startStationMm: number;
  endStation: number;
  endStationMm: number;
  width: number;
  widthMm: number;
  role: 'solid' | 'opening';
  openingProjectionIds: string[];
}

export interface FacadeMullion {
  id: string;
  edgeId: string;
  index: number;
  station: number;
  stationMm: number;
  point: FacadePlanPoint;
  bottom: number;
  bottomMm: number;
  top: number;
  topMm: number;
  role: 'bay' | 'jamb' | 'combined';
}

export type FacadeAwningProposal =
  | { id: string; enabled: false; reason: 'not-primary' | 'non-base-storey' | 'disabled-by-settings' | 'insufficient-width' | 'insufficient-headroom' }
  | {
    id: string;
    enabled: true;
    startStation: number;
    startStationMm: number;
    endStation: number;
    endStationMm: number;
    width: number;
    widthMm: number;
    projection: number;
    projectionMm: number;
    mountingHeight: number;
    mountingHeightMm: number;
  };

export type FacadeSignBandProposal =
  | { id: string; enabled: false; reason: 'not-primary' | 'non-base-storey' | 'insufficient-headroom' }
  | {
    id: string;
    enabled: true;
    bottom: number;
    bottomMm: number;
    top: number;
    topMm: number;
    height: number;
    heightMm: number;
    signage: FacadeSignageDesign;
  };

/** Dimensioned sign layout; consumers may fit but never guess typography bounds. */
export interface FacadeSignageDesign {
  id: string;
  text: string;
  illumination: FacadeSpecification['signIllumination'];
  safeMarginMm: number;
  verticalSafeMarginMm: number;
  availableWidthMm: number;
  availableHeightMm: number;
  requestedLetterHeightMm: number;
  letterHeightMm: number;
  estimatedTextWidthMm: number;
  fittedTextWidthMm: number;
  fitRatio: number;
  fitPermille: number;
  overflowWarning: boolean;
  warning?: string;
}

export interface FacadeMaterialAssignment {
  role: FacadeMaterialRole;
  profileId: string;
  /** Existing authored colors remain explicit overrides over the PBR preset. */
  authoredTint: string;
}

export interface FacadeMaterialSchedule {
  id: string;
  preset: FacadeSpecification['materialPreset'];
  glassType: FacadeSpecification['glassType'];
  profileIds: string[];
  roles: Record<FacadeMaterialRole, FacadeMaterialAssignment>;
}

export interface FacadePlinthProposal {
  id: string;
  enabled: boolean;
  height: number;
  heightMm: number;
}

/**
 * Envelope role of one elevation. Only street frontage carries the authored storefront glazing
 * target; flanks, rear and courtyards are mostly solid with punched windows, as real shops are.
 */
export type FacadeEnvelopeRole = 'storefront' | 'side' | 'rear' | 'courtyard';

/** Upper bound of the glazing ratio per envelope role (the authored target applies to storefront). */
export const FACADE_ROLE_GLAZING_CAP: Readonly<Record<FacadeEnvelopeRole, number>> = Object.freeze({
  storefront: 1,
  side: 0.2,
  rear: 0.1,
  courtyard: 0.35,
});

export interface FacadeGlazingProposal {
  id: string;
  envelopeRole: FacadeEnvelopeRole;
  facadeAreaMm2: number;
  knownGlazingAreaMm2: number;
  knownGlazingRatio: number;
  knownGlazingPermille: number;
  targetGlazingAreaMm2: number;
  targetGlazingRatio: number;
  targetGlazingPermille: number;
  uncommittedGlazingAreaMm2: number;
}

export interface FacadeElevationDesign {
  id: string;
  edgeId: string;
  regionId: string;
  sourceRegionId?: string;
  ringId: string;
  ringRole: FacadeEdge['ringRole'];
  isPrimary: boolean;
  width: number;
  widthMm: number;
  height: number;
  heightMm: number;
  openings: FacadeOpeningProjection[];
  bays: FacadeBay[];
  mullions: FacadeMullion[];
  signBand: FacadeSignBandProposal;
  awning: FacadeAwningProposal;
  plinth: FacadePlinthProposal;
  glazing: FacadeGlazingProposal;
}

export interface FacadeDesign {
  id: string;
  revisionKey: string;
  sourceFootprintGeometryKey: string;
  projectId: string;
  levelId: string;
  levelElevation: number;
  levelElevationMm: number;
  levelHeight: number;
  levelHeightMm: number;
  storeyRole: FacadeStoreyRole;
  style: FacadeStyle;
  settings: ResolvedFacadeDesignSettings;
  materials: FacadeMaterialSchedule;
  edges: FacadeEdge[];
  openingProjections: FacadeOpeningProjection[];
  facadeElevations: FacadeElevationDesign[];
  primaryFacadeEdge: FacadeEdge;
  primaryFacadeElevation: FacadeElevationDesign;
}

export interface FacadeDesignInput {
  project: StoreProject;
  level: Pick<Level, 'id' | 'elevation' | 'height'>;
  walls: readonly Wall[];
  openings: readonly Opening[];
  /** Explicit all-storey hierarchy; omitted for single-storey/backward-compatible derivations. */
  storeyRole?: FacadeStoreyRole;
  /** A transient override; omitted fields inherit project.facade before normalization. */
  settings?: FacadeDesignSettings;
}

export type FacadeStoreyRole = 'base' | 'middle' | 'top';

/** Shared elevation-order contract for 2D, SVG/DXF, viewport and GLB consumers. */
export function facadeStoreyRoleForLevel(
  levels: readonly Pick<Level, 'id' | 'elevation'>[],
  levelId: string,
): FacadeStoreyRole {
  const ordered = [...levels]
    .filter((level) => typeof level.id === 'string' && level.id.length > 0 && Number.isFinite(level.elevation))
    .sort((first, second) => first.elevation - second.elevation || first.id.localeCompare(second.id));
  const index = ordered.findIndex((level) => level.id === levelId);
  if (index <= 0 || ordered.length <= 1) return 'base';
  return index === ordered.length - 1 ? 'top' : 'middle';
}

export type FacadeDesignResult =
  | { ok: true; design: FacadeDesign; issues: FacadeDesignIssue[] }
  | { ok: false; issues: FacadeDesignIssue[] };

interface IntegerPoint {
  xMm: number;
  yMm: number;
}

interface EdgeGeometry {
  output: Omit<FacadeEdge, 'isFrontage' | 'isPrimary' | 'openingProjectionIds'>;
  start: IntegerPoint;
  end: IntegerPoint;
  dx: number;
  dy: number;
  exactLengthMm: number;
  tangentX: number;
  tangentY: number;
  normalX: number;
  normalY: number;
  frontProjectionMm: number;
  isFrontage: boolean;
}

interface WallGeometry {
  wall: Wall;
  start: IntegerPoint;
  end: IntegerPoint;
  dx: number;
  dy: number;
  exactLengthMm: number;
  lengthMm: number;
  tangentX: number;
  tangentY: number;
  thicknessMm: number;
  baseOffsetMm: number;
  heightMm: number;
}

interface WallEdgeMatch {
  wall: WallGeometry;
  edge: EdgeGeometry;
}

/**
 * Deterministically derives facade elevations from persisted footprint, walls, openings and design
 * settings. Any invalid source-truth geometry returns no partial design.
 */
export function deriveFacadeDesign(input: FacadeDesignInput): FacadeDesignResult {
  const errors: FacadeDesignIssue[] = [];
  const warnings: FacadeDesignIssue[] = [];
  const storeyRole = input.storeyRole ?? 'base';
  if (!input.project || typeof input.project.id !== 'string' || input.project.id.trim().length === 0) {
    errors.push(issue('invalid-project', 'project.id', 'Project id must be a non-empty string.'));
  }
  const levelElevationMm = finiteMillimetres(input.level?.elevation);
  const levelHeightMm = finiteMillimetres(input.level?.height);
  if (!input.level || typeof input.level.id !== 'string' || input.level.id.trim().length === 0
    || levelElevationMm === null || levelHeightMm === null || levelHeightMm <= 0) {
    errors.push(issue('invalid-level', 'level', 'Target level requires a non-empty id, finite elevation and positive height.'));
  }
  if (errors.length > 0 || levelElevationMm === null || levelHeightMm === null) return failed(errors);

  const footprint = normalizeProjectFootprintV4(input.project);
  if (!footprint.ok) {
    return failed(footprint.issues.map((source): FacadeDesignIssue => ({
      severity: 'error',
      code: 'invalid-footprint',
      path: source.path,
      message: source.message,
      sourceCode: source.code,
    })));
  }
  const geometryKeyResult = projectFootprintGeometryKeyV4(footprint.model);
  if (!geometryKeyResult.ok) {
    return failed(geometryKeyResult.issues.map((source): FacadeDesignIssue => ({
      severity: 'error',
      code: 'invalid-footprint',
      path: source.path,
      message: source.message,
      sourceCode: source.code,
    })));
  }
  const footprintSet = resolveFootprintSetV4(footprint.model, input.level.id);
  const edges = buildBoundaryEdges(input.level.id, footprintSet);
  if (edges.length === 0) return failed([issue('no-frontage', 'project.footprint', 'No valid outer edge is available for facade derivation.')]);
  markAutomaticFrontages(edges);

  const wallValidation = validateWalls(input.walls);
  errors.push(...wallValidation.issues);
  const openingValidation = validateOpenings(input.openings, wallValidation.byId);
  errors.push(...openingValidation.issues);
  if (errors.length > 0) return failed(errors);

  const wallMatches = new Map<string, WallEdgeMatch>();
  [...wallValidation.byId.values()]
    .filter((wall) => wall.wall.levelId === input.level.id && wall.wall.phase !== 'demolish')
    .forEach((wall) => {
      const edge = matchWallToOuterEdge(wall, edges);
      if (edge) wallMatches.set(wall.wall.id, { wall, edge });
    });

  const openingProjections = projectOpenings(
    openingValidation.openings,
    wallMatches,
    levelHeightMm,
    errors,
  );
  if (errors.length > 0) return failed(errors);
  errors.push(...validateProjectedOpeningOverlaps(openingProjections));
  if (errors.length > 0) return failed(errors);

  const normalizedSettings = normalizeFacadeSpecification({
    ...(input.project.facade ?? {}),
    ...(input.settings ?? {}),
  });
  const settings = resolvedSettings(normalizedSettings);
  const requestedPrimary = settings.primaryEdgeId
    ? resolvePrimaryFacadeEdge(settings.primaryEdgeId, edges)
    : undefined;
  if (settings.primaryEdgeId && !requestedPrimary) {
    warnings.push({
      severity: 'warning',
      code: 'stale-primary-edge-id',
      path: 'settings.primaryEdgeId',
      message: `Saved primary facade edge ${settings.primaryEdgeId} no longer exists; automatic frontage selection was used.`,
    });
  }
  const primary = requestedPrimary ?? selectAutomaticPrimaryEdge(edges);
  if (!primary) return failed([issue('no-frontage', 'project.footprint', 'No deterministic frontage edge could be selected.')]);

  const projectionsByEdge = groupBy(openingProjections, (opening) => opening.edgeId);
  const finalEdges = edges.map((edge): FacadeEdge => ({
    ...edge.output,
    isFrontage: edge.isFrontage,
    isPrimary: edge.output.id === primary.output.id,
    openingProjectionIds: (projectionsByEdge.get(edge.output.id) ?? []).map((opening) => opening.id),
  }));
  // Every normalized material boundary is an authored envelope surface. Rendering only the
  // automatic frontage silently dropped side/rear faces and every courtyard from 2D/3D/GLB.
  const facadeEdgeIds = new Set(edges.map((edge) => edge.output.id));
  const facadeElevations = edges
    .filter((edge) => facadeEdgeIds.has(edge.output.id))
    .map((edge) => buildFacadeElevation(
      edge,
      projectionsByEdge.get(edge.output.id) ?? [],
      levelHeightMm,
      settings,
      edge.output.id === primary.output.id,
      storeyRole,
    ))
    .sort((first, second) => Number(second.isPrimary) - Number(first.isPrimary)
      || first.regionId.localeCompare(second.regionId)
      || first.edgeId.localeCompare(second.edgeId));
  const primaryFacadeElevation = facadeElevations.find((facade) => facade.isPrimary);
  const primaryFacadeEdge = finalEdges.find((edge) => edge.isPrimary);
  if (!primaryFacadeElevation || !primaryFacadeEdge) {
    return failed([issue('no-frontage', 'project.footprint', 'Primary facade materialization failed.')]);
  }

  const revisionToken = [
    geometryKeyResult.key,
    input.level.id,
    levelElevationMm,
    levelHeightMm,
    storeyRole,
    stableProjectionToken(openingProjections),
    stableSettingsToken(settings),
  ].join('|');
  const materials = buildMaterialSchedule(settings);
  return {
    ok: true,
    issues: sortIssues(warnings),
    design: {
      id: stableId('facade-design', `${input.project.id}|${input.level.id}`),
      revisionKey: stableId('facade-revision', revisionToken),
      sourceFootprintGeometryKey: geometryKeyResult.key,
      projectId: input.project.id,
      levelId: input.level.id,
      levelElevation: metres(levelElevationMm),
      levelElevationMm,
      levelHeight: metres(levelHeightMm),
      levelHeightMm,
      storeyRole,
      style: settings.style,
      settings,
      materials,
      edges: finalEdges,
      openingProjections,
      facadeElevations,
      primaryFacadeEdge,
      primaryFacadeElevation,
    },
  };
}

/** Stable for the same normalized ring edge, irrespective of source array ordering/winding. */
export function createFacadeEdgeId(
  levelId: string,
  regionId: string,
  outerRingId: string,
  start: Point,
  end: Point,
): string {
  const startPoint = integerPoint(start);
  const endPoint = integerPoint(end);
  return stableId(
    'facade-edge',
    `${levelId}|${regionId}|${outerRingId}|${startPoint.xMm},${startPoint.yMm}>${endPoint.xMm},${endPoint.yMm}`,
  );
}

/**
 * Persisted facade-edge identity. Unlike the render/export edge id this intentionally excludes
 * level, region and ring ids so an inherited physical face remains selected across storeys.
 * Endpoints are canonicalized, making the signature independent of source winding and start index.
 */
export function createFacadeEdgeSignature(start: Point, end: Point): string {
  const first = integerPoint(start);
  const second = integerPoint(end);
  const [canonicalStart, canonicalEnd] = compareIntegerPoints(first, second) <= 0
    ? [first, second]
    : [second, first];
  return `${FACADE_EDGE_SIGNATURE_PREFIX}${canonicalStart.xMm},${canonicalStart.yMm}>${canonicalEnd.xMm},${canonicalEnd.yMm}`;
}

function buildBoundaryEdges(
  levelId: string,
  footprintSet: ReturnType<typeof resolveFootprintSetV4>,
): EdgeGeometry[] {
  return footprintSet.regions.flatMap((region): EdgeGeometry[] => {
    const rings = [
      { ring: region.outer, ringRole: 'outer' as const },
      ...region.holes.map((ring) => ({ ring, ringRole: 'courtyard' as const })),
    ];
    return rings.flatMap(({ ring, ringRole }): EdgeGeometry[] => {
      const points = ring.points.map(integerPoint);
      return points.flatMap((start, edgeIndex) => {
      const end = points[(edgeIndex + 1) % points.length];
      const dx = end.xMm - start.xMm;
      const dy = end.yMm - start.yMm;
      const exactLengthMm = Math.hypot(dx, dy);
      if (!Number.isFinite(exactLengthMm) || exactLengthMm < 1) return [];
      const tangentX = dx / exactLengthMm;
      const tangentY = dy / exactLengthMm;
      const normalX = tangentY;
      const normalY = -tangentX;
      const bearingMilliDegrees = bearingForNormal(normalX, normalY);
      return [{
        output: {
          id: createFacadeEdgeId(levelId, region.id, ring.id, pointMetres(start), pointMetres(end)),
          signature: createFacadeEdgeSignature(pointMetres(start), pointMetres(end)),
          levelId,
          footprintSetId: footprintSet.id,
          regionId: region.id,
          ...(region.sourceRegionId ? { sourceRegionId: region.sourceRegionId } : {}),
          ringId: ring.id,
          ringRole,
          outerRingId: region.outer.id,
          edgeIndex,
          start: facadePoint(start),
          end: facadePoint(end),
          length: metres(Math.round(exactLengthMm)),
          lengthMm: Math.round(exactLengthMm),
          outwardNormal: {
            x: normalComponent(normalX),
            y: normalComponent(normalY),
            xPpm: Math.round(normalX * NORMAL_SCALE),
            yPpm: Math.round(normalY * NORMAL_SCALE),
          },
          bearingDegrees: bearingMilliDegrees / 1_000,
          bearingMilliDegrees,
          orientation: orientationForBearing(bearingMilliDegrees),
        },
        start,
        end,
        dx,
        dy,
        exactLengthMm,
        tangentX,
        tangentY,
        normalX,
        normalY,
        frontProjectionMm: Math.max(start.yMm, end.yMm),
        isFrontage: false,
      }];
      });
    });
  });
}

function resolvePrimaryFacadeEdge(
  persistedIdentity: string,
  edges: readonly EdgeGeometry[],
): EdgeGeometry | undefined {
  // Backward compatibility: legacy saves persisted the level-scoped hashed render edge id.
  const legacyExactMatch = edges.find((edge) => edge.output.id === persistedIdentity);
  if (legacyExactMatch) return legacyExactMatch;

  const parsed = parseFacadeEdgeSignature(persistedIdentity);
  if (!parsed) return undefined;
  return edges
    .map((edge) => ({ edge, distance: facadeEdgeIdentityDistanceMm(parsed, edge) }))
    .filter((candidate) => candidate.distance <= FACADE_EDGE_IDENTITY_TOLERANCE_MM)
    .sort((first, second) => first.distance - second.distance
      || first.edge.output.signature.localeCompare(second.edge.output.signature)
      || first.edge.output.id.localeCompare(second.edge.output.id))[0]?.edge;
}

function parseFacadeEdgeSignature(value: string): { start: IntegerPoint; end: IntegerPoint } | undefined {
  if (!value.startsWith(FACADE_EDGE_SIGNATURE_PREFIX)) return undefined;
  const match = /^(-?\d+),(-?\d+)>(-?\d+),(-?\d+)$/.exec(value.slice(FACADE_EDGE_SIGNATURE_PREFIX.length));
  if (!match) return undefined;
  const values = match.slice(1).map(Number);
  if (values.some((item) => !Number.isSafeInteger(item))) return undefined;
  return {
    start: { xMm: values[0], yMm: values[1] },
    end: { xMm: values[2], yMm: values[3] },
  };
}

function facadeEdgeIdentityDistanceMm(
  identity: { start: IntegerPoint; end: IntegerPoint },
  edge: EdgeGeometry,
): number {
  const [edgeStart, edgeEnd] = compareIntegerPoints(edge.start, edge.end) <= 0
    ? [edge.start, edge.end]
    : [edge.end, edge.start];
  return Math.max(
    Math.hypot(identity.start.xMm - edgeStart.xMm, identity.start.yMm - edgeStart.yMm),
    Math.hypot(identity.end.xMm - edgeEnd.xMm, identity.end.yMm - edgeEnd.yMm),
  );
}

function compareIntegerPoints(first: IntegerPoint, second: IntegerPoint): number {
  return first.xMm - second.xMm || first.yMm - second.yMm;
}

function markAutomaticFrontages(edges: EdgeGeometry[]): void {
  const byRegion = groupBy(
    edges.filter((edge) => edge.output.ringRole === 'outer'),
    (edge) => edge.output.regionId,
  );
  byRegion.forEach((regionEdges) => {
    const maximumY = Math.max(...regionEdges.flatMap((edge) => [edge.start.yMm, edge.end.yMm]));
    let candidates = regionEdges.filter((edge) => (
      edge.normalY > FRONT_FACING_THRESHOLD
      && edge.frontProjectionMm >= maximumY - FRONT_ENVELOPE_TOLERANCE_MM
    ));
    if (candidates.length === 0) {
      candidates = [...regionEdges].sort(compareAutomaticFrontage)[0] ? [[...regionEdges].sort(compareAutomaticFrontage)[0]] : [];
    }
    candidates.forEach((edge) => { edge.isFrontage = true; });
  });
}

function compareAutomaticFrontage(first: EdgeGeometry, second: EdgeGeometry): number {
  return second.normalY - first.normalY
    || second.frontProjectionMm - first.frontProjectionMm
    || second.output.lengthMm - first.output.lengthMm
    || first.output.id.localeCompare(second.output.id);
}

function selectAutomaticPrimaryEdge(edges: EdgeGeometry[]): EdgeGeometry | undefined {
  return [...edges]
    .filter((edge) => edge.isFrontage)
    .sort((first, second) => second.frontProjectionMm - first.frontProjectionMm
      || second.output.lengthMm - first.output.lengthMm
      || first.output.id.localeCompare(second.output.id))[0];
}

function validateWalls(walls: readonly Wall[]): { byId: Map<string, WallGeometry>; issues: FacadeDesignIssue[] } {
  const byId = new Map<string, WallGeometry>();
  const issues: FacadeDesignIssue[] = [];
  walls.forEach((wall, index) => {
    const path = `walls[${index}]`;
    if (!wall || typeof wall.id !== 'string' || wall.id.trim().length === 0 || typeof wall.levelId !== 'string' || wall.levelId.trim().length === 0) {
      issues.push(issue('invalid-wall', path, 'Wall requires non-empty id and levelId.'));
      return;
    }
    if (byId.has(wall.id)) {
      issues.push(issue('duplicate-id', `${path}.id`, `Duplicate wall id: ${wall.id}.`));
      return;
    }
    const values = [wall.start?.x, wall.start?.y, wall.end?.x, wall.end?.y, wall.thickness, wall.height, wall.baseOffset];
    if (!values.every((value) => typeof value === 'number' && Number.isFinite(value))
      || wall.thickness < 0 || wall.height <= 0 || wall.baseOffset < 0) {
      issues.push(issue('invalid-wall', path, 'Wall coordinates and dimensions must be finite; thickness/baseOffset cannot be negative and height must be positive.'));
      return;
    }
    const start = integerPoint(wall.start);
    const end = integerPoint(wall.end);
    const dx = end.xMm - start.xMm;
    const dy = end.yMm - start.yMm;
    const exactLengthMm = Math.hypot(dx, dy);
    if (exactLengthMm < 1) {
      issues.push(issue('invalid-wall', path, 'Wall collapses to zero length after millimetre quantization.'));
      return;
    }
    byId.set(wall.id, {
      wall,
      start,
      end,
      dx,
      dy,
      exactLengthMm,
      lengthMm: Math.round(exactLengthMm),
      tangentX: dx / exactLengthMm,
      tangentY: dy / exactLengthMm,
      thicknessMm: Math.round(wall.thickness * MILLIMETRES_PER_METRE),
      baseOffsetMm: Math.round(wall.baseOffset * MILLIMETRES_PER_METRE),
      heightMm: Math.round(wall.height * MILLIMETRES_PER_METRE),
    });
  });
  return { byId, issues: sortIssues(issues) };
}

function validateOpenings(
  openings: readonly Opening[],
  wallsById: Map<string, WallGeometry>,
): { openings: Opening[]; issues: FacadeDesignIssue[] } {
  const issues: FacadeDesignIssue[] = [];
  const seen = new Set<string>();
  const valid: Opening[] = [];
  openings.forEach((opening, index) => {
    const path = `openings[${index}]`;
    if (!opening || typeof opening.id !== 'string' || opening.id.trim().length === 0) {
      issues.push(issue('invalid-opening', path, 'Opening requires a non-empty id.'));
      return;
    }
    if (seen.has(opening.id)) {
      issues.push(issue('duplicate-id', `${path}.id`, `Duplicate opening id: ${opening.id}.`));
      return;
    }
    seen.add(opening.id);
    const wall = wallsById.get(opening.hostWallId);
    if (!wall) {
      issues.push(issue('unknown-host-wall', `${path}.hostWallId`, `Opening ${opening.id} references unknown wall ${opening.hostWallId}.`));
      return;
    }
    const values = [opening.offset, opening.width, opening.height, opening.sillHeight];
    if (!values.every((value) => typeof value === 'number' && Number.isFinite(value))
      || opening.width <= 0 || opening.height <= 0 || opening.sillHeight < 0) {
      issues.push(issue('invalid-opening', path, 'Opening offset/dimensions must be finite, width/height positive and sillHeight non-negative.'));
      return;
    }
    const widthMm = Math.round(opening.width * MILLIMETRES_PER_METRE);
    const offsetMm = Math.round(opening.offset * MILLIMETRES_PER_METRE);
    const startOffsetMm = Math.round(offsetMm - widthMm / 2);
    const endOffsetMm = startOffsetMm + widthMm;
    if (widthMm < 1 || startOffsetMm < -GEOMETRY_TOLERANCE_MM
      || endOffsetMm > wall.lengthMm + GEOMETRY_TOLERANCE_MM) {
      issues.push(issue('opening-outside-wall', path, `Opening ${opening.id} extends outside host wall ${wall.wall.id}.`));
      return;
    }
    const sillHeightMm = Math.round(opening.sillHeight * MILLIMETRES_PER_METRE);
    const heightMm = Math.round(opening.height * MILLIMETRES_PER_METRE);
    if (sillHeightMm + heightMm > wall.heightMm + GEOMETRY_TOLERANCE_MM) {
      issues.push(issue('opening-outside-wall', path, `Opening ${opening.id} exceeds host wall height.`));
      return;
    }
    valid.push(opening);
  });
  return { openings: valid.sort((a, b) => a.id.localeCompare(b.id)), issues: sortIssues(issues) };
}

function matchWallToOuterEdge(wall: WallGeometry, edges: EdgeGeometry[]): EdgeGeometry | undefined {
  const toleranceMm = Math.max(EXTERIOR_ALIGNMENT_TOLERANCE_MM, Math.ceil(wall.thicknessMm / 2) + 2);
  return edges.flatMap((edge) => {
    const parallel = Math.abs(wall.tangentX * edge.tangentX + wall.tangentY * edge.tangentY);
    if (parallel < 0.995) return [];
    const firstDistance = lineDistanceMm(wall.start, edge);
    const secondDistance = lineDistanceMm(wall.end, edge);
    if (firstDistance > toleranceMm || secondDistance > toleranceMm) return [];
    const firstStation = projectStationMm(wall.start, edge);
    const secondStation = projectStationMm(wall.end, edge);
    const overlap = intervalOverlap(
      Math.min(firstStation, secondStation),
      Math.max(firstStation, secondStation),
      0,
      edge.output.lengthMm,
    );
    if (overlap < 1) return [];
    return [{ edge, maximumDistance: Math.max(firstDistance, secondDistance), overlap }];
  }).sort((first, second) => first.maximumDistance - second.maximumDistance
    || second.overlap - first.overlap
    || first.edge.output.id.localeCompare(second.edge.output.id))[0]?.edge;
}

function projectOpenings(
  openings: readonly Opening[],
  wallMatches: Map<string, WallEdgeMatch>,
  levelHeightMm: number,
  issues: FacadeDesignIssue[],
): FacadeOpeningProjection[] {
  const projections: FacadeOpeningProjection[] = [];
  openings.forEach((opening) => {
    const match = wallMatches.get(opening.hostWallId);
    if (!match) return;
    const widthMm = Math.round(opening.width * MILLIMETRES_PER_METRE);
    const offsetMm = Math.round(opening.offset * MILLIMETRES_PER_METRE);
    const wallStartStationMm = Math.max(0, Math.round(offsetMm - widthMm / 2));
    const wallEndStationMm = Math.min(match.wall.lengthMm, wallStartStationMm + widthMm);
    const wallStart = pointAlongWall(match.wall, wallStartStationMm);
    const wallEnd = pointAlongWall(match.wall, wallEndStationMm);
    let startStationMm = Math.round(Math.min(
      projectStationMm(wallStart, match.edge),
      projectStationMm(wallEnd, match.edge),
    ));
    let endStationMm = Math.round(Math.max(
      projectStationMm(wallStart, match.edge),
      projectStationMm(wallEnd, match.edge),
    ));
    if (startStationMm < -GEOMETRY_TOLERANCE_MM
      || endStationMm > match.edge.output.lengthMm + GEOMETRY_TOLERANCE_MM
      || endStationMm - startStationMm < 1) {
      issues.push(issue(
        'opening-outside-facade',
        `openings.${opening.id}`,
        `Opening ${opening.id} cannot be projected wholly onto exterior edge ${match.edge.output.id}.`,
      ));
      return;
    }
    startStationMm = Math.max(0, startStationMm);
    endStationMm = Math.min(match.edge.output.lengthMm, endStationMm);
    const bottomMm = match.wall.baseOffsetMm + Math.round(opening.sillHeight * MILLIMETRES_PER_METRE);
    const heightMm = Math.round(opening.height * MILLIMETRES_PER_METRE);
    const topMm = bottomMm + heightMm;
    if (bottomMm < 0 || topMm > levelHeightMm + GEOMETRY_TOLERANCE_MM) {
      issues.push(issue(
        'opening-outside-facade',
        `openings.${opening.id}`,
        `Opening ${opening.id} falls outside target level elevation height.`,
      ));
      return;
    }
    const start = pointAlongEdge(match.edge, startStationMm);
    const end = pointAlongEdge(match.edge, endStationMm);
    projections.push({
      id: stableId('facade-opening', `${match.edge.output.id}|${opening.id}`),
      sourceOpeningId: opening.id,
      sourceWallId: match.wall.wall.id,
      sourceWallPhase: match.wall.wall.phase,
      edgeId: match.edge.output.id,
      kind: opening.kind,
      operation: opening.operation,
      start: facadePoint(start),
      end: facadePoint(end),
      startStation: metres(startStationMm),
      startStationMm,
      endStation: metres(endStationMm),
      endStationMm,
      width: metres(endStationMm - startStationMm),
      widthMm: endStationMm - startStationMm,
      nominalWidth: metres(widthMm),
      nominalWidthMm: widthMm,
      bottom: metres(bottomMm),
      bottomMm,
      top: metres(topMm),
      topMm,
      height: metres(heightMm),
      heightMm,
      sillHeight: metres(Math.round(opening.sillHeight * MILLIMETRES_PER_METRE)),
      sillHeightMm: Math.round(opening.sillHeight * MILLIMETRES_PER_METRE),
      knownGlazing: opening.kind === 'window',
    });
  });
  return projections.sort((first, second) => first.edgeId.localeCompare(second.edgeId)
    || first.startStationMm - second.startStationMm
    || first.sourceOpeningId.localeCompare(second.sourceOpeningId));
}

function validateProjectedOpeningOverlaps(openings: FacadeOpeningProjection[]): FacadeDesignIssue[] {
  const issues: FacadeDesignIssue[] = [];
  groupBy(openings, (opening) => opening.edgeId).forEach((edgeOpenings) => {
    for (let index = 1; index < edgeOpenings.length; index += 1) {
      const previous = edgeOpenings[index - 1];
      const current = edgeOpenings[index];
      if (current.startStationMm < previous.endStationMm) {
        issues.push(issue(
          'overlapping-openings',
          `openings.${current.sourceOpeningId}`,
          `Openings ${previous.sourceOpeningId} and ${current.sourceOpeningId} overlap on facade edge ${current.edgeId}.`,
        ));
      }
    }
  });
  return sortIssues(issues);
}

function buildFacadeElevation(
  edge: EdgeGeometry,
  openings: FacadeOpeningProjection[],
  heightMm: number,
  settings: ResolvedFacadeDesignSettings,
  isPrimary: boolean,
  storeyRole: FacadeStoreyRole,
): FacadeElevationDesign {
  const id = stableId('facade-elevation', edge.output.id);
  const sortedOpenings = [...openings].sort((a, b) => a.startStationMm - b.startStationMm || a.id.localeCompare(b.id));
  const bays = buildBays(edge, sortedOpenings, settings);
  const highestOpeningTopMm = sortedOpenings.reduce((maximum, opening) => Math.max(maximum, opening.topMm), 0);
  const signBand: FacadeSignBandProposal = !isPrimary
    ? { id: stableId('facade-sign-band', id), enabled: false, reason: 'not-primary' as const }
    : storeyRole !== 'base'
      ? { id: stableId('facade-sign-band', id), enabled: false, reason: 'non-base-storey' as const }
      : buildSignBand(id, edge.output.lengthMm, heightMm, highestOpeningTopMm, settings);
  const awning: FacadeAwningProposal = !isPrimary
    ? { id: stableId('facade-awning', id), enabled: false, reason: 'not-primary' as const }
    : storeyRole !== 'base'
      ? { id: stableId('facade-awning', id), enabled: false, reason: 'non-base-storey' as const }
      : buildAwning(id, edge.output.lengthMm, heightMm, highestOpeningTopMm, settings.awningProjectionMm);
  const plinthHeightMm = storeyRole === 'base' ? Math.min(settings.plinthHeightMm, heightMm) : 0;
  const plinth: FacadePlinthProposal = {
    id: stableId('facade-plinth', edge.output.id),
    enabled: plinthHeightMm > 0,
    height: metres(plinthHeightMm),
    heightMm: plinthHeightMm,
  };
  const mullionTopMm = signBand.enabled ? signBand.bottomMm : heightMm;
  const envelopeRole = facadeEnvelopeRole(edge, isPrimary);
  // Full-height curtain-wall mullions belong to glazed storefronts; mostly solid flanks, rear and
  // courtyard walls read as punched windows, whose frames come from the assembly itself.
  const mullions = envelopeRole === 'storefront'
    ? buildMullions(edge, bays, sortedOpenings, Math.min(plinthHeightMm, mullionTopMm), mullionTopMm)
    : [];
  const facadeAreaMm2 = edge.output.lengthMm * heightMm;
  const knownGlazingAreaMm2 = sortedOpenings
    .filter((opening) => opening.knownGlazing)
    .reduce((area, opening) => area + opening.widthMm * opening.heightMm, 0);
  const targetGlazingRatio = Math.min(settings.targetGlazingRatio, FACADE_ROLE_GLAZING_CAP[envelopeRole]);
  const targetGlazingPermille = Math.round(targetGlazingRatio * 1_000);
  const targetGlazingAreaMm2 = Math.round(facadeAreaMm2 * targetGlazingRatio);
  const glazing: FacadeGlazingProposal = {
    id: stableId('facade-glazing', edge.output.id),
    envelopeRole,
    facadeAreaMm2,
    knownGlazingAreaMm2,
    knownGlazingRatio: facadeAreaMm2 > 0 ? knownGlazingAreaMm2 / facadeAreaMm2 : 0,
    knownGlazingPermille: facadeAreaMm2 > 0 ? Math.round(knownGlazingAreaMm2 / facadeAreaMm2 * 1_000) : 0,
    targetGlazingAreaMm2,
    targetGlazingRatio,
    targetGlazingPermille,
    uncommittedGlazingAreaMm2: Math.max(0, targetGlazingAreaMm2 - knownGlazingAreaMm2),
  };
  return {
    id,
    edgeId: edge.output.id,
    regionId: edge.output.regionId,
    ...(edge.output.sourceRegionId ? { sourceRegionId: edge.output.sourceRegionId } : {}),
    ringId: edge.output.ringId,
    ringRole: edge.output.ringRole,
    isPrimary,
    width: edge.output.length,
    widthMm: edge.output.lengthMm,
    height: metres(heightMm),
    heightMm,
    openings: sortedOpenings,
    bays,
    mullions,
    signBand,
    awning,
    plinth,
    glazing,
  };
}

/**
 * Plan +y is the street (frontage) side. Frontage edges keep the storefront target; an outer edge
 * facing away from the street is rear, anything else on the outer ring is a flank.
 */
function facadeEnvelopeRole(edge: EdgeGeometry, isPrimary: boolean): FacadeEnvelopeRole {
  if (edge.output.ringRole !== 'outer') return 'courtyard';
  if (isPrimary || edge.isFrontage) return 'storefront';
  return edge.normalY < -FRONT_FACING_THRESHOLD ? 'rear' : 'side';
}

function buildBays(
  edge: EdgeGeometry,
  openings: FacadeOpeningProjection[],
  settings: ResolvedFacadeDesignSettings,
): FacadeBay[] {
  const hardBoundaries = [...new Set([
    0,
    edge.output.lengthMm,
    ...openings.flatMap((opening) => [opening.startStationMm, opening.endStationMm]),
  ])].sort((a, b) => a - b);
  const boundaries: number[] = [0];
  for (let index = 1; index < hardBoundaries.length; index += 1) {
    const start = hardBoundaries[index - 1];
    const end = hardBoundaries[index];
    const span = end - start;
    if (span < 1) continue;
    const count = Math.max(
      1,
      Math.ceil(span / settings.maximumBayWidthMm),
      Math.round(span / settings.preferredBayWidthMm),
    );
    for (let division = 1; division <= count; division += 1) {
      boundaries.push(start + Math.floor(span * division / count));
    }
  }
  const uniqueBoundaries = [...new Set(boundaries)].sort((a, b) => a - b);
  return uniqueBoundaries.slice(1).flatMap((endStationMm, index): FacadeBay[] => {
    const startStationMm = uniqueBoundaries[index];
    if (endStationMm <= startStationMm) return [];
    const coveringOpening = openings.find((opening) => (
      opening.startStationMm <= startStationMm && opening.endStationMm >= endStationMm
    ));
    const openingProjectionIds = coveringOpening ? [coveringOpening.id] : [];
    return [{
      id: stableId(
        'facade-bay',
        `${edge.output.id}|${startStationMm}-${endStationMm}|${openingProjectionIds.join(',')}`,
      ),
      edgeId: edge.output.id,
      index,
      startStation: metres(startStationMm),
      startStationMm,
      endStation: metres(endStationMm),
      endStationMm,
      width: metres(endStationMm - startStationMm),
      widthMm: endStationMm - startStationMm,
      role: coveringOpening ? 'opening' : 'solid',
      openingProjectionIds,
    }];
  });
}

function buildMullions(
  edge: EdgeGeometry,
  bays: FacadeBay[],
  openings: FacadeOpeningProjection[],
  bottomMm: number,
  topMm: number,
): FacadeMullion[] {
  const bayStations = new Set(bays.slice(0, -1).map((bay) => bay.endStationMm));
  const jambStations = new Set(openings.flatMap((opening) => [opening.startStationMm, opening.endStationMm]));
  return [...new Set([...bayStations, ...jambStations])]
    .filter((station) => station > 0 && station < edge.output.lengthMm)
    .sort((a, b) => a - b)
    .map((stationMm, index) => {
      const bay = bayStations.has(stationMm);
      const jamb = jambStations.has(stationMm);
      return {
        id: stableId('facade-mullion', `${edge.output.id}|${stationMm}`),
        edgeId: edge.output.id,
        index,
        station: metres(stationMm),
        stationMm,
        point: facadePoint(pointAlongEdge(edge, stationMm)),
        bottom: metres(bottomMm),
        bottomMm,
        top: metres(topMm),
        topMm,
        role: bay && jamb ? 'combined' : jamb ? 'jamb' : 'bay',
      } satisfies FacadeMullion;
    });
}

function buildSignBand(
  facadeId: string,
  widthMm: number,
  heightMm: number,
  highestOpeningTopMm: number,
  settings: ResolvedFacadeDesignSettings,
): FacadeSignBandProposal {
  const id = stableId('facade-sign-band', facadeId);
  const topMm = heightMm;
  const bottomMm = Math.max(highestOpeningTopMm + 100, heightMm - settings.signBandHeightMm);
  if (topMm - bottomMm < 200) return { id, enabled: false, reason: 'insufficient-headroom' };
  const bandHeightMm = topMm - bottomMm;
  return {
    id,
    enabled: true,
    bottom: metres(bottomMm),
    bottomMm,
    top: metres(topMm),
    topMm,
    height: metres(bandHeightMm),
    heightMm: bandHeightMm,
    signage: buildSignage(id, widthMm, bandHeightMm, settings),
  };
}

function buildSignage(
  signBandId: string,
  widthMm: number,
  heightMm: number,
  settings: ResolvedFacadeDesignSettings,
): FacadeSignageDesign {
  const safeMarginMm = Math.min(300, Math.max(100, Math.round(widthMm * 0.03)));
  const verticalSafeMarginMm = Math.min(60, Math.max(25, Math.round(heightMm * 0.08)));
  const availableWidthMm = Math.max(0, widthMm - safeMarginMm * 2);
  const availableHeightMm = Math.max(0, heightMm - verticalSafeMarginMm * 2);
  const requestedLetterHeightMm = settings.signLetterHeightMm;
  const estimatedTextWidthMm = estimateSignTextWidthMm(settings.signText, requestedLetterHeightMm);
  const hasText = estimatedTextWidthMm > 0;
  const widthFit = estimatedTextWidthMm > 0 ? availableWidthMm / estimatedTextWidthMm : 1;
  const heightFit = hasText && requestedLetterHeightMm > 0 ? availableHeightMm / requestedLetterHeightMm : 1;
  const fitRatio = Math.min(1, widthFit, heightFit);
  const fitPermille = Math.max(0, Math.min(1_000, Math.floor(fitRatio * 1_000)));
  const letterHeightMm = Math.floor(requestedLetterHeightMm * fitPermille / 1_000);
  const fittedTextWidthMm = Math.floor(estimatedTextWidthMm * fitPermille / 1_000);
  const overflowWarning = fitPermille < 1_000;
  return {
    // Identity follows the physical sign band; content edits are tracked by the design revision.
    id: stableId('facade-signage', signBandId),
    text: settings.signText,
    illumination: settings.signIllumination,
    safeMarginMm,
    verticalSafeMarginMm,
    availableWidthMm,
    availableHeightMm,
    requestedLetterHeightMm,
    letterHeightMm,
    estimatedTextWidthMm,
    fittedTextWidthMm,
    fitRatio: fitPermille / 1_000,
    fitPermille,
    overflowWarning,
    ...(overflowWarning ? {
      warning: `サイン文字${estimatedTextWidthMm}×${requestedLetterHeightMm}mmに対し、安全余白内の収まり率は${fitPermille / 10}%です。`,
    } : {}),
  };
}

function estimateSignTextWidthMm(text: string, letterHeightMm: number): number {
  const glyphs = [...text];
  if (glyphs.length === 0 || letterHeightMm <= 0) return 0;
  const emPermille = glyphs.reduce((sum, glyph) => sum + signGlyphWidthPermille(glyph), 0)
    + Math.max(0, glyphs.length - 1) * 80;
  return Math.round(letterHeightMm * emPermille / 1_000);
}

function signGlyphWidthPermille(glyph: string): number {
  if (/\s/u.test(glyph)) return 340;
  if (/^[\u0021-\u007e]$/u.test(glyph)) return /[MW@#%&]/u.test(glyph) ? 820 : /[ilI1.,'`:;]/u.test(glyph) ? 340 : 620;
  const codePoint = glyph.codePointAt(0) ?? 0;
  return codePoint >= 0x2e80 ? 1_000 : 700;
}

function buildMaterialSchedule(settings: ResolvedFacadeDesignSettings): FacadeMaterialSchedule {
  const authoredTints: Record<FacadeMaterialRole, string> = {
    panel: settings.panelColor,
    frame: settings.frameColor,
    accent: settings.accentColor,
    glass: settings.glassTint,
    gasket: settings.frameColor,
    metal: settings.accentColor,
    soffit: settings.panelColor,
  };
  const roles = Object.fromEntries(FACADE_MATERIAL_ROLES.map((role) => [role, {
    role,
    profileId: facadeMaterialProfileId(settings.materialPreset, role, settings.glassType),
    authoredTint: authoredTints[role],
  }])) as Record<FacadeMaterialRole, FacadeMaterialAssignment>;
  const profileIds = FACADE_MATERIAL_ROLES.map((role) => roles[role].profileId);
  return {
    id: stableId('facade-material-schedule', `${settings.materialPreset}|${settings.glassType}|${profileIds.join('|')}`),
    preset: settings.materialPreset,
    glassType: settings.glassType,
    profileIds,
    roles,
  };
}

function buildAwning(
  facadeId: string,
  widthMm: number,
  heightMm: number,
  highestOpeningTopMm: number,
  projectionMm: number,
): FacadeAwningProposal {
  const id = stableId('facade-awning', facadeId);
  if (projectionMm <= 0) return { id, enabled: false, reason: 'disabled-by-settings' };
  const insetMm = Math.min(150, Math.floor((widthMm - 1) / 2));
  const startStationMm = Math.max(0, insetMm);
  const endStationMm = Math.min(widthMm, widthMm - insetMm);
  if (endStationMm - startStationMm < 600) return { id, enabled: false, reason: 'insufficient-width' };
  const minimumMountingHeightMm = Math.max(2_200, highestOpeningTopMm + 150);
  const maximumMountingHeightMm = heightMm - 100;
  if (maximumMountingHeightMm < minimumMountingHeightMm) {
    return { id, enabled: false, reason: 'insufficient-headroom' };
  }
  const mountingHeightMm = Math.min(2_450, maximumMountingHeightMm);
  return {
    id,
    enabled: true,
    startStation: metres(startStationMm),
    startStationMm,
    endStation: metres(endStationMm),
    endStationMm,
    width: metres(endStationMm - startStationMm),
    widthMm: endStationMm - startStationMm,
    projection: metres(projectionMm),
    projectionMm,
    mountingHeight: metres(mountingHeightMm),
    mountingHeightMm,
  };
}

function resolvedSettings(settings: FacadeSpecification): ResolvedFacadeDesignSettings {
  return {
    ...settings,
    preferredBayWidthMm: Math.round(settings.preferredBayWidth * MILLIMETRES_PER_METRE),
    maximumBayWidthMm: Math.round(settings.maximumBayWidth * MILLIMETRES_PER_METRE),
    awningProjectionMm: Math.round(settings.awningProjection * MILLIMETRES_PER_METRE),
    signBandHeightMm: Math.round(settings.signBandHeight * MILLIMETRES_PER_METRE),
    signLetterHeightMm: Math.round(settings.signLetterHeight * MILLIMETRES_PER_METRE),
    plinthHeightMm: Math.round(settings.plinthHeight * MILLIMETRES_PER_METRE),
    targetGlazingPermille: Math.round(settings.targetGlazingRatio * 1_000),
  };
}

function stableProjectionToken(openings: FacadeOpeningProjection[]): string {
  return openings.map((opening) => [
    opening.sourceOpeningId,
    opening.sourceWallId,
    opening.edgeId,
    opening.startStationMm,
    opening.endStationMm,
    opening.bottomMm,
    opening.topMm,
    opening.kind,
    opening.operation,
  ].join(':')).join('|');
}

function stableSettingsToken(settings: ResolvedFacadeDesignSettings): string {
  return JSON.stringify([
    settings.style,
    settings.materialPreset,
    settings.glassType,
    settings.preferredBayWidthMm,
    settings.maximumBayWidthMm,
    settings.awningProjectionMm,
    settings.signBandHeightMm,
    settings.signText,
    settings.signIllumination,
    settings.signLetterHeightMm,
    settings.plinthHeightMm,
    settings.targetGlazingPermille,
    settings.primaryEdgeId ?? '',
    settings.frameColor,
    settings.panelColor,
    settings.accentColor,
    settings.glassTint,
    ...(settings.authoredAccentTintV1 ? ['authored-accent-color-v1'] : []),
  ]);
}

function pointAlongWall(wall: WallGeometry, stationMm: number): IntegerPoint {
  return {
    xMm: Math.round(wall.start.xMm + wall.tangentX * stationMm),
    yMm: Math.round(wall.start.yMm + wall.tangentY * stationMm),
  };
}

function pointAlongEdge(edge: EdgeGeometry, stationMm: number): IntegerPoint {
  return {
    xMm: Math.round(edge.start.xMm + edge.tangentX * stationMm),
    yMm: Math.round(edge.start.yMm + edge.tangentY * stationMm),
  };
}

function projectStationMm(point: IntegerPoint, edge: EdgeGeometry): number {
  return (point.xMm - edge.start.xMm) * edge.tangentX + (point.yMm - edge.start.yMm) * edge.tangentY;
}

function lineDistanceMm(point: IntegerPoint, edge: EdgeGeometry): number {
  return Math.abs((point.xMm - edge.start.xMm) * edge.normalX + (point.yMm - edge.start.yMm) * edge.normalY);
}

function intervalOverlap(startA: number, endA: number, startB: number, endB: number): number {
  return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
}

function integerPoint(point: Point): IntegerPoint {
  return {
    xMm: Math.round(point.x * MILLIMETRES_PER_METRE),
    yMm: Math.round(point.y * MILLIMETRES_PER_METRE),
  };
}

function pointMetres(point: IntegerPoint): Point {
  return { x: metres(point.xMm), y: metres(point.yMm) };
}

function facadePoint(point: IntegerPoint): FacadePlanPoint {
  return { x: metres(point.xMm), y: metres(point.yMm), ...point };
}

function finiteMillimetres(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.round(value * MILLIMETRES_PER_METRE)
    : null;
}

function metres(millimetres: number): number {
  return millimetres / MILLIMETRES_PER_METRE;
}

function normalComponent(value: number): number {
  return Math.round(value * NORMAL_SCALE) / NORMAL_SCALE;
}

function bearingForNormal(x: number, y: number): number {
  const degrees = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees * 1_000) % 360_000;
}

function orientationForBearing(bearingMilliDegrees: number): FacadeOrientation {
  const orientations: FacadeOrientation[] = [
    'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west',
  ];
  return orientations[Math.round(bearingMilliDegrees / 45_000) % orientations.length];
}

function stableId(prefix: string, value: string): string {
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ (code + index), 0x85ebca6b);
  }
  return `${prefix}-${(first >>> 0).toString(36).padStart(7, '0')}${(second >>> 0).toString(36).padStart(7, '0')}`;
}

function issue(code: FacadeDesignIssueCode, path: string, message: string): FacadeDesignIssue {
  return { severity: 'error', code, path, message };
}

function failed(issues: FacadeDesignIssue[]): FacadeDesignResult {
  return { ok: false, issues: sortIssues(issues) };
}

function sortIssues(issues: FacadeDesignIssue[]): FacadeDesignIssue[] {
  return [...issues].sort((first, second) => first.path.localeCompare(second.path)
    || first.code.localeCompare(second.code)
    || first.message.localeCompare(second.message));
}

function groupBy<T>(values: readonly T[], key: (value: T) => string): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  values.forEach((value) => {
    const token = key(value);
    const existing = grouped.get(token);
    if (existing) existing.push(value);
    else grouped.set(token, [value]);
  });
  return grouped;
}
