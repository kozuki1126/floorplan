import { trimSolidInterval, type WallEndTrim } from './wallJoints2D';
import type { Opening, OpeningKind, Point, Wall } from '../types';

/**
 * Pure, renderer-independent construction-plan geometry for hosted openings.
 *
 * Model coordinates remain metres because the rest of floorplan uses metres. Every
 * construction dimension is also exposed as an integer millimetre value so SVG, DXF,
 * schedules and validators can consume one authoritative result without re-rounding.
 */

export const MILLIMETRES_PER_METRE = 1000;
const GEOMETRY_EPSILON_M = 1e-7;

export type OpeningPlanVariant = 'single' | 'double' | 'sliding' | 'passage' | 'window';
export type OpensToward = 'positive-normal' | 'negative-normal';

/**
 * Existing Opening objects are assignable to this interface. The optional fields also
 * accept old persisted documents that predate handing, and future documents that add
 * explicit leaf-count/opening-side metadata, without changing the shared domain type yet.
 */
export interface HostedOpeningPlanInput {
  id: string;
  name?: string;
  kind: OpeningKind;
  hostWallId: string;
  /** Distance from the wall start to the opening centre, in metres. */
  offset: number;
  width: number;
  height?: number;
  sillHeight?: number;
  handing?: Opening['handing'];
  operation?: Opening['operation'];
  /** Positive is the wall's left-hand normal when travelling start -> end. */
  opensToward?: OpensToward;
  /** A sliding opening defaults to two panels for compatibility with the current symbol. */
  leafCount?: 1 | 2;
}

export interface WallPlanFrame {
  wallId: string;
  origin: Point;
  tangent: Point;
  /** Left-hand unit normal of tangent. */
  normal: Point;
  lengthM: number;
  lengthMm: number;
  thicknessM: number;
  thicknessMm: number;
}

export interface DraftSegment2D {
  role: string;
  start: Point;
  end: Point;
}

export interface DraftBody2D {
  role: string;
  centerline: DraftSegment2D;
  /** Closed polygon, with the first point repeated at the end. */
  outline: Point[];
  thicknessMm: number;
}

export interface DraftArc2D {
  role: string;
  center: Point;
  start: Point;
  end: Point;
  radiusM: number;
  radiusMm: number;
  /** Signed, shortest angular sweep. Negative is clockwise in model coordinates. */
  sweepRadians: number;
  clockwise: boolean;
  /** Includes the exact start and end points. */
  points: Point[];
}

export interface OpeningPlacement2D {
  openingId: string;
  wallId: string;
  frame: WallPlanFrame;
  requestedWidthM: number;
  placedWidthM: number;
  requestedWidthMm: number;
  placedWidthMm: number;
  centerOffsetM: number;
  startOffsetM: number;
  endOffsetM: number;
  centerOffsetMm: number;
  startOffsetMm: number;
  endOffsetMm: number;
  start: Point;
  center: Point;
  end: Point;
}

export interface ResolvedOpeningPlanSemantics {
  variant: OpeningPlanVariant;
  handing: Opening['handing'];
  operation: Opening['operation'];
  opensToward: OpensToward;
  normalSign: 1 | -1;
  leafCount: 0 | 1 | 2;
}

export interface OpeningTagInfo {
  openingId: string;
  markKey: string;
  prefix: 'D' | 'W' | 'P';
  typeCode: 'D-S' | 'D-D' | 'D-SL' | 'W-FIX' | 'W-SL' | 'P';
  operationLabelJa: string;
  handingCode?: 'L' | 'R';
  opensTowardCode?: 'N+' | 'N-';
  nominalWidthMm: number;
  placedWidthMm: number;
  clearWidthMm: number;
  heightMm: number;
  sillHeightMm: number;
  leafWidthsMm: number[];
  dimensionText: string;
  labelText: string;
}

export interface OpeningPlanGeometry {
  placement: OpeningPlacement2D;
  semantics: ResolvedOpeningPlanSemantics;
  /** The physical void that consumers must remove from both wall faces/centreline. */
  wallCut: DraftSegment2D;
  jambCenterlines: DraftSegment2D[];
  jambBodies: DraftBody2D[];
  /** Closed-position references are useful for dimensions and swing-arc starts. */
  closedLeafCenterlines: DraftSegment2D[];
  /** Visible door bodies in the conventional 90-degree/open plan position. */
  leafBodies: DraftBody2D[];
  swingArcs: DraftArc2D[];
  /** Sector polygons used for clearance/collision overlays. */
  swingEnvelopes: Point[][];
  slidingTracks: DraftSegment2D[];
  slidingPanels: DraftBody2D[];
  slidingMotionArrows: DraftSegment2D[];
  glazingLines: DraftSegment2D[];
  tag: OpeningTagInfo;
}

export interface OpeningCutInterval {
  openingIds: string[];
  startOffsetM: number;
  endOffsetM: number;
  startOffsetMm: number;
  endOffsetMm: number;
  lengthM: number;
  lengthMm: number;
  start: Point;
  end: Point;
}

export interface WallSolidSegment {
  wallId: string;
  index: number;
  startOffsetM: number;
  endOffsetM: number;
  startOffsetMm: number;
  endOffsetMm: number;
  lengthM: number;
  lengthMm: number;
  centerline: DraftSegment2D;
  negativeFace: DraftSegment2D;
  positiveFace: DraftSegment2D;
}

export interface WallOpeningSplit2D {
  frame: WallPlanFrame;
  cuts: OpeningCutInterval[];
  solids: WallSolidSegment[];
}

export interface WallSplitOptions {
  /** Adjacent cuts closer than this are merged, preventing sub-print-width wall slivers. */
  mergeToleranceMm?: number;
  /** Solid remnants shorter than this are omitted. */
  minimumSolidLengthMm?: number;
  /** Joint trim from `resolveWallJoints`: moves only the solids that touch the wall ends. */
  endTrim?: WallEndTrim;
}

export interface OpeningDraftingOptions {
  frameFaceWidthMm?: number;
  frameProjectionMm?: number;
  doorLeafThicknessMm?: number;
  slidingTrackOffsetMm?: number;
  slidingOverlapMm?: number;
  arcSteps?: number;
}

export const DEFAULT_OPENING_DRAFTING_MM = Object.freeze({
  frameFaceWidth: 24,
  frameProjection: 12,
  doorLeafThickness: 36,
  slidingTrackOffset: 25,
  slidingOverlap: 80,
});

function finite(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function metresToMm(value: number): number {
  return Math.round(value * MILLIMETRES_PER_METRE);
}

function pointAlong(frame: WallPlanFrame, tangentDistanceM: number, normalDistanceM = 0): Point {
  return {
    x: frame.origin.x + frame.tangent.x * tangentDistanceM + frame.normal.x * normalDistanceM,
    y: frame.origin.y + frame.tangent.y * tangentDistanceM + frame.normal.y * normalDistanceM,
  };
}

function shifted(point: Point, direction: Point, distanceM: number): Point {
  return { x: point.x + direction.x * distanceM, y: point.y + direction.y * distanceM };
}

function segment(role: string, start: Point, end: Point): DraftSegment2D {
  return { role, start: { ...start }, end: { ...end } };
}

function bodyAroundSegment(role: string, start: Point, end: Point, thicknessMm: number): DraftBody2D {
  const thicknessM = Math.max(0, thicknessMm) / MILLIMETRES_PER_METRE;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const nx = length > GEOMETRY_EPSILON_M ? -dy / length : 0;
  const ny = length > GEOMETRY_EPSILON_M ? dx / length : 1;
  const half = thicknessM / 2;
  const outline = [
    { x: start.x + nx * half, y: start.y + ny * half },
    { x: end.x + nx * half, y: end.y + ny * half },
    { x: end.x - nx * half, y: end.y - ny * half },
    { x: start.x - nx * half, y: start.y - ny * half },
  ];
  outline.push({ ...outline[0] });
  return { role, centerline: segment(role, start, end), outline, thicknessMm: Math.round(thicknessMm) };
}

function normalizeSignedAngle(value: number): number {
  let result = value;
  while (result <= -Math.PI) result += Math.PI * 2;
  while (result > Math.PI) result -= Math.PI * 2;
  return result;
}

function arcBetween(role: string, center: Point, start: Point, end: Point, steps: number): DraftArc2D {
  const radiusM = Math.hypot(start.x - center.x, start.y - center.y);
  const startAngle = Math.atan2(start.y - center.y, start.x - center.x);
  const endAngle = Math.atan2(end.y - center.y, end.x - center.x);
  const sweepRadians = normalizeSignedAngle(endAngle - startAngle);
  const safeSteps = Math.max(2, Math.min(96, Math.round(steps)));
  const points = Array.from({ length: safeSteps + 1 }, (_, index) => {
    if (index === 0) return { ...start };
    if (index === safeSteps) return { ...end };
    const angle = startAngle + sweepRadians * index / safeSteps;
    return { x: center.x + Math.cos(angle) * radiusM, y: center.y + Math.sin(angle) * radiusM };
  });
  return {
    role,
    center: { ...center },
    start: { ...start },
    end: { ...end },
    radiusM,
    radiusMm: metresToMm(radiusM),
    sweepRadians,
    clockwise: sweepRadians < 0,
    points,
  };
}

function motionArrow(role: string, from: Point, to: Point, headLengthM: number): DraftSegment2D[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length <= GEOMETRY_EPSILON_M) return [];
  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const head = Math.min(headLengthM, length * 0.35);
  const wing = head * 0.48;
  const base = { x: to.x - ux * head, y: to.y - uy * head };
  return [
    segment(`${role}-shaft`, from, to),
    segment(`${role}-head-a`, to, { x: base.x + nx * wing, y: base.y + ny * wing }),
    segment(`${role}-head-b`, to, { x: base.x - nx * wing, y: base.y - ny * wing }),
  ];
}

export function createWallPlanFrame(wall: Wall): WallPlanFrame | null {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  if (![wall.start.x, wall.start.y, wall.end.x, wall.end.y, dx, dy].every(Number.isFinite)) return null;
  const lengthM = Math.hypot(dx, dy);
  if (lengthM <= GEOMETRY_EPSILON_M) return null;
  const thicknessM = Math.max(0, finite(wall.thickness, 0));
  const tangent = { x: dx / lengthM, y: dy / lengthM };
  return {
    wallId: wall.id,
    origin: { ...wall.start },
    tangent,
    normal: { x: -tangent.y, y: tangent.x },
    lengthM,
    lengthMm: metresToMm(lengthM),
    thicknessM,
    thicknessMm: metresToMm(thicknessM),
  };
}

export function placeOpeningOnWall(wall: Wall, opening: HostedOpeningPlanInput): OpeningPlacement2D | null {
  if (opening.hostWallId !== wall.id) return null;
  const frame = createWallPlanFrame(wall);
  if (!frame) return null;
  const requestedWidthM = finite(opening.width, 0);
  if (requestedWidthM <= GEOMETRY_EPSILON_M) return null;
  const placedWidthM = Math.min(requestedWidthM, frame.lengthM);
  const requestedCenter = finite(opening.offset, frame.lengthM / 2);
  const centerOffsetM = clamp(requestedCenter, placedWidthM / 2, frame.lengthM - placedWidthM / 2);
  const startOffsetM = Math.max(0, centerOffsetM - placedWidthM / 2);
  const endOffsetM = Math.min(frame.lengthM, centerOffsetM + placedWidthM / 2);
  return {
    openingId: opening.id,
    wallId: wall.id,
    frame,
    requestedWidthM,
    placedWidthM,
    requestedWidthMm: metresToMm(requestedWidthM),
    placedWidthMm: metresToMm(placedWidthM),
    centerOffsetM,
    startOffsetM,
    endOffsetM,
    centerOffsetMm: metresToMm(centerOffsetM),
    startOffsetMm: metresToMm(startOffsetM),
    endOffsetMm: metresToMm(endOffsetM),
    start: pointAlong(frame, startOffsetM),
    center: pointAlong(frame, centerOffsetM),
    end: pointAlong(frame, endOffsetM),
  };
}

function validOperation(value: Opening['operation'] | undefined): value is Opening['operation'] {
  return value === 'swing-in' || value === 'swing-out' || value === 'sliding' || value === 'fixed' || value === 'none';
}

function defaultOperation(kind: OpeningKind): Opening['operation'] {
  return kind === 'door' ? 'swing-in' : kind === 'window' ? 'fixed' : 'none';
}

export function resolveOpeningPlanSemantics(opening: HostedOpeningPlanInput): ResolvedOpeningPlanSemantics {
  const suppliedOperation = validOperation(opening.operation) ? opening.operation : defaultOperation(opening.kind);
  // Kind wins over stale/invalid persisted combinations: a passage cannot acquire a leaf,
  // and a window supports only fixed or sliding plan notation.
  const operation: Opening['operation'] = opening.kind === 'passage'
    ? 'none'
    : opening.kind === 'window'
      ? suppliedOperation === 'sliding' ? 'sliding' : 'fixed'
      : suppliedOperation;
  const handing: Opening['handing'] = opening.handing === 'right' ? 'right' : 'left';
  const opensToward: OpensToward = opening.opensToward === 'negative-normal' || opening.opensToward === 'positive-normal'
    ? opening.opensToward
    : operation === 'swing-out' ? 'negative-normal' : 'positive-normal';
  const requestedLeafCount = opening.leafCount === 2 ? 2 : 1;
  const variant: OpeningPlanVariant = opening.kind === 'window'
    ? 'window'
    : opening.kind === 'passage'
      ? 'passage'
      : operation === 'sliding'
        ? 'sliding'
        : requestedLeafCount === 2 ? 'double' : 'single';
  const leafCount: 0 | 1 | 2 = variant === 'window' || variant === 'passage'
    ? 0
    : variant === 'sliding'
      ? opening.leafCount === 1 ? 1 : 2
      : requestedLeafCount;
  return { variant, handing, operation, opensToward, normalSign: opensToward === 'positive-normal' ? 1 : -1, leafCount };
}

function createCutIntervals(
  wall: Wall,
  openings: readonly HostedOpeningPlanInput[],
  mergeToleranceMm: number,
): { frame: WallPlanFrame; cuts: OpeningCutInterval[] } | null {
  const frame = createWallPlanFrame(wall);
  if (!frame) return null;
  const toleranceM = Math.max(0, finite(mergeToleranceMm, 0.1)) / MILLIMETRES_PER_METRE;
  const raw = openings
    .map((opening) => ({ opening, placement: placeOpeningOnWall(wall, opening) }))
    .filter((entry): entry is { opening: HostedOpeningPlanInput; placement: OpeningPlacement2D } => Boolean(entry.placement))
    .map(({ opening, placement }) => ({
      openingIds: [opening.id],
      startOffsetM: placement.startOffsetM,
      endOffsetM: placement.endOffsetM,
    }))
    .sort((a, b) => a.startOffsetM - b.startOffsetM || a.endOffsetM - b.endOffsetM || a.openingIds[0].localeCompare(b.openingIds[0]));
  const merged: Array<{ openingIds: string[]; startOffsetM: number; endOffsetM: number }> = [];
  raw.forEach((cut) => {
    const previous = merged.at(-1);
    if (previous && cut.startOffsetM <= previous.endOffsetM + toleranceM) {
      previous.endOffsetM = Math.max(previous.endOffsetM, cut.endOffsetM);
      cut.openingIds.forEach((id) => { if (!previous.openingIds.includes(id)) previous.openingIds.push(id); });
    } else {
      merged.push({ ...cut, openingIds: [...cut.openingIds] });
    }
  });
  const cuts = merged.map((cut): OpeningCutInterval => ({
    ...cut,
    startOffsetMm: metresToMm(cut.startOffsetM),
    endOffsetMm: metresToMm(cut.endOffsetM),
    lengthM: cut.endOffsetM - cut.startOffsetM,
    lengthMm: metresToMm(cut.endOffsetM - cut.startOffsetM),
    start: pointAlong(frame, cut.startOffsetM),
    end: pointAlong(frame, cut.endOffsetM),
  }));
  return { frame, cuts };
}

/**
 * Splits a wall into actual solid intervals. Passage/door/window cuts are unions, so
 * overlapping hosted openings cannot reintroduce a wall sliver or be double-counted.
 */
export function splitWallAtOpenings(
  wall: Wall,
  openings: readonly HostedOpeningPlanInput[],
  options: WallSplitOptions = {},
): WallOpeningSplit2D | null {
  const result = createCutIntervals(wall, openings, options.mergeToleranceMm ?? 0.1);
  if (!result) return null;
  const { frame, cuts } = result;
  const minimumSolidM = Math.max(0, finite(options.minimumSolidLengthMm, 0.1)) / MILLIMETRES_PER_METRE;
  const intervals: Array<{ startOffsetM: number; endOffsetM: number }> = [];
  let cursor = 0;
  cuts.forEach((cut) => {
    if (cut.startOffsetM - cursor > minimumSolidM) intervals.push({ startOffsetM: cursor, endOffsetM: cut.startOffsetM });
    cursor = Math.max(cursor, cut.endOffsetM);
  });
  if (frame.lengthM - cursor > minimumSolidM) intervals.push({ startOffsetM: cursor, endOffsetM: frame.lengthM });
  const halfThickness = frame.thicknessM / 2;
  const solids = intervals.map((interval) => trimSolidInterval(interval.startOffsetM, interval.endOffsetM, frame.lengthM, options.endTrim)).map(({ startOffsetM, endOffsetM }, index): WallSolidSegment => {
    const centerStart = pointAlong(frame, startOffsetM);
    const centerEnd = pointAlong(frame, endOffsetM);
    const lengthM = endOffsetM - startOffsetM;
    return {
      wallId: wall.id,
      index,
      startOffsetM,
      endOffsetM,
      startOffsetMm: metresToMm(startOffsetM),
      endOffsetMm: metresToMm(endOffsetM),
      lengthM,
      lengthMm: metresToMm(lengthM),
      centerline: segment('wall-centerline', centerStart, centerEnd),
      negativeFace: segment('wall-face-negative', pointAlong(frame, startOffsetM, -halfThickness), pointAlong(frame, endOffsetM, -halfThickness)),
      positiveFace: segment('wall-face-positive', pointAlong(frame, startOffsetM, halfThickness), pointAlong(frame, endOffsetM, halfThickness)),
    };
  });
  return { frame, cuts, solids };
}

function tagForOpening(
  opening: HostedOpeningPlanInput,
  placement: OpeningPlacement2D,
  semantics: ResolvedOpeningPlanSemantics,
): OpeningTagInfo {
  const heightM = Math.max(0, finite(opening.height, opening.kind === 'window' ? 1.2 : 2.1));
  const sillHeightM = Math.max(0, finite(opening.sillHeight, opening.kind === 'window' ? 0.9 : 0));
  const heightMm = metresToMm(heightM);
  const sillHeightMm = metresToMm(sillHeightM);
  const prefix: OpeningTagInfo['prefix'] = opening.kind === 'door' ? 'D' : opening.kind === 'window' ? 'W' : 'P';
  const typeCode: OpeningTagInfo['typeCode'] = semantics.variant === 'single'
    ? 'D-S'
    : semantics.variant === 'double'
      ? 'D-D'
      : semantics.variant === 'sliding'
        ? 'D-SL'
        : semantics.variant === 'window'
          ? semantics.operation === 'sliding' ? 'W-SL' : 'W-FIX'
          : 'P';
  const operationLabelJa = semantics.variant === 'single'
    ? semantics.operation === 'fixed' ? '固定扉' : '片開き'
    : semantics.variant === 'double'
      ? semantics.operation === 'fixed' ? '固定両扉' : '両開き'
      : semantics.variant === 'sliding'
        ? semantics.leafCount === 1 ? '片引き' : '引違い'
        : semantics.variant === 'window'
          ? semantics.operation === 'sliding' ? '引違い窓' : 'FIX窓'
          : '通路開口';
  const handingCode = opening.kind === 'door' ? semantics.handing === 'left' ? 'L' as const : 'R' as const : undefined;
  const opensTowardCode = opening.kind === 'door' && (semantics.operation === 'swing-in' || semantics.operation === 'swing-out')
    ? semantics.opensToward === 'positive-normal' ? 'N+' as const : 'N-' as const
    : undefined;
  const leafWidthsMm = semantics.leafCount === 2
    ? [Math.round(placement.placedWidthMm / 2), placement.placedWidthMm - Math.round(placement.placedWidthMm / 2)]
    : semantics.leafCount === 1 ? [placement.placedWidthMm] : [];
  const dimensionText = `W${placement.requestedWidthMm}×H${heightMm}${sillHeightMm > 0 ? ` / SL${sillHeightMm}` : ''}`;
  const suffix = [handingCode, opensTowardCode].filter(Boolean).join('-');
  return {
    openingId: opening.id,
    markKey: `${prefix}:${opening.id}`,
    prefix,
    typeCode,
    operationLabelJa,
    handingCode,
    opensTowardCode,
    nominalWidthMm: placement.requestedWidthMm,
    placedWidthMm: placement.placedWidthMm,
    clearWidthMm: placement.placedWidthMm,
    heightMm,
    sillHeightMm,
    leafWidthsMm,
    dimensionText,
    labelText: `${typeCode}${suffix ? `-${suffix}` : ''} ${dimensionText}`,
  };
}

/** Generates frame, leaf/panel, swing, glazing and schedule data from one hosted opening. */
export function buildOpeningPlanGeometry(
  wall: Wall,
  opening: HostedOpeningPlanInput,
  options: OpeningDraftingOptions = {},
): OpeningPlanGeometry | null {
  const placement = placeOpeningOnWall(wall, opening);
  if (!placement) return null;
  const semantics = resolveOpeningPlanSemantics(opening);
  const frameFaceWidthMm = Math.max(1, finite(options.frameFaceWidthMm, DEFAULT_OPENING_DRAFTING_MM.frameFaceWidth));
  const frameProjectionM = Math.max(0, finite(options.frameProjectionMm, DEFAULT_OPENING_DRAFTING_MM.frameProjection)) / MILLIMETRES_PER_METRE;
  const leafThicknessMm = Math.max(1, finite(options.doorLeafThicknessMm, DEFAULT_OPENING_DRAFTING_MM.doorLeafThickness));
  const arcSteps = Math.max(2, Math.min(96, Math.round(finite(options.arcSteps, 16))));
  const jambHalfDepth = placement.frame.thicknessM / 2 + frameProjectionM;
  const jambAt = (role: string, point: Point) => {
    const start = shifted(point, placement.frame.normal, -jambHalfDepth);
    const end = shifted(point, placement.frame.normal, jambHalfDepth);
    return {
      centerline: segment(role, start, end),
      body: bodyAroundSegment(role, start, end, frameFaceWidthMm),
    };
  };
  const startJamb = jambAt('opening-jamb-start', placement.start);
  const endJamb = jambAt('opening-jamb-end', placement.end);
  const closedLeafCenterlines: DraftSegment2D[] = [];
  const leafBodies: DraftBody2D[] = [];
  const swingArcs: DraftArc2D[] = [];
  const swingEnvelopes: Point[][] = [];
  const slidingTracks: DraftSegment2D[] = [];
  const slidingPanels: DraftBody2D[] = [];
  const slidingMotionArrows: DraftSegment2D[] = [];
  const glazingLines: DraftSegment2D[] = [];
  const openDirection = {
    x: placement.frame.normal.x * semantics.normalSign,
    y: placement.frame.normal.y * semantics.normalSign,
  };

  const addSwingLeaf = (role: string, hinge: Point, closed: Point) => {
    const leafLength = Math.hypot(closed.x - hinge.x, closed.y - hinge.y);
    const open = shifted(hinge, openDirection, leafLength);
    const closedLine = segment(`${role}-closed`, hinge, closed);
    closedLeafCenterlines.push(closedLine);
    if (semantics.operation === 'swing-in' || semantics.operation === 'swing-out') {
      leafBodies.push(bodyAroundSegment(role, hinge, open, leafThicknessMm));
      const arc = arcBetween(`${role}-swing`, hinge, closed, open, arcSteps);
      swingArcs.push(arc);
      swingEnvelopes.push([{ ...hinge }, ...arc.points, { ...hinge }]);
    } else {
      leafBodies.push(bodyAroundSegment(role, hinge, closed, leafThicknessMm));
    }
  };

  if (semantics.variant === 'single') {
    const hinge = semantics.handing === 'right' ? placement.end : placement.start;
    const closed = semantics.handing === 'right' ? placement.start : placement.end;
    addSwingLeaf('door-leaf-primary', hinge, closed);
  } else if (semantics.variant === 'double') {
    const center = placement.center;
    const leaves = semantics.handing === 'right'
      ? [
        { role: 'door-leaf-primary', hinge: placement.end, closed: center },
        { role: 'door-leaf-secondary', hinge: placement.start, closed: center },
      ]
      : [
        { role: 'door-leaf-primary', hinge: placement.start, closed: center },
        { role: 'door-leaf-secondary', hinge: placement.end, closed: center },
      ];
    leaves.forEach(({ role, hinge, closed }) => addSwingLeaf(role, hinge, closed));
  } else if (semantics.variant === 'sliding') {
    const requestedTrackM = Math.max(0, finite(options.slidingTrackOffsetMm, DEFAULT_OPENING_DRAFTING_MM.slidingTrackOffset)) / MILLIMETRES_PER_METRE;
    const maximumTrackM = Math.max(leafThicknessMm / MILLIMETRES_PER_METRE, placement.frame.thicknessM / 2 - leafThicknessMm / MILLIMETRES_PER_METRE / 2);
    const trackOffsetM = Math.min(requestedTrackM, maximumTrackM);
    const trackStartPositive = shifted(placement.start, placement.frame.normal, trackOffsetM);
    const trackEndPositive = shifted(placement.end, placement.frame.normal, trackOffsetM);
    const trackStartNegative = shifted(placement.start, placement.frame.normal, -trackOffsetM);
    const trackEndNegative = shifted(placement.end, placement.frame.normal, -trackOffsetM);
    slidingTracks.push(
      segment('sliding-track-positive', trackStartPositive, trackEndPositive),
      segment('sliding-track-negative', trackStartNegative, trackEndNegative),
    );
    if (semantics.leafCount === 1) {
      const side = semantics.handing === 'left' ? 1 : -1;
      const panelStart = shifted(placement.start, placement.frame.normal, trackOffsetM * side);
      const panelEnd = shifted(placement.end, placement.frame.normal, trackOffsetM * side);
      slidingPanels.push(bodyAroundSegment('sliding-panel-primary', panelStart, panelEnd, leafThicknessMm));
      const arrowFrom = pointAlong(placement.frame, placement.startOffsetM + placement.placedWidthM * (semantics.handing === 'left' ? 0.66 : 0.34), trackOffsetM * side);
      const arrowTo = pointAlong(placement.frame, placement.startOffsetM + placement.placedWidthM * (semantics.handing === 'left' ? 0.22 : 0.78), trackOffsetM * side);
      slidingMotionArrows.push(...motionArrow('sliding-motion-primary', arrowFrom, arrowTo, Math.min(0.12, placement.placedWidthM * 0.12)));
    } else {
      const overlapM = Math.min(
        placement.placedWidthM * 0.16,
        Math.max(0, finite(options.slidingOverlapMm, DEFAULT_OPENING_DRAFTING_MM.slidingOverlap)) / MILLIMETRES_PER_METRE,
      );
      const leftEndOffset = placement.centerOffsetM + overlapM / 2;
      const rightStartOffset = placement.centerOffsetM - overlapM / 2;
      const leftStart = pointAlong(placement.frame, placement.startOffsetM, trackOffsetM);
      const leftEnd = pointAlong(placement.frame, leftEndOffset, trackOffsetM);
      const rightStart = pointAlong(placement.frame, rightStartOffset, -trackOffsetM);
      const rightEnd = pointAlong(placement.frame, placement.endOffsetM, -trackOffsetM);
      slidingPanels.push(
        bodyAroundSegment('sliding-panel-left', leftStart, leftEnd, leafThicknessMm),
        bodyAroundSegment('sliding-panel-right', rightStart, rightEnd, leafThicknessMm),
      );
      slidingMotionArrows.push(
        ...motionArrow('sliding-motion-left', pointAlong(placement.frame, placement.centerOffsetM - placement.placedWidthM * 0.08, trackOffsetM), pointAlong(placement.frame, placement.startOffsetM + placement.placedWidthM * 0.16, trackOffsetM), Math.min(0.1, placement.placedWidthM * 0.1)),
        ...motionArrow('sliding-motion-right', pointAlong(placement.frame, placement.centerOffsetM + placement.placedWidthM * 0.08, -trackOffsetM), pointAlong(placement.frame, placement.endOffsetM - placement.placedWidthM * 0.16, -trackOffsetM), Math.min(0.1, placement.placedWidthM * 0.1)),
      );
    }
  } else if (semantics.variant === 'window') {
    const glazingOffset = Math.min(0.025, placement.frame.thicknessM * 0.25);
    [-glazingOffset, 0, glazingOffset].forEach((normalOffset, index) => {
      glazingLines.push(segment(
        index === 1 ? 'window-glazing-center' : `window-glazing-${index === 0 ? 'negative' : 'positive'}`,
        shifted(placement.start, placement.frame.normal, normalOffset),
        shifted(placement.end, placement.frame.normal, normalOffset),
      ));
    });
  }

  return {
    placement,
    semantics,
    wallCut: segment('opening-wall-cut', placement.start, placement.end),
    jambCenterlines: [startJamb.centerline, endJamb.centerline],
    jambBodies: [startJamb.body, endJamb.body],
    closedLeafCenterlines,
    leafBodies,
    swingArcs,
    swingEnvelopes,
    slidingTracks,
    slidingPanels,
    slidingMotionArrows,
    glazingLines,
    tag: tagForOpening(opening, placement, semantics),
  };
}
