import type {
  ElevatorSpecification,
  Level,
  StairConstructionType,
  StairSpecification,
  VerticalConnection,
  VerticalConnectionDirection,
} from '../types';
import {
  DEFAULT_ELEVATOR_SPECIFICATION,
  DEFAULT_STAIR_SPECIFICATION,
} from './verticalConnections';

const MILLIMETRES_PER_METRE = 1_000;
const MAX_ABSOLUTE_METRIC_MM = 10_000_000;

export interface VerticalCirculationPolicy {
  preferredRiserHeightMm: number;
  maximumRiserHeightMm: number;
  minimumRiserHeightMm: number;
  minimumTreadDepthMm: number;
  maximumRisersPerFlight: number;
  maximumRisersPerConnection: number;
  minimumEgressWidthMm: number;
  minimumLandingDepthMm: number;
  minimumHeadroomMm: number;
  floorStructureAllowanceMm: number;
  minimumGuardHeightMm: number;
  stairWellGapMm: number;
  maximumStairSlopeDegrees: number;
  minimumComfortFormulaMm: number;
  maximumComfortFormulaMm: number;
  minimumVerticalRiseMm: number;
  elevatorStructuralAllowanceMm: number;
  maximumElevatorShaftDriftMm: number;
  minimumAccessibleDoorWidthMm: number;
  minimumAccessibleCarWidthMm: number;
  minimumAccessibleCarDepthMm: number;
  minimumAccessibleLobbyDepthMm: number;
  minimumElevatorDoorHeightMm: number;
  minimumElevatorCarHeightMm: number;
  minimumElevatorPitDepthMm: number;
  minimumElevatorOverrunHeightMm: number;
  minimumElevatorSillDepthMm: number;
  maximumElevatorSillGapMm: number;
  minimumElevatorDoorHeaderMm: number;
}

/**
 * Conservative planning gates, not a jurisdiction-specific code determination.
 * Callers can inject project/code-review values without changing the deterministic kernel.
 */
export const DEFAULT_VERTICAL_CIRCULATION_POLICY: Readonly<VerticalCirculationPolicy> = Object.freeze({
  preferredRiserHeightMm: 170,
  maximumRiserHeightMm: 180,
  minimumRiserHeightMm: 100,
  minimumTreadDepthMm: 280,
  maximumRisersPerFlight: 12,
  maximumRisersPerConnection: 1_000,
  minimumEgressWidthMm: 1_200,
  minimumLandingDepthMm: 1_200,
  minimumHeadroomMm: 2_100,
  floorStructureAllowanceMm: 200,
  minimumGuardHeightMm: 1_100,
  stairWellGapMm: 100,
  maximumStairSlopeDegrees: 38,
  minimumComfortFormulaMm: 600,
  maximumComfortFormulaMm: 650,
  minimumVerticalRiseMm: 500,
  elevatorStructuralAllowanceMm: 300,
  maximumElevatorShaftDriftMm: 20,
  minimumAccessibleDoorWidthMm: 900,
  minimumAccessibleCarWidthMm: 1_100,
  minimumAccessibleCarDepthMm: 1_400,
  minimumAccessibleLobbyDepthMm: 1_500,
  minimumElevatorDoorHeightMm: 2_000,
  minimumElevatorCarHeightMm: 2_100,
  minimumElevatorPitDepthMm: 1_200,
  minimumElevatorOverrunHeightMm: 3_500,
  minimumElevatorSillDepthMm: 120,
  maximumElevatorSillGapMm: 35,
  minimumElevatorDoorHeaderMm: 150,
});

export type VerticalCirculationIssueSeverity = 'error' | 'warning' | 'info';

export type VerticalCirculationIssueCode =
  | 'vertical.connection.id.missing'
  | 'vertical.connection.id.duplicate'
  | 'vertical.connection.kind.invalid'
  | 'vertical.connection.direction.invalid'
  | 'vertical.levels.insufficient'
  | 'vertical.level.id.duplicate'
  | 'vertical.level.missing'
  | 'vertical.level.metric.invalid'
  | 'vertical.level.height.mismatch'
  | 'vertical.level.elevation.duplicate'
  | 'vertical.stop.invalid'
  | 'vertical.stop.duplicate'
  | 'vertical.stop.endpoint-missing'
  | 'vertical.point.invalid'
  | 'vertical.rise.insufficient'
  | 'vertical.intermediate-levels.inferred'
  | 'vertical.direction.one-way'
  | 'vertical.egress.disconnected'
  | 'vertical.accessible.disconnected'
  | 'stair.specification.missing'
  | 'stair.specification.invalid'
  | 'stair.riser-count.recalculated'
  | 'stair.riser.too-high'
  | 'stair.riser.too-low'
  | 'stair.tread.too-shallow'
  | 'stair.slope.too-steep'
  | 'stair.proportion.outside-comfort'
  | 'stair.width.egress'
  | 'stair.landing.too-shallow'
  | 'stair.guard.too-low'
  | 'stair.headroom.insufficient'
  | 'stair.envelope.inferred'
  | 'stair.envelope.insufficient'
  | 'stair.accessibility.unsupported'
  | 'stair.complexity.exceeded'
  | 'stair.stop.intermediate-required'
  | 'elevator.specification.missing'
  | 'elevator.specification.invalid'
  | 'elevator.shaft.misaligned'
  | 'elevator.shaft.car-clearance'
  | 'elevator.shaft.door-clearance'
  | 'elevator.envelope.inferred'
  | 'elevator.envelope.insufficient'
  | 'elevator.accessibility.not-designated'
  | 'elevator.accessibility.door'
  | 'elevator.accessibility.car'
  | 'elevator.accessibility.lobby'
  | 'elevator.door.height'
  | 'elevator.door.headroom'
  | 'elevator.car.height'
  | 'elevator.pit.insufficient'
  | 'elevator.overrun.insufficient'
  | 'elevator.sill.depth'
  | 'elevator.sill.gap';

export interface VerticalCirculationIssue {
  code: VerticalCirculationIssueCode;
  severity: VerticalCirculationIssueSeverity;
  /** A fatal issue means no renderable/constructible design is returned. */
  fatal: boolean;
  message: string;
  connectionId?: string;
  levelId?: string;
}

export interface VerticalPointMm {
  xMm: number;
  yMm: number;
}

export interface VerticalFootprintMm {
  center: VerticalPointMm;
  widthMm: number;
  depthMm: number;
  /** Rotation of the local width axis, in thousandths of one degree. */
  rotationMilliDegrees: number;
  polygon: readonly [VerticalPointMm, VerticalPointMm, VerticalPointMm, VerticalPointMm];
}

export interface VerticalShaftDesign {
  id: string;
  baseElevationMm: number;
  heightMm: number;
  requiredFootprint: VerticalFootprintMm;
  /** Explicit connection width/depth, or requiredFootprint when legacy data omitted them. */
  envelopeFootprint: VerticalFootprintMm;
  envelopeWasInferred: boolean;
}

export interface VerticalLandingDesign {
  id: string;
  kind: 'floor' | 'intermediate' | 'lobby';
  levelId?: string;
  elevationMm: number;
  point: VerticalPointMm;
  footprint: VerticalFootprintMm;
}

export interface VerticalTravelDesign {
  canTravelUp: boolean;
  canTravelDown: boolean;
  sourceDirection: VerticalConnectionDirection;
}

export interface VerticalServedLevel {
  levelId: string;
  name: string;
  elevationMm: number;
  point: VerticalPointMm;
  role: 'from' | 'intermediate' | 'to';
}

interface VerticalConnectionDesignBase {
  id: string;
  sourceConnectionId: string;
  sourceName: string;
  kind: VerticalConnection['kind'];
  fromLevelId: string;
  toLevelId: string;
  totalRiseMm: number;
  /** Every floor plane crossed by the shaft, including non-stop EV floors. */
  traversedLevels: VerticalServedLevel[];
  /** Floors with an authored landing/door and a graph connection. */
  servedLevels: VerticalServedLevel[];
  travel: VerticalTravelDesign;
  accessible: boolean;
  shaft: VerticalShaftDesign;
  landings: VerticalLandingDesign[];
}

export interface StairFlightDesign {
  id: string;
  segmentId: string;
  index: number;
  direction: 'forward' | 'return';
  riserCount: number;
  treadCount: number;
  riserScheduleMm: number[];
  riseMm: number;
  runMm: number;
  startElevationMm: number;
  endElevationMm: number;
}

export interface StairHeadroomDesign {
  requiredMm: number;
  /** Exact FL-to-FL rise from level elevations, never the editable display height. */
  availableStoryHeightMm: number;
  structuralAllowanceMm: number;
  availableClearHeightMm: number;
  marginMm: number;
  requiredOpeningLengthMm: number;
  availableOpeningLengthMm: number;
  firstOpenRiserIndex: number;
}

export interface StairStorySegmentDesign {
  id: string;
  lowerLevelId: string;
  upperLevelId: string;
  totalRiseMm: number;
  riserCount: number;
  actualRiserMm: number;
  minimumRiserMm: number;
  maximumRiserMm: number;
  treadMm: number;
  totalRunMm: number;
  slopeDegrees: number;
  flights: StairFlightDesign[];
  intermediateLandingIds: string[];
  headroom: StairHeadroomDesign;
}

export interface StairVerticalConnectionDesign extends VerticalConnectionDesignBase {
  kind: 'stair';
  layout: 'u-return';
  constructionType: StairConstructionType;
  clearWidthMm: number;
  treadMm: number;
  landingDepthMm: number;
  guardHeightMm: number;
  riserCount: number;
  actualRiserMm: number;
  totalRunMm: number;
  segments: StairStorySegmentDesign[];
}

export interface ElevatorVerticalConnectionDesign extends VerticalConnectionDesignBase {
  kind: 'elevator';
  servedElevationsMm: number[];
  shaftVerticalExtent: {
    baseElevationMm: number;
    topElevationMm: number;
    heightMm: number;
  };
  pit: {
    id: string;
    depthMm: number;
    baseElevationMm: number;
    topElevationMm: number;
  };
  overrun: {
    id: string;
    heightMm: number;
    baseElevationMm: number;
    topElevationMm: number;
  };
  car: {
    widthMm: number;
    depthMm: number;
    heightMm: number;
    horizontalStructuralClearanceMm: number;
    longitudinalStructuralClearanceMm: number;
  };
  door: {
    clearWidthMm: number;
    clearHeightMm: number;
    headerHeightMm: number;
    sillDepthMm: number;
    sillGapMm: number;
    side: 'front';
  };
  lobby: {
    clearDepthMm: number;
    landingIds: string[];
  };
  stops: ElevatorStopDesign[];
}

export interface ElevatorStopDesign {
  id: string;
  levelId: string;
  levelName: string;
  elevationMm: number;
  point: VerticalPointMm;
  landingId: string;
  doorId: string;
  sillId: string;
  role: 'terminal-low' | 'intermediate' | 'terminal-high';
}

export type VerticalConnectionDesign =
  | StairVerticalConnectionDesign
  | ElevatorVerticalConnectionDesign;

export interface StairVerticalConnectionProposal {
  kind: 'stair';
  sourceConnectionId: string;
  layout: 'u-return';
  widthMm: number;
  depthMm: number;
  totalRiseMm: number;
  riserCount: number;
  actualRiserMm: number;
  flightRiserCounts: number[];
  connectionPatch: {
    width: number;
    depth: number;
    accessible: false;
    stairSpecification: StairSpecification;
    elevatorSpecification: undefined;
  };
}

export interface ElevatorVerticalConnectionProposal {
  kind: 'elevator';
  sourceConnectionId: string;
  widthMm: number;
  depthMm: number;
  servedElevationsMm: number[];
  connectionPatch: {
    width: number;
    depth: number;
    accessible: true;
    stairSpecification: undefined;
    elevatorSpecification: ElevatorSpecification;
  };
}

export type VerticalConnectionAutoProposal =
  | StairVerticalConnectionProposal
  | ElevatorVerticalConnectionProposal;

interface VerticalConnectionDesignResultBase {
  connectionId: string;
  issues: VerticalCirculationIssue[];
  proposal?: VerticalConnectionAutoProposal;
}

export interface ValidVerticalConnectionDesignResult extends VerticalConnectionDesignResultBase {
  ok: true;
  design: VerticalConnectionDesign;
}

export interface InvalidVerticalConnectionDesignResult extends VerticalConnectionDesignResultBase {
  ok: false;
  design?: never;
}

export type VerticalConnectionDesignResult =
  | ValidVerticalConnectionDesignResult
  | InvalidVerticalConnectionDesignResult;

export interface VerticalConnectivityResult {
  dischargeLevelIds: string[];
  reachableLevelIds: string[];
  disconnectedLevelIds: string[];
}

export interface VerticalCirculationDesignReport {
  /** False only when at least one input/geometry is unsafe to materialize. */
  ok: boolean;
  results: VerticalConnectionDesignResult[];
  designs: VerticalConnectionDesign[];
  proposals: VerticalConnectionAutoProposal[];
  issues: VerticalCirculationIssue[];
  evacuation: VerticalConnectivityResult;
  accessibility: VerticalConnectivityResult;
}

export type VerticalFootprintConflictRuleId =
  | 'geometry.vertical.required-footprint-overlap'
  | 'geometry.vertical.required-footprint-clearance';

export interface VerticalFootprintConflict {
  /** Stable for the rule, served level and sorted pair of source connection IDs. */
  id: string;
  ruleId: VerticalFootprintConflictRuleId;
  severity: 'error' | 'warning';
  levelId: string;
  sourceSelection: {
    type: 'vertical-connection';
    id: string;
    relatedIds: string[];
  };
  sourceConnectionIds: readonly [string, string];
  sourceKinds: readonly [VerticalConnection['kind'], VerticalConnection['kind']];
  /** Positive only for a real area overlap; edge/point contact stays zero. */
  overlapAreaMm2: number;
  /** Integer-mm conservative clearance. Zero includes permitted boundary contact. */
  clearanceMm: number;
}

interface ServedRequiredFootprint {
  sourceConnectionId: string;
  sourceKind: VerticalConnection['kind'];
  sourceRole: VerticalLevelFootprintRole;
  levelId: string;
  polygon: readonly VerticalPointMm[];
}

interface ServedFootprintGroup {
  sourceConnectionId: string;
  sourceKind: VerticalConnection['kind'];
  levelId: string;
  footprints: readonly ServedRequiredFootprint[];
}

export type VerticalLevelFootprintRole = 'shaft-envelope' | 'floor-landing' | 'lobby';

export interface VerticalLevelFootprint {
  id: string;
  sourceDesignId: string;
  sourceConnectionId: string;
  sourceKind: VerticalConnection['kind'];
  sourceRole: VerticalLevelFootprintRole;
  levelId: string;
  footprint: VerticalFootprintMm;
}

/**
 * Resolves every level-bound footprint from the construction design. Shaft envelopes are
 * translated from the design centre to each served-level point; authored floor landings and
 * elevator lobbies retain their resolver-authored level geometry.
 */
export function resolveVerticalLevelFootprints(
  designs: readonly VerticalConnectionDesign[],
): VerticalLevelFootprint[] {
  return designs.flatMap<VerticalLevelFootprint>((design) => {
    const shaftFootprints = (design.traversedLevels ?? design.servedLevels).map((servedLevel): VerticalLevelFootprint => ({
      id: stableChildId(design.shaft.id, 'served-level', servedLevel.levelId),
      sourceDesignId: design.id,
      sourceConnectionId: design.sourceConnectionId,
      sourceKind: design.kind,
      sourceRole: 'shaft-envelope',
      levelId: servedLevel.levelId,
      footprint: translateFootprint(design.shaft.envelopeFootprint, servedLevel.point),
    }));
    const landingFootprints = design.landings.flatMap<VerticalLevelFootprint>((landing) => {
      if (!landing.levelId || (landing.kind !== 'floor' && landing.kind !== 'lobby')) return [];
      return [{
        id: landing.id,
        sourceDesignId: design.id,
        sourceConnectionId: design.sourceConnectionId,
        sourceKind: design.kind,
        sourceRole: landing.kind === 'lobby' ? 'lobby' : 'floor-landing',
        levelId: landing.levelId,
        footprint: landing.footprint,
      }];
    });
    return [...shaftFootprints, ...landingFootprints];
  }).sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.sourceConnectionId.localeCompare(second.sourceConnectionId)
    || first.sourceRole.localeCompare(second.sourceRole)
    || first.id.localeCompare(second.id)
  ));
}

function translateFootprint(source: VerticalFootprintMm, center: VerticalPointMm): VerticalFootprintMm {
  const offsetX = center.xMm - source.center.xMm;
  const offsetY = center.yMm - source.center.yMm;
  const translate = (point: VerticalPointMm): VerticalPointMm => ({
    xMm: point.xMm + offsetX,
    yMm: point.yMm + offsetY,
  });
  return {
    ...source,
    center: { ...center },
    polygon: [translate(source.polygon[0]), translate(source.polygon[1]), translate(source.polygon[2]), translate(source.polygon[3])],
  };
}

/**
 * Finds conflicts between every resolved stair/elevator footprint on each served level. Shaft
 * envelopes, floor landings and elevator lobbies all participate, including cross-role pairs.
 * All source points have already passed through the resolver's integer-mm quantizer. Touching
 * boundaries are permitted as geometry but remain a zero-clearance warning.
 */
export function findVerticalRequiredFootprintConflicts(
  designs: readonly VerticalConnectionDesign[],
  minimumClearanceMm = 300,
): VerticalFootprintConflict[] {
  const clearanceGateMm = Number.isFinite(minimumClearanceMm)
    ? Math.max(0, Math.round(minimumClearanceMm))
    : 300;
  const footprints = resolveVerticalLevelFootprints(designs).map<ServedRequiredFootprint>((footprint) => ({
    sourceConnectionId: footprint.sourceConnectionId,
    sourceKind: footprint.sourceKind,
    sourceRole: footprint.sourceRole,
    levelId: footprint.levelId,
    polygon: footprint.footprint.polygon,
  })).sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.sourceConnectionId.localeCompare(second.sourceConnectionId)
    || first.sourceRole.localeCompare(second.sourceRole)
  ));

  const grouped = new Map<string, ServedFootprintGroup>();
  footprints.forEach((footprint) => {
    const key = `${footprint.levelId}\u0000${footprint.sourceConnectionId}`;
    const current = grouped.get(key);
    if (current) {
      grouped.set(key, { ...current, footprints: [...current.footprints, footprint] });
      return;
    }
    grouped.set(key, {
      sourceConnectionId: footprint.sourceConnectionId,
      sourceKind: footprint.sourceKind,
      levelId: footprint.levelId,
      footprints: [footprint],
    });
  });
  const footprintGroups = [...grouped.values()].sort((first, second) => (
    first.levelId.localeCompare(second.levelId)
    || first.sourceConnectionId.localeCompare(second.sourceConnectionId)
  ));

  const conflicts: VerticalFootprintConflict[] = [];
  for (let firstIndex = 0; firstIndex < footprintGroups.length; firstIndex += 1) {
    const first = footprintGroups[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < footprintGroups.length; secondIndex += 1) {
      const second = footprintGroups[secondIndex];
      if (second.levelId !== first.levelId) {
        if (second.levelId.localeCompare(first.levelId) > 0) break;
        continue;
      }
      if (second.sourceConnectionId === first.sourceConnectionId) continue;
      let overlapArea = 0;
      let positiveAreaOverlap = false;
      let clearanceSquared = Number.POSITIVE_INFINITY;
      first.footprints.forEach((firstFootprint) => {
        second.footprints.forEach((secondFootprint) => {
          if (convexPolygonsHavePositiveAreaOverlap(firstFootprint.polygon, secondFootprint.polygon)) {
            positiveAreaOverlap = true;
            overlapArea = Math.max(
              overlapArea,
              convexIntersectionAreaMm2(firstFootprint.polygon, secondFootprint.polygon),
            );
            return;
          }
          clearanceSquared = Math.min(
            clearanceSquared,
            polygonClearanceSquaredMm(firstFootprint.polygon, secondFootprint.polygon),
          );
        });
      });
      if (positiveAreaOverlap) clearanceSquared = 0;
      const belowClearanceGate = !positiveAreaOverlap
        && clearanceGateMm > 0
        && clearanceSquared < clearanceGateMm * clearanceGateMm;
      if (!positiveAreaOverlap && !belowClearanceGate) continue;

      const ordered = [first, second].sort((left, right) => left.sourceConnectionId.localeCompare(right.sourceConnectionId));
      const ruleId: VerticalFootprintConflictRuleId = positiveAreaOverlap
        ? 'geometry.vertical.required-footprint-overlap'
        : 'geometry.vertical.required-footprint-clearance';
      const clearanceMm = positiveAreaOverlap ? 0 : Math.floor(Math.sqrt(Math.max(0, clearanceSquared)) + 1e-9);
      conflicts.push({
        id: `vfc_${fnv1a(`${ruleId}|${first.levelId}|${ordered[0].sourceConnectionId}|${ordered[1].sourceConnectionId}`)}`,
        ruleId,
        severity: positiveAreaOverlap ? 'error' : 'warning',
        levelId: first.levelId,
        sourceSelection: {
          type: 'vertical-connection',
          id: ordered[0].sourceConnectionId,
          relatedIds: [ordered[1].sourceConnectionId],
        },
        sourceConnectionIds: [ordered[0].sourceConnectionId, ordered[1].sourceConnectionId],
        sourceKinds: [ordered[0].sourceKind, ordered[1].sourceKind],
        overlapAreaMm2: positiveAreaOverlap ? Math.max(1, Math.round(overlapArea)) : 0,
        clearanceMm,
      });
    }
  }
  return conflicts.sort((first, second) => first.id.localeCompare(second.id));
}

interface ResolvedLevel {
  source: Level;
  elevationMm: number;
  heightMm: number;
  point: VerticalPointMm;
}

interface DerivationContext {
  id: string;
  fromLevel: ResolvedLevel;
  toLevel: ResolvedLevel;
  traversedLevels: ResolvedLevel[];
  servedLevels: ResolvedLevel[];
  totalRiseMm: number;
  shaftCenter: VerticalPointMm;
  rotationMilliDegrees: number;
  travel: VerticalTravelDesign;
}

interface StairMetricInput {
  constructionType: StairConstructionType;
  clearWidthMm: number;
  treadMm: number;
  targetRiserMm: number;
  landingDepthMm: number;
  guardHeightMm: number;
}

type ResolvedElevatorSpecification = Required<ElevatorSpecification>;

interface StairSegmentMetrics {
  riseMm: number;
  riserCount: number;
  riserScheduleMm: number[];
  actualRiserMm: number;
  flightRiserCounts: number[];
  flightRunsMm: number[];
  totalRunMm: number;
  requiredWidthMm: number;
  requiredDepthMm: number;
}

type MutableIssues = VerticalCirculationIssue[];

/**
 * Derives construction metrics and renderer-neutral integer-mm geometry for one connector.
 * Invalid dimensions never leak a partial design; a corrective proposal remains available when possible.
 */
export function deriveVerticalConnectionDesign(
  connection: Readonly<VerticalConnection>,
  levels: readonly Level[],
  policyOverrides: Partial<VerticalCirculationPolicy> = {},
): VerticalConnectionDesignResult {
  const policy = resolvePolicy(policyOverrides);
  const issues: MutableIssues = [];
  const context = resolveContext(connection, levels, policy, issues);
  const proposal = context
    ? connection.kind === 'stair'
      ? deriveStairProposal(connection, context, policy)
      : connection.kind === 'elevator'
        ? deriveElevatorProposal(connection, context, policy)
        : undefined
    : undefined;

  if (!context || hasFatalIssue(issues)) {
    return resultFailure(connection.id, issues, proposal);
  }

  const design = connection.kind === 'stair'
    ? deriveStairDesign(connection, context, policy, issues)
    : deriveElevatorDesign(connection, context, policy, issues);

  if (!design || hasFatalIssue(issues)) {
    return resultFailure(connection.id, issues, proposal);
  }
  return {
    ok: true,
    connectionId: connection.id,
    design,
    proposal,
    issues: sortIssues(issues),
  };
}

/**
 * Building integration API. Valid designs feed a directed graph so evacuation and step-free
 * reachability use exactly the same geometry/direction decisions as plan and 3D consumers.
 */
export function deriveVerticalCirculationDesign(
  connections: readonly VerticalConnection[],
  levels: readonly Level[],
  policyOverrides: Partial<VerticalCirculationPolicy> = {},
): VerticalCirculationDesignReport {
  const reportIssues: MutableIssues = [];
  const levelIdCounts = countTokens(levels.map((level) => level.id));
  levelIdCounts.forEach((count, id) => {
    if (count > 1) addIssue(reportIssues, 'vertical.level.id.duplicate', 'error', true, `Level id "${id}" is duplicated.`, undefined, id);
  });
  const connectionIdCounts = countTokens(connections.map((connection) => connection.id));
  connectionIdCounts.forEach((count, id) => {
    if (count > 1) addIssue(reportIssues, 'vertical.connection.id.duplicate', 'error', true, `Vertical connection id "${id}" is duplicated.`, id);
  });
  if (levels.length < 2) {
    addIssue(reportIssues, 'vertical.levels.insufficient', 'error', true, 'At least two levels are required for vertical circulation.');
  }

  const results = [...connections]
    .sort((first, second) => first.id.localeCompare(second.id))
    .map((connection) => deriveVerticalConnectionDesign(connection, levels, policyOverrides));
  const designs = results.flatMap((result) => result.ok ? [result.design] : []);
  const proposals = results.flatMap((result) => result.proposal ? [result.proposal] : []);
  const graphLevels = uniqueValidGraphLevels(levels);
  const dischargeLevelIds = dischargeLevels(graphLevels);
  const evacuation = connectivityForDesigns(graphLevels, designs, dischargeLevelIds, false);
  const accessibility = connectivityForDesigns(graphLevels, designs, dischargeLevelIds, true);

  evacuation.disconnectedLevelIds.forEach((levelId) => {
    addIssue(
      reportIssues,
      'vertical.egress.disconnected',
      'error',
      false,
      `Level "${levelId}" has no permitted vertical route to the lowest discharge elevation.`,
      undefined,
      levelId,
    );
  });
  accessibility.disconnectedLevelIds.forEach((levelId) => {
    addIssue(
      reportIssues,
      'vertical.accessible.disconnected',
      'error',
      false,
      `Level "${levelId}" has no verified step-free route to the lowest discharge elevation.`,
      undefined,
      levelId,
    );
  });

  const issues = sortIssues([
    ...reportIssues,
    ...results.flatMap((result) => result.issues),
  ]);
  return {
    ok: !issues.some((issue) => issue.fatal),
    results,
    designs,
    proposals,
    issues,
    evacuation,
    accessibility,
  };
}

function resolveContext(
  connection: Readonly<VerticalConnection>,
  levels: readonly Level[],
  policy: VerticalCirculationPolicy,
  issues: MutableIssues,
): DerivationContext | undefined {
  const connectionId = typeof connection.id === 'string' ? connection.id : '';
  if (!connectionId.trim()) {
    addIssue(issues, 'vertical.connection.id.missing', 'error', true, 'Vertical connection id is required.', connectionId);
  }
  if (connection.kind !== 'stair' && connection.kind !== 'elevator') {
    addIssue(issues, 'vertical.connection.kind.invalid', 'error', true, 'Vertical connection kind must be stair or elevator.', connectionId);
  }
  if (!isVerticalDirection(connection.direction)) {
    addIssue(issues, 'vertical.connection.direction.invalid', 'error', true, 'Vertical travel direction is invalid.', connectionId);
  }
  if (levels.length < 2) {
    addIssue(issues, 'vertical.levels.insufficient', 'error', true, 'At least two levels are required.', connectionId);
  }

  const duplicateLevelIds = [...countTokens(levels.map((level) => level.id)).entries()]
    .filter(([, count]) => count > 1)
    .map(([id]) => id)
    .sort();
  duplicateLevelIds.forEach((id) => {
    addIssue(issues, 'vertical.level.id.duplicate', 'error', true, `Level id "${id}" is duplicated.`, connectionId, id);
  });

  const fromSource = levels.find((level) => level.id === connection.fromLevelId);
  const toSource = levels.find((level) => level.id === connection.toLevelId);
  if (!fromSource) addIssue(issues, 'vertical.level.missing', 'error', true, `From level "${connection.fromLevelId}" does not exist.`, connectionId, connection.fromLevelId);
  if (!toSource) addIssue(issues, 'vertical.level.missing', 'error', true, `To level "${connection.toLevelId}" does not exist.`, connectionId, connection.toLevelId);
  if (!fromSource || !toSource || fromSource.id === toSource.id) {
    if (fromSource && toSource && fromSource.id === toSource.id) {
      addIssue(issues, 'vertical.rise.insufficient', 'error', true, 'A vertical connection cannot start and end on the same level.', connectionId, fromSource.id);
    }
    return undefined;
  }

  const fromElevationMm = toMetricMm(fromSource.elevation);
  const toElevationMm = toMetricMm(toSource.elevation);
  const fromHeightMm = toPositiveMetricMm(fromSource.height);
  const toHeightMm = toPositiveMetricMm(toSource.height);
  if (fromElevationMm === undefined || fromHeightMm === undefined) {
    addIssue(issues, 'vertical.level.metric.invalid', 'error', true, `Level "${fromSource.id}" has invalid elevation or height.`, connectionId, fromSource.id);
  }
  if (toElevationMm === undefined || toHeightMm === undefined) {
    addIssue(issues, 'vertical.level.metric.invalid', 'error', true, `Level "${toSource.id}" has invalid elevation or height.`, connectionId, toSource.id);
  }
  const fromPoint = quantizePoint(connection.from);
  const toPoint = quantizePoint(connection.to);
  if (!fromPoint || !toPoint) {
    addIssue(issues, 'vertical.point.invalid', 'error', true, 'Vertical landing points must be finite, bounded metre coordinates.', connectionId);
  }
  if (fromElevationMm === undefined || toElevationMm === undefined || fromHeightMm === undefined || toHeightMm === undefined || !fromPoint || !toPoint) {
    return undefined;
  }

  const totalRiseMm = Math.abs(toElevationMm - fromElevationMm);
  if (totalRiseMm < policy.minimumVerticalRiseMm) {
    addIssue(
      issues,
      'vertical.rise.insufficient',
      'error',
      true,
      `Vertical rise ${totalRiseMm} mm is below the ${policy.minimumVerticalRiseMm} mm modelling threshold.`,
      connectionId,
    );
    return undefined;
  }

  const minimumElevationMm = Math.min(fromElevationMm, toElevationMm);
  const maximumElevationMm = Math.max(fromElevationMm, toElevationMm);
  const resolved: ResolvedLevel[] = [];
  levels.forEach((level) => {
    const elevationMm = toMetricMm(level.elevation);
    const heightMm = toPositiveMetricMm(level.height);
    if (elevationMm === undefined || heightMm === undefined) {
      if (level.id === fromSource.id || level.id === toSource.id) return;
      addIssue(issues, 'vertical.level.metric.invalid', 'error', true, `Level "${level.id}" has invalid elevation or height.`, connectionId, level.id);
      return;
    }
    if (elevationMm < minimumElevationMm || elevationMm > maximumElevationMm) return;
    const denominator = toElevationMm - fromElevationMm;
    const numerator = elevationMm - fromElevationMm;
    const point = {
      xMm: Math.round(fromPoint.xMm + (toPoint.xMm - fromPoint.xMm) * numerator / denominator),
      yMm: Math.round(fromPoint.yMm + (toPoint.yMm - fromPoint.yMm) * numerator / denominator),
    };
    resolved.push({ source: level, elevationMm, heightMm, point });
  });
  resolved.sort((first, second) => first.elevationMm - second.elevationMm || first.source.id.localeCompare(second.source.id));
  for (let index = 1; index < resolved.length; index += 1) {
    if (resolved[index].elevationMm !== resolved[index - 1].elevationMm) continue;
    addIssue(
      issues,
      'vertical.level.elevation.duplicate',
      'error',
      true,
      `Levels "${resolved[index - 1].source.id}" and "${resolved[index].source.id}" share an elevation inside this connection.`,
      connectionId,
      resolved[index].source.id,
    );
  }
  adjacentPairs(resolved).forEach(([lower, upper]) => {
    const exactStoryRiseMm = upper.elevationMm - lower.elevationMm;
    const mismatchMm = Math.abs(lower.heightMm - exactStoryRiseMm);
    if (mismatchMm <= 20) return;
    addIssue(
      issues,
      'vertical.level.height.mismatch',
      'warning',
      false,
      `Level "${lower.source.id}" stores ${lower.heightMm} mm height but adjacent FL elevations resolve ${exactStoryRiseMm} mm; construction is derived from FL elevations.`,
      connectionId,
      lower.source.id,
    );
  });

  let servedLevels = resolved;
  const authoredStopIds = connection.servedLevelIds as unknown;
  if (authoredStopIds !== undefined) {
    if (!Array.isArray(authoredStopIds) || authoredStopIds.some((id) => typeof id !== 'string' || id.trim().length === 0)) {
      addIssue(issues, 'vertical.stop.invalid', 'error', true, 'Served level ids must be a non-empty string array.', connectionId);
    } else {
      const stopIds = authoredStopIds as string[];
      [...countTokens(stopIds).entries()]
        .filter(([, count]) => count > 1)
        .sort(([first], [second]) => first.localeCompare(second))
        .forEach(([levelId]) => addIssue(
          issues,
          'vertical.stop.duplicate',
          'error',
          true,
          `Served level "${levelId}" is duplicated.`,
          connectionId,
          levelId,
        ));
      const traversedIds = new Set(resolved.map((level) => level.source.id));
      stopIds.filter((id) => !traversedIds.has(id)).sort().forEach((levelId) => addIssue(
        issues,
        'vertical.stop.invalid',
        'error',
        true,
        `Served level "${levelId}" is missing or outside the connection extent.`,
        connectionId,
        levelId,
      ));
      [fromSource.id, toSource.id].filter((id) => !stopIds.includes(id)).sort().forEach((levelId) => addIssue(
        issues,
        'vertical.stop.endpoint-missing',
        'error',
        true,
        `Endpoint level "${levelId}" must remain served.`,
        connectionId,
        levelId,
      ));
      if (connection.kind === 'stair') {
        resolved.filter((level) => !stopIds.includes(level.source.id)).forEach((level) => addIssue(
          issues,
          'stair.stop.intermediate-required',
          'error',
          true,
          `Stair must provide a protected floor landing at traversed level "${level.source.id}".`,
          connectionId,
          level.source.id,
        ));
      }
      servedLevels = resolved.filter((level) => stopIds.includes(level.source.id));
    }
  } else if (resolved.length > 2) {
    addIssue(
      issues,
      'vertical.intermediate-levels.inferred',
      'info',
      false,
      `${resolved.length - 2} intermediate level landing(s) were inferred between the endpoints.`,
      connectionId,
    );
  }
  if (hasFatalIssue(issues)) return undefined;

  const fromLevel = resolved.find((level) => level.source.id === fromSource.id);
  const toLevel = resolved.find((level) => level.source.id === toSource.id);
  if (!fromLevel || !toLevel) return undefined;
  const shaftCenter = {
    xMm: Math.round((fromPoint.xMm + toPoint.xMm) / 2),
    yMm: Math.round((fromPoint.yMm + toPoint.yMm) / 2),
  };
  const rotationMilliDegrees = planRotationMilliDegrees(fromPoint, toPoint);
  const travel = deriveTravel(connection.direction, fromElevationMm, toElevationMm);
  if (connection.direction !== 'both') {
    addIssue(issues, 'vertical.direction.one-way', 'warning', false, 'One-way vertical travel can invalidate an evacuation path.', connectionId);
  }
  return {
    id: stableDesignId(connection, resolved[0].source.id, resolved[resolved.length - 1].source.id),
    fromLevel,
    toLevel,
    traversedLevels: resolved,
    servedLevels,
    totalRiseMm,
    shaftCenter,
    rotationMilliDegrees,
    travel,
  };
}

function deriveStairProposal(
  connection: Readonly<VerticalConnection>,
  context: DerivationContext,
  policy: VerticalCirculationPolicy,
): StairVerticalConnectionProposal {
  const source = safeStairMetricInput(connection.stairSpecification, policy, true);
  const segmentMetrics = adjacentPairs(context.servedLevels).map(([lower, upper]) => deriveStairSegmentMetrics(
    upper.elevationMm - lower.elevationMm,
    source,
    policy,
  ));
  const widthMm = Math.max(...segmentMetrics.map((metrics) => metrics.requiredWidthMm));
  const depthMm = Math.max(...segmentMetrics.map((metrics) => metrics.requiredDepthMm));
  const riserCount = segmentMetrics.reduce((sum, metrics) => sum + metrics.riserCount, 0);
  const actualRiserMm = Math.round(context.totalRiseMm / Math.max(1, riserCount));
  const specification: StairSpecification = {
    constructionType: source.constructionType,
    clearWidth: toMetres(source.clearWidthMm),
    treadDepth: toMetres(source.treadMm),
    riserHeight: toMetres(actualRiserMm),
    riserCount,
    landingDepth: toMetres(source.landingDepthMm),
    guardHeight: toMetres(source.guardHeightMm),
  };
  return {
    kind: 'stair',
    sourceConnectionId: connection.id,
    layout: 'u-return',
    widthMm,
    depthMm,
    totalRiseMm: context.totalRiseMm,
    riserCount,
    actualRiserMm,
    flightRiserCounts: segmentMetrics.flatMap((metrics) => metrics.flightRiserCounts),
    connectionPatch: {
      width: toMetres(widthMm),
      depth: toMetres(depthMm),
      accessible: false,
      stairSpecification: specification,
      elevatorSpecification: undefined,
    },
  };
}

function deriveElevatorProposal(
  connection: Readonly<VerticalConnection>,
  context: DerivationContext,
  policy: VerticalCirculationPolicy,
): ElevatorVerticalConnectionProposal {
  const source = safeElevatorSpecification(connection.elevatorSpecification);
  const carClearWidth = Math.max(toMmUnchecked(source.carClearWidth), policy.minimumAccessibleCarWidthMm);
  const carClearDepth = Math.max(toMmUnchecked(source.carClearDepth), policy.minimumAccessibleCarDepthMm);
  const doorClearWidth = Math.max(toMmUnchecked(source.doorClearWidth), policy.minimumAccessibleDoorWidthMm);
  const frontClearDepth = Math.max(toMmUnchecked(source.frontClearDepth), policy.minimumAccessibleLobbyDepthMm);
  const doorClearHeight = Math.max(toMmUnchecked(source.doorClearHeight), policy.minimumElevatorDoorHeightMm);
  const carClearHeight = Math.max(toMmUnchecked(source.carClearHeight), policy.minimumElevatorCarHeightMm, doorClearHeight + 100);
  const pitDepth = Math.max(toMmUnchecked(source.pitDepth), policy.minimumElevatorPitDepthMm);
  const overrunHeight = Math.max(toMmUnchecked(source.overrunHeight), policy.minimumElevatorOverrunHeightMm, carClearHeight + policy.minimumElevatorDoorHeaderMm);
  const sillDepth = Math.max(toMmUnchecked(source.sillDepth), policy.minimumElevatorSillDepthMm);
  const sillGap = Math.min(toMmUnchecked(source.sillGap), policy.maximumElevatorSillGapMm);
  const shaftWidth = Math.max(
    toMmUnchecked(source.shaftWidth),
    carClearWidth + policy.elevatorStructuralAllowanceMm,
    doorClearWidth + policy.elevatorStructuralAllowanceMm,
  );
  const shaftDepth = Math.max(
    toMmUnchecked(source.shaftDepth),
    carClearDepth + policy.elevatorStructuralAllowanceMm,
  );
  const specification: ElevatorSpecification = {
    shaftWidth: toMetres(shaftWidth),
    shaftDepth: toMetres(shaftDepth),
    carClearWidth: toMetres(carClearWidth),
    carClearDepth: toMetres(carClearDepth),
    doorClearWidth: toMetres(doorClearWidth),
    frontClearDepth: toMetres(frontClearDepth),
    doorClearHeight: toMetres(doorClearHeight),
    carClearHeight: toMetres(carClearHeight),
    pitDepth: toMetres(pitDepth),
    overrunHeight: toMetres(overrunHeight),
    sillDepth: toMetres(sillDepth),
    sillGap: toMetres(sillGap),
  };
  return {
    kind: 'elevator',
    sourceConnectionId: connection.id,
    widthMm: shaftWidth,
    depthMm: shaftDepth,
    servedElevationsMm: context.servedLevels.map((level) => level.elevationMm),
    connectionPatch: {
      width: toMetres(shaftWidth),
      depth: toMetres(shaftDepth),
      accessible: true,
      stairSpecification: undefined,
      elevatorSpecification: specification,
    },
  };
}

function deriveStairDesign(
  connection: Readonly<VerticalConnection>,
  context: DerivationContext,
  policy: VerticalCirculationPolicy,
  issues: MutableIssues,
): StairVerticalConnectionDesign | undefined {
  const input = readStairMetricInput(connection, policy, issues);
  if (!input) return undefined;
  if (connection.accessible) {
    addIssue(issues, 'stair.accessibility.unsupported', 'error', false, 'A stair cannot be marked as an independently accessible route.', connection.id);
  }
  if (input.clearWidthMm < policy.minimumEgressWidthMm) {
    addIssue(issues, 'stair.width.egress', 'error', false, `Stair clear width ${input.clearWidthMm} mm is below the ${policy.minimumEgressWidthMm} mm planning gate.`, connection.id);
  }
  if (input.treadMm < policy.minimumTreadDepthMm) {
    addIssue(issues, 'stair.tread.too-shallow', 'error', false, `Tread depth ${input.treadMm} mm is below the ${policy.minimumTreadDepthMm} mm planning gate.`, connection.id);
  }
  if (input.landingDepthMm < input.clearWidthMm || input.landingDepthMm < policy.minimumLandingDepthMm) {
    addIssue(issues, 'stair.landing.too-shallow', 'error', true, 'Landing depth must be at least the stair clear width and the planning minimum.', connection.id);
  }
  if (input.guardHeightMm < policy.minimumGuardHeightMm) {
    addIssue(issues, 'stair.guard.too-low', 'error', false, `Guard height ${input.guardHeightMm} mm is below the ${policy.minimumGuardHeightMm} mm planning gate.`, connection.id);
  }

  const sourceRiserCount = connection.stairSpecification?.riserCount;
  const segmentEntries = adjacentPairs(context.servedLevels).map(([lower, upper]) => {
    const metrics = deriveStairSegmentMetrics(upper.elevationMm - lower.elevationMm, input, policy);
    return { lower, upper, metrics };
  });
  const totalRiserCount = segmentEntries.reduce((sum, entry) => sum + entry.metrics.riserCount, 0);
  if (totalRiserCount > policy.maximumRisersPerConnection) {
    addIssue(issues, 'stair.complexity.exceeded', 'error', true, `Derived ${totalRiserCount} risers exceed the deterministic complexity limit.`, connection.id);
  }
  if (Number.isInteger(sourceRiserCount) && sourceRiserCount !== totalRiserCount) {
    addIssue(
      issues,
      'stair.riser-count.recalculated',
      'warning',
      false,
      `Stored riser count ${sourceRiserCount} was replaced by ${totalRiserCount} from actual level elevations.`,
      connection.id,
    );
  }

  segmentEntries.forEach(({ lower, upper, metrics }) => {
    const maximumRiserMm = Math.max(...metrics.riserScheduleMm);
    const minimumRiserMm = Math.min(...metrics.riserScheduleMm);
    if (maximumRiserMm > policy.maximumRiserHeightMm) {
      addIssue(issues, 'stair.riser.too-high', 'error', false, `Actual riser ${maximumRiserMm} mm exceeds the ${policy.maximumRiserHeightMm} mm planning gate.`, connection.id, lower.source.id);
    }
    if (minimumRiserMm < policy.minimumRiserHeightMm) {
      addIssue(issues, 'stair.riser.too-low', 'warning', false, `Actual riser ${minimumRiserMm} mm is below the ${policy.minimumRiserHeightMm} mm comfort gate.`, connection.id, lower.source.id);
    }
    const slope = stairSlopeDegrees(metrics.actualRiserMm, input.treadMm);
    if (slope > policy.maximumStairSlopeDegrees) {
      addIssue(issues, 'stair.slope.too-steep', 'error', false, `Stair slope ${slope.toFixed(1)}° exceeds the ${policy.maximumStairSlopeDegrees}° planning gate.`, connection.id, lower.source.id);
    }
    const comfortFormula = metrics.actualRiserMm * 2 + input.treadMm;
    if (comfortFormula < policy.minimumComfortFormulaMm || comfortFormula > policy.maximumComfortFormulaMm) {
      addIssue(issues, 'stair.proportion.outside-comfort', 'warning', false, `2R+G is ${comfortFormula} mm, outside the ${policy.minimumComfortFormulaMm}-${policy.maximumComfortFormulaMm} mm comfort band.`, connection.id, lower.source.id);
    }
    const exactStoryRiseMm = upper.elevationMm - lower.elevationMm;
    const availableClearHeightMm = exactStoryRiseMm - policy.floorStructureAllowanceMm;
    if (availableClearHeightMm < policy.minimumHeadroomMm) {
      addIssue(issues, 'stair.headroom.insufficient', 'error', true, `FL-to-FL rise ${exactStoryRiseMm} mm minus ${policy.floorStructureAllowanceMm} mm floor structure leaves ${availableClearHeightMm} mm, below ${policy.minimumHeadroomMm} mm headroom.`, connection.id, lower.source.id);
    }
  });
  const requiredWidthMm = Math.max(...segmentEntries.map((entry) => entry.metrics.requiredWidthMm));
  const requiredDepthMm = Math.max(...segmentEntries.map((entry) => entry.metrics.requiredDepthMm));
  const envelope = readEnvelope(connection, requiredWidthMm, requiredDepthMm, 'stair', issues);
  if (!envelope || hasFatalIssue(issues)) return undefined;
  const requiredFootprint = rectangleFootprint(context.shaftCenter, requiredWidthMm, requiredDepthMm, context.rotationMilliDegrees);
  const envelopeFootprint = rectangleFootprint(context.shaftCenter, envelope.widthMm, envelope.depthMm, context.rotationMilliDegrees);
  const shaft: VerticalShaftDesign = {
    id: stableChildId(context.id, 'shaft', 'main'),
    baseElevationMm: context.servedLevels[0].elevationMm,
    heightMm: context.totalRiseMm,
    requiredFootprint,
    envelopeFootprint,
    envelopeWasInferred: envelope.inferred,
  };

  const floorLandings = context.servedLevels.map((level): VerticalLandingDesign => ({
    id: stableChildId(context.id, 'landing', `floor:${level.source.id}`),
    kind: 'floor',
    levelId: level.source.id,
    elevationMm: level.elevationMm,
    point: level.point,
    footprint: rectangleFootprint(level.point, input.clearWidthMm, input.landingDepthMm, context.rotationMilliDegrees),
  }));
  const intermediateLandings: VerticalLandingDesign[] = [];
  const segments: StairStorySegmentDesign[] = segmentEntries.map(({ lower, upper, metrics }) => {
    const segmentId = stableChildId(context.id, 'segment', `${lower.source.id}:${upper.source.id}`);
    let cumulativeRiseMm = 0;
    let scheduleOffset = 0;
    const flights = metrics.flightRiserCounts.map((riserCount, flightIndex): StairFlightDesign => {
      const riserScheduleMm = metrics.riserScheduleMm.slice(scheduleOffset, scheduleOffset + riserCount);
      scheduleOffset += riserCount;
      const riseMm = riserScheduleMm.reduce((sum, height) => sum + height, 0);
      const startElevationMm = lower.elevationMm + cumulativeRiseMm;
      cumulativeRiseMm += riseMm;
      const endElevationMm = lower.elevationMm + cumulativeRiseMm;
      return {
        id: stableChildId(segmentId, 'flight', String(flightIndex)),
        segmentId,
        index: flightIndex,
        direction: flightIndex % 2 === 0 ? 'forward' : 'return',
        riserCount,
        treadCount: Math.max(0, riserCount - 1),
        riserScheduleMm,
        riseMm,
        runMm: metrics.flightRunsMm[flightIndex],
        startElevationMm,
        endElevationMm,
      };
    });
    const intermediateLandingIds: string[] = [];
    flights.slice(0, -1).forEach((flight, landingIndex) => {
      const sideOffsetMm = (landingIndex % 2 === 0 ? 1 : -1) * Math.round((requiredDepthMm - input.landingDepthMm) / 2);
      const point = offsetLocalPoint(context.shaftCenter, 0, sideOffsetMm, context.rotationMilliDegrees);
      const landing: VerticalLandingDesign = {
        id: stableChildId(segmentId, 'landing', `intermediate:${landingIndex}`),
        kind: 'intermediate',
        elevationMm: flight.endElevationMm,
        point,
        footprint: rectangleFootprint(point, requiredWidthMm, input.landingDepthMm, context.rotationMilliDegrees),
      };
      intermediateLandings.push(landing);
      intermediateLandingIds.push(landing.id);
    });
    const maximumFlightRunMm = Math.max(...metrics.flightRunsMm);
    const exactStoryRiseMm = upper.elevationMm - lower.elevationMm;
    const availableClearHeightMm = exactStoryRiseMm - policy.floorStructureAllowanceMm;
    const coveredRiseAllowanceMm = Math.max(0, availableClearHeightMm - policy.minimumHeadroomMm);
    const coveredRiserCount = Math.max(0, Math.floor(coveredRiseAllowanceMm / Math.max(1, metrics.actualRiserMm)));
    const requiredOpeningLengthMm = Math.max(0, maximumFlightRunMm - coveredRiserCount * input.treadMm);
    return {
      id: segmentId,
      lowerLevelId: lower.source.id,
      upperLevelId: upper.source.id,
      totalRiseMm: metrics.riseMm,
      riserCount: metrics.riserCount,
      actualRiserMm: metrics.actualRiserMm,
      minimumRiserMm: Math.min(...metrics.riserScheduleMm),
      maximumRiserMm: Math.max(...metrics.riserScheduleMm),
      treadMm: input.treadMm,
      totalRunMm: metrics.totalRunMm,
      slopeDegrees: stairSlopeDegrees(metrics.actualRiserMm, input.treadMm),
      flights,
      intermediateLandingIds,
      headroom: {
        requiredMm: policy.minimumHeadroomMm,
        availableStoryHeightMm: exactStoryRiseMm,
        structuralAllowanceMm: policy.floorStructureAllowanceMm,
        availableClearHeightMm,
        marginMm: availableClearHeightMm - policy.minimumHeadroomMm,
        requiredOpeningLengthMm,
        availableOpeningLengthMm: maximumFlightRunMm,
        firstOpenRiserIndex: Math.min(metrics.riserCount, coveredRiserCount + 1),
      },
    };
  });

  return {
    id: context.id,
    sourceConnectionId: connection.id,
    sourceName: connection.name,
    kind: 'stair',
    fromLevelId: connection.fromLevelId,
    toLevelId: connection.toLevelId,
    totalRiseMm: context.totalRiseMm,
    traversedLevels: resolvedLevelDesigns(context.traversedLevels, connection),
    servedLevels: servedLevelDesigns(context, connection),
    travel: context.travel,
    accessible: false,
    shaft,
    landings: [...floorLandings, ...intermediateLandings].sort((first, second) => first.elevationMm - second.elevationMm || first.id.localeCompare(second.id)),
    layout: 'u-return',
    constructionType: input.constructionType,
    clearWidthMm: input.clearWidthMm,
    treadMm: input.treadMm,
    landingDepthMm: input.landingDepthMm,
    guardHeightMm: input.guardHeightMm,
    riserCount: totalRiserCount,
    actualRiserMm: Math.round(context.totalRiseMm / totalRiserCount),
    totalRunMm: segments.reduce((sum, segment) => sum + segment.totalRunMm, 0),
    segments,
  };
}

function deriveElevatorDesign(
  connection: Readonly<VerticalConnection>,
  context: DerivationContext,
  policy: VerticalCirculationPolicy,
  issues: MutableIssues,
): ElevatorVerticalConnectionDesign | undefined {
  const spec = readElevatorSpecification(connection, issues);
  if (!spec) return undefined;
  const shaftWidthMm = toMmUnchecked(spec.shaftWidth);
  const shaftDepthMm = toMmUnchecked(spec.shaftDepth);
  const carWidthMm = toMmUnchecked(spec.carClearWidth);
  const carDepthMm = toMmUnchecked(spec.carClearDepth);
  const doorWidthMm = toMmUnchecked(spec.doorClearWidth);
  const lobbyDepthMm = toMmUnchecked(spec.frontClearDepth);
  const doorHeightMm = toMmUnchecked(spec.doorClearHeight);
  const carHeightMm = toMmUnchecked(spec.carClearHeight);
  const pitDepthMm = toMmUnchecked(spec.pitDepth);
  const overrunHeightMm = toMmUnchecked(spec.overrunHeight);
  const sillDepthMm = toMmUnchecked(spec.sillDepth);
  const sillGapMm = toMmUnchecked(spec.sillGap);
  const shaftDriftMm = Math.hypot(
    context.fromLevel.point.xMm - context.toLevel.point.xMm,
    context.fromLevel.point.yMm - context.toLevel.point.yMm,
  );
  if (shaftDriftMm > policy.maximumElevatorShaftDriftMm) {
    addIssue(issues, 'elevator.shaft.misaligned', 'error', true, `Elevator landing centres drift ${Math.round(shaftDriftMm)} mm; stacked shafts may drift at most ${policy.maximumElevatorShaftDriftMm} mm.`, connection.id);
  }
  const horizontalClearanceMm = shaftWidthMm - carWidthMm;
  const longitudinalClearanceMm = shaftDepthMm - carDepthMm;
  if (horizontalClearanceMm < policy.elevatorStructuralAllowanceMm || longitudinalClearanceMm < policy.elevatorStructuralAllowanceMm) {
    addIssue(issues, 'elevator.shaft.car-clearance', 'error', true, 'Elevator shaft does not contain the car plus the structural/service allowance.', connection.id);
  }
  if (doorWidthMm > carWidthMm || doorWidthMm + policy.elevatorStructuralAllowanceMm > shaftWidthMm) {
    addIssue(issues, 'elevator.shaft.door-clearance', 'error', true, 'Elevator door does not fit the car and shaft frontage.', connection.id);
  }
  if (doorHeightMm > carHeightMm) {
    addIssue(issues, 'elevator.car.height', 'error', true, `Door height ${doorHeightMm} mm exceeds car clear height ${carHeightMm} mm.`, connection.id);
  }
  if (doorHeightMm < policy.minimumElevatorDoorHeightMm) {
    addIssue(issues, 'elevator.door.height', 'error', false, `Door clear height ${doorHeightMm} mm is below the ${policy.minimumElevatorDoorHeightMm} mm planning gate.`, connection.id);
  }
  if (carHeightMm < policy.minimumElevatorCarHeightMm) {
    addIssue(issues, 'elevator.car.height', 'error', false, `Car clear height ${carHeightMm} mm is below the ${policy.minimumElevatorCarHeightMm} mm planning gate.`, connection.id);
  }
  if (pitDepthMm < policy.minimumElevatorPitDepthMm) {
    addIssue(issues, 'elevator.pit.insufficient', 'error', false, `Pit depth ${pitDepthMm} mm is below the ${policy.minimumElevatorPitDepthMm} mm planning gate.`, connection.id);
  }
  if (overrunHeightMm < policy.minimumElevatorOverrunHeightMm) {
    addIssue(issues, 'elevator.overrun.insufficient', 'error', false, `Overrun height ${overrunHeightMm} mm is below the ${policy.minimumElevatorOverrunHeightMm} mm planning gate.`, connection.id);
  }
  if (sillDepthMm < policy.minimumElevatorSillDepthMm) {
    addIssue(issues, 'elevator.sill.depth', 'error', false, `Sill depth ${sillDepthMm} mm is below the ${policy.minimumElevatorSillDepthMm} mm planning gate.`, connection.id);
  }
  if (sillGapMm > policy.maximumElevatorSillGapMm) {
    addIssue(issues, 'elevator.sill.gap', 'error', false, `Landing-to-car sill gap ${sillGapMm} mm exceeds the ${policy.maximumElevatorSillGapMm} mm planning gate.`, connection.id);
  }
  context.servedLevels.forEach((served) => {
    const traversalIndex = context.traversedLevels.findIndex((level) => level.source.id === served.source.id);
    const next = context.traversedLevels[traversalIndex + 1];
    const availableHeadMm = next ? next.elevationMm - served.elevationMm : overrunHeightMm;
    const requiredHeadMm = doorHeightMm + policy.minimumElevatorDoorHeaderMm;
    if (availableHeadMm < requiredHeadMm) {
      addIssue(issues, 'elevator.door.headroom', 'error', true, `Stop "${served.source.id}" provides ${availableHeadMm} mm above FL, below door/header requirement ${requiredHeadMm} mm.`, connection.id, served.source.id);
    }
  });

  const accessibleByDimensions = doorWidthMm >= policy.minimumAccessibleDoorWidthMm
    && carWidthMm >= policy.minimumAccessibleCarWidthMm
    && carDepthMm >= policy.minimumAccessibleCarDepthMm
    && lobbyDepthMm >= policy.minimumAccessibleLobbyDepthMm
    && sillGapMm <= policy.maximumElevatorSillGapMm;
  if (!connection.accessible) {
    addIssue(issues, 'elevator.accessibility.not-designated', 'warning', false, 'Elevator is not designated as a step-free route.', connection.id);
  }
  if (doorWidthMm < policy.minimumAccessibleDoorWidthMm) {
    addIssue(issues, 'elevator.accessibility.door', 'error', false, `Door clear width ${doorWidthMm} mm is below the ${policy.minimumAccessibleDoorWidthMm} mm accessibility gate.`, connection.id);
  }
  if (carWidthMm < policy.minimumAccessibleCarWidthMm || carDepthMm < policy.minimumAccessibleCarDepthMm) {
    addIssue(issues, 'elevator.accessibility.car', 'error', false, 'Elevator car clear dimensions do not meet the step-free planning gate.', connection.id);
  }
  if (lobbyDepthMm < policy.minimumAccessibleLobbyDepthMm) {
    addIssue(issues, 'elevator.accessibility.lobby', 'error', false, `Lobby clear depth ${lobbyDepthMm} mm is below the ${policy.minimumAccessibleLobbyDepthMm} mm accessibility gate.`, connection.id);
  }
  if (hasFatalIssue(issues)) return undefined;

  const envelope = readEnvelope(connection, shaftWidthMm, shaftDepthMm, 'elevator', issues);
  if (!envelope || hasFatalIssue(issues)) return undefined;
  const shaftCenter = averagePoints(context.traversedLevels.map((level) => level.point));
  const requiredFootprint = rectangleFootprint(shaftCenter, shaftWidthMm, shaftDepthMm, context.rotationMilliDegrees);
  const envelopeFootprint = rectangleFootprint(shaftCenter, envelope.widthMm, envelope.depthMm, context.rotationMilliDegrees);
  const shaft: VerticalShaftDesign = {
    id: stableChildId(context.id, 'shaft', 'main'),
    baseElevationMm: context.traversedLevels[0].elevationMm,
    heightMm: context.totalRiseMm,
    requiredFootprint,
    envelopeFootprint,
    envelopeWasInferred: envelope.inferred,
  };
  const lobbyWidthMm = Math.max(shaftWidthMm, policy.minimumAccessibleLobbyDepthMm);
  const landingIds: string[] = [];
  const landings = context.servedLevels.map((level): VerticalLandingDesign => {
    const lobbyPoint = offsetLocalPoint(
      level.point,
      0,
      Math.round((shaftDepthMm + lobbyDepthMm) / 2),
      context.rotationMilliDegrees,
    );
    const id = stableChildId(context.id, 'lobby', level.source.id);
    landingIds.push(id);
    return {
      id,
      kind: 'lobby',
      levelId: level.source.id,
      elevationMm: level.elevationMm,
      point: lobbyPoint,
      footprint: rectangleFootprint(lobbyPoint, lobbyWidthMm, lobbyDepthMm, context.rotationMilliDegrees),
    };
  });
  const lowest = context.traversedLevels[0];
  const highest = context.traversedLevels[context.traversedLevels.length - 1];
  const pitId = `${shaft.id}:pit:${lowest.source.id}`;
  const overrunId = `${shaft.id}:overrun:${highest.source.id}`;
  const stops: ElevatorStopDesign[] = context.servedLevels.map((level, index) => {
    const stopId = stableChildId(context.id, 'stop', level.source.id);
    const landingId = landings.find((landing) => landing.levelId === level.source.id)?.id
      ?? stableChildId(context.id, 'lobby', level.source.id);
    return {
      id: stopId,
      levelId: level.source.id,
      levelName: level.source.name,
      elevationMm: level.elevationMm,
      point: { ...level.point },
      landingId,
      doorId: stableChildId(stopId, 'door', 'front'),
      sillId: stableChildId(stopId, 'sill', 'landing-car'),
      role: index === 0 ? 'terminal-low' : index === context.servedLevels.length - 1 ? 'terminal-high' : 'intermediate',
    };
  });

  return {
    id: context.id,
    sourceConnectionId: connection.id,
    sourceName: connection.name,
    kind: 'elevator',
    fromLevelId: connection.fromLevelId,
    toLevelId: connection.toLevelId,
    totalRiseMm: context.totalRiseMm,
    traversedLevels: resolvedLevelDesigns(context.traversedLevels, connection),
    servedLevels: servedLevelDesigns(context, connection),
    travel: context.travel,
    accessible: connection.accessible && accessibleByDimensions,
    shaft,
    landings,
    servedElevationsMm: context.servedLevels.map((level) => level.elevationMm),
    shaftVerticalExtent: {
      baseElevationMm: lowest.elevationMm - pitDepthMm,
      topElevationMm: highest.elevationMm + overrunHeightMm,
      heightMm: context.totalRiseMm + pitDepthMm + overrunHeightMm,
    },
    pit: {
      id: pitId,
      depthMm: pitDepthMm,
      baseElevationMm: lowest.elevationMm - pitDepthMm,
      topElevationMm: lowest.elevationMm,
    },
    overrun: {
      id: overrunId,
      heightMm: overrunHeightMm,
      baseElevationMm: highest.elevationMm,
      topElevationMm: highest.elevationMm + overrunHeightMm,
    },
    car: {
      widthMm: carWidthMm,
      depthMm: carDepthMm,
      heightMm: carHeightMm,
      horizontalStructuralClearanceMm: horizontalClearanceMm,
      longitudinalStructuralClearanceMm: longitudinalClearanceMm,
    },
    door: {
      clearWidthMm: doorWidthMm,
      clearHeightMm: doorHeightMm,
      headerHeightMm: policy.minimumElevatorDoorHeaderMm,
      sillDepthMm,
      sillGapMm,
      side: 'front',
    },
    lobby: { clearDepthMm: lobbyDepthMm, landingIds },
    stops,
  };
}

function readStairMetricInput(
  connection: Readonly<VerticalConnection>,
  policy: VerticalCirculationPolicy,
  issues: MutableIssues,
): StairMetricInput | undefined {
  if (!connection.stairSpecification) {
    addIssue(issues, 'stair.specification.missing', 'warning', false, 'Legacy stair specification was inferred from defaults.', connection.id);
  }
  const source = connection.stairSpecification ?? DEFAULT_STAIR_SPECIFICATION;
  const entries: Array<[keyof StairSpecification, number]> = [
    ['clearWidth', source.clearWidth],
    ['treadDepth', source.treadDepth],
    ['riserHeight', source.riserHeight],
    ['landingDepth', source.landingDepth],
    ['guardHeight', source.guardHeight],
  ];
  const invalid = entries.some(([, value]) => toPositiveMetricMm(value) === undefined)
    || !Number.isInteger(source.riserCount)
    || source.riserCount < 2;
  if (invalid) {
    addIssue(issues, 'stair.specification.invalid', 'error', true, 'Stair specification contains a non-positive, non-finite or non-integral metric.', connection.id);
    return undefined;
  }
  return {
    constructionType: source.constructionType === 'rc-waist-slab' ? 'rc-waist-slab' : 'steel-stringer',
    clearWidthMm: toMmUnchecked(source.clearWidth),
    treadMm: toMmUnchecked(source.treadDepth),
    targetRiserMm: Math.min(toMmUnchecked(source.riserHeight), policy.maximumRiserHeightMm),
    landingDepthMm: toMmUnchecked(source.landingDepth),
    guardHeightMm: toMmUnchecked(source.guardHeight),
  };
}

function safeStairMetricInput(
  specification: Readonly<StairSpecification> | undefined,
  policy: VerticalCirculationPolicy,
  upgradeToPlanningGates: boolean,
): StairMetricInput {
  const source = specification ?? DEFAULT_STAIR_SPECIFICATION;
  const validMm = (value: number, fallback: number): number => toPositiveMetricMm(value) ?? fallback;
  const clearWidthMm = validMm(source.clearWidth, toMmUnchecked(DEFAULT_STAIR_SPECIFICATION.clearWidth));
  const treadMm = validMm(source.treadDepth, toMmUnchecked(DEFAULT_STAIR_SPECIFICATION.treadDepth));
  const targetRiserMm = validMm(source.riserHeight, policy.preferredRiserHeightMm);
  const landingDepthMm = validMm(source.landingDepth, toMmUnchecked(DEFAULT_STAIR_SPECIFICATION.landingDepth));
  const guardHeightMm = validMm(source.guardHeight, toMmUnchecked(DEFAULT_STAIR_SPECIFICATION.guardHeight));
  return {
    constructionType: source.constructionType === 'rc-waist-slab' ? 'rc-waist-slab' : 'steel-stringer',
    clearWidthMm: upgradeToPlanningGates ? Math.max(clearWidthMm, policy.minimumEgressWidthMm) : clearWidthMm,
    treadMm: upgradeToPlanningGates ? Math.max(treadMm, policy.minimumTreadDepthMm) : treadMm,
    targetRiserMm: Math.min(targetRiserMm, policy.preferredRiserHeightMm, policy.maximumRiserHeightMm),
    landingDepthMm: upgradeToPlanningGates
      ? Math.max(landingDepthMm, clearWidthMm, policy.minimumLandingDepthMm, policy.minimumEgressWidthMm)
      : landingDepthMm,
    guardHeightMm: upgradeToPlanningGates ? Math.max(guardHeightMm, policy.minimumGuardHeightMm) : guardHeightMm,
  };
}

function readElevatorSpecification(
  connection: Readonly<VerticalConnection>,
  issues: MutableIssues,
): ResolvedElevatorSpecification | undefined {
  if (!connection.elevatorSpecification) {
    addIssue(issues, 'elevator.specification.missing', 'warning', false, 'Legacy elevator specification was inferred from defaults.', connection.id);
  }
  const source = { ...DEFAULT_ELEVATOR_SPECIFICATION, ...(connection.elevatorSpecification ?? {}) } as ResolvedElevatorSpecification;
  if (Object.values(source).some((value) => toPositiveMetricMm(value) === undefined)) {
    addIssue(issues, 'elevator.specification.invalid', 'error', true, 'Elevator specification contains a non-positive or non-finite metric.', connection.id);
    return undefined;
  }
  return { ...source };
}

function safeElevatorSpecification(specification: Readonly<ElevatorSpecification> | undefined): ResolvedElevatorSpecification {
  const source = { ...DEFAULT_ELEVATOR_SPECIFICATION, ...(specification ?? {}) } as ResolvedElevatorSpecification;
  const safe = (value: number | undefined, fallback: number): number => value === undefined || toPositiveMetricMm(value) === undefined ? fallback : toMetres(toMmUnchecked(value));
  return {
    shaftWidth: safe(source.shaftWidth, DEFAULT_ELEVATOR_SPECIFICATION.shaftWidth),
    shaftDepth: safe(source.shaftDepth, DEFAULT_ELEVATOR_SPECIFICATION.shaftDepth),
    carClearWidth: safe(source.carClearWidth, DEFAULT_ELEVATOR_SPECIFICATION.carClearWidth),
    carClearDepth: safe(source.carClearDepth, DEFAULT_ELEVATOR_SPECIFICATION.carClearDepth),
    doorClearWidth: safe(source.doorClearWidth, DEFAULT_ELEVATOR_SPECIFICATION.doorClearWidth),
    frontClearDepth: safe(source.frontClearDepth, DEFAULT_ELEVATOR_SPECIFICATION.frontClearDepth),
    doorClearHeight: safe(source.doorClearHeight, DEFAULT_ELEVATOR_SPECIFICATION.doorClearHeight ?? 2.1),
    carClearHeight: safe(source.carClearHeight, DEFAULT_ELEVATOR_SPECIFICATION.carClearHeight ?? 2.3),
    pitDepth: safe(source.pitDepth, DEFAULT_ELEVATOR_SPECIFICATION.pitDepth ?? 1.4),
    overrunHeight: safe(source.overrunHeight, DEFAULT_ELEVATOR_SPECIFICATION.overrunHeight ?? 3.8),
    sillDepth: safe(source.sillDepth, DEFAULT_ELEVATOR_SPECIFICATION.sillDepth ?? 0.16),
    sillGap: safe(source.sillGap, DEFAULT_ELEVATOR_SPECIFICATION.sillGap ?? 0.03),
  };
}

function deriveStairSegmentMetrics(
  riseMm: number,
  input: StairMetricInput,
  policy: VerticalCirculationPolicy,
): StairSegmentMetrics {
  const riserCount = Math.max(
    2,
    Math.ceil(riseMm / policy.maximumRiserHeightMm),
    Math.round(riseMm / Math.max(1, input.targetRiserMm)),
  );
  const riserScheduleMm = distributeIntegerTotal(riseMm, riserCount);
  const actualRiserMm = Math.round(riseMm / riserCount);
  const minimumFlightCount = riserCount >= 4 ? 2 : 1;
  const flightCount = Math.max(minimumFlightCount, Math.ceil(riserCount / policy.maximumRisersPerFlight));
  const flightRiserCounts = distributeIntegerTotal(riserCount, flightCount);
  const flightRunsMm = flightRiserCounts.map((count) => Math.max(0, count - 1) * input.treadMm);
  const intermediateLandingCount = Math.max(0, flightCount - 1);
  const totalRunMm = flightRunsMm.reduce((sum, run) => sum + run, 0)
    + intermediateLandingCount * input.landingDepthMm;
  const requiredWidthMm = flightCount > 1
    ? input.clearWidthMm * 2 + policy.stairWellGapMm
    : input.clearWidthMm;
  const requiredDepthMm = Math.max(...flightRunsMm) + input.landingDepthMm;
  return {
    riseMm,
    riserCount,
    riserScheduleMm,
    actualRiserMm,
    flightRiserCounts,
    flightRunsMm,
    totalRunMm,
    requiredWidthMm,
    requiredDepthMm,
  };
}

function readEnvelope(
  connection: Readonly<VerticalConnection>,
  requiredWidthMm: number,
  requiredDepthMm: number,
  kind: 'stair' | 'elevator',
  issues: MutableIssues,
): { widthMm: number; depthMm: number; inferred: boolean } | undefined {
  const widthMm = connection.width === undefined ? undefined : toPositiveMetricMm(connection.width);
  const depthMm = connection.depth === undefined ? undefined : toPositiveMetricMm(connection.depth);
  if ((connection.width !== undefined && widthMm === undefined) || (connection.depth !== undefined && depthMm === undefined)) {
    addIssue(issues, `${kind}.specification.invalid`, 'error', true, 'Connection envelope dimensions must be finite and positive.', connection.id);
    return undefined;
  }
  const inferred = widthMm === undefined || depthMm === undefined;
  const resolvedWidthMm = widthMm ?? requiredWidthMm;
  const resolvedDepthMm = depthMm ?? requiredDepthMm;
  if (inferred) {
    addIssue(issues, `${kind}.envelope.inferred`, 'warning', false, 'Missing connection envelope dimension was inferred from required geometry.', connection.id);
  }
  if (resolvedWidthMm < requiredWidthMm || resolvedDepthMm < requiredDepthMm) {
    addIssue(
      issues,
      `${kind}.envelope.insufficient`,
      'error',
      true,
      `Available ${resolvedWidthMm}×${resolvedDepthMm} mm envelope is smaller than required ${requiredWidthMm}×${requiredDepthMm} mm.`,
      connection.id,
    );
    return undefined;
  }
  return { widthMm: resolvedWidthMm, depthMm: resolvedDepthMm, inferred };
}

function servedLevelDesigns(
  context: DerivationContext,
  connection: Readonly<VerticalConnection>,
): VerticalServedLevel[] {
  return resolvedLevelDesigns(context.servedLevels, connection);
}

function resolvedLevelDesigns(
  levels: readonly ResolvedLevel[],
  connection: Readonly<VerticalConnection>,
): VerticalServedLevel[] {
  return levels.map((level) => ({
    levelId: level.source.id,
    name: level.source.name,
    elevationMm: level.elevationMm,
    point: level.point,
    role: level.source.id === connection.fromLevelId
      ? 'from'
      : level.source.id === connection.toLevelId
        ? 'to'
        : 'intermediate',
  }));
}

function connectivityForDesigns(
  levels: readonly { id: string; elevationMm: number }[],
  designs: readonly VerticalConnectionDesign[],
  dischargeLevelIds: readonly string[],
  accessibleOnly: boolean,
): VerticalConnectivityResult {
  const reverseEdges = new Map<string, Set<string>>();
  levels.forEach((level) => reverseEdges.set(level.id, new Set()));
  designs.forEach((design) => {
    if (accessibleOnly && !design.accessible) return;
    adjacentPairs(design.servedLevels).forEach(([lower, upper]) => {
      if (design.travel.canTravelUp) reverseEdges.get(upper.levelId)?.add(lower.levelId);
      if (design.travel.canTravelDown) reverseEdges.get(lower.levelId)?.add(upper.levelId);
    });
  });
  const reachable = new Set(dischargeLevelIds);
  const queue = [...dischargeLevelIds];
  while (queue.length > 0) {
    const destination = queue.shift();
    if (!destination) continue;
    [...(reverseEdges.get(destination) ?? [])].sort().forEach((origin) => {
      if (reachable.has(origin)) return;
      reachable.add(origin);
      queue.push(origin);
    });
  }
  const allIds = levels.map((level) => level.id).sort();
  return {
    dischargeLevelIds: [...dischargeLevelIds].sort(),
    reachableLevelIds: allIds.filter((id) => reachable.has(id)),
    disconnectedLevelIds: allIds.filter((id) => !reachable.has(id)),
  };
}

function uniqueValidGraphLevels(levels: readonly Level[]): Array<{ id: string; elevationMm: number }> {
  const counts = countTokens(levels.map((level) => level.id));
  return levels.flatMap((level) => {
    const elevationMm = toMetricMm(level.elevation);
    return counts.get(level.id) === 1 && elevationMm !== undefined ? [{ id: level.id, elevationMm }] : [];
  }).sort((first, second) => first.elevationMm - second.elevationMm || first.id.localeCompare(second.id));
}

function dischargeLevels(levels: readonly { id: string; elevationMm: number }[]): string[] {
  if (levels.length === 0) return [];
  const minimum = Math.min(...levels.map((level) => level.elevationMm));
  return levels.filter((level) => level.elevationMm === minimum).map((level) => level.id).sort();
}

function rectangleFootprint(
  center: VerticalPointMm,
  widthMm: number,
  depthMm: number,
  rotationMilliDegrees: number,
): VerticalFootprintMm {
  const radians = rotationMilliDegrees / 1_000 * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const halfWidth = widthMm / 2;
  const halfDepth = depthMm / 2;
  const polygon = [
    rotateLocalPoint(center, -halfWidth, -halfDepth, cosine, sine),
    rotateLocalPoint(center, halfWidth, -halfDepth, cosine, sine),
    rotateLocalPoint(center, halfWidth, halfDepth, cosine, sine),
    rotateLocalPoint(center, -halfWidth, halfDepth, cosine, sine),
  ] as const;
  return { center, widthMm, depthMm, rotationMilliDegrees, polygon };
}

function rotateLocalPoint(
  center: VerticalPointMm,
  localX: number,
  localY: number,
  cosine: number,
  sine: number,
): VerticalPointMm {
  return {
    xMm: Math.round(center.xMm + localX * cosine - localY * sine),
    yMm: Math.round(center.yMm + localX * sine + localY * cosine),
  };
}

function offsetLocalPoint(
  center: VerticalPointMm,
  localX: number,
  localY: number,
  rotationMilliDegrees: number,
): VerticalPointMm {
  const radians = rotationMilliDegrees / 1_000 * Math.PI / 180;
  return rotateLocalPoint(center, localX, localY, Math.cos(radians), Math.sin(radians));
}

function averagePoints(points: readonly VerticalPointMm[]): VerticalPointMm {
  return {
    xMm: Math.round(points.reduce((sum, point) => sum + point.xMm, 0) / Math.max(1, points.length)),
    yMm: Math.round(points.reduce((sum, point) => sum + point.yMm, 0) / Math.max(1, points.length)),
  };
}

function planRotationMilliDegrees(from: VerticalPointMm, to: VerticalPointMm): number {
  const deltaX = to.xMm - from.xMm;
  const deltaY = to.yMm - from.yMm;
  if (deltaX === 0 && deltaY === 0) return 0;
  const degrees = Math.atan2(deltaY, deltaX) * 180 / Math.PI - 90;
  const normalized = ((degrees + 180) % 360 + 360) % 360 - 180;
  return Math.round(normalized * 1_000);
}

function deriveTravel(
  direction: VerticalConnectionDirection,
  fromElevationMm: number,
  toElevationMm: number,
): VerticalTravelDesign {
  if (direction === 'both') return { canTravelUp: true, canTravelDown: true, sourceDirection: direction };
  const sourceForwardIsUp = toElevationMm > fromElevationMm;
  const forwardPermitted = direction === 'from-to';
  return {
    canTravelUp: forwardPermitted === sourceForwardIsUp,
    canTravelDown: forwardPermitted !== sourceForwardIsUp,
    sourceDirection: direction,
  };
}

function stairSlopeDegrees(riserMm: number, treadMm: number): number {
  return Math.round(Math.atan2(riserMm, treadMm) * 180 / Math.PI * 10) / 10;
}

function distributeIntegerTotal(total: number, count: number): number[] {
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

function adjacentPairs<T>(items: readonly T[]): Array<[T, T]> {
  const pairs: Array<[T, T]> = [];
  for (let index = 1; index < items.length; index += 1) pairs.push([items[index - 1], items[index]]);
  return pairs;
}

function quantizePoint(point: { x: number; y: number }): VerticalPointMm | undefined {
  const xMm = toMetricMm(point?.x);
  const yMm = toMetricMm(point?.y);
  return xMm === undefined || yMm === undefined ? undefined : { xMm, yMm };
}

function toMetricMm(value: number): number | undefined {
  if (!Number.isFinite(value)) return undefined;
  const millimetres = Math.round(value * MILLIMETRES_PER_METRE);
  return Math.abs(millimetres) <= MAX_ABSOLUTE_METRIC_MM ? millimetres : undefined;
}

function toPositiveMetricMm(value: number): number | undefined {
  const millimetres = toMetricMm(value);
  return millimetres !== undefined && millimetres > 0 ? millimetres : undefined;
}

function toMmUnchecked(metres: number): number {
  return Math.round(metres * MILLIMETRES_PER_METRE);
}

function toMetres(millimetres: number): number {
  return millimetres / MILLIMETRES_PER_METRE;
}

function isVerticalDirection(value: unknown): value is VerticalConnectionDirection {
  return value === 'both' || value === 'from-to' || value === 'to-from';
}

function resolvePolicy(overrides: Partial<VerticalCirculationPolicy>): VerticalCirculationPolicy {
  const resolved = { ...DEFAULT_VERTICAL_CIRCULATION_POLICY };
  (Object.keys(resolved) as Array<keyof VerticalCirculationPolicy>).forEach((key) => {
    const value = overrides[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) resolved[key] = value;
  });
  resolved.maximumRisersPerFlight = Math.max(1, Math.round(resolved.maximumRisersPerFlight));
  resolved.maximumRisersPerConnection = Math.max(resolved.maximumRisersPerFlight, Math.round(resolved.maximumRisersPerConnection));
  return resolved;
}

function stableDesignId(connection: Readonly<VerticalConnection>, lowerLevelId: string, upperLevelId: string): string {
  return `vcd_${fnv1a(`${connection.id}|${connection.kind}|${lowerLevelId}|${upperLevelId}`)}`;
}

function stableChildId(parentId: string, role: string, token: string): string {
  return `${parentId}_${role}_${fnv1a(`${role}|${token}`)}`;
}

function convexPolygonsHavePositiveAreaOverlap(
  first: readonly VerticalPointMm[],
  second: readonly VerticalPointMm[],
): boolean {
  if (first.length < 3 || second.length < 3) return false;
  const polygons = [first, second];
  for (const polygon of polygons) {
    for (let index = 0; index < polygon.length; index += 1) {
      const start = polygon[index];
      const end = polygon[(index + 1) % polygon.length];
      const axisX = end.yMm - start.yMm;
      const axisY = start.xMm - end.xMm;
      const project = (point: VerticalPointMm) => point.xMm * axisX + point.yMm * axisY;
      const firstProjection = first.map(project);
      const secondProjection = second.map(project);
      const overlap = Math.min(Math.max(...firstProjection), Math.max(...secondProjection))
        - Math.max(Math.min(...firstProjection), Math.min(...secondProjection));
      if (overlap <= 0) return false;
    }
  }
  return true;
}

function convexIntersectionAreaMm2(
  subject: readonly VerticalPointMm[],
  clip: readonly VerticalPointMm[],
): number {
  if (subject.length < 3 || clip.length < 3) return 0;
  let output = subject.map((point) => ({ x: point.xMm, y: point.yMm }));
  const clipSignedArea = polygonSignedArea2(clip.map((point) => ({ x: point.xMm, y: point.yMm })));
  const orientation = clipSignedArea >= 0 ? 1 : -1;
  for (let clipIndex = 0; clipIndex < clip.length && output.length > 0; clipIndex += 1) {
    const clipStart = { x: clip[clipIndex].xMm, y: clip[clipIndex].yMm };
    const clipEnd = { x: clip[(clipIndex + 1) % clip.length].xMm, y: clip[(clipIndex + 1) % clip.length].yMm };
    const input = output;
    output = [];
    for (let index = 0; index < input.length; index += 1) {
      const current = input[index];
      const previous = input[(index + input.length - 1) % input.length];
      const currentInside = orientation * cross2(clipStart, clipEnd, current) >= -1e-7;
      const previousInside = orientation * cross2(clipStart, clipEnd, previous) >= -1e-7;
      if (currentInside !== previousInside) output.push(segmentLineIntersection(previous, current, clipStart, clipEnd));
      if (currentInside) output.push(current);
    }
  }
  return Math.abs(polygonSignedArea2(output)) / 2;
}

function polygonClearanceSquaredMm(
  first: readonly VerticalPointMm[],
  second: readonly VerticalPointMm[],
): number {
  let minimum = Number.POSITIVE_INFINITY;
  const inspect = (points: readonly VerticalPointMm[], edges: readonly VerticalPointMm[]) => {
    points.forEach((point) => {
      for (let index = 0; index < edges.length; index += 1) {
        minimum = Math.min(minimum, pointSegmentDistanceSquared(
          point,
          edges[index],
          edges[(index + 1) % edges.length],
        ));
      }
    });
  };
  inspect(first, second);
  inspect(second, first);
  return Number.isFinite(minimum) ? minimum : Number.POSITIVE_INFINITY;
}

function pointSegmentDistanceSquared(
  point: VerticalPointMm,
  start: VerticalPointMm,
  end: VerticalPointMm,
): number {
  const deltaX = end.xMm - start.xMm;
  const deltaY = end.yMm - start.yMm;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  if (lengthSquared === 0) {
    const x = point.xMm - start.xMm;
    const y = point.yMm - start.yMm;
    return x * x + y * y;
  }
  const projection = Math.max(0, Math.min(1, (
    (point.xMm - start.xMm) * deltaX + (point.yMm - start.yMm) * deltaY
  ) / lengthSquared));
  const x = point.xMm - (start.xMm + projection * deltaX);
  const y = point.yMm - (start.yMm + projection * deltaY);
  return x * x + y * y;
}

function polygonSignedArea2(points: readonly { x: number; y: number }[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0);
}

function cross2(
  origin: { x: number; y: number },
  edgeEnd: { x: number; y: number },
  point: { x: number; y: number },
): number {
  return (edgeEnd.x - origin.x) * (point.y - origin.y)
    - (edgeEnd.y - origin.y) * (point.x - origin.x);
}

function segmentLineIntersection(
  segmentStart: { x: number; y: number },
  segmentEnd: { x: number; y: number },
  lineStart: { x: number; y: number },
  lineEnd: { x: number; y: number },
): { x: number; y: number } {
  const segmentX = segmentEnd.x - segmentStart.x;
  const segmentY = segmentEnd.y - segmentStart.y;
  const lineX = lineEnd.x - lineStart.x;
  const lineY = lineEnd.y - lineStart.y;
  const denominator = segmentX * lineY - segmentY * lineX;
  if (Math.abs(denominator) <= 1e-12) return { ...segmentEnd };
  const offsetX = lineStart.x - segmentStart.x;
  const offsetY = lineStart.y - segmentStart.y;
  const factor = (offsetX * lineY - offsetY * lineX) / denominator;
  return { x: segmentStart.x + factor * segmentX, y: segmentStart.y + factor * segmentY };
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function countTokens(tokens: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  tokens.forEach((token) => counts.set(token, (counts.get(token) ?? 0) + 1));
  return counts;
}

function addIssue(
  issues: MutableIssues,
  code: VerticalCirculationIssueCode,
  severity: VerticalCirculationIssueSeverity,
  fatal: boolean,
  message: string,
  connectionId?: string,
  levelId?: string,
): void {
  issues.push({ code, severity, fatal, message, connectionId, levelId });
}

function hasFatalIssue(issues: readonly VerticalCirculationIssue[]): boolean {
  return issues.some((issue) => issue.fatal);
}

function sortIssues(issues: readonly VerticalCirculationIssue[]): VerticalCirculationIssue[] {
  return [...issues].sort((first, second) => (
    first.code.localeCompare(second.code)
    || (first.connectionId ?? '').localeCompare(second.connectionId ?? '')
    || (first.levelId ?? '').localeCompare(second.levelId ?? '')
    || first.message.localeCompare(second.message)
  ));
}

function resultFailure(
  connectionId: string,
  issues: readonly VerticalCirculationIssue[],
  proposal?: VerticalConnectionAutoProposal,
): InvalidVerticalConnectionDesignResult {
  return {
    ok: false,
    connectionId,
    proposal,
    issues: sortIssues(issues),
  };
}
