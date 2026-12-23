import type { Level, Point, VerticalConnection } from '../types';
import {
  resolveVerticalLevelFootprints,
  type ElevatorVerticalConnectionDesign,
  type StairStorySegmentDesign,
  type StairVerticalConnectionDesign,
  type VerticalConnectionDesign,
  type VerticalConnectionDesignResult,
  type VerticalFootprintMm,
  type VerticalPointMm,
} from './verticalCirculationDesign';

export interface VerticalPlanPointMm {
  xMm: number;
  yMm: number;
}

export interface VerticalPlanSegmentMm {
  start: VerticalPlanPointMm;
  end: VerticalPlanPointMm;
}

export interface VerticalPlanPolygonMm {
  id: string;
  role: 'shaft-envelope' | 'shaft-required' | 'floor-landing' | 'intermediate-landing' | 'lobby' | 'stair-flight' | 'elevator-car';
  center: VerticalPlanPointMm;
  widthMm: number;
  depthMm: number;
  rotationMilliDegrees: number;
  polygon: readonly [VerticalPlanPointMm, VerticalPlanPointMm, VerticalPlanPointMm, VerticalPlanPointMm];
}

export type VerticalPlanTravel = 'up' | 'down' | 'both';

export interface VerticalPlanDirectionMm {
  travel: VerticalPlanTravel;
  label: 'UP' | 'DN' | 'UP/DN';
  /** Canonical travel path: a straight run for one flight, otherwise the U-return path. */
  path: VerticalPlanPointMm[];
  arrowheads: Array<{
    travel: 'up' | 'down';
    polygon: readonly [VerticalPlanPointMm, VerticalPlanPointMm, VerticalPlanPointMm];
  }>;
}

interface VerticalPlanGeometryBaseMm {
  sourceConnectionId: string;
  designId?: string;
  levelId: string;
  servedLevelIndex: number;
  servedLevelCount: number;
  point: VerticalPlanPointMm;
  elevationMm: number;
  valid: boolean;
  travel: VerticalPlanTravel;
  travelLabel: 'UP' | 'DN' | 'UP/DN';
  adjacentLevelNames: { up?: string; down?: string };
  envelope: VerticalPlanPolygonMm;
  requiredShaft: VerticalPlanPolygonMm;
  floorLanding?: VerticalPlanPolygonMm;
}

export interface StairPlanFlightMm {
  id: string;
  index: number;
  lane: 0 | 1;
  direction: 'forward' | 'return';
  treadCount: number;
  treadMm: number;
  runMm: number;
  footprint: VerticalPlanPolygonMm;
  treads: VerticalPlanSegmentMm[];
}

export interface StairPlanGeometryMm extends VerticalPlanGeometryBaseMm {
  kind: 'stair';
  segmentId: string;
  laneWidthMm: number;
  wellGapMm: number;
  landingDepthMm: number;
  /** Present only when the resolved story segment actually changes flight. */
  intermediateLanding?: VerticalPlanPolygonMm;
  intermediateLandingIds: string[];
  flights: StairPlanFlightMm[];
  direction: VerticalPlanDirectionMm;
  totalRiserCount: number;
  actualRiserMm?: number;
}

export interface ElevatorServedPlanGeometryMm extends VerticalPlanGeometryBaseMm {
  kind: 'elevator';
  stopKind: 'served';
  stopId?: string;
  car: VerticalPlanPolygonMm;
  lobby: VerticalPlanPolygonMm;
  doorClearWidthMm: number;
  doorClearHeightMm: number;
  sillDepthMm: number;
  sillGapMm: number;
  pitDepthMm: number;
  overrunHeightMm: number;
  doorOpening: VerticalPlanSegmentMm;
  doorLeaves: readonly [VerticalPlanSegmentMm, VerticalPlanSegmentMm];
  callPanel: ElevatorPlanLandingDeviceMm;
  floorIndicator: ElevatorPlanLandingDeviceMm;
}

export interface ElevatorPassThroughPlanGeometryMm extends VerticalPlanGeometryBaseMm {
  kind: 'elevator';
  stopKind: 'pass-through';
  traversedLevelIndex: number;
  traversedLevelCount: number;
}

export type ElevatorPlanGeometryMm = ElevatorServedPlanGeometryMm | ElevatorPassThroughPlanGeometryMm;

export interface ElevatorPlanLandingDeviceMm {
  /** Matches the corresponding ThreePreview/GLB semantic ID. */
  id: string;
  role: 'call-panel' | 'floor-indicator';
  point: VerticalPlanPointMm;
  widthMm: number;
  depthMm: number;
  rotationMilliDegrees: number;
  mountingHeightMm: number;
  floorLabel: string;
}

export type VerticalPlanGeometryMm = StairPlanGeometryMm | ElevatorPlanGeometryMm;

export interface VerticalPlanDiagnosticMm {
  id: string;
  sourceConnectionId: string;
  levelId: string;
  point: VerticalPlanPointMm;
  issueCodes: string[];
}

/**
 * Resolver-to-plan adapter shared by the live editor, SVG/PDF/PNG and DXF.
 * Every point is a deterministic integer millimetre and every footprint is already rotated.
 */
export function resolveVerticalPlanGeometryMm(
  connection: Readonly<VerticalConnection>,
  designResult: Readonly<VerticalConnectionDesignResult>,
  activeLevelId: string | undefined,
  _levels: readonly Level[] = [],
): VerticalPlanGeometryMm | null {
  if (!activeLevelId) return null;
  if (!designResult.ok) return null;
  const design = designResult.design;
  const servedLevelIndex = design.servedLevels.findIndex((served) => served.levelId === activeLevelId);
  if (servedLevelIndex >= 0) {
    return design.kind === 'stair'
      ? resolveDesignedStair(connection, design, activeLevelId, servedLevelIndex)
      : resolveDesignedElevator(connection, design, activeLevelId, servedLevelIndex);
  }
  if (design.kind !== 'elevator') return null;
  const traversedLevelIndex = design.traversedLevels.findIndex((traversed) => traversed.levelId === activeLevelId);
  return traversedLevelIndex >= 0
    ? resolvePassThroughElevator(connection, design, activeLevelId, traversedLevelIndex)
    : null;
}

/** Compatibility wrapper. Fatal designs remain absent instead of acquiring corrective geometry. */
export function resolveStairPlanGeometryMm(
  connection: Readonly<VerticalConnection>,
  designResult: Readonly<VerticalConnectionDesignResult>,
  activeLevelId: string | undefined,
): StairPlanGeometryMm | null {
  const resolved = resolveVerticalPlanGeometryMm(connection, designResult, activeLevelId);
  if (resolved?.kind === 'stair') return resolved;
  return null;
}

/** Stable, geometry-free marker for validation UI and exports when construction derivation failed. */
export function resolveVerticalPlanDiagnosticMm(
  connection: Readonly<VerticalConnection>,
  designResult: Readonly<VerticalConnectionDesignResult>,
  activeLevelId: string | undefined,
  levels: readonly Level[],
): VerticalPlanDiagnosticMm | null {
  if (!activeLevelId || designResult.ok) return null;
  const active = levels.find((level) => level.id === activeLevelId);
  const fromLevel = levels.find((level) => level.id === connection.fromLevelId);
  const toLevel = levels.find((level) => level.id === connection.toLevelId);
  if (!active || !fromLevel || !toLevel) return null;
  const metrics = [active.elevation, fromLevel.elevation, toLevel.elevation, connection.from.x, connection.from.y, connection.to.x, connection.to.y];
  if (!metrics.every(Number.isFinite)) return null;
  const minimumElevation = Math.min(fromLevel.elevation, toLevel.elevation);
  const maximumElevation = Math.max(fromLevel.elevation, toLevel.elevation);
  if (active.elevation < minimumElevation || active.elevation > maximumElevation) return null;
  const denominator = toLevel.elevation - fromLevel.elevation;
  if (Math.abs(denominator) < 0.0005) return null;
  const progress = (active.elevation - fromLevel.elevation) / denominator;
  const point = metricPoint({
    x: connection.from.x + (connection.to.x - connection.from.x) * progress,
    y: connection.from.y + (connection.to.y - connection.from.y) * progress,
  });
  const issueCodes = [...new Set(
    designResult.issues
      .filter((issue) => issue.fatal || issue.severity === 'error')
      .map((issue) => issue.code),
  )].sort();
  return {
    id: `${connection.id}:diagnostic:${activeLevelId}`,
    sourceConnectionId: connection.id,
    levelId: activeLevelId,
    point,
    issueCodes,
  };
}

function resolveDesignedStair(
  connection: Readonly<VerticalConnection>,
  design: Readonly<StairVerticalConnectionDesign>,
  activeLevelId: string,
  servedLevelIndex: number,
): StairPlanGeometryMm {
  const served = design.servedLevels[servedLevelIndex];
  const direction = resolveTravel(design, servedLevelIndex);
  const segment = selectStairSegment(design, servedLevelIndex, direction.travel);
  const levelFootprints = resolveVerticalLevelFootprints([design]).filter((footprint) => footprint.levelId === activeLevelId);
  const envelopeSource = levelFootprints.find((footprint) => footprint.sourceRole === 'shaft-envelope')?.footprint
    ?? translateFootprintTo(design.shaft.envelopeFootprint, served.point);
  const floorLandingSource = levelFootprints.find((footprint) => footprint.sourceRole === 'floor-landing')?.footprint;
  const requiredSource = translateFootprintTo(design.shaft.requiredFootprint, served.point);
  const delta = {
    xMm: served.point.xMm - design.shaft.requiredFootprint.center.xMm,
    yMm: served.point.yMm - design.shaft.requiredFootprint.center.yMm,
  };
  const landingSource = design.landings.find((landing) => segment.intermediateLandingIds.includes(landing.id))?.footprint;
  const intermediateSource = segment.intermediateLandingIds.length === 0
    ? undefined
    : landingSource
      ? translateFootprintBy(landingSource, delta)
      : footprintAt(
        transformLocal(
          served.point,
          0,
          Math.round((requiredSource.depthMm - design.landingDepthMm) / 2),
          requiredSource.rotationMilliDegrees,
        ),
        requiredSource.widthMm,
        design.landingDepthMm,
        requiredSource.rotationMilliDegrees,
      );

  const laneWidthMm = Math.min(Math.max(1, Math.floor(requiredSource.widthMm / 2)), design.clearWidthMm);
  const wellGapMm = Math.max(0, requiredSource.widthMm - laneWidthMm * 2);
  const landingDepthMm = Math.min(requiredSource.depthMm, design.landingDepthMm);
  // The construction resolver and ThreePreview place the U-turn landing on +localY.
  // Flights occupy only the run between -localY and the landing edge; they may touch that
  // edge but must never consume landing area in plan.
  const negativeRunEdgeLocalY = -requiredSource.depthMm / 2;
  const landingRunEdgeLocalY = requiredSource.depthMm / 2 - landingDepthMm;
  const flights: StairPlanFlightMm[] = segment.flights.map((flight) => {
    const lane = (Math.abs(flight.index) % 2) as 0 | 1;
    const localCenterX = -requiredSource.widthMm / 2 + laneWidthMm / 2 + lane * (laneWidthMm + wellGapMm);
    const localCenterY = flight.direction === 'forward'
      ? negativeRunEdgeLocalY + flight.runMm / 2
      : landingRunEdgeLocalY - flight.runMm / 2;
    const flightCenter = transformLocal(served.point, localCenterX, localCenterY, requiredSource.rotationMilliDegrees);
    const footprint = planPolygon(
      flight.id,
      'stair-flight',
      footprintAt(flightCenter, laneWidthMm, flight.runMm, requiredSource.rotationMilliDegrees),
    );
    const treads = Array.from({ length: flight.treadCount }, (_, treadIndex): VerticalPlanSegmentMm => {
      const distanceMm = Math.round((treadIndex + 0.5) * design.treadMm);
      const localY = flight.direction === 'forward'
        ? negativeRunEdgeLocalY + distanceMm
        : landingRunEdgeLocalY - distanceMm;
      return {
        start: transformLocal(served.point, localCenterX - Math.round(laneWidthMm * 0.44), localY, requiredSource.rotationMilliDegrees),
        end: transformLocal(served.point, localCenterX + Math.round(laneWidthMm * 0.44), localY, requiredSource.rotationMilliDegrees),
      };
    });
    return {
      id: flight.id,
      index: flight.index,
      lane,
      direction: flight.direction,
      treadCount: flight.treadCount,
      treadMm: design.treadMm,
      runMm: flight.runMm,
      footprint,
      treads,
    };
  });
  const laneCenterLocalX = (lane: 0 | 1) => (
    -requiredSource.widthMm / 2 + laneWidthMm / 2 + lane * (laneWidthMm + wellGapMm)
  );
  const forwardFlight = flights.find((flight) => flight.direction === 'forward') ?? flights[0];
  const returnFlight = flights.find((flight) => flight.direction === 'return') ?? flights.at(-1) ?? flights[0];
  const runInsetMm = (flight: Readonly<StairPlanFlightMm>) => Math.min(80, Math.max(20, Math.round(flight.runMm * 0.04)));
  const forwardFloorLocalY = negativeRunEdgeLocalY + runInsetMm(forwardFlight);
  const returnFloorLocalY = landingRunEdgeLocalY - returnFlight.runMm + runInsetMm(returnFlight);
  const turnLocalY = landingRunEdgeLocalY + Math.round(landingDepthMm / 2);
  const singleFlight = flights.length === 1 ? flights[0] : undefined;
  const singleFlightInsetMm = singleFlight ? runInsetMm(singleFlight) : 0;
  const upPath = singleFlight
    ? [
      transformLocal(
        served.point,
        laneCenterLocalX(singleFlight.lane),
        singleFlight.direction === 'forward'
          ? negativeRunEdgeLocalY + singleFlightInsetMm
          : landingRunEdgeLocalY - singleFlightInsetMm,
        requiredSource.rotationMilliDegrees,
      ),
      transformLocal(
        served.point,
        laneCenterLocalX(singleFlight.lane),
        singleFlight.direction === 'forward'
          ? negativeRunEdgeLocalY + singleFlight.runMm - singleFlightInsetMm
          : landingRunEdgeLocalY - singleFlight.runMm + singleFlightInsetMm,
        requiredSource.rotationMilliDegrees,
      ),
    ]
    : [
      transformLocal(served.point, laneCenterLocalX(forwardFlight.lane), forwardFloorLocalY, requiredSource.rotationMilliDegrees),
      transformLocal(served.point, laneCenterLocalX(forwardFlight.lane), turnLocalY, requiredSource.rotationMilliDegrees),
      transformLocal(served.point, laneCenterLocalX(returnFlight.lane), turnLocalY, requiredSource.rotationMilliDegrees),
      transformLocal(served.point, laneCenterLocalX(returnFlight.lane), returnFloorLocalY, requiredSource.rotationMilliDegrees),
    ];
  const arrowheads: VerticalPlanDirectionMm['arrowheads'] = [];
  if (direction.travel === 'up' || direction.travel === 'both') {
    arrowheads.push({ travel: 'up', polygon: arrowhead(upPath[upPath.length - 2], upPath[upPath.length - 1], 130) });
  }
  if (direction.travel === 'down' || direction.travel === 'both') {
    arrowheads.push({ travel: 'down', polygon: arrowhead(upPath[1], upPath[0], 130) });
  }
  return {
    kind: 'stair',
    sourceConnectionId: connection.id,
    designId: design.id,
    levelId: activeLevelId,
    servedLevelIndex,
    servedLevelCount: design.servedLevels.length,
    point: { ...served.point },
    elevationMm: served.elevationMm,
    valid: true,
    travel: direction.travel,
    travelLabel: direction.label,
    adjacentLevelNames: adjacentLevelNames(design, servedLevelIndex),
    envelope: planPolygon(design.shaft.id, 'shaft-envelope', envelopeSource),
    requiredShaft: planPolygon(`${design.shaft.id}:required`, 'shaft-required', requiredSource),
    floorLanding: floorLandingSource
      ? planPolygon(design.landings.find((landing) => landing.levelId === activeLevelId && landing.kind === 'floor')?.id ?? `${design.id}:floor:${activeLevelId}`, 'floor-landing', floorLandingSource)
      : undefined,
    segmentId: segment.id,
    laneWidthMm,
    wellGapMm,
    landingDepthMm,
    intermediateLanding: intermediateSource
      ? planPolygon(
        segment.intermediateLandingIds[0] ?? `${segment.id}:intermediate`,
        'intermediate-landing',
        intermediateSource,
      )
      : undefined,
    intermediateLandingIds: [...segment.intermediateLandingIds],
    flights,
    direction: { ...direction, path: upPath, arrowheads },
    totalRiserCount: segment.riserCount,
    actualRiserMm: segment.actualRiserMm,
  };
}

function resolveDesignedElevator(
  connection: Readonly<VerticalConnection>,
  design: Readonly<ElevatorVerticalConnectionDesign>,
  activeLevelId: string,
  servedLevelIndex: number,
): ElevatorServedPlanGeometryMm {
  const served = design.servedLevels[servedLevelIndex];
  const direction = resolveTravel(design, servedLevelIndex);
  const levelFootprints = resolveVerticalLevelFootprints([design]).filter((footprint) => footprint.levelId === activeLevelId);
  const envelopeSource = levelFootprints.find((footprint) => footprint.sourceRole === 'shaft-envelope')?.footprint
    ?? translateFootprintTo(design.shaft.envelopeFootprint, served.point);
  const requiredSource = translateFootprintTo(design.shaft.requiredFootprint, served.point);
  const lobbyEntry = levelFootprints.find((footprint) => footprint.sourceRole === 'lobby');
  const lobbySource = lobbyEntry?.footprint ?? footprintAt(
    transformLocal(served.point, 0, Math.round((requiredSource.depthMm + design.lobby.clearDepthMm) / 2), requiredSource.rotationMilliDegrees),
    Math.max(requiredSource.widthMm, 1_500),
    design.lobby.clearDepthMm,
    requiredSource.rotationMilliDegrees,
  );
  const carSource = footprintAt(served.point, design.car.widthMm, design.car.depthMm, requiredSource.rotationMilliDegrees);
  const doorHalfWidth = Math.round(design.door.clearWidthMm / 2);
  const frontY = requiredSource.depthMm / 2;
  const doorOpening = {
    start: transformLocal(served.point, -doorHalfWidth, frontY, requiredSource.rotationMilliDegrees),
    end: transformLocal(served.point, doorHalfWidth, frontY, requiredSource.rotationMilliDegrees),
  };
  const doorInsetMm = Math.min(180, Math.round(requiredSource.depthMm * 0.12));
  const doorApex = transformLocal(served.point, 0, frontY - doorInsetMm, requiredSource.rotationMilliDegrees);
  const stop = design.stops?.find((candidate) => candidate.levelId === activeLevelId);
  const doorHeightMm = design.door.clearHeightMm ?? 2_100;
  const headerHeightMm = design.door.headerHeightMm ?? 150;
  const landingDevices = elevatorLandingDevices(
    design.id,
    activeLevelId,
    served.name,
    served.point,
    requiredSource.rotationMilliDegrees,
    frontY,
    doorHalfWidth,
    doorHeightMm + Math.round(headerHeightMm / 2),
  );
  return {
    kind: 'elevator',
    stopKind: 'served',
    sourceConnectionId: connection.id,
    designId: design.id,
    levelId: activeLevelId,
    servedLevelIndex,
    servedLevelCount: design.servedLevels.length,
    point: { ...served.point },
    elevationMm: served.elevationMm,
    valid: true,
    travel: direction.travel,
    travelLabel: direction.label,
    adjacentLevelNames: adjacentLevelNames(design, servedLevelIndex),
    envelope: planPolygon(design.shaft.id, 'shaft-envelope', envelopeSource),
    requiredShaft: planPolygon(`${design.shaft.id}:required`, 'shaft-required', requiredSource),
    lobby: planPolygon(lobbyEntry?.id ?? `${design.id}:lobby:${activeLevelId}`, 'lobby', lobbySource),
    car: planPolygon(`${design.id}:car:${activeLevelId}`, 'elevator-car', carSource),
    stopId: stop?.id,
    doorClearWidthMm: design.door.clearWidthMm,
    doorClearHeightMm: doorHeightMm,
    sillDepthMm: design.door.sillDepthMm ?? 160,
    sillGapMm: design.door.sillGapMm ?? 30,
    pitDepthMm: design.pit?.depthMm ?? 1_400,
    overrunHeightMm: design.overrun?.heightMm ?? 3_800,
    doorOpening,
    doorLeaves: [
      { start: doorOpening.start, end: doorApex },
      { start: doorApex, end: doorOpening.end },
    ],
    ...landingDevices,
  };
}

function resolvePassThroughElevator(
  connection: Readonly<VerticalConnection>,
  design: Readonly<ElevatorVerticalConnectionDesign>,
  activeLevelId: string,
  traversedLevelIndex: number,
): ElevatorPassThroughPlanGeometryMm {
  const traversed = design.traversedLevels[traversedLevelIndex];
  const levelFootprint = resolveVerticalLevelFootprints([design]).find((footprint) => (
    footprint.levelId === activeLevelId && footprint.sourceRole === 'shaft-envelope'
  ));
  const envelopeSource = levelFootprint?.footprint
    ?? translateFootprintTo(design.shaft.envelopeFootprint, traversed.point);
  const requiredSource = translateFootprintTo(design.shaft.requiredFootprint, traversed.point);
  const direction = design.travel.canTravelUp && design.travel.canTravelDown
    ? { travel: 'both' as const, label: 'UP/DN' as const }
    : design.travel.canTravelUp
      ? { travel: 'up' as const, label: 'UP' as const }
      : { travel: 'down' as const, label: 'DN' as const };
  return {
    kind: 'elevator',
    stopKind: 'pass-through',
    sourceConnectionId: connection.id,
    designId: design.id,
    levelId: activeLevelId,
    servedLevelIndex: -1,
    servedLevelCount: design.servedLevels.length,
    traversedLevelIndex,
    traversedLevelCount: design.traversedLevels.length,
    point: { ...traversed.point },
    elevationMm: traversed.elevationMm,
    valid: true,
    travel: direction.travel,
    travelLabel: direction.label,
    adjacentLevelNames: {
      down: design.travel.canTravelDown ? design.traversedLevels[traversedLevelIndex - 1]?.name : undefined,
      up: design.travel.canTravelUp ? design.traversedLevels[traversedLevelIndex + 1]?.name : undefined,
    },
    envelope: planPolygon(levelFootprint?.id ?? `${design.shaft.id}:pass-through:${activeLevelId}`, 'shaft-envelope', envelopeSource),
    requiredShaft: planPolygon(`${design.shaft.id}:required:pass-through:${activeLevelId}`, 'shaft-required', requiredSource),
  };
}

function elevatorLandingDevices(
  designId: string,
  levelId: string,
  floorLabel: string,
  center: Readonly<VerticalPlanPointMm>,
  rotationMilliDegrees: number,
  frontLocalY: number,
  doorHalfWidth: number,
  indicatorMountingHeightMm: number,
): Pick<ElevatorServedPlanGeometryMm, 'callPanel' | 'floorIndicator'> {
  const deviceBaseId = `${designId}:landing-device:${levelId}`;
  const faceOffsetMm = 55;
  return {
    callPanel: {
      id: `${deviceBaseId}:call-panel`,
      role: 'call-panel',
      point: transformLocal(center, doorHalfWidth + 250, frontLocalY + faceOffsetMm, rotationMilliDegrees),
      widthMm: 90,
      depthMm: 55,
      rotationMilliDegrees,
      mountingHeightMm: 1_050,
      floorLabel,
    },
    floorIndicator: {
      id: `${deviceBaseId}:floor-indicator`,
      role: 'floor-indicator',
      point: transformLocal(center, 0, frontLocalY + faceOffsetMm, rotationMilliDegrees),
      widthMm: 380,
      depthMm: 55,
      rotationMilliDegrees,
      mountingHeightMm: indicatorMountingHeightMm,
      floorLabel,
    },
  };
}

function resolveTravel(design: Readonly<VerticalConnectionDesign>, servedLevelIndex: number): Pick<VerticalPlanDirectionMm, 'travel' | 'label'> {
  if (design.travel.canTravelUp && design.travel.canTravelDown) {
    if (servedLevelIndex === 0) return { travel: 'up', label: 'UP' };
    if (servedLevelIndex === design.servedLevels.length - 1) return { travel: 'down', label: 'DN' };
    return { travel: 'both', label: 'UP/DN' };
  }
  if (design.travel.canTravelUp) return { travel: 'up', label: 'UP' };
  return { travel: 'down', label: 'DN' };
}

function adjacentLevelNames(design: Readonly<VerticalConnectionDesign>, index: number): { up?: string; down?: string } {
  return {
    up: design.travel.canTravelUp ? design.servedLevels[index + 1]?.name : undefined,
    down: design.travel.canTravelDown ? design.servedLevels[index - 1]?.name : undefined,
  };
}

function selectStairSegment(
  design: Readonly<StairVerticalConnectionDesign>,
  servedLevelIndex: number,
  travel: VerticalPlanTravel,
): StairStorySegmentDesign {
  const served = design.servedLevels[servedLevelIndex];
  if ((travel === 'up' || travel === 'both') && design.travel.canTravelUp) {
    const upward = design.segments.find((segment) => segment.lowerLevelId === served.levelId);
    if (upward) return upward;
  }
  if ((travel === 'down' || travel === 'both') && design.travel.canTravelDown) {
    const downward = design.segments.find((segment) => segment.upperLevelId === served.levelId);
    if (downward) return downward;
  }
  return design.segments.find((segment) => segment.lowerLevelId === served.levelId || segment.upperLevelId === served.levelId) ?? design.segments[0];
}

function planPolygon(id: string, role: VerticalPlanPolygonMm['role'], footprint: Readonly<VerticalFootprintMm>): VerticalPlanPolygonMm {
  return {
    id,
    role,
    center: { ...footprint.center },
    widthMm: footprint.widthMm,
    depthMm: footprint.depthMm,
    rotationMilliDegrees: footprint.rotationMilliDegrees,
    polygon: [
      { ...footprint.polygon[0] },
      { ...footprint.polygon[1] },
      { ...footprint.polygon[2] },
      { ...footprint.polygon[3] },
    ],
  };
}

function footprintAt(center: Readonly<VerticalPointMm>, widthMm: number, depthMm: number, rotationMilliDegrees: number): VerticalFootprintMm {
  const halfWidth = widthMm / 2;
  const halfDepth = depthMm / 2;
  return {
    center: { ...center }, widthMm, depthMm, rotationMilliDegrees,
    polygon: [
      transformLocal(center, -halfWidth, -halfDepth, rotationMilliDegrees),
      transformLocal(center, halfWidth, -halfDepth, rotationMilliDegrees),
      transformLocal(center, halfWidth, halfDepth, rotationMilliDegrees),
      transformLocal(center, -halfWidth, halfDepth, rotationMilliDegrees),
    ],
  };
}

function translateFootprintTo(source: Readonly<VerticalFootprintMm>, center: Readonly<VerticalPointMm>): VerticalFootprintMm {
  return translateFootprintBy(source, { xMm: center.xMm - source.center.xMm, yMm: center.yMm - source.center.yMm });
}

function translateFootprintBy(source: Readonly<VerticalFootprintMm>, delta: Readonly<VerticalPointMm>): VerticalFootprintMm {
  const move = (point: Readonly<VerticalPointMm>) => ({ xMm: point.xMm + delta.xMm, yMm: point.yMm + delta.yMm });
  return {
    ...source,
    center: move(source.center),
    polygon: [move(source.polygon[0]), move(source.polygon[1]), move(source.polygon[2]), move(source.polygon[3])],
  };
}

function transformLocal(center: Readonly<VerticalPointMm>, localX: number, localY: number, rotationMilliDegrees: number): VerticalPlanPointMm {
  const radians = rotationMilliDegrees / 1_000 * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  return {
    xMm: Math.round(center.xMm + localX * cosine - localY * sine),
    yMm: Math.round(center.yMm + localX * sine + localY * cosine),
  };
}

function arrowhead(previous: Readonly<VerticalPlanPointMm>, end: Readonly<VerticalPlanPointMm>, sizeMm: number): readonly [VerticalPlanPointMm, VerticalPlanPointMm, VerticalPlanPointMm] {
  const dx = end.xMm - previous.xMm;
  const dy = end.yMm - previous.yMm;
  const length = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const base = { xMm: end.xMm - ux * sizeMm, yMm: end.yMm - uy * sizeMm };
  return [
    { ...end },
    { xMm: Math.round(base.xMm + nx * sizeMm * 0.52), yMm: Math.round(base.yMm + ny * sizeMm * 0.52) },
    { xMm: Math.round(base.xMm - nx * sizeMm * 0.52), yMm: Math.round(base.yMm - ny * sizeMm * 0.52) },
  ];
}

function metricPoint(point: Readonly<Point>): VerticalPlanPointMm {
  return { xMm: Math.round(point.x * 1_000), yMm: Math.round(point.y * 1_000) };
}
