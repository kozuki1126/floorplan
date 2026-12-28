import {checkoutCutawayDrawingReference,checkoutCutawayPlanMarks} from '../lib/checkoutCutawayDrawingReference';
import {footprintFitWitness2D} from '../lib/editor2dFitWitness';
import {nkb120DrawingReference,nkb120PlanMarks} from '../lib/nkb120DrawingReference';
import {vtb20DrawingReference,vtb20PlanMarks} from '../lib/vtb20DrawingReference';
import {mpr3DrawingReference,mpr3PlanMarks} from '../lib/mpr3DrawingReference';
import { TenantContextOverlay, type TenantContextDisplay } from './TenantContextReference';
import { MobileFootprintTools2D } from './MobileFootprintTools2D';
import { PlanningReservationOverlay, type PlanningReservationDisplay } from './PlanningReservationReference';
import { isTableOnlyFixture } from '../data/fixtures';
import { formatLengthInput, formatZoneDimensions } from '../lib/units';
import { zoneKindLabel } from '../data/templates';
import { zoneLabelOverlapsBlockers2D,findClearZoneLabelPlacement2D } from '../lib/zoneLabelPlacement2D';
import { fixturePlacementMode, coldWorktableDeckOverlay, isMgtxNominalReference } from '../lib/fixturePlacement';
import { orderedPlanFixtures } from '../lib/fixturePlanPaintOrder';
import { planFixtureOverlapCandidates, type FixtureOverlapRelation } from '../lib/fixtureOverlapSelection';
import { lateralShowcasePlanMarks } from '../lib/lateralShowcasePlanSymbol';
import {mrs060DrawingReference,mrs060PlanMarks} from '../lib/mrs060DrawingReference';
import {mihl10DrawingReference,mihl10PlanMarks} from '../lib/mihl10DrawingReference';
import {mbk4DrawingReference,mbk4PlanMarks} from '../lib/mbk4DrawingReference';
import {mrycl06DrawingReference,mrycl06PlanMarks} from '../lib/mrycl06DrawingReference';
import {hr120btDrawingReference,hr120btPlanMarks} from '../lib/hr120btDrawingReference';
import {treWtNbDrawingReference,treWtNbPlanMarks} from '../lib/treWtNbDrawingReference';
import {kzBoardDrawingReference,kzBoardPlanMarks,KZ_BOARD_BLACK_GLYPH_STROKE} from '../lib/kzBoardDrawingReference';
import {sar350tvcDrawingReference,sar350tvcPlanMarks} from '../lib/sar350tvcDrawingReference';
import { bs096DrawingReference, bs096PlanMarks } from '../lib/bs096DrawingReference';
import { tre3sPlanMarks } from '../lib/tre3sPlanSymbol';
import { bw126PlanMarks } from '../lib/bw126PlanSymbol';
import { checkoutProoferDrawingReference,checkoutProoferPlanMarks } from '../lib/checkoutProoferDrawingReference';
import { bwWidthDrawingReference,bwWidthPlanMarks } from '../lib/bwWidthVariantDrawingReference';
import { strictRefrigerationDrawingReference,refrigerationPlanMarks } from '../lib/strictRefrigerationDrawingReference';
import { ft90PlanMarks } from '../lib/ft90PlanSymbol';
import { metodH80PlanMarks } from '../lib/metodH80PlanSymbol';
import { okamura6hPlanMarks } from '../lib/okamura6hPlanSymbol';
import { epdPlanMarks } from '../lib/epdPlanSymbol';
import { byfpPlanMarks } from '../lib/byfpPlanSymbol';
import { vedboPlanMarks } from '../lib/vedboPlanSymbol';
import { fosSinglePlanMarks } from '../lib/fosSinglePlanSymbol';
import { zapA25706PlanMarks } from '../lib/zapA25706PlanSymbol';
import { agvPlanMarks } from '../lib/agvPlanSymbol';
import { ssc05msdPlanMarks } from '../lib/ssc05msdPlanSymbol';
import { mod2PlanMarks } from '../lib/mod2PlanSymbol';
import { cimbaliM26PlanMarks } from '../lib/cimbaliM26PlanSymbol';
import { wireWagonPlanMarks } from '../lib/wireWagonPlanSymbol';
import { jcmc310PlanMarks } from '../lib/jcmc310PlanSymbol';
import { bkw62kPlanMarks } from '../lib/bkw62kPlanSymbol';
import { netBasketStandPlanMarks } from '../lib/netBasketStandPlanSymbol';
import { zapA25706Nominal, agvG390xNominal, hasValidSsc05msdSupport, hasValidCimbaliM26Support, hasValidMod2Support, wireWagonNominal, jcmc310ClosedNominal, basketStandNominal, bkw62kOpenNominal, hasValidBkw62kWallReference } from '../lib/fixturePlacement';
import { frbcClosedPlanMarks } from '../lib/frbcClosedPlanSymbol';
import { bsm126rPlanMarks } from '../lib/bsm126rPlanSymbol';
import { daikinClosedWallPlanMarks } from '../lib/daikinClosedWallPlanSymbol';
import { nocriaWallPlanMarks } from '../lib/nocriaWallPlanSymbol';
import { checkoutLanePlanMarks } from '../lib/checkoutLanePlanSymbol';
import { mshcRampPlanMarks } from '../lib/mshcRampPlanSymbol';
import { xfxLinearLightPlanMarks } from '../lib/xfxLinearLightPlanSymbol';
import { mehxClosedPlanMarks } from '../lib/mehxClosedPlanSymbol';
import { billyPlanMarks } from '../lib/billyPlanSymbol';
import { ssu1PlanMarks } from '../lib/ssu1PlanSymbol';
import { qt30hPlanMarks } from '../lib/qt30hPlanSymbol';
import { qt300PlanMarks } from '../lib/qt300PlanSymbol';
import { rftColdTablePlanMarks } from '../lib/rftColdTablePlanSymbol';
import { mgtxNominalPlanMarks } from '../lib/mgtxNominalPlanSymbol';
import { sarOpenGlassPlanMarks } from '../lib/sarOpenGlassPlanSymbol';
import { fixtureBehindExpandedWallHit } from '../lib/wallFixtureHit';
export { orderedPlanFixtures } from '../lib/fixturePlanPaintOrder';
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent as ReactFormEvent, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { Crosshair, Grid3X3, Magnet, ZoomIn, ZoomOut } from 'lucide-react';
import type { AssetModel, Ceiling, EntitySelection, Fixture, FixtureTypeDefinition, GestureFinalUpdate, Level, Obstacle, Opening, Point, ProjectFootprintV4, Selection, StoreProject, Underlay, ValidationFocus, VerticalConnection, ViewSettings, Wall, Zone } from '../types';
import { OBSTACLE_KINDS } from '../data/obstacles';
import { clamp, findZoneLabelCenter, fixtureBounds, fixturePolygon, formatArea, formatMeters, orientedSegmentRect, polygonInsideProjectFootprint, polygonIntersectsRect, resolveProjectFootprintRegions2D, selectAdaptiveGridSteps, shellPolygon, snapValue, zoneArea, zoneCentroid, zonePolygon, type Rect } from '../lib/geometry';
import { magnetRangeForScale, snapFixturePositionWithGuides, snapRectPositionWithGuides, snapRectResizeWithGuides, type SnapGuide } from '../lib/magnetSnap';
import { getAssetBlob } from '../lib/assetStore';
import { buildOpeningPlanGeometry, placeOpeningOnWall, splitWallAtOpenings } from '../lib/openingGeometry2D';
import { layoutOpeningAnnotations } from '../lib/annotationLayout2D';
import type { InteractionMode } from '../lib/renderingPolicy';
import { buildExteriorShellSegments2D, deriveExteriorOpeningPlans2D } from '../lib/storefrontPlan2D';
import { insertZonePolygonVertex2D, moveZonePolygonVertex2D, removeZonePolygonVertex2D, zoneGlobalPolygon2D, zonePatchFromGlobalPolygon2D } from '../lib/zonePolygonEditing2D';
import {
  findZonesOutsideShell2D,
  insertShellPolygonVertex2D,
  moveShellPolygonVertex2D,
  removeShellPolygonVertex2D,
  validateShellPolygonEdit2D,
  type ShellPolygonInvalidReason2D,
  type ShellVertexConstraint2D,
} from '../lib/shellPolygonEditing2D';
import { authorFootprintRingForLevelV4, type FootprintDraftMode2D } from '../lib/footprintAuthoring2D';
import { deriveFacadeDesign, facadeStoreyRoleForLevel, type FacadeDesign } from '../lib/facadeDesign';
import { deriveFacadeAssembly, facadeOpeningIntervalsFromPlans } from '../lib/facadeAssembly';
import {
  deriveVerticalConnectionDesign,
} from '../lib/verticalCirculationDesign';
import { resolveVerticalPlanDiagnosticMm, resolveVerticalPlanGeometryMm, type VerticalPlanGeometryMm, type VerticalPlanPolygonMm } from '../lib/verticalPlanGeometry2D';
import { resolveWallJoints } from '../lib/wallJoints2D';

import {FloorPointPilotControls,FloorPointPilotGhost,floorPointPointerSample,floorPointDraftMayCommit,type FloorPointPilotCanvasSession} from './FloorPointPlacementPilotControls';
import {floorPointTicksFromNumeric,floorPointRotateShortcut} from '../lib/floorPointPlacementIntentV1';

interface Editor2DProps {
  floorPointPilot?:FloorPointPilotCanvasSession;
  readOnly: boolean;
  sharedStructureReadOnly?: boolean;
  interactionMode: InteractionMode;
  /** Initial drafting zoom. The live editor still owns all subsequent zoom changes. */
  initialScale?: number;
  activeLevelId: string;
  levelIds: readonly string[];
  levels?: Level[];
  verticalConnections?: VerticalConnection[];
  project: StoreProject;
  planningReservationDisplay?: PlanningReservationDisplay;
  tenantContextDisplay?: TenantContextDisplay;
  zones: Zone[];
  fixtures: Fixture[];
  fixtureTypes?: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  assets: AssetModel[];
  underlays: Underlay[];
  viewSettings: ViewSettings;
  selection: Selection;
  selections: EntitySelection[];
  validationFocus?: ValidationFocus | null;
  snapEnabled: boolean;
  snapStep: number;
  showGrid: boolean;
  onToggleSnap: () => void;
  onToggleGrid: () => void;
  onSelect: (selection: Selection, additive?: boolean) => void;
  onSelectMany: (selections: EntitySelection[]) => void;
  onBeginGesture: () => void;
  onEndGesture: (finalUpdate?: GestureFinalUpdate) => void;
  onUpdateProject: (patch: Partial<StoreProject>) => void;
  onCommitFootprint: (footprint: ProjectFootprintV4) => boolean | Promise<boolean>;
  onUpdateZone: (id: string, patch: Partial<Zone>) => void;
  onUpdateFixture: (id: string, patch: Partial<Fixture>) => void;
  onUpdateObstacle: (id: string, patch: Partial<Obstacle>) => void;
}

interface Viewport {
  scale: number; // px per meter
  x: number; // px offset
  y: number;
}

interface ScreenRect2D {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

type VerticalTagSide2D = 'top' | 'right' | 'bottom' | 'left';

interface VerticalTagSeed2D {
  id: string;
  anchor: Point;
  geometryBounds: Rect;
  label: string;
  detail: string;
}

export interface VerticalTagPlacement2D {
  id: string;
  side: VerticalTagSide2D;
  stackIndex: number;
  center: Point;
  bounds: Rect;
  leaderStart: Point;
  leaderElbow: Point;
  leaderEnd: Point;
}

export const VERTICAL_PLAN_MIN_CLEARANCE_PX = 8;

export interface ExteriorPlanAnnotationSeed2D {
  facade?: {
    start: Point;
    end: Point;
    outwardNormal: Point;
    awningProjection: number;
    label: string;
  };
  streetLines: readonly string[];
}

export interface PlanTextPlacement2D {
  lines: readonly string[];
  sourceLines: readonly string[];
  baselines: readonly Point[];
  bounds: Rect;
}

export interface ExteriorPlanAnnotationLayout2D {
  facade?: PlanTextPlacement2D;
  street: PlanTextPlacement2D;
  blockers: readonly Rect[];
}

function estimatedPlanTextWidthPx2D(text: string, fontPx: number): number {
  return Array.from(text).reduce((width, character) => {
    if (/\s/.test(character)) return width + fontPx * 0.35;
    if (/^[\x20-\x7e]$/.test(character)) return width + fontPx * 0.61;
    return width + fontPx;
  }, 0);
}

function planTextPlacement2D(
  lines: readonly string[],
  baselines: readonly Point[],
  fontSizesPx: readonly number[],
  scale: number,
  sourceLines: readonly string[] = lines,
): PlanTextPlacement2D {
  const safeScale = Math.max(1, Number.isFinite(scale) ? scale : 1);
  const widths = lines.map((line, index) => estimatedPlanTextWidthPx2D(line, fontSizesPx[index] ?? fontSizesPx[0] ?? 10));
  const widthPx = Math.max(1, ...widths);
  const firstFontPx = fontSizesPx[0] ?? 10;
  const lastFontPx = fontSizesPx[Math.max(0, lines.length - 1)] ?? firstFontPx;
  const firstBaseline = baselines[0] ?? { x: 0, y: 0 };
  const lastBaseline = baselines[Math.max(0, baselines.length - 1)] ?? firstBaseline;
  return {
    lines,
    sourceLines,
    baselines,
    bounds: {
      x: firstBaseline.x - (widthPx + 8) / safeScale / 2,
      y: firstBaseline.y - (firstFontPx * 0.86 + 2) / safeScale,
      width: (widthPx + 8) / safeScale,
      depth: Math.max(1, (lastBaseline.y - firstBaseline.y) * safeScale + lastFontPx * 0.3 + firstFontPx * 0.86 + 4) / safeScale,
    },
  };
}

export type PlanAnnotationLodName2D = 'overview' | 'standard' | 'detail';

export interface PlanAnnotationLod2D {
  name: PlanAnnotationLodName2D;
  compactExterior: boolean;
  compactVerticalTags: boolean;
  zoneMaxFontPx: 12 | 22;
  zoneLabelAreaRatio: 0.18 | 1;
  showZoneSublabels: boolean;
}

/**
 * Screen-space annotation LOD is separate from construction geometry LOD. At a
 * whole-building mobile fit, fixed-size prose must not force the actual plan to
 * shrink; full values remain in deterministic source metadata and return on zoom.
 */
export function resolvePlanAnnotationLod2D(scale: number): PlanAnnotationLod2D {
  const safeScale = Number.isFinite(scale) ? scale : 40;
  if (safeScale < 30) return {
    name: 'overview', compactExterior: true, compactVerticalTags: true,
    zoneMaxFontPx: 12, zoneLabelAreaRatio: 0.18, showZoneSublabels: false,
  };
  if (safeScale < 72) return {
    name: 'standard', compactExterior: false, compactVerticalTags: false,
    zoneMaxFontPx: 22, zoneLabelAreaRatio: 1, showZoneSublabels: true,
  };
  return {
    name: 'detail', compactExterior: false, compactVerticalTags: false,
    zoneMaxFontPx: 22, zoneLabelAreaRatio: 1, showZoneSublabels: true,
  };
}

function compactFacadeLabel2D(label: string): string {
  return label.replace(/\s+BAY(?=\s*·)/u, 'B').replace(/·\s+GL\s+/u, '· GL');
}

function compactStreetLabel2D(label: string): string {
  return label.replace('道路・入口側', '道路側');
}

function compactStreetDimension2D(label: string): string {
  const dimensions = label.match(/([0-9]+(?:\.[0-9]+)?)m[^0-9]+([0-9]+(?:\.[0-9]+)?)m/u);
  return dimensions ? `${dimensions[1]}×${dimensions[2]}m` : label;
}

/**
 * Places the facade and street notes as one exterior annotation rail. Both notes
 * stay horizontal for quick reading, while their bounds become shared blockers
 * for circulation and opening tags.
 */
export function layoutExteriorPlanAnnotations2D(
  planBounds: Readonly<Rect>,
  seed: Readonly<ExteriorPlanAnnotationSeed2D>,
  scale: number,
): ExteriorPlanAnnotationLayout2D {
  const safeScale = Math.max(1, Number.isFinite(scale) ? scale : 1);
  const annotationLod = resolvePlanAnnotationLod2D(safeScale);
  const facade = seed.facade ? (() => {
    const midpoint = {
      x: (seed.facade!.start.x + seed.facade!.end.x) / 2,
      y: (seed.facade!.start.y + seed.facade!.end.y) / 2,
    };
    const baseline = {
      x: midpoint.x + seed.facade!.outwardNormal.x * (Math.max(0, seed.facade!.awningProjection) + 13 / safeScale),
      y: midpoint.y + seed.facade!.outwardNormal.y * (Math.max(0, seed.facade!.awningProjection) + 13 / safeScale),
    };
    const sourceLines = [seed.facade!.label];
    const visibleLines = annotationLod.compactExterior ? [compactFacadeLabel2D(seed.facade!.label)] : sourceLines;
    return planTextPlacement2D(visibleLines, [baseline], [11], safeScale, sourceLines);
  })() : undefined;
  const sourceStreetLines = seed.streetLines.length > 0 ? seed.streetLines : ['▼ 道路・入口側'];
  const streetLines = annotationLod.compactExterior
    ? [compactStreetLabel2D(sourceStreetLines[0]), ...sourceStreetLines.slice(1, 2).map(compactStreetDimension2D)]
    : sourceStreetLines;
  let streetBaselines = streetLines.map((_, index) => ({
    x: planBounds.x + planBounds.width / 2,
    y: planBounds.y + planBounds.depth + (24 + index * 14) / safeScale,
  }));
  let street = planTextPlacement2D(streetLines, streetBaselines, streetLines.map((_, index) => index === 0 ? 13 : 11), safeScale, sourceStreetLines);
  if (facade && rectsOverlapPositive(street.bounds, rectWithScreenClearance2D(facade.bounds, VERTICAL_PLAN_MIN_CLEARANCE_PX, safeScale))) {
    const shift = facade.bounds.y + facade.bounds.depth + VERTICAL_PLAN_MIN_CLEARANCE_PX / safeScale - street.bounds.y;
    if (shift > 0) {
      streetBaselines = streetBaselines.map((baseline) => ({ ...baseline, y: baseline.y + shift }));
      street = planTextPlacement2D(streetLines, streetBaselines, streetLines.map((_, index) => index === 0 ? 13 : 11), safeScale, sourceStreetLines);
    }
  }
  return { facade, street, blockers: [...(facade ? [facade.bounds] : []), street.bounds] };
}

function facadeAnnotationSeed2D(
  design: Readonly<FacadeDesign>,
  canopyProjection = design.primaryFacadeElevation.awning.enabled
    ? design.primaryFacadeElevation.awning.projection
    : 0,
): NonNullable<ExteriorPlanAnnotationSeed2D['facade']> {
  const elevation = design.primaryFacadeElevation;
  const edge = design.primaryFacadeEdge;
  return {
    start: edge.start,
    end: edge.end,
    outwardNormal: edge.outwardNormal,
    awningProjection: Math.max(0, canopyProjection),
    label: `FACADE · ${elevation.bays.length} BAY · GL ${Math.round(elevation.glazing.targetGlazingRatio * 100)}%`,
  };
}

export type VerticalPlanLodName2D = 'overview' | 'standard' | 'detail';

export interface VerticalPlanLod2D {
  name: VerticalPlanLodName2D;
  treadStride: 1 | 2 | 3;
  directionFontPx: 11 | 12 | 13;
  majorStrokePx: 2 | 2.25 | 2.5;
  labelBackdropWidthPx: 34 | 38 | 42;
  labelBackdropHeightPx: 17 | 18 | 19;
}

/** Fixed screen-space LOD bands keep circulation symbols legible at drafting zooms. */
export function resolveVerticalPlanLod2D(scale: number): VerticalPlanLod2D {
  const safeScale = Number.isFinite(scale) ? scale : 36;
  if (safeScale >= 72) {
    return {
      name: 'detail', treadStride: 1, directionFontPx: 13, majorStrokePx: 2.5,
      labelBackdropWidthPx: 42, labelBackdropHeightPx: 19,
    };
  }
  if (safeScale >= 50) {
    return {
      name: 'standard', treadStride: 2, directionFontPx: 12, majorStrokePx: 2.25,
      labelBackdropWidthPx: 38, labelBackdropHeightPx: 18,
    };
  }
  return {
    name: 'overview', treadStride: 3, directionFontPx: 11, majorStrokePx: 2,
    labelBackdropWidthPx: 34, labelBackdropHeightPx: 17,
  };
}

/** Keeps both ends of every flight while deterministically thinning intermediate tread lines. */
export function visibleStairTreadIndexes2D(treadCount: number, stride: 1 | 2 | 3): number[] {
  const count = Math.max(0, Math.floor(Number.isFinite(treadCount) ? treadCount : 0));
  if (count === 0) return [];
  const indexes = Array.from({ length: count }, (_, index) => index)
    .filter((index) => index === 0 || index === count - 1 || index % stride === 0);
  return [...new Set(indexes)].sort((first, second) => first - second);
}

function rectWithScreenClearance2D(bounds: Readonly<Rect>, clearancePx: number, scale: number): Rect {
  const clearance = Math.max(0, clearancePx) / Math.max(1, Number.isFinite(scale) ? scale : 1);
  return {
    x: bounds.x - clearance,
    y: bounds.y - clearance,
    width: bounds.width + clearance * 2,
    depth: bounds.depth + clearance * 2,
  };
}

/** Stable outside-first layout for stair/EV tags. World coordinates remain deterministic. */
export function layoutVerticalConnectionTags2D(
  seeds: readonly VerticalTagSeed2D[],
  planBounds: Readonly<Rect>,
  protectedBounds: readonly Rect[],
  scale: number,
  options: Readonly<{ compact?: boolean; preferHorizontalRails?: boolean }> = {},
): Map<string, VerticalTagPlacement2D> {
  const safeScale = Math.max(1, Number.isFinite(scale) ? scale : 1);
  const gap = (options.compact ? 9 : 12) / safeScale;
  const tagHeight = (options.compact ? 32 : 34) / safeScale;
  const occupied: Rect[] = [...protectedBounds, ...seeds.map((seed) => seed.geometryBounds)];
  const result = new Map<string, VerticalTagPlacement2D>();
  [...seeds].sort((first, second) => first.id.localeCompare(second.id)).forEach((seed) => {
    const tagWidth = Math.max(options.compact ? 68 : 82, seed.label.length * 6.2 + 18, seed.detail.length * (options.compact ? 6 : 5.4) + 16) / safeScale;
    const naturalSideOrder = verticalTagSideOrder(seed.geometryBounds, planBounds);
    const sideOrder = options.preferHorizontalRails
      ? (['top', 'bottom', ...naturalSideOrder.filter((side) => side !== 'top' && side !== 'bottom')] as VerticalTagSide2D[])
      : naturalSideOrder;
    let accepted: VerticalTagPlacement2D | undefined;
    const fallbackCandidates: Array<{ placement: VerticalTagPlacement2D; overlap: number; order: number }> = [];
    sideOrder.some((side) => {
      for (let stackIndex = 0; stackIndex < 64; stackIndex += 1) {
        const offsetIndex = stackOffsetIndex(stackIndex);
        const tangentStep = (side === 'top' || side === 'bottom' ? tagWidth : tagHeight) + 6 / safeScale;
        const center = verticalTagCandidateCenter(seed.geometryBounds, side, tagWidth, tagHeight, gap, offsetIndex * tangentStep);
        const bounds = { x: center.x - tagWidth / 2, y: center.y - tagHeight / 2, width: tagWidth, depth: tagHeight };
        if (!verticalTagBoundsWithinPlanRail(bounds, side, planBounds)) continue;
        const placement = verticalTagPlacement(seed, side, stackIndex, center, bounds);
        const overlap = occupied.reduce((sum, blocker) => sum + rectOverlapArea2D(
          bounds,
          rectWithScreenClearance2D(blocker, VERTICAL_PLAN_MIN_CLEARANCE_PX, safeScale),
        ), 0);
        fallbackCandidates.push({ placement, overlap, order: fallbackCandidates.length });
        if (overlap > 0) continue;
        accepted = placement;
        return true;
      }
      return false;
    });
    if (!accepted) {
      accepted = fallbackCandidates
        .sort((first, second) => first.overlap - second.overlap || first.order - second.order)[0]?.placement;
    }
    if (!accepted) {
      const side = sideOrder[0];
      const rawCenter = verticalTagCandidateCenter(seed.geometryBounds, side, tagWidth, tagHeight, gap, 0);
      const center = clampVerticalTagCenterToPlanRail(rawCenter, side, planBounds, tagWidth, tagHeight);
      accepted = verticalTagPlacement(seed, side, 0, center, {
        x: center.x - tagWidth / 2,
        y: center.y - tagHeight / 2,
        width: tagWidth,
        depth: tagHeight,
      });
    }
    occupied.push(accepted.bounds);
    result.set(seed.id, accepted);
  });
  return result;
}

function verticalTagBoundsWithinPlanRail(bounds: Readonly<Rect>, side: VerticalTagSide2D, planBounds: Readonly<Rect>): boolean {
  if (side === 'top' || side === 'bottom') return bounds.x >= planBounds.x && bounds.x + bounds.width <= planBounds.x + planBounds.width;
  return bounds.y >= planBounds.y && bounds.y + bounds.depth <= planBounds.y + planBounds.depth;
}

function clampVerticalTagCenterToPlanRail(
  center: Readonly<Point>,
  side: VerticalTagSide2D,
  planBounds: Readonly<Rect>,
  tagWidth: number,
  tagHeight: number,
): Point {
  return side === 'top' || side === 'bottom'
    ? { x: clamp(center.x, planBounds.x + tagWidth / 2, planBounds.x + planBounds.width - tagWidth / 2), y: center.y }
    : { x: center.x, y: clamp(center.y, planBounds.y + tagHeight / 2, planBounds.y + planBounds.depth - tagHeight / 2) };
}

function verticalTagSideOrder(bounds: Readonly<Rect>, planBounds: Readonly<Rect>): VerticalTagSide2D[] {
  const distances: Array<{ side: VerticalTagSide2D; distance: number; stable: number }> = [
    { side: 'top', distance: Math.abs(bounds.y - planBounds.y), stable: 0 },
    { side: 'right', distance: Math.abs(planBounds.x + planBounds.width - (bounds.x + bounds.width)), stable: 1 },
    { side: 'bottom', distance: Math.abs(planBounds.y + planBounds.depth - (bounds.y + bounds.depth)), stable: 2 },
    { side: 'left', distance: Math.abs(bounds.x - planBounds.x), stable: 3 },
  ];
  return distances.sort((first, second) => first.distance - second.distance || first.stable - second.stable).map((entry) => entry.side);
}

function stackOffsetIndex(index: number): number {
  if (index === 0) return 0;
  const magnitude = Math.ceil(index / 2);
  return index % 2 === 1 ? -magnitude : magnitude;
}

function verticalTagCandidateCenter(
  bounds: Readonly<Rect>,
  side: VerticalTagSide2D,
  tagWidth: number,
  tagHeight: number,
  gap: number,
  tangentOffset: number,
): Point {
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.depth / 2;
  if (side === 'top') return { x: centerX + tangentOffset, y: bounds.y - gap - tagHeight / 2 };
  if (side === 'bottom') return { x: centerX + tangentOffset, y: bounds.y + bounds.depth + gap + tagHeight / 2 };
  if (side === 'left') return { x: bounds.x - gap - tagWidth / 2, y: centerY + tangentOffset };
  return { x: bounds.x + bounds.width + gap + tagWidth / 2, y: centerY + tangentOffset };
}

function verticalTagPlacement(
  seed: Readonly<VerticalTagSeed2D>,
  side: VerticalTagSide2D,
  stackIndex: number,
  center: Point,
  bounds: Rect,
): VerticalTagPlacement2D {
  const geometry = seed.geometryBounds;
  const leaderStart = side === 'top'
    ? { x: clamp(center.x, geometry.x, geometry.x + geometry.width), y: geometry.y }
    : side === 'bottom'
      ? { x: clamp(center.x, geometry.x, geometry.x + geometry.width), y: geometry.y + geometry.depth }
      : side === 'left'
        ? { x: geometry.x, y: clamp(center.y, geometry.y, geometry.y + geometry.depth) }
        : { x: geometry.x + geometry.width, y: clamp(center.y, geometry.y, geometry.y + geometry.depth) };
  const leaderEnd = side === 'top'
    ? { x: clamp(leaderStart.x, bounds.x, bounds.x + bounds.width), y: bounds.y + bounds.depth }
    : side === 'bottom'
      ? { x: clamp(leaderStart.x, bounds.x, bounds.x + bounds.width), y: bounds.y }
      : side === 'left'
        ? { x: bounds.x + bounds.width, y: clamp(leaderStart.y, bounds.y, bounds.y + bounds.depth) }
        : { x: bounds.x, y: clamp(leaderStart.y, bounds.y, bounds.y + bounds.depth) };
  const leaderElbow = side === 'top' || side === 'bottom'
    ? { x: leaderStart.x, y: leaderEnd.y }
    : { x: leaderEnd.x, y: leaderStart.y };
  return { id: seed.id, side, stackIndex, center, bounds, leaderStart, leaderElbow, leaderEnd };
}

function rectsOverlapPositive(first: Readonly<Rect>, second: Readonly<Rect>): boolean {
  return Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x) > 0.0005
    && Math.min(first.y + first.depth, second.y + second.depth) - Math.max(first.y, second.y) > 0.0005;
}

function rectOverlapArea2D(first: Readonly<Rect>, second: Readonly<Rect>): number {
  return Math.max(0, Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x))
    * Math.max(0, Math.min(first.y + first.depth, second.y + second.depth) - Math.max(first.y, second.y));
}

function verticalPlanPointMeters(point: { xMm: number; yMm: number }): Point {
  return { x: point.xMm / 1_000, y: point.yMm / 1_000 };
}

function verticalPlanPolygonPoints(polygon: Readonly<VerticalPlanPolygonMm>): string {
  return polygon.polygon.map((point) => `${point.xMm / 1_000},${point.yMm / 1_000}`).join(' ');
}

function verticalPlanPolygonBounds(polygon: Readonly<VerticalPlanPolygonMm>): Rect {
  const xs = polygon.polygon.map((point) => point.xMm / 1_000);
  const ys = polygon.polygon.map((point) => point.yMm / 1_000);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, depth: Math.max(...ys) - y };
}

const VERTICAL_LABEL_BLOCKER_ROLE_ORDER: Readonly<Record<VerticalPlanPolygonMm['role'], number>> = {
  'shaft-envelope': 0,
  'shaft-required': 1,
  'floor-landing': 2,
  'intermediate-landing': 3,
  lobby: 4,
  'stair-flight': 5,
  'elevator-car': 6,
};

/**
 * Current-floor vertical-circulation extents that room labels must not cover.
 * The shared projection adapter has already applied endpoint interpolation and rotation;
 * this function only converts its real polygon bounds to stable metre-space blockers.
 */
export function verticalPlanGeometryLabelBlockers2D(
  geometries: readonly Readonly<VerticalPlanGeometryMm>[],
): Rect[] {
  const seenBounds = new Set<string>();
  const result: Rect[] = [];
  [...geometries]
    .sort((first, second) => first.sourceConnectionId.localeCompare(second.sourceConnectionId)
      || first.levelId.localeCompare(second.levelId)
      || first.kind.localeCompare(second.kind))
    .forEach((geometry) => {
      const polygons: Readonly<VerticalPlanPolygonMm>[] = [
        geometry.envelope,
        geometry.requiredShaft,
        ...(geometry.floorLanding ? [geometry.floorLanding] : []),
        ...(geometry.kind === 'stair'
          ? [...(geometry.intermediateLanding ? [geometry.intermediateLanding] : []), ...geometry.flights.map((flight) => flight.footprint)]
          : geometry.stopKind === 'served' ? [geometry.lobby, geometry.car] : []),
      ];
      polygons
        .sort((first, second) => VERTICAL_LABEL_BLOCKER_ROLE_ORDER[first.role] - VERTICAL_LABEL_BLOCKER_ROLE_ORDER[second.role]
          || first.id.localeCompare(second.id))
        .forEach((polygon) => {
          const bounds = verticalPlanPolygonBounds(polygon);
          if (!(bounds.width > 0 && bounds.depth > 0)) return;
          const key = [bounds.x, bounds.y, bounds.width, bounds.depth]
            .map((value) => Math.round(value * 1_000))
            .join(':');
          if (seenBounds.has(key)) return;
          seenBounds.add(key);
          result.push(bounds);
        });
    });
  return result;
}

function verticalPlanDestinationLabel(geometry: Readonly<VerticalPlanGeometryMm>): string {
  if (geometry.travel === 'both') {
    return [geometry.adjacentLevelNames.down, geometry.adjacentLevelNames.up].filter(Boolean).join(' / ');
  }
  return geometry.adjacentLevelNames[geometry.travel] ?? '';
}

function compactVerticalPlanLabel2D(
  kind: VerticalConnection['kind'],
  geometry: Readonly<VerticalPlanGeometryMm>,
  destination: string,
): string {
  if (geometry.kind === 'elevator' && geometry.stopKind === 'pass-through') return 'EV · 通過階';
  const prefix = kind === 'elevator' ? 'EV' : 'ST';
  const compactDestination = destination.replace(/\s+\/\s+/gu, '/');
  return `${prefix} ${geometry.travelLabel}${compactDestination ? ` · ${compactDestination}` : ''}`;
}

function VerticalConnectionPlanTag({
  connectionId,
  placement,
  label,
  detail,
  sourceLabel,
  sourceDetail,
  annotationLod,
  scale,
  stroke,
}: {
  connectionId: string;
  placement: VerticalTagPlacement2D | undefined;
  label: string;
  detail: string;
  sourceLabel?: string;
  sourceDetail?: string;
  annotationLod?: PlanAnnotationLodName2D;
  scale: number;
  stroke: string;
}) {
  if (!placement) return null;
  const compact = annotationLod === 'overview';
  const labelFontPx = compact ? 11 : 11;
  const detailFontPx = compact ? 11 : 8.5;
  const fullLabel = sourceLabel ?? label;
  const fullDetail = sourceDetail ?? detail;
  return <g
    data-role="vertical-annotation-tag"
    data-fit-extent="true"
    data-vertical-tag={connectionId}
    data-tag-side={placement.side}
    data-tag-stack={placement.stackIndex}
    data-tag-x={placement.bounds.x}
    data-tag-y={placement.bounds.y}
    data-tag-width={placement.bounds.width}
    data-tag-depth={placement.bounds.depth}
    data-min-clearance-px={VERTICAL_PLAN_MIN_CLEARANCE_PX}
    data-annotation-lod={annotationLod}
    data-source-label={fullLabel}
    data-source-detail={fullDetail}
    role="note"
    aria-label={`${fullLabel}、${fullDetail}`}
  >
    <title>{`${fullLabel} — ${fullDetail}`}</title>
    <polyline
      data-role="vertical-tag-leader"
      points={[placement.leaderStart, placement.leaderElbow, placement.leaderEnd].map((point) => `${point.x},${point.y}`).join(' ')}
      fill="none"
      stroke={stroke}
      strokeWidth={1}
      vectorEffect="non-scaling-stroke"
    />
    <circle cx={placement.leaderStart.x} cy={placement.leaderStart.y} r={2.1 / scale} fill={stroke} />
    <rect
      x={placement.bounds.x}
      y={placement.bounds.y}
      width={placement.bounds.width}
      height={placement.bounds.depth}
      rx={4 / scale}
      fill="#f8f7f1"
      fillOpacity={0.97}
      stroke={stroke}
      strokeWidth={1}
      vectorEffect="non-scaling-stroke"
    />
    <text data-screen-font-px={labelFontPx} x={placement.center.x} y={placement.center.y - 3 / scale} textAnchor="middle" fontSize={labelFontPx / scale} fontWeight={800} fill={stroke}>{label}</text>
    <text data-screen-font-px={detailFontPx} x={placement.center.x} y={placement.center.y + 11 / scale} textAnchor="middle" fontSize={detailFontPx / scale} fontWeight={700} fill="#4c5350">{detail}</text>
  </g>;
}

/**
 * Fits an already-rendered screen-space extent into the usable editor rect.
 * Fixed-pixel drafting furniture (opening tags, dimensions and the road label)
 * cannot be represented by the footprint's world bounds alone, so the final
 * fit is deliberately solved from what the user can actually see.
 */
/** Match the actual SVG transform to the specific pending fit pose. An old
 * DOM extent must never be interpreted using a newer React view reference. */
export function viewportTransform2D(view:Readonly<Viewport>): string {
  return `translate(${view.x} ${view.y}) scale(${view.scale})`;
}

export function renderedFitCommitGate2D(renderedTransform:string|null,expected:Readonly<Viewport>,retriesRemaining:number):'ready'|'retry'|'abort' {
  if(renderedTransform===viewportTransform2D(expected))return 'ready';
  return retriesRemaining>0?'retry':'abort';
}

export function fitRenderedExtents2D(
  current: Readonly<Viewport>,
  usableViewport: Readonly<ScreenRect2D>,
  renderedExtent: Readonly<ScreenRect2D>,
): Viewport {
  const currentScale = clamp(Number.isFinite(current.scale) ? current.scale : 1, 2, 400);
  const availableWidth = Math.max(1, usableViewport.right - usableViewport.left);
  const availableHeight = Math.max(1, usableViewport.bottom - usableViewport.top);
  const extentWidth = Math.max(1, renderedExtent.right - renderedExtent.left);
  const extentHeight = Math.max(1, renderedExtent.bottom - renderedExtent.top);
  const reduction = Math.min(1, availableWidth / extentWidth, availableHeight / extentHeight);
  const nextScale = clamp(currentScale * reduction, 2, 400);
  const worldCenterX = ((renderedExtent.left + renderedExtent.right) / 2 - current.x) / currentScale;
  const worldCenterY = ((renderedExtent.top + renderedExtent.bottom) / 2 - current.y) / currentScale;
  const targetCenterX = (usableViewport.left + usableViewport.right) / 2;
  const targetCenterY = (usableViewport.top + usableViewport.bottom) / 2;
  return {
    scale: nextScale,
    x: targetCenterX - worldCenterX * nextScale,
    y: targetCenterY - worldCenterY * nextScale,
  };
}

/** One-shot focus of a rotated world bound, excluding the occupied canvas chrome. */
export function focusFixtureBounds2D(bounds: Readonly<Rect>, usable: Readonly<ScreenRect2D>, labelWidthPx=0): {view:Viewport; fits:boolean} | null {
  const values=[bounds.x,bounds.y,bounds.width,bounds.depth,usable.left,usable.right,usable.top,usable.bottom,labelWidthPx];
  if(!values.every(Number.isFinite)||bounds.width<=0||bounds.depth<=0||labelWidthPx<0)return null;
  const availableWidth=usable.right-usable.left;
  // The label renders 8px above the fixture at fixed screen size. Reserve its full line.
  const top=usable.top+22;
  const availableHeight=usable.bottom-top;
  if(availableWidth<44||availableHeight<44)return null;
  const scale=clamp(Math.min(availableWidth/bounds.width,availableHeight/bounds.depth)*0.8,2,400);
  const cx=(usable.left+usable.right)/2;
  const cy=(top+usable.bottom)/2;
  const view={scale,x:cx-(bounds.x+bounds.width/2)*scale,y:cy-(bounds.y+bounds.depth/2)*scale};
  if(![view.x,view.y,view.scale].every(Number.isFinite))return null;
  return {view,fits:bounds.width*scale<=availableWidth&&bounds.depth*scale<=availableHeight&&labelWidthPx<=availableWidth};
}

export type SelectedFixtureLabelAnchor2D = {mode:'preferred'|'top'|'bottom'|'left'|'right'|'hidden';dx:number;dy:number};
/** Local, viewport-only annotation. A legal legacy anchor is never moved.
 * New positions reserve 16px (12px public gutter + stroke/rounding allowance).
 * If no local external anchor fits, hide the visible text, not its logical
 * fit extent or the exact accessible entity dimensions. */
export function resolveSelectedFixtureLabelAnchor2D(preferred:Readonly<ScreenRect2D>,fixture:Readonly<ScreenRect2D>,usable:Readonly<ScreenRect2D>,blockers:readonly ScreenRect2D[]=[]):SelectedFixtureLabelAnchor2D {
  const hidden:SelectedFixtureLabelAnchor2D={mode:'hidden',dx:0,dy:0};
  const values=[preferred.left,preferred.top,preferred.right,preferred.bottom,fixture.left,fixture.top,fixture.right,fixture.bottom,usable.left,usable.top,usable.right,usable.bottom];
  const w=preferred.right-preferred.left,h=preferred.bottom-preferred.top;
  if(!values.every(Number.isFinite)||w<=0||h<=0||usable.right<=usable.left||usable.bottom<=usable.top||fixture.right<=fixture.left||fixture.bottom<=fixture.top)return hidden;
  const inside=(x:number,y:number,gutter:number)=>x>=usable.left+gutter&&x+w<=usable.right-gutter&&y>=usable.top+gutter&&y+h<=usable.bottom-gutter;
  if(inside(preferred.left,preferred.top,12))return {mode:'preferred',dx:0,dy:0};
  // Don't make a disconnected annotation for a fixture outside the usable canvas.
  if(fixture.right<=usable.left||fixture.left>=usable.right||fixture.bottom<=usable.top||fixture.top>=usable.bottom)return hidden;
  const inset=16,gap=8;
  const minX=usable.left+inset,maxX=usable.right-inset-w,minY=usable.top+inset,maxY=usable.bottom-inset-h;
  if(minX>maxX||minY>maxY)return hidden;
  const cx=clamp((fixture.left+fixture.right-w)/2,minX,maxX);
  const cy=clamp((fixture.top+fixture.bottom-h)/2,minY,maxY);
  const candidates:Array<{mode:'top'|'bottom'|'left'|'right';x:number;y:number}>=[
    {mode:'top',x:cx,y:preferred.top},
    {mode:'top',x:cx,y:fixture.top-gap-h},
    {mode:'bottom',x:cx,y:Math.max(fixture.bottom+gap,minY)},
    {mode:'left',x:fixture.left-gap-w,y:cy},
    {mode:'right',x:fixture.right+gap,y:cy},
  ];
  // Existing safe labels are not touched. A moved measurement must also
  // avoid existing zone cards and other fixture outlines, using existing plan rects.
  // Only nearby blockers can affect a candidate, and edge search is bounded.
  const validBlockers=blockers.filter(r=>[r.left,r.top,r.right,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top);
  const blockerPad=8;
  const hits=(x:number,y:number,r:ScreenRect2D)=>x<r.right+blockerPad&&x+w>r.left-blockerPad&&y<r.bottom+blockerPad&&y+h>r.top-blockerPad;
  const clear=(x:number,y:number)=>inside(x,y,inset)
    &&!(x<fixture.right&&x+w>fixture.left&&y<fixture.bottom&&y+h>fixture.top)
    &&validBlockers.every(r=>!hits(x,y,r));
  for(const {mode,x,y} of candidates){
    if(clear(x,y))return {mode,dx:x-preferred.left,dy:y-preferred.top};
    const horizontal=mode==='top'||mode==='bottom';
    const center=horizontal?(fixture.left+fixture.right)/2:(fixture.top+fixture.bottom)/2;
    const base=horizontal?x:y,span=horizontal?w:h;
    const nearby=validBlockers.filter(r=>horizontal?y<r.bottom+blockerPad&&y+h>r.top-blockerPad:x<r.right+blockerPad&&x+w>r.left-blockerPad);
    const alternatives=Array.from(new Set(nearby.flatMap(r=>horizontal?[r.left-blockerPad-w-1,r.right+blockerPad+1]:[r.top-blockerPad-h-1,r.bottom+blockerPad+1])))
      .filter(v=>v<=center&&v+span>=center)
      .sort((a,b)=>Math.abs(a-base)-Math.abs(b-base)||a-b).slice(0,16);
    for(const v of alternatives){
      const cx=horizontal?v:x,cy=horizontal?y:v;
      if(clear(cx,cy))return {mode,dx:cx-preferred.left,dy:cy-preferred.top};
    }
  }
  return hidden;
}

/** The original text remains the logical fit measurement, even when its
 * visible copy is locally relocated. A single DOM text and toolbar/status
 * rect are measured per view commit; resize observers are scoped to these
 * elements, never an all-label scan or an extra camera/render scheduler. */
function SelectedFixtureDimensionLabel2D({fixture,view,zoneLabels,fixtures}:{fixture:Fixture;view:Readonly<Viewport>;zoneLabels:ReadonlyMap<string,ZonePlanLabelLayout>;fixtures:readonly Fixture[]}) {
  const originalRef=useRef<SVGTextElement>(null);
  const [anchor,setAnchor]=useState<SelectedFixtureLabelAnchor2D>({mode:'preferred',dx:0,dy:0});
  const b=fixtureBounds(fixture),scale=view.scale;
  const x=b.x+b.width/2,y=b.y-8/scale;
  const contents=formatSelectedFixtureDimensions(fixture);
  const warning=isMgtxNominalReference(fixture)?' 公称参考・突出未確認':'';
  const nearbyWorldBlockers=useMemo(() => [
    ...[...zoneLabels.values()].map(({bounds})=>bounds),
    ...fixtures.filter(f=>f.id!==fixture.id).map(fixtureBounds),
  ],[zoneLabels,fixtures,fixture.id]);
  const measure=useCallback(()=>{
    const original=originalRef.current;
    const svg=original?.ownerSVGElement,container=svg?.parentElement;
    if(!original||!svg||!container)return;
    const svgRect=svg.getBoundingClientRect();
    const tools=container.querySelector('.editor2d-tools')?.getBoundingClientRect();
    const status=container.querySelector('.editor2d-status')?.getBoundingClientRect();
    const text=original.getBoundingClientRect();
    const fixtureScreen={left:svgRect.left+view.x+b.x*scale,right:svgRect.left+view.x+(b.x+b.width)*scale,top:svgRect.top+view.y+b.y*scale,bottom:svgRect.top+view.y+(b.y+b.depth)*scale};
    const usable={left:svgRect.left,right:svgRect.right,top:Math.max(svgRect.top,tools?.bottom??svgRect.top),bottom:Math.min(svgRect.bottom,status?.top??svgRect.bottom)};
    const base=resolveSelectedFixtureLabelAnchor2D(text,fixtureScreen,usable);
    // No blocker traversal on the overwhelmingly common legal anchor, and
    // no candidate can be rescued by adding blockers to a hidden base.
    const next=base.mode==='preferred'||base.mode==='hidden'?base:resolveSelectedFixtureLabelAnchor2D(text,fixtureScreen,usable,nearbyWorldBlockers.map(r=>({left:svgRect.left+view.x+r.x*scale,right:svgRect.left+view.x+(r.x+r.width)*scale,top:svgRect.top+view.y+r.y*scale,bottom:svgRect.top+view.y+(r.y+r.depth)*scale})));
    setAnchor(prev=>prev.mode===next.mode&&Math.abs(prev.dx-next.dx)<.05&&Math.abs(prev.dy-next.dy)<.05?prev:next);
  },[view.x,view.y,scale,b.x,b.y,b.width,b.depth,contents,warning,nearbyWorldBlockers]);
  const measureRef=useRef(measure);
  measureRef.current=measure;
  useLayoutEffect(()=>{measure();},[measure]);
  useLayoutEffect(()=>{
    const original=originalRef.current,svg=original?.ownerSVGElement,container=svg?.parentElement;
    if(!svg||!container||typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(()=>measureRef.current());
    observer.observe(svg);
    const tools=container.querySelector('.editor2d-tools'),status=container.querySelector('.editor2d-status');
    if(tools)observer.observe(tools);
    if(status)observer.observe(status);
    return()=>observer.disconnect();
  },[]);
  const relocated=anchor.mode!=='preferred'&&anchor.mode!=='hidden';
  const hidden=anchor.mode==='hidden';
  // The logical original always has its exact established fit extent.
  // Its separate role while relocated avoids duplicate visible labels.
  return <>
    <text ref={originalRef} data-role={relocated?'selected-fixture-dimension-fit-proxy':'selected-fixture-dimension-label'} data-fixture-id={fixture.id} data-fit-extent="true" pointerEvents="none" x={x} y={y} textAnchor="middle" className="dimension-label" fontSize={10/scale} style={{strokeWidth:3/scale}} visibility={relocated||hidden?'hidden':undefined} aria-hidden={relocated||hidden?true:undefined} data-label-anchor={hidden?'hidden':undefined}>
      {contents}{warning}
    </text>
    {relocated&&<text data-role="selected-fixture-dimension-label" data-fixture-id={fixture.id} data-label-anchor={anchor.mode} pointerEvents="none" x={x+anchor.dx/scale} y={y+anchor.dy/scale} textAnchor="middle" className="dimension-label" fontSize={10/scale} style={{strokeWidth:3/scale}}>
      {contents}{warning}
    </text>}
  </>;
}

function unionRenderedExtents(measuredRects: readonly DOMRect[]): ScreenRect2D | null {
  const rects = measuredRects.filter((rect) => (
    Number.isFinite(rect.left) && Number.isFinite(rect.top)
    && Number.isFinite(rect.right) && Number.isFinite(rect.bottom)
    && rect.width > 0 && rect.height > 0
  ));
  if (rects.length === 0) return null;
  return {
    left: Math.min(...rects.map((rect) => rect.left)),
    top: Math.min(...rects.map((rect) => rect.top)),
    right: Math.max(...rects.map((rect) => rect.right)),
    bottom: Math.max(...rects.map((rect) => rect.bottom)),
  };
}

interface ZonePlanLabelLayout {
  center: { x: number; y: number };
  bounds: Rect;
  fontSize: number;
  sublabel: string;
  showSublabel: boolean;
  labelWidth: number;
  labelDepth: number;
  screenAreaPx: number;
  displayLabel: string;
  collisionMode?:'full'|'name-only'|'compact-kind';
  collisionSearch?:'preferred'|'grid'|'edge';
}

type DragState =
  | { mode: 'pan'; startClientX: number; startClientY: number; startView: Viewport }
  | { mode: 'marquee'; startMX: number; startMY: number; currentMX: number; currentMY: number; additive: boolean }
  | { mode: 'move-zone'; id: string; startMX: number; startMY: number; origin: { x: number; y: number } }
  | { mode: 'move-fixture'; id: string; startMX: number; startMY: number; origin: { x: number; y: number } }
  | { mode: 'rotate-fixture'; id: string; startClientX: number; startClientY: number; initialRotation: number; currentRotation: number }
  | { mode: 'move-obstacle'; id: string; startMX: number; startMY: number; origin: { x: number; y: number } }
  | {
      mode: 'resize-zone';
      id: string;
      handle: string;
      startMX: number;
      startMY: number;
      origin: { x: number; y: number; width: number; depth: number; polygon?: Zone['polygon'] };
    }
  | { mode: 'edit-zone-vertex'; id: string; vertexIndex: number; startMX: number; startMY: number; originPoints: Point[] }
  | { mode: 'edit-zone-shape'; id: string }
  | { mode: 'edit-shell-vertex'; vertexIndex: number; startMX: number; startMY: number; originPoints: Point[] }
  | { mode: 'edit-shell-shape'; originPoints: Point[] }
  | null;

interface FootprintDraftState2D {
  mode: FootprintDraftMode2D;
  points: Point[];
}

type FootprintDraftConstraint2D = 'grid' | 'orthogonal-grid' | 'orthogonal' | 'free';

interface FootprintDraftCursor2D {
  point: Point;
  constraint: FootprintDraftConstraint2D;
}

type FootprintNumericErrorField2D = 'length' | 'angle' | 'point' | null;

export type FootprintNumericVertexResult2D =
  | { ok: true; point: Point; normalizedAngleDegrees: number }
  | { ok: false; reason: 'non-finite' | 'length-too-short' | 'length-out-of-range' | 'angle-out-of-range' | 'coordinate-out-of-range' | 'duplicate-after-quantization' };

interface FootprintNumericInputKeyEvent2D {
  key: string;
  isComposing?: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
}

interface FootprintNumericInputKeyActions2D {
  submit: () => void;
  cancel: () => void;
}

interface CursorReadoutHandle2D {
  setCursor: (cursor: Point | null) => void;
}

interface CursorReadoutProps2D {
  formatter: (cursor: Point | null) => string;
  marqueeText?: string;
}

export interface FootprintDraftEdgeAnnotation2D {
  start: Point;
  end: Point;
  midpoint: Point;
  lengthMeters: number;
  angleDegrees: number;
  lengthLabel: string;
}

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
const MIN_ZONE = 0.4;
const RESIZE_HANDLE_VISUAL_PX = 8;
const RESIZE_HANDLE_HIT_PX = 24;
const RESIZE_HANDLE_MIN_SPAN_PX = RESIZE_HANDLE_HIT_PX * 2;
const POLYGON_VERTEX_VISUAL_PX = 7;
const POLYGON_VERTEX_HIT_PX = 20;
const POLYGON_EDGE_VISUAL_PX = 6;
const POLYGON_HANDLE_MIN_GAP_PX = POLYGON_VERTEX_HIT_PX * 1.25;
const SHELL_VERTEX_VISUAL_PX = 8;
const SHELL_VERTEX_HIT_PX = 24;
const SHELL_EDGE_VISUAL_PX = 7;
const SHELL_VERTEX_MIN_GAP_PX = SHELL_VERTEX_HIT_PX * 1.15;
const SHELL_EDGE_INSERT_MIN_LENGTH_PX = SHELL_VERTEX_HIT_PX * 2.25;
const FOOTPRINT_DRAFT_LABEL_PX = 11;
const FOOTPRINT_DRAFT_POINT_LABEL_PX = 9;
const FOOTPRINT_DRAFT_LABEL_OFFSET_PX = 15;
const FOOTPRINT_DRAFT_LABEL_MIN_GAP_PX = 24;
const FOOTPRINT_DRAFT_LABEL_COLLISION_WIDTH_PX = 72;
const FOOTPRINT_DRAFT_LABEL_BOX_HEIGHT_PX = 14;
const FOOTPRINT_DRAFT_VERTEX_MAX_RADIUS_PX = 9;
const FOOTPRINT_DRAFT_VERTEX_CLEARANCE_PX = 8;
const SNAP_GUIDE_LABEL: Record<SnapGuide['targetType'], string> = {
  shell: '外周',
  zone: 'ゾーン',
  fixture: '什器',
  obstacle: '障害物',
  wall: '壁',
  opening: '開口',
  ceiling: '天井',
};

const FOCUS_RING_LAYERS = ['backdrop', 'foreground'] as const;

interface FocusRingSharedProps {
  className?: string;
  validationIssueId?: string;
}

function focusRingClass(layer: typeof FOCUS_RING_LAYERS[number], className?: string): string {
  return `editor-focus-ring editor-focus-ring-${layer}${className ? ` ${className}` : ''}`;
}

function editorEntityDomId(type: EntitySelection['type'], id: string): string {
  return `floorplan-editor-${type}-${encodeURIComponent(id)}`;
}

function PolygonFocusRing({ points, className, validationIssueId }: { points: string } & FocusRingSharedProps) {
  return <>
    {FOCUS_RING_LAYERS.map((layer) => <polygon
      key={layer}
      points={points}
      className={focusRingClass(layer, className)}
      data-editor-focus-layer={layer}
      data-validation-focus-issue={validationIssueId}
      fill="none"
      pointerEvents="none"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
    />)}
  </>;
}

function RectFocusRing({ x, y, width, height, rx, className, validationIssueId }: { x: number; y: number; width: number; height: number; rx?: number } & FocusRingSharedProps) {
  return <>
    {FOCUS_RING_LAYERS.map((layer) => <rect
      key={layer}
      x={x}
      y={y}
      width={width}
      height={height}
      rx={rx}
      className={focusRingClass(layer, className)}
      data-editor-focus-layer={layer}
      data-validation-focus-issue={validationIssueId}
      fill="none"
      pointerEvents="none"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
    />)}
  </>;
}

function LineFocusRing({ x1, y1, x2, y2, className, validationIssueId }: { x1: number; y1: number; x2: number; y2: number } & FocusRingSharedProps) {
  return <>
    {FOCUS_RING_LAYERS.map((layer) => <line
      key={layer}
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      className={focusRingClass(layer, className)}
      data-editor-focus-layer={layer}
      data-validation-focus-issue={validationIssueId}
      fill="none"
      pointerEvents="none"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
    />)}
  </>;
}

function PathFocusRing({ d, className, validationIssueId }: { d: string } & FocusRingSharedProps) {
  return <>
    {FOCUS_RING_LAYERS.map((layer) => <path
      key={layer}
      d={d}
      className={focusRingClass(layer, className)}
      data-editor-focus-layer={layer}
      data-validation-focus-issue={validationIssueId}
      fill="none"
      pointerEvents="none"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
    />)}
  </>;
}

/**
 * Owns its Text node through React state. Cursor updates stay inside this leaf,
 * avoiding full-editor renders and unsafe external mutation during unmount.
 */
const CursorReadout2D = forwardRef<CursorReadoutHandle2D, CursorReadoutProps2D>(function CursorReadout2D(
  { formatter, marqueeText },
  ref,
) {
  const [cursor, setCursor] = useState<Point | null>(null);
  useImperativeHandle(ref, () => ({ setCursor }), []);
  return <span data-cursor-status-react-owned="true">{marqueeText ?? formatter(cursor)}</span>;
});

export function Editor2D({
  floorPointPilot,
  readOnly,
  sharedStructureReadOnly = false,
  interactionMode,
  initialScale = 40,
  activeLevelId,
  levelIds,
  levels = [],
  verticalConnections = [],
  project,
  planningReservationDisplay,
  tenantContextDisplay,
  zones,
  fixtures,
  fixtureTypes = [],
  obstacles,
  walls,
  openings,
  ceilings,
  assets,
  underlays,
  viewSettings,
  selection,
  selections,
  validationFocus = null,
  snapEnabled,
  snapStep,
  showGrid,
  onToggleSnap,
  onToggleGrid,
  onSelect: commitSelect,
  onSelectMany,
  onBeginGesture: commitBeginGesture,
  onEndGesture: commitEndGesture,
  onUpdateProject: commitProjectUpdate,
  onCommitFootprint,
  onUpdateZone: commitZoneUpdate,
  onUpdateFixture: commitFixtureUpdate,
  onUpdateObstacle: commitObstacleUpdate,
}: Editor2DProps) {
  const onBeginGesture = () => {
    if (!readOnly) commitBeginGesture();
  };
  const onEndGesture = (finalUpdate?: GestureFinalUpdate) => {
    if (!readOnly) commitEndGesture(finalUpdate);
  };
  const onUpdateProject = (patch: Partial<StoreProject>) => {
    if (!readOnly && !sharedStructureReadOnly) commitProjectUpdate(patch);
  };
  const onUpdateZone = (id: string, patch: Partial<Zone>) => {
    if (!readOnly) commitZoneUpdate(id, patch);
  };
  const onUpdateFixture = (id: string, patch: Partial<Fixture>) => {
    if (!readOnly) commitFixtureUpdate(id, patch);
  };
  const onUpdateObstacle = (id: string, patch: Partial<Obstacle>) => {
    if (!readOnly) commitObstacleUpdate(id, patch);
  };
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const floorPointTapRef=useRef<{id:number;x:number;y:number;moved:boolean}|null>(null);
  const viewportGroupRef=useRef<SVGGElement>(null);
  const [view, setView] = useState<Viewport>(() => ({
    scale: clamp(Number.isFinite(initialScale) ? initialScale : 40, 2, 400),
    x: 60,
    y: 40,
  }));
  const viewRef = useRef(view);
  viewRef.current = view;
  const fitRevisionRef = useRef(0);
  const dragRef = useRef<DragState>(null);
  const spaceRef = useRef(false);
  const mountedRef = useRef(true);
  const footprintCancelScheduledRef = useRef(false);
  const statusId = useId();
  const shellEditDisabledReasonId = useId();
  const footprintNumericFeedbackId = useId();
  const cursorReadoutRef = useRef<CursorReadoutHandle2D>(null);
  const footprintLengthInputRef = useRef<HTMLInputElement>(null);
  const [rotationFixtureId, setRotationFixtureId] = useState<string | null>(null);
  const overlapPanelId = useId();
  const overlapButtonRef = useRef<HTMLButtonElement>(null);
  const overlapPanelRef = useRef<HTMLDivElement>(null);
  const [overlapSourceId, setOverlapSourceId] = useState<string | null>(null);
  const [shellEditMode, setShellEditMode] = useState(false);
  const [shellEditFeedback, setShellEditFeedback] = useState<string | null>(null);
  const [footprintDraft, setFootprintDraft] = useState<FootprintDraftState2D | null>(null);
  const [footprintDraftCursor, setFootprintDraftCursor] = useState<FootprintDraftCursor2D | null>(null);
  const [footprintDraftFeedback, setFootprintDraftFeedback] = useState<string | null>(null);
  const [footprintLengthMmInput, setFootprintLengthMmInput] = useState('');
  const [footprintAngleInput, setFootprintAngleInput] = useState('');
  const [footprintNumericFeedback, setFootprintNumericFeedback] = useState<string | null>(null);
  const [footprintNumericErrorField, setFootprintNumericErrorField] = useState<FootprintNumericErrorField2D>(null);
  const [footprintCommitPending, setFootprintCommitPending] = useState(false);
  const [marquee, setMarquee] = useState<(Rect & { crossing: boolean }) | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const selectionKeys = useMemo(() => new Set(selections.map((item) => `${item.type}:${item.id}`)), [selections]);
  const hasSelection = useCallback((type: EntitySelection['type'], id: string) => selectionKeys.has(`${type}:${id}`), [selectionKeys]);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const resetFootprintNumericEntry = useCallback(() => {
    setFootprintLengthMmInput('');
    setFootprintAngleInput('');
    setFootprintNumericFeedback(null);
    setFootprintNumericErrorField(null);
  }, []);
  const onSelect = (nextSelection: Selection, additive?: boolean) => {
    if (shellEditMode) {
      setShellEditMode(false);
      setShellEditFeedback(null);
    }
    if (footprintDraft) {
      cancelFootprintDraft();
    }
    commitSelect(nextSelection, additive);
  };
  const fixturePaintOrder = useMemo(() => orderedPlanFixtures(fixtures), [fixtures]);
  const overlapSource = selection?.type === 'fixture' && selections.length === 1 && viewSettings.layers.fixtures
    && !shellEditMode && !footprintDraft
    ? fixtures.find(item => item.id === selection.id && item.levelId === activeLevelId) : undefined;
  const focusSource=overlapSource && !rotationFixtureId && !footprintCommitPending && !validationFocus
    && fixtures.filter(item=>item.id===overlapSource.id).length===1
    && [overlapSource.x,overlapSource.y,overlapSource.width,overlapSource.depth,overlapSource.rotation].every(Number.isFinite)
    && overlapSource.width>0 && overlapSource.depth>0 ? overlapSource : undefined;
  const overlapOpen = !!overlapSource && overlapSource.id === overlapSourceId;
  const overlapCandidates = useMemo(() => overlapOpen && overlapSource
    ? planFixtureOverlapCandidates(fixturePaintOrder, overlapSource.id, activeLevelId) : [],
    [overlapOpen, overlapSource, fixturePaintOrder, activeLevelId]);
  const overlapRelationLabel: Record<FixtureOverlapRelation, string> = {
    'registered-support': '登録支持先', 'registered-child': '登録載置機器',
    'registered-cycle': '相互登録参照（未確認）', 'plan-overlap': '平面外形の重なり',
  };
  const closeOverlapPanel = (restoreFocus = false) => {
    setOverlapSourceId(null);
    if (restoreFocus) overlapButtonRef.current?.focus({ preventScroll: true });
  };
  useEffect(() => { if (!overlapOpen) setOverlapSourceId(null); }, [overlapOpen]);
  useEffect(() => { if (overlapOpen) overlapPanelRef.current?.focus({ preventScroll: true }); }, [overlapOpen]);
  const keyboardEntities = useMemo((): EntitySelection[] => [
    ...(viewSettings.layers.ceilings ? ceilings.map((item) => ({ type: 'ceiling' as const, id: item.id })) : []),
    ...(viewSettings.layers.spaces ? zones.map((item) => ({ type: 'zone' as const, id: item.id })) : []),
    ...(viewSettings.layers.fixtures ? fixtures.map((item) => ({ type: 'fixture' as const, id: item.id })) : []),
    ...(viewSettings.layers.obstacles ? obstacles.map((item) => ({ type: 'obstacle' as const, id: item.id })) : []),
    ...(viewSettings.layers.walls ? walls.map((item) => ({ type: 'wall' as const, id: item.id })) : []),
    ...(viewSettings.layers.openings ? openings.map((item) => ({ type: 'opening' as const, id: item.id })) : []),
  ], [ceilings, fixtures, obstacles, openings, viewSettings.layers.ceilings, viewSettings.layers.fixtures, viewSettings.layers.obstacles, viewSettings.layers.openings, viewSettings.layers.spaces, viewSettings.layers.walls, walls, zones]);
  const activeDescendant = selection && keyboardEntities.some((item) => item.type === selection.type && item.id === selection.id)
    ? editorEntityDomId(selection.type, selection.id)
    : undefined;
  const architecturalSnapTargets = useMemo(() => ({ walls, openings, ceilings }), [walls, openings, ceilings]);
  const openingsByWall = useMemo(() => {
    const result = new Map<string, Opening[]>();
    openings.forEach((opening) => result.set(opening.hostWallId, [...(result.get(opening.hostWallId) ?? []), opening]));
    return result;
  }, [openings]);
  const wallById = useMemo(() => new Map(walls.map((wall) => [wall.id, wall])), [walls]);
  const wallDrafting = useMemo(() => {
    const { trims } = resolveWallJoints(walls);
    return new Map(walls.map((wall) => [
      wall.id,
      splitWallAtOpenings(wall, openingsByWall.get(wall.id) ?? [], { endTrim: trims.get(wall.id) }),
    ]));
  }, [walls, openingsByWall]);
  const openingDrafting = useMemo(() => {
    return new Map(openings.flatMap((opening) => {
      const wall = wallById.get(opening.hostWallId);
      const geometry = wall ? buildOpeningPlanGeometry(wall, opening) : null;
      return geometry ? [[opening.id, geometry] as const] : [];
    }));
  }, [wallById, openings]);
  const footprintGeometry = useMemo(
    () => resolveEditorFootprintGeometry2D(project, activeLevelId),
    [activeLevelId, project],
  );
  const legacyShellEditingAvailable = footprintGeometry.legacyCompatible;
  const footprintDraftCandidate = useMemo(() => (
    footprintDraft && footprintDraft.points.length >= 3
      ? authorFootprintRingForLevelV4(project, activeLevelId, footprintDraft.mode, footprintDraft.points, { knownLevelIds: levelIds })
      : null
  ), [activeLevelId, footprintDraft, levelIds, project]);
  const footprintDraftEdges = useMemo(
    () => footprintDraftEdgeAnnotations2D(footprintDraft?.points ?? []),
    [footprintDraft?.points],
  );
  const footprintDraftLiveEdge = useMemo(() => (
    footprintDraft && footprintDraftCursor
      ? footprintDraftEdgeAnnotation2D(footprintDraft.points.at(-1), footprintDraftCursor.point)
      : null
  ), [footprintDraft, footprintDraftCursor]);
  const exteriorOpeningPlans = useMemo(() => deriveExteriorOpeningPlans2D({
    project,
    zones,
    walls,
    openings,
    levelId: activeLevelId,
  }), [activeLevelId, project, zones, walls, openings]);
  const exteriorShellSegments = useMemo(
    () => buildExteriorShellSegments2D(project, exteriorOpeningPlans, activeLevelId),
    [activeLevelId, project, exteriorOpeningPlans],
  );
  const activeVerticalConnections = useMemo(() => verticalConnections.flatMap((connection) => {
    const designResult = deriveVerticalConnectionDesign(connection, levels);
    const geometry = resolveVerticalPlanGeometryMm(connection, designResult, activeLevelId, levels);
    return geometry ? [{ connection, geometry }] : [];
  }), [activeLevelId, levels, verticalConnections]);
  const activeVerticalDiagnostics = useMemo(() => verticalConnections.flatMap((connection) => {
    const designResult = deriveVerticalConnectionDesign(connection, levels);
    const diagnostic = resolveVerticalPlanDiagnosticMm(connection, designResult, activeLevelId, levels);
    return diagnostic ? [{ connection, diagnostic }] : [];
  }), [activeLevelId, levels, verticalConnections]);
  const validationFocusIds = useMemo(() => validationFocus
    ? [...new Set([validationFocus.sourceSelection.id, ...(validationFocus.sourceSelection.relatedIds ?? [])])]
    : [], [validationFocus]);
  const validationFocusCenter = useMemo((): Point | null => {
    if (!validationFocus || validationFocus.levelId !== activeLevelId) return null;
    const id = validationFocus.sourceSelection.id;
    if (validationFocus.sourceSelection.type === 'zone') {
      const zone = zones.find((item) => item.id === id);
      return zone ? zoneCentroid(zone) : null;
    }
    if (validationFocus.sourceSelection.type === 'fixture') {
      const fixture = fixtures.find((item) => item.id === id);
      return fixture ? { x: fixture.x + fixture.width / 2, y: fixture.y + fixture.depth / 2 } : null;
    }
    if (validationFocus.sourceSelection.type === 'obstacle') {
      const obstacle = obstacles.find((item) => item.id === id);
      return obstacle ? { x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.depth / 2 } : null;
    }
    if (validationFocus.sourceSelection.type === 'wall') {
      const wall = walls.find((item) => item.id === id);
      return wall ? { x: (wall.start.x + wall.end.x) / 2, y: (wall.start.y + wall.end.y) / 2 } : null;
    }
    if (validationFocus.sourceSelection.type === 'opening') {
      const geometry = openingDrafting.get(id);
      return geometry ? {
        x: (geometry.placement.start.x + geometry.placement.end.x) / 2,
        y: (geometry.placement.start.y + geometry.placement.end.y) / 2,
      } : null;
    }
    if (validationFocus.sourceSelection.type === 'ceiling') {
      const ceiling = ceilings.find((item) => item.id === id);
      const points = ceiling ? ceilingFootprint(ceiling) : [];
      return points.length > 0 ? {
        x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
        y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
      } : null;
    }
    const vertical = activeVerticalConnections.find((item) => item.connection.id === id);
    if (vertical) return { x: vertical.geometry.point.xMm / 1_000, y: vertical.geometry.point.yMm / 1_000 };
    const diagnostic = activeVerticalDiagnostics.find((item) => item.connection.id === id)?.diagnostic;
    return diagnostic ? { x: diagnostic.point.xMm / 1_000, y: diagnostic.point.yMm / 1_000 } : null;
  }, [activeLevelId, activeVerticalConnections, activeVerticalDiagnostics, ceilings, fixtures, obstacles, openingDrafting, validationFocus, walls, zones]);
  const validationJumpFocusRef = useRef<ValidationFocus | null>(null);
  useEffect(() => {
    if (!validationFocus || !validationFocusCenter || validationFocus.levelId !== activeLevelId) return;
    if (validationJumpFocusRef.current === validationFocus) return;
    const container = containerRef.current;
    if (!container || container.clientWidth <= 0 || container.clientHeight <= 0) return;
    ++fitRevisionRef.current;
    const frame = requestAnimationFrame(() => {
      validationJumpFocusRef.current = validationFocus;
      setView((current) => ({
        ...current,
        x: Math.round((container.clientWidth / 2 - validationFocusCenter.x * current.scale) * 10) / 10,
        y: Math.round((container.clientHeight / 2 - validationFocusCenter.y * current.scale) * 10) / 10,
      }));
    });
    return () => cancelAnimationFrame(frame);
  }, [activeLevelId, validationFocus, validationFocusCenter]);
  const facadeDesignResult = useMemo(() => deriveFacadeDesign({
    project,
    level: levels.find((level) => level.id === activeLevelId) ?? {
      id: activeLevelId,
      elevation: project.floorElevation,
      height: project.ceilingHeight,
    },
    walls,
    openings,
    storeyRole: facadeStoreyRoleForLevel(levels, activeLevelId),
  }), [activeLevelId, levels, openings, project, walls]);
  const facadePlan = facadeDesignResult.ok ? facadeDesignResult.design : null;
  const facadeOpeningIntervals = useMemo(
    () => facadePlan ? facadeOpeningIntervalsFromPlans(facadePlan, exteriorOpeningPlans) : [],
    [exteriorOpeningPlans, facadePlan],
  );
  // exteriorOpeningPlans is rebuilt on every zone edit; the assembly only depends on the resulting
  // integer-mm intervals, so key it on their content to skip re-deriving it on each drag frame.
  const facadeOpeningIntervalsKey = JSON.stringify(facadeOpeningIntervals);
  const facadeAssembly = useMemo(() => facadePlan ? deriveFacadeAssembly({
    design: facadePlan,
    storeyRole: facadePlan.storeyRole,
    actualOpeningIntervals: facadeOpeningIntervals,
  }) : null, [facadeOpeningIntervalsKey, facadePlan]); // eslint-disable-line react-hooks/exhaustive-deps
  const facadeCanopyTops = useMemo(() => facadeAssembly?.elements.filter((element) => (
    element.layer === 'canopy' && element.kind === 'canopy-top' && (element.projectionMm ?? 0) > 0
  )) ?? [], [facadeAssembly]);
  const primaryFacadeCanopyProjection = useMemo(() => {
    if (!facadePlan) return 0;
    return facadeCanopyTops
      .filter((element) => element.elevationId === facadePlan.primaryFacadeElevation.id)
      .reduce((maximum, element) => Math.max(maximum, (element.projectionMm ?? 0) / 1_000), 0);
  }, [facadeCanopyTops, facadePlan]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      footprintCancelScheduledRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    const loadImages = async () => {
      const entries = await Promise.all(assets.filter((asset) => asset.mimeType.startsWith('image/')).map(async (asset) => {
        const blob = await getAssetBlob(asset.storageKey);
        if (!blob) return null;
        const url = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(url);
          return null;
        }
        urls.push(url);
        return [asset.id, url] as const;
      }));
      if (!cancelled) setAssetUrls(Object.fromEntries(entries.filter((entry): entry is readonly [string, string] => Boolean(entry))));
    };
    void loadImages();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [assets]);

  const cursorStatusText = useCallback((cursor: { x: number; y: number } | null) => {
    if (readOnly) {
      if (cursor) return `${interactionMode === 'viewing' ? '閲覧モード・施工図詳細' : '階ロック中'} / X ${cursor.x.toFixed(2)}m / Y ${cursor.y.toFixed(2)}m`;
      return interactionMode === 'viewing' ? '閲覧モード / 施工図詳細・編集保護' : '閲覧モード / 階はロック中';
    }
    if (shellEditMode) return cursor
      ? `建物外形編集 / X ${cursor.x.toFixed(2)}m / Y ${cursor.y.toFixed(2)}m`
      : '建物外形編集 / 頂点ドラッグ・辺中央＋・Alt+頂点削除';
    if (footprintDraft) return `${footprintDraft.mode === 'outer' ? '外周' : '穴'} · ${footprintDraft.points.length}点`;
    if (rotationFixtureId) {
      const rotating=fixtures.find(item=>item.id===rotationFixtureId);
      return rotating?.supportFixtureId&&fixturePlacementMode(rotating)==='surface'
        ? '台上回転: 支持面・重なり確認 / 30°確定' : '回転モード: 連続プレビュー / 30°確定';
    }
    return cursor ? `移動モード / X ${cursor.x.toFixed(2)}m / Y ${cursor.y.toFixed(2)}m` : '移動モード';
  }, [fixtures, footprintDraft, interactionMode, readOnly, rotationFixtureId, shellEditMode]);

  const writeCursorStatus = useCallback((cursor: { x: number; y: number } | null) => {
    cursorReadoutRef.current?.setCursor(cursor);
  }, []);

  const refineRenderedFit = useCallback((passes = 4) => {
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') return;
    const revision = ++fitRevisionRef.current;
    let expected:Viewport=viewRef.current;
    // React commits can lag even two animation frames under load. A bounded
    // wait must verify the real SVG pose, not consume a refinement pass using
    // stale screen-space extents interpreted with a future view.
    const runFitPass = (remaining: number, retriesRemaining=8) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        if (fitRevisionRef.current !== revision) return;
        const svg = svgRef.current;
        const currentContainer = containerRef.current;
        const group=viewportGroupRef.current;
        if (!svg || !currentContainer || !group) return;
        const gate=renderedFitCommitGate2D(group.getAttribute('transform'),expected,retriesRemaining);
        if(gate!=='ready'){
          if(gate==='retry')runFitPass(remaining,retriesRemaining-1);
          return;
        }
        const fitElements = Array.from(svg.querySelectorAll('[data-fit-extent="true"]'));
        const measuredRects=fitElements.map(element=>element.getBoundingClientRect());
        const directFloorIndex=fitElements.findIndex(element=>element.parentNode===group&&element.getAttribute('data-role')==='footprint-floor');
        if(directFloorIndex>=0){
          const floor=fitElements[directFloorIndex] as SVGGraphicsElement;
          let witness:'coherent'|'stale'|'unsupported'='unsupported';
          try{witness=footprintFitWitness2D(svg.getScreenCTM(),measuredRects[directFloorIndex],floor.getBBox(),expected);}catch{/* Unsupported geometry API does not imply coherence. */}

          if(witness==='stale'){
            if(retriesRemaining>0)runFitPass(remaining,retriesRemaining-1);
            return;
          }
        }
        const renderedExtent = unionRenderedExtents(measuredRects);
        if (!renderedExtent) return;

        const svgRect = svg.getBoundingClientRect();
        const toolsRect = currentContainer.querySelector('.editor2d-tools')?.getBoundingClientRect();
        const statusRect = currentContainer.querySelector('.editor2d-status')?.getBoundingClientRect();
        // Keep a 4px numerical reserve: fixed-pixel SVG text/tag metrics can
        // shift slightly after the scale update, while the public gate is 12px.
        const gutter = 16;
        const top = Math.max(svgRect.top + gutter, (toolsRect?.bottom ?? svgRect.top) + gutter);
        const preferredBottom = Math.min(svgRect.bottom - gutter, (statusRect?.top ?? svgRect.bottom) - gutter);
        const bottom = preferredBottom - top >= 96 ? preferredBottom : svgRect.bottom - gutter;
        const next = fitRenderedExtents2D(expected, {
          left: gutter,
          top: top - svgRect.top,
          right: svgRect.width - gutter,
          bottom: bottom - svgRect.top,
        }, {
          left: renderedExtent.left - svgRect.left,
          top: renderedExtent.top - svgRect.top,
          right: renderedExtent.right - svgRect.left,
          bottom: renderedExtent.bottom - svgRect.top,
        });
        const changed = Math.abs(next.scale - expected.scale) > 0.01
          || Math.abs(next.x - expected.x) > 0.25
          || Math.abs(next.y - expected.y) > 0.25;
        if (!changed) return;
        expected=next;
        viewRef.current = next;
        setView(next);
        if (remaining > 1) runFitPass(remaining - 1);
      }));
    };
    runFitPass(Math.max(1, passes));
  }, []);

  const fitView = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const pad = 70;
    const w = Math.max(100, container.clientWidth);
    const h = Math.max(100, container.clientHeight);
    const width = Math.max(0.01, footprintGeometry.bounds.width);
    const depth = Math.max(0.01, footprintGeometry.bounds.depth);
    const scale = clamp(Math.min((w - pad * 2) / width, (h - pad * 2) / depth), 2, 400);
    const initialView = {
      scale,
      x: (w - width * scale) / 2 - footprintGeometry.bounds.x * scale,
      y: (h - depth * scale) / 2 - footprintGeometry.bounds.y * scale,
    };
    viewRef.current = initialView;
    setView(initialView);
    refineRenderedFit(4);
  }, [footprintGeometry.bounds.depth, footprintGeometry.bounds.width, footprintGeometry.bounds.x, footprintGeometry.bounds.y, refineRenderedFit]);

  useEffect(() => {
    fitView();
  }, [fitView]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    let previous = { width: container.clientWidth, height: container.clientHeight };
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const dx = (width - previous.width) / 2;
      const dy = (height - previous.height) / 2;
      previous = { width, height };
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        const current = viewRef.current;
        const next = { ...current, x: current.x + dx, y: current.y + dy };
        viewRef.current = next;
        setView(next);
        // Keep fixed-pixel exterior notes and stair/EV tags inside the newly
        // narrowed canvas without resetting a user's zoom level.
        refineRenderedFit(3);
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [refineRenderedFit]);

  useEffect(() => {
    if (selection?.type !== 'fixture' || selection.id !== rotationFixtureId) setRotationFixtureId(null);
  }, [selection, rotationFixtureId]);

  useEffect(() => {
    if (!readOnly) return;
    setRotationFixtureId(null);
    setSnapGuides([]);
    const drag = dragRef.current;
    if (drag && drag.mode !== 'pan' && drag.mode !== 'marquee') dragRef.current = null;
  }, [readOnly]);

  useEffect(() => {
    if (!readOnly && !sharedStructureReadOnly && legacyShellEditingAvailable) return;
    setShellEditMode(false);
    setShellEditFeedback(null);
    const drag = dragRef.current;
    if (drag?.mode === 'edit-shell-vertex' || drag?.mode === 'edit-shell-shape') dragRef.current = null;
  }, [legacyShellEditingAvailable, readOnly, sharedStructureReadOnly]);

  useEffect(() => {
    if (!readOnly) return;
    setFootprintDraft(null);
    setFootprintDraftCursor(null);
    setFootprintDraftFeedback(null);
    resetFootprintNumericEntry();
    setFootprintCommitPending(false);
  }, [readOnly, resetFootprintNumericEntry]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.code === 'Space' && !isEditableTarget(event.target)) {
        event.preventDefault();
        spaceRef.current = true;
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === 'Space') spaceRef.current = false;
    };
    const blur = () => { spaceRef.current = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const toMeters = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - view.x) / view.scale,
        y: (clientY - rect.top - view.y) / view.scale,
      };
    },
    [view],
  );

  useEffect(()=>{if(!floorPointPilot)return;if(readOnly||footprintDraft||shellEditMode||footprintCommitPending||rotationFixtureId||dragRef.current){floorPointPilot.onCancel();return;}svgRef.current?.focus();},[!!floorPointPilot,readOnly,footprintDraft,shellEditMode,footprintCommitPending,rotationFixtureId]);
  useEffect(()=>{if(!floorPointPilot)floorPointTapRef.current=null;},[!!floorPointPilot]);
  const snap = useCallback(
    (value: number) => (snapEnabled ? snapValue(value, snapStep) : Math.round(value * 100) / 100),
    [snapEnabled, snapStep],
  );

  const footprintPointAt = useCallback((clientX: number, clientY: number, orthogonal: boolean): FootprintDraftCursor2D => {
    const measured = toMeters(clientX, clientY);
    const lastPoint = footprintDraft?.points[footprintDraft.points.length - 1];
    let constrained = measured;
    if (orthogonal && lastPoint) {
      const dx = measured.x - lastPoint.x;
      const dy = measured.y - lastPoint.y;
      constrained = Math.abs(dx) >= Math.abs(dy)
        ? { x: measured.x, y: lastPoint.y }
        : { x: lastPoint.x, y: measured.y };
    }
    return {
      point: { x: snap(constrained.x), y: snap(constrained.y) },
      constraint: orthogonal && lastPoint
        ? snapEnabled ? 'orthogonal-grid' : 'orthogonal'
        : snapEnabled ? 'grid' : 'free',
    };
  }, [footprintDraft?.points, snap, snapEnabled, toMeters]);

  const handleWheel = (event: ReactWheelEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.preventDefault();
    const modeFactor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
    const normalizedDelta = clamp(event.deltaY * modeFactor, -240, 240);
    const factor = Math.exp(-normalizedDelta * 0.0018);
    ++fitRevisionRef.current;
    setView((prev) => {
      const scale = clamp(prev.scale * factor, 2, 400);
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const mx = (px - prev.x) / prev.scale;
      const my = (py - prev.y) / prev.scale;
      return { scale, x: px - mx * scale, y: py - my * scale };
    });
  };

  const zoomBy = useCallback((factor: number) => {
    const container = containerRef.current;
    if (!container) return;
    const px = container.clientWidth / 2;
    const py = container.clientHeight / 2;
    ++fitRevisionRef.current;
    setView((previous) => {
      const scale = clamp(previous.scale * factor, 2, 400);
      const mx = (px - previous.x) / previous.scale;
      const my = (py - previous.y) / previous.scale;
      return { scale, x: px - mx * scale, y: py - my * scale };
    });
  }, []);

  const focusSelectedFixture=():boolean=>{
    if(!focusSource||dragRef.current)return false;
    const svg=svgRef.current;
    const container=containerRef.current;
    if(!svg||!container)return false;
    const svgRect=svg.getBoundingClientRect();
    const toolsBounds=container.querySelector('.editor2d-tools')?.getBoundingClientRect();
    const statusBounds=container.querySelector('.editor2d-status')?.getBoundingClientRect();
    const toolsRect=toolsBounds&&toolsBounds.width>0&&toolsBounds.height>0?toolsBounds:undefined;
    const statusRect=statusBounds&&statusBounds.width>0&&statusBounds.height>0?statusBounds:undefined;
    const label=svg.querySelector('[data-role="selected-fixture-dimension-label"]');
    if(label?.getAttribute('data-fixture-id')!==focusSource.id)return false;
    const gutter=16;
    const result=focusFixtureBounds2D(fixtureBounds(focusSource),{
      left:gutter,right:svgRect.width-gutter,
      top:Math.max(gutter,(toolsRect?.bottom??svgRect.top)-svgRect.top+gutter),
      bottom:Math.min(svgRect.height-gutter,(statusRect?.top??svgRect.bottom)-svgRect.top-gutter),
    },label.getBoundingClientRect().width+4);
    if(!result)return false;
    // Explicit focus never triggers global extents refinement nor document/selection writes.
    ++fitRevisionRef.current;
    closeOverlapPanel();
    viewRef.current=result.view;
    setView(result.view);
    svg.focus({preventScroll:true});
    return true;
  };

  const stageFootprintDraftExit = (feedback: string | null, afterUnmount?: () => void) => {
    if (!footprintDraft || footprintCancelScheduledRef.current) return;
    footprintCancelScheduledRef.current = true;
    stageFootprintDraftUnmount2D({
      clearChildren: () => {
        setFootprintDraft((current) => current ? { ...current, points: [] } : current);
        setFootprintDraftCursor(null);
      },
      focusEditor: () => svgRef.current?.focus({ preventScroll: true }),
      scheduleFrame: (callback) => requestAnimationFrame(callback),
      isMounted: () => mountedRef.current,
      unmountDraft: () => {
        footprintCancelScheduledRef.current = false;
        setFootprintDraft(null);
        setFootprintDraftCursor(null);
        setFootprintDraftFeedback(feedback);
        resetFootprintNumericEntry();
        afterUnmount?.();
      },
    });
  };

  function cancelFootprintDraft() {
    if (footprintCommitPending) return;
    stageFootprintDraftExit('現在階の外形下書きを取り消しました');
  }

  const toggleShellEditMode = () => {
    if (readOnly || sharedStructureReadOnly || !legacyShellEditingAvailable) return;
    if (footprintDraft) {
      stageFootprintDraftExit(null, () => {
        setShellEditFeedback(null);
        setShellEditMode(true);
        commitSelect(null);
      });
      return;
    }
    setRotationFixtureId(null);
    setShellEditFeedback(null);
    setShellEditMode((active) => {
      if (!active) commitSelect(null);
      return !active;
    });
  };

  const beginFootprintDraft = (mode: FootprintDraftMode2D) => {
    if (readOnly || footprintCommitPending || !footprintGeometry.valid) return;
    if (footprintDraft) {
      if (footprintDraft.mode === mode) {
        cancelFootprintDraft();
      } else {
        stageFootprintDraftExit(null, () => {
          setFootprintDraft({ mode, points: [] });
          commitSelect(null);
          requestAnimationFrame(() => svgRef.current?.focus({ preventScroll: true }));
        });
      }
      return;
    }
    setRotationFixtureId(null);
    setShellEditMode(false);
    setShellEditFeedback(null);
    setFootprintDraftCursor(null);
    setFootprintDraftFeedback(null);
    resetFootprintNumericEntry();
    setFootprintDraft({ mode, points: [] });
    commitSelect(null);
    requestAnimationFrame(() => svgRef.current?.focus({ preventScroll: true }));
  };

  const addFootprintNumericVertex = (event?: ReactFormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!footprintDraft || footprintCommitPending) return;
    const origin = footprintDraft.points[footprintDraft.points.length - 1];
    if (!origin) {
      setFootprintNumericFeedback('最初の頂点をキャンバスでクリックしてください');
      setFootprintNumericErrorField('point');
      return;
    }
    const lengthMillimetres = footprintLengthMmInput.trim() === '' ? Number.NaN : Number(footprintLengthMmInput);
    const angleDegrees = footprintAngleInput.trim() === '' ? Number.NaN : Number(footprintAngleInput);
    const result = footprintNumericVertex2D(origin, lengthMillimetres, angleDegrees);
    if (!result.ok) {
      const issue = footprintNumericVertexIssueLabel2D(result.reason);
      setFootprintNumericFeedback(issue.message);
      setFootprintNumericErrorField(issue.field);
      return;
    }
    if (footprintDraft.points.some((point) => Math.hypot(point.x - result.point.x, point.y - result.point.y) < 0.0005)) {
      setFootprintNumericFeedback('既存頂点と1 mm量子化後に重なるため追加できません');
      setFootprintNumericErrorField('point');
      return;
    }
    const pointNumber = footprintDraft.points.length + 1;
    setFootprintDraft((current) => current ? { ...current, points: [...current.points, result.point] } : null);
    setFootprintDraftCursor(null);
    setFootprintDraftFeedback(null);
    setFootprintNumericErrorField(null);
    setFootprintNumericFeedback(
      `P${pointNumber}を追加: X ${formatFootprintDraftCoordinate2D(result.point.x)}、Y ${formatFootprintDraftCoordinate2D(result.point.y)}、角度 ${result.normalizedAngleDegrees.toFixed(3)}°`,
    );
    requestAnimationFrame(() => footprintLengthInputRef.current?.select());
  };

  const handleFootprintNumericInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    handleFootprintNumericInputKey2D({
      key: event.key,
      isComposing: event.nativeEvent.isComposing,
      preventDefault: () => event.preventDefault(),
      stopPropagation: () => event.stopPropagation(),
    }, {
      submit: () => addFootprintNumericVertex(),
      cancel: cancelFootprintDraft,
    });
  };

  const finalizeFootprintDraft = async () => {
    if (!footprintDraft || footprintCommitPending) return;
    const candidate = authorFootprintRingForLevelV4(
      project,
      activeLevelId,
      footprintDraft.mode,
      footprintDraft.points,
      { knownLevelIds: levelIds },
    );
    if (!candidate.ok) {
      setFootprintDraftFeedback(`確定を保留: ${footprintDraftIssueLabel(candidate)}`);
      return;
    }
    const candidateProject = { ...project, footprint: candidate.model };
    const baselineOutside = new Set(zones
      .filter((zone) => !polygonInsideProjectFootprint(zonePolygon(zone), project, activeLevelId, 0.015))
      .map((zone) => zone.id));
    const newlyOutside = zones.filter((zone) => (
      !baselineOutside.has(zone.id)
      && !polygonInsideProjectFootprint(zonePolygon(zone), candidateProject, activeLevelId, 0.015)
    ));
    if (newlyOutside.length > 0) {
      setFootprintDraftFeedback(`確定を保留: 区画「${newlyOutside.slice(0, 2).map((zone) => zone.name).join('、')}」が建物外または穴内になります`);
      return;
    }
    setFootprintCommitPending(true);
    setFootprintDraftFeedback('外形トポロジーを検証して履歴へ確定中…');
    try {
      const committed = await onCommitFootprint(candidate.model);
      if (!committed) {
        setFootprintDraftFeedback('外形の確定は取り消され、図面は変更されていません');
        return;
      }
      const label = footprintDraft.mode === 'outer' ? '外周リング' : '穴リング';
      stageFootprintDraftExit(`${label}を現在階だけに確定しました（Undoで復元できます）`);
    } catch {
      setFootprintDraftFeedback('外形の確定に失敗しました。下書きは保持されています');
    } finally {
      setFootprintCommitPending(false);
    }
  };

  const handleEditorKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const normalizedKey = event.key.toLowerCase();
    if (footprintDraft && event.key === 'Escape') {
      event.preventDefault();
      cancelFootprintDraft();
      return;
    }
    if (footprintDraft && event.key === 'Enter') {
      event.preventDefault();
      void finalizeFootprintDraft();
      return;
    }
    if (footprintDraft && event.key === 'Backspace') {
      event.preventDefault();
      setFootprintDraft((current) => current ? { ...current, points: current.points.slice(0, -1) } : null);
      setFootprintDraftFeedback(null);
      setFootprintNumericFeedback('直前の頂点を1点戻しました');
      setFootprintNumericErrorField(null);
      return;
    }
    const cycleDirection = normalizedKey === 'n' || (readOnly && (event.key === 'ArrowRight' || event.key === 'ArrowDown'))
      ? 1
      : normalizedKey === 'p' || (readOnly && (event.key === 'ArrowLeft' || event.key === 'ArrowUp'))
        ? -1
        : 0;
    if (cycleDirection && keyboardEntities.length > 0) {
      event.preventDefault();
      const currentIndex = selection
        ? keyboardEntities.findIndex((item) => item.type === selection.type && item.id === selection.id)
        : -1;
      const nextIndex = currentIndex < 0
        ? cycleDirection > 0 ? 0 : keyboardEntities.length - 1
        : (currentIndex + cycleDirection + keyboardEntities.length) % keyboardEntities.length;
      onSelect(keyboardEntities[nextIndex]);
      setRotationFixtureId(null);
    } else if (normalizedKey === 'o' && !readOnly && footprintGeometry.valid) {
      event.preventDefault();
      beginFootprintDraft('outer');
    } else if (normalizedKey === 'h' && !readOnly && footprintGeometry.valid) {
      event.preventDefault();
      beginFootprintDraft('hole');
    } else if (normalizedKey === 'b' && !readOnly && !sharedStructureReadOnly && legacyShellEditingAvailable) {
      event.preventDefault();
      toggleShellEditMode();
    } else if (normalizedKey === 'f' && !event.shiftKey && focusSelectedFixture()) {
      event.preventDefault();
      event.stopPropagation();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1.25);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / 1.25);
    } else if (event.key === '0') {
      event.preventDefault();
      fitView();
    }
  };

  const startDrag = (event: ReactPointerEvent, state: NonNullable<DragState>) => {
    if (readOnly && state.mode !== 'pan' && state.mode !== 'marquee') return;
    dragRef.current = state;
    setSnapGuides([]);
    try {
      svgRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // 合成イベント等でpointerIdが無効な場合は無視（move/upはSVG上で処理される）
    }
    if (state.mode !== 'pan' && state.mode !== 'marquee') onBeginGesture();
  };

  const handleBackgroundPointerDown = (event: ReactPointerEvent) => {
    if (event.button === 1 || (event.button === 0 && (spaceRef.current || event.altKey))) {
      event.preventDefault();
      startDrag(event, { mode: 'pan', startClientX: event.clientX, startClientY: event.clientY, startView: view });
      return;
    }
    if (footprintDraft && event.button === 0) {
      event.preventDefault();
      event.stopPropagation();
      const resolved = footprintPointAt(event.clientX, event.clientY, event.shiftKey);
      const point = resolved.point;
      setFootprintDraftCursor(resolved);
      const first = footprintDraft.points[0];
      if (first && footprintDraft.points.length >= 3
        && Math.hypot(first.x - point.x, first.y - point.y) * view.scale <= 14) {
        void finalizeFootprintDraft();
        return;
      }
      setFootprintDraft((current) => current ? { ...current, points: [...current.points, point] } : null);
      setFootprintDraftFeedback(null);
      setFootprintNumericFeedback(null);
      setFootprintNumericErrorField(null);
      return;
    }
    if (shellEditMode && event.button === 0) {
      event.preventDefault();
      return;
    }
    if (event.button === 0) {
      setRotationFixtureId(null);
      const m = toMeters(event.clientX, event.clientY);
      startDrag(event, { mode: 'marquee', startMX: m.x, startMY: m.y, currentMX: m.x, currentMY: m.y, additive: event.shiftKey });
      setMarquee({ x: m.x, y: m.y, width: 0, depth: 0, crossing: false });
    }
  };

  const handleEntityKeyDown = (event: ReactKeyboardEvent<SVGElement>, nextSelection: EntitySelection) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(nextSelection, event.shiftKey);
    setRotationFixtureId(null);
  };

  const handleZonePointerDown = (event: ReactPointerEvent, zone: Zone) => {
    if (event.button !== 0 || spaceRef.current || event.altKey) return;
    event.stopPropagation();
    const removingFromSelection = event.shiftKey && hasSelection('zone', zone.id);
    onSelect({ type: 'zone', id: zone.id }, event.shiftKey);
    setRotationFixtureId(null);
    if (readOnly || zone.locked || removingFromSelection) return;
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, { mode: 'move-zone', id: zone.id, startMX: m.x, startMY: m.y, origin: { x: zone.x, y: zone.y } });
  };

  const handleFixturePointerDown = (event: ReactPointerEvent, fixture: Fixture) => {
    if (event.button !== 0 || spaceRef.current || event.altKey) return;
    event.stopPropagation();
    const removingFromSelection = event.shiftKey && hasSelection('fixture', fixture.id);
    onSelect({ type: 'fixture', id: fixture.id }, event.shiftKey);
    if (removingFromSelection) setRotationFixtureId(null);
    if (readOnly || fixture.locked || removingFromSelection) return;
    if (rotationFixtureId === fixture.id) {
      startDrag(event, {
        mode: 'rotate-fixture',
        id: fixture.id,
        startClientX: event.clientX,
        startClientY: event.clientY,
        initialRotation: fixture.rotation,
        currentRotation: fixture.rotation,
      });
      return;
    }
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, {
      mode: 'move-fixture',
      id: fixture.id,
      startMX: m.x,
      startMY: m.y,
      origin: { x: fixture.x, y: fixture.y },
    });
  };

  const fixtureUnderWallHit = (clientX:number,clientY:number):Fixture|null => {
    if(!viewSettings.layers.fixtures||!viewSettings.layers.walls||!svgRef.current)return null;
    // elementsFromPoint respects real SVG transforms, rounded corners, pointer-events
    // and painted order without changing the plan or moving the visual wall layer.
    const elements=document.elementsFromPoint(clientX,clientY)
      .map(element=>element.closest('[data-editor-entity]'))
      .filter((element,index,all)=>element&&svgRef.current?.contains(element)&&all.indexOf(element)===index);
    const hits=elements.flatMap(element=>{
      const type=element?.getAttribute('data-editor-entity');
      if(!type)return [];
      if(type==='fixture'){
        const fixture=fixtures.find(item=>element?.id===editorEntityDomId('fixture',item.id));
        return [{type,id:fixture?.id??''}];
      }
      return [{type,id:element?.id??''}];
    });
    const bands=walls.flatMap(wall=>(wallDrafting.get(wall.id)?.solids??[]).map(solid=>({
      start:solid.centerline.start,end:solid.centerline.end,thickness:wall.thickness,
    })));
    return fixtureBehindExpandedWallHit(toMeters(clientX,clientY),bands,hits,fixtures);
  };

  const handleFixtureDoubleClick = (event: React.MouseEvent, fixture: Fixture) => {
    event.stopPropagation();
    onSelect({ type: 'fixture', id: fixture.id });
    if (readOnly) {
      setRotationFixtureId(null);
      return;
    }
    setRotationFixtureId((current) => (current === fixture.id ? null : fixture.id));
  };

  const handleObstaclePointerDown = (event: ReactPointerEvent, obstacle: Obstacle) => {
    if (event.button !== 0 || spaceRef.current || event.altKey) return;
    event.stopPropagation();
    const removingFromSelection = event.shiftKey && hasSelection('obstacle', obstacle.id);
    onSelect({ type: 'obstacle', id: obstacle.id }, event.shiftKey);
    setRotationFixtureId(null);
    if (readOnly || obstacle.locked || removingFromSelection) return;
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, {
      mode: 'move-obstacle',
      id: obstacle.id,
      startMX: m.x,
      startMY: m.y,
      origin: { x: obstacle.x, y: obstacle.y },
    });
  };

  const handleHandlePointerDown = (event: ReactPointerEvent, zone: Zone, handle: string) => {
    if (readOnly || event.button !== 0) return;
    event.stopPropagation();
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, {
      mode: 'resize-zone',
      id: zone.id,
      handle,
      startMX: m.x,
      startMY: m.y,
      origin: { x: zone.x, y: zone.y, width: zone.width, depth: zone.depth, polygon: zone.polygon },
    });
  };

  const handleZoneVertexPointerDown = (event: ReactPointerEvent, zone: Zone, vertexIndex: number) => {
    if (readOnly || zone.locked || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const originPoints = zoneGlobalPolygon2D(zone);
    if (event.altKey) {
      const remaining = removeZonePolygonVertex2D(originPoints, vertexIndex);
      const patch = remaining ? zonePatchFromGlobalPolygon2D(remaining) : null;
      if (!patch) return;
      startDrag(event, { mode: 'edit-zone-shape', id: zone.id });
      onUpdateZone(zone.id, patch);
      return;
    }
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, { mode: 'edit-zone-vertex', id: zone.id, vertexIndex, startMX: m.x, startMY: m.y, originPoints });
  };

  const handleZoneEdgePointerDown = (event: ReactPointerEvent, zone: Zone, edgeIndex: number) => {
    if (readOnly || zone.locked || event.button !== 0 || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    const inserted = insertZonePolygonVertex2D(zoneGlobalPolygon2D(zone), edgeIndex);
    if (!inserted) return;
    const patch = zonePatchFromGlobalPolygon2D(inserted.points);
    if (!patch) return;
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, {
      mode: 'edit-zone-vertex', id: zone.id, vertexIndex: inserted.vertexIndex,
      startMX: m.x, startMY: m.y, originPoints: inserted.points,
    });
    onUpdateZone(zone.id, patch);
  };

  const applyShellEditCandidate = (candidate: Point[], baseline: Point[]): boolean => {
    const validation = validateShellPolygonEdit2D(candidate, project, baseline);
    if (!validation.valid) {
      setShellEditFeedback(`外形変更を保留: ${shellEditInvalidReasonLabel(validation.reason)}`);
      return false;
    }
    const baselineOutside = new Set(findZonesOutsideShell2D(baseline, zones));
    const newlyOutside = findZonesOutsideShell2D(candidate, zones).filter((zoneId) => !baselineOutside.has(zoneId));
    if (newlyOutside.length > 0) {
      const names = newlyOutside.map((zoneId) => zones.find((zone) => zone.id === zoneId)?.name ?? zoneId);
      setShellEditFeedback(`外形変更を保留: 区画「${names.slice(0, 2).join('、')}」が建物外になります`);
      return false;
    }
    setShellEditFeedback(null);
    onUpdateProject({ shellPolygon: candidate });
    return true;
  };

  const handleShellVertexPointerDown = (event: ReactPointerEvent, vertexIndex: number) => {
    if (!shellEditMode || readOnly || sharedStructureReadOnly || !legacyShellEditingAvailable || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const originPoints = footprintGeometry.legacyRing.map((point) => ({ ...point }));
    if (event.altKey) {
      const remaining = removeShellPolygonVertex2D(originPoints, vertexIndex);
      if (!remaining || !validateShellPolygonEdit2D(remaining, project, originPoints).valid) {
        setShellEditFeedback('外形変更を保留: 3点未満または無効な外形になるため削除できません');
        return;
      }
      startDrag(event, { mode: 'edit-shell-shape', originPoints });
      applyShellEditCandidate(remaining, originPoints);
      return;
    }
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, { mode: 'edit-shell-vertex', vertexIndex, startMX: m.x, startMY: m.y, originPoints });
  };

  const handleShellEdgePointerDown = (event: ReactPointerEvent, edgeIndex: number) => {
    if (!shellEditMode || readOnly || sharedStructureReadOnly || !legacyShellEditingAvailable || event.button !== 0 || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    const originPoints = footprintGeometry.legacyRing.map((point) => ({ ...point }));
    const inserted = insertShellPolygonVertex2D(originPoints, edgeIndex);
    if (!inserted || !validateShellPolygonEdit2D(inserted.points, project, originPoints).valid) {
      setShellEditFeedback('外形変更を保留: この辺へ有効な頂点を追加できません');
      return;
    }
    const m = toMeters(event.clientX, event.clientY);
    startDrag(event, {
      mode: 'edit-shell-vertex', vertexIndex: inserted.vertexIndex,
      startMX: m.x, startMY: m.y, originPoints: inserted.points,
    });
    applyShellEditCandidate(inserted.points, originPoints);
  };

  const handlePointerMove = (event: ReactPointerEvent) => {
    const m = toMeters(event.clientX, event.clientY);
    const drag = dragRef.current;
    if (footprintDraft && !drag) {
      const next = footprintPointAt(event.clientX, event.clientY, event.shiftKey);
      setFootprintDraftCursor((current) => (
        current
        && current.constraint === next.constraint
        && current.point.x === next.point.x
        && current.point.y === next.point.y
          ? current
          : next
      ));
    }
    // Draft coordinates already live on the canvas; avoid direct status DOM
    // writes here because they can race React's point-count render.
    if (!drag && !footprintDraft) writeCursorStatus(m);
    if (!drag) return;
    if (readOnly && drag.mode !== 'pan' && drag.mode !== 'marquee') {
      dragRef.current = null;
      setSnapGuides([]);
      return;
    }
    if (drag.mode === 'pan') {
      ++fitRevisionRef.current;
      setView({
        ...drag.startView,
        x: drag.startView.x + (event.clientX - drag.startClientX),
        y: drag.startView.y + (event.clientY - drag.startClientY),
      });
      return;
    }
    if (drag.mode === 'marquee') {
      drag.currentMX = m.x;
      drag.currentMY = m.y;
      setMarquee({ ...normalizeRect(drag.startMX, drag.startMY, m.x, m.y), crossing: m.x < drag.startMX });
      return;
    }
    if (drag.mode === 'rotate-fixture') {
      setSnapGuides([]);
      const delta = (event.clientX - drag.startClientX) - (event.clientY - drag.startClientY) * 0.35;
      const rotation = normalizeAngle(drag.initialRotation + delta * 0.72);
      drag.currentRotation = rotation;
      onUpdateFixture(drag.id, { rotation });
      return;
    }
    if (drag.mode === 'edit-zone-shape' || drag.mode === 'edit-shell-shape') {
      setSnapGuides([]);
      return;
    }
    let dx = m.x - drag.startMX;
    let dy = m.y - drag.startMY;
    if (drag.mode === 'edit-shell-vertex') {
      const origin = drag.originPoints[drag.vertexIndex];
      if (!origin) return;
      const commandModifier = event.ctrlKey || event.metaKey;
      const constraint: ShellVertexConstraint2D = event.shiftKey && commandModifier
        ? 'angle-15'
        : commandModifier ? 'parallel' : event.shiftKey ? 'orthogonal' : 'free';
      const points = moveShellPolygonVertex2D(
        drag.originPoints,
        drag.vertexIndex,
        { x: origin.x + dx, y: origin.y + dy },
        {
          frontage: project.frontage,
          depth: project.depth,
          gridStep: snapEnabled ? snapStep : undefined,
          alignmentTolerance: snapEnabled ? magnetRangeForScale(view.scale) : 0,
          constraint,
        },
      );
      setSnapGuides([]);
      applyShellEditCandidate(points, drag.originPoints);
      return;
    }
    if (event.shiftKey && drag.mode !== 'resize-zone') {
      if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    if (drag.mode === 'edit-zone-vertex') {
      const origin = drag.originPoints[drag.vertexIndex];
      if (!origin) return;
      const target = { x: snap(origin.x + dx), y: snap(origin.y + dy) };
      const points = moveZonePolygonVertex2D(drag.originPoints, drag.vertexIndex, target, project);
      const patch = zonePatchFromGlobalPolygon2D(points);
      setSnapGuides([]);
      if (patch) onUpdateZone(drag.id, patch);
      return;
    }
    if (drag.mode === 'move-zone') {
      const zone = zones.find((item) => item.id === drag.id);
      if (!zone) return;
      const rawX = drag.origin.x + dx;
      const rawY = drag.origin.y + dy;
      if (snapEnabled) {
        const result = snapRectPositionWithGuides(zone, rawX, rawY, project, zones, fixtures, obstacles, snapStep, { type: 'zone', id: zone.id }, magnetRangeForScale(view.scale), architecturalSnapTargets);
        setSnapGuides(result.guides);
        onUpdateZone(drag.id, { x: result.x, y: result.y });
      } else {
        setSnapGuides([]);
        onUpdateZone(drag.id, { x: snap(rawX), y: snap(rawY) });
      }
      return;
    }
    if (drag.mode === 'move-fixture') {
      const fixture = fixtures.find((item) => item.id === drag.id);
      if (!fixture) return;
      const rawX = drag.origin.x + dx;
      const rawY = drag.origin.y + dy;
      if (snapEnabled) {
        const result = snapFixturePositionWithGuides(fixture, rawX, rawY, project, zones, fixtures, obstacles, snapStep, magnetRangeForScale(view.scale), architecturalSnapTargets);
        setSnapGuides(result.guides);
        onUpdateFixture(drag.id, { x: result.x, y: result.y });
      } else {
        setSnapGuides([]);
        onUpdateFixture(drag.id, { x: snap(rawX), y: snap(rawY) });
      }
      return;
    }
    if (drag.mode === 'move-obstacle') {
      const obstacle = obstacles.find((item) => item.id === drag.id);
      if (!obstacle) return;
      const rawX = drag.origin.x + dx;
      const rawY = drag.origin.y + dy;
      if (snapEnabled) {
        const result = snapRectPositionWithGuides(obstacle, rawX, rawY, project, zones, fixtures, obstacles, snapStep, { type: 'obstacle', id: obstacle.id }, magnetRangeForScale(view.scale), architecturalSnapTargets);
        setSnapGuides(result.guides);
        onUpdateObstacle(drag.id, { x: result.x, y: result.y });
      } else {
        setSnapGuides([]);
        onUpdateObstacle(drag.id, { x: snap(rawX), y: snap(rawY) });
      }
      return;
    }
    if (drag.mode === 'resize-zone') {
      const o = drag.origin;
      let { x, y } = o;
      let right = o.x + o.width;
      let bottom = o.y + o.depth;
      if (drag.handle.includes('w')) x = Math.min(o.x + dx, right - MIN_ZONE);
      if (drag.handle.includes('e')) right = Math.max(right + dx, x + MIN_ZONE);
      if (drag.handle.includes('n')) y = Math.min(o.y + dy, bottom - MIN_ZONE);
      if (drag.handle.includes('s')) bottom = Math.max(bottom + dy, y + MIN_ZONE);
      const rawRect = { x, y, width: Math.max(MIN_ZONE, right - x), depth: Math.max(MIN_ZONE, bottom - y) };
      const resizeResult = snapEnabled
        ? snapRectResizeWithGuides(rawRect, drag.handle, project, zones, fixtures, obstacles, snapStep, { type: 'zone', id: drag.id }, MIN_ZONE, magnetRangeForScale(view.scale), architecturalSnapTargets)
        : { rect: { ...rawRect, x: snap(rawRect.x), y: snap(rawRect.y), width: snap(rawRect.width), depth: snap(rawRect.depth) }, guides: [] };
      setSnapGuides(resizeResult.guides);
      const resized = resizeResult.rect;
      ({ x, y } = resized);
      const { width, depth } = resized;
      const polygon = drag.origin.polygon?.map((point) => ({
        x: Math.round(point.x * (width / drag.origin.width) * 1000) / 1000,
        y: Math.round(point.y * (depth / drag.origin.depth) * 1000) / 1000,
      }));
      onUpdateZone(drag.id, { x, y, width, depth, polygon });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setSnapGuides([]);
    try {
      if (svgRef.current?.hasPointerCapture(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId);
    } catch {
      // pointercancel 等ですでに解放済みの場合は何もしない
    }
    if (drag?.mode === 'marquee') {
      const movedPixels = Math.hypot(drag.currentMX - drag.startMX, drag.currentMY - drag.startMY) * view.scale;
      if (movedPixels < 3) {
        if (!drag.additive) onSelect(null);
        setMarquee(null);
        return;
      }
      const rect = normalizeRect(drag.startMX, drag.startMY, drag.currentMX, drag.currentMY);
      const crossing = drag.currentMX < drag.startMX;
      const matches = (bounds: Rect) => crossing ? rectsIntersectInclusive(rect, bounds) : rectContainsRect(rect, bounds);
      const matchesPolygon = (points: { x: number; y: number }[]) => crossing
        ? polygonIntersectsRect(points, rect)
        : points.every((point) => point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.depth);
      const selected: EntitySelection[] = [
        ...(viewSettings.layers.spaces ? zones.filter((item) => matchesPolygon(zonePolygon(item))).map((item) => ({ type: 'zone' as const, id: item.id })) : []),
        ...(viewSettings.layers.fixtures ? fixtures.filter((item) => matchesPolygon(fixturePolygon(item))).map((item) => ({ type: 'fixture' as const, id: item.id })) : []),
        ...(viewSettings.layers.obstacles ? obstacles.filter((item) => matches(item)).map((item) => ({ type: 'obstacle' as const, id: item.id })) : []),
        ...(viewSettings.layers.ceilings ? ceilings.filter((item) => matchesPolygon(ceilingFootprint(item))).map((item) => ({ type: 'ceiling' as const, id: item.id })) : []),
        ...(viewSettings.layers.walls ? walls.filter((item) => matchesPolygon(orientedSegmentRect(item.start, item.end, Math.max(0.04, item.thickness)))).map((item) => ({ type: 'wall' as const, id: item.id })) : []),
        ...(viewSettings.layers.openings ? openings.filter((item) => {
          const footprint = openingFootprint(item, walls);
          return footprint ? matchesPolygon(footprint) : false;
        }).map((item) => ({ type: 'opening' as const, id: item.id })) : []),
      ];
      onSelectMany(drag.additive ? mergeSelections(selections, selected) : selected);
      setMarquee(null);
      return;
    }
    if (drag?.mode === 'rotate-fixture') {
      onEndGesture({ fixtureId: drag.id, patch: { rotation: normalizeRotation30(drag.currentRotation) } });
    } else if (drag && drag.mode !== 'pan') {
      onEndGesture();
    }
  };

  const handlePointerCancel = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setMarquee(null);
    setSnapGuides([]);
    try {
      if (svgRef.current?.hasPointerCapture(event.pointerId)) svgRef.current.releasePointerCapture(event.pointerId);
    } catch {
      // OSによるポインター中断後はcaptureがすでに失われている場合がある
    }
    if (drag && drag.mode !== 'pan' && drag.mode !== 'marquee') onEndGesture();
  };

  const { scale } = view;
  const verticalPlanLod = useMemo(() => resolveVerticalPlanLod2D(scale), [scale]);
  const planAnnotationLod = useMemo(() => resolvePlanAnnotationLod2D(scale), [scale]);
  const footprintDraftEdgeLabelPositions = useMemo(
    () => footprintDraftAnnotationPositions2D(footprintDraftEdges, scale),
    [footprintDraftEdges, scale],
  );
  const shellGeometry = footprintGeometry.legacyRing;
  const shellPoints = shellGeometry.map((point) => `${point.x},${point.y}`).join(' ');
  const footprintPath = footprintGeometry.compoundPath;
  const planBounds = footprintGeometry.bounds;
  const { minor: minorGrid, major: majorGrid } = useMemo(
    () => showGrid ? buildAdaptiveGridForBounds(planBounds, scale) : { minor: [], major: [] },
    [planBounds, scale, showGrid],
  );
  const selectedZone = selection?.type === 'zone' ? zones.find((z) => z.id === selection.id) : undefined;
  const {layouts:zoneLabelLayouts,suppressedByCollision} = useMemo(() => {
    const result = new Map<string, ZonePlanLabelLayout>();
    const suppressed=new Set<string>();
    if (!viewSettings.layers.spaces || !viewSettings.layers.annotations) return {layouts:result,suppressedByCollision:suppressed};
    const blockers: Rect[] = [
      ...(viewSettings.layers.fixtures ? fixtures.map((fixture) => rectWithScreenClearance2D(
        fixtureBounds(fixture), VERTICAL_PLAN_MIN_CLEARANCE_PX, scale,
      )) : []),
      ...(viewSettings.layers.obstacles ? obstacles.map(({ x, y, width, depth }) => rectWithScreenClearance2D(
        { x, y, width, depth }, VERTICAL_PLAN_MIN_CLEARANCE_PX, scale,
      )) : []),
      ...verticalPlanGeometryLabelBlockers2D(activeVerticalConnections.map(({ geometry }) => geometry))
        .map((bounds) => rectWithScreenClearance2D(bounds, VERTICAL_PLAN_MIN_CLEARANCE_PX, scale)),
    ];
    const permanentBlockers=blockers.slice();
    const collisionZones:Zone[]=[];
    const labelBudgetPx = planBounds.width * planBounds.depth * scale * scale * planAnnotationLod.zoneLabelAreaRatio;
    let occupiedLabelAreaPx = 0;
    const orderedZones = planAnnotationLod.name === 'overview'
      ? [...zones].sort((first, second) => Number(second.id === selectedZone?.id) - Number(first.id === selectedZone?.id)
        || Number(second.kind === 'entrance') - Number(first.kind === 'entrance')
        || Number(second.required) - Number(first.required)
        || zoneArea(second) - zoneArea(first)
        || first.id.localeCompare(second.id))
      : zones;
    orderedZones.forEach((zone) => {
      const widthPx = zone.width * scale;
      const depthPx = zone.depth * scale;
      const forcedVisible = zone.id === selectedZone?.id || zone.kind === 'entrance';
      // The canonical 2.0 m x 1.6 m entrance is only 30 x 24 px at the
      // 15 px/m full-building phone fit.  Keep its compact 「入口」 marker
      // visible without relaxing the threshold for ordinary low-priority zones.
      const minimumWidthPx = planAnnotationLod.name === 'overview' && forcedVisible ? 28 : 56;
      const minimumDepthPx = planAnnotationLod.name === 'overview' && forcedVisible ? 22 : 34;
      if (widthPx < minimumWidthPx || depthPx < minimumDepthPx) return;
      const displayLabel = planAnnotationLod.name === 'overview' && zone.kind === 'entrance' ? '入口' : zone.name;
      const fontPx = clamp(Math.min(widthPx, depthPx) * 0.16, 11, planAnnotationLod.zoneMaxFontPx);
      const fontSize = fontPx / scale;
      const sublabel = `${formatArea(zoneArea(zone))} ${formatZoneDimensions(zone.width,zone.depth)}`;
      const showSublabel = planAnnotationLod.showZoneSublabels && depthPx >= 48;
      const estimatedTextPx = Math.max(displayLabel.length * fontPx * 0.68, showSublabel ? sublabel.length * fontPx * 0.48 : 0);
      const labelWidth = Math.min(zone.width * 0.92, (estimatedTextPx + 14) / scale);
      const labelDepth = (fontPx * (showSublabel ? 2.45 : 1.35) + 8) / scale;
      const screenAreaPx = labelWidth * labelDepth * scale * scale;
      if (planAnnotationLod.name === 'overview' && !forcedVisible && result.size > 0
        && occupiedLabelAreaPx + screenAreaPx > labelBudgetPx) return;
      const center = findZoneLabelCenter(zone, blockers, labelWidth, labelDepth);
      const bounds = {
        x: center.x - labelWidth / 2,
        y: center.y - labelDepth / 2,
        width: labelWidth,
        depth: labelDepth,
      };
      // Preserve unobstructed legacy markers, including shallow forced入口 cards
      // that intentionally protrude from a small zone. Only an actual blocker
      // collision starts recovery; new recovery placements must fit inside.
      if(zoneLabelOverlapsBlockers2D(bounds,blockers))collisionZones.push(zone);
      blockers.push(rectWithScreenClearance2D(bounds, VERTICAL_PLAN_MIN_CLEARANCE_PX, scale));
      occupiedLabelAreaPx += screenAreaPx;
      result.set(zone.id, { center, bounds, fontSize, sublabel, showSublabel, labelWidth, labelDepth, screenAreaPx, displayLabel });
    });
    // Keep all originally legal cards byte-for-byte at their legacy positions.
    // Only rejected cards are re-placed. Reserve legal cards before recovery so
    // earlier compacting cannot shift any later originally legal label.
    if(collisionZones.length){
      const rejected=new Set(collisionZones.map(zone=>zone.id));
      const recoveryBlockers=[...permanentBlockers,...[...result].flatMap(([id,layout])=>rejected.has(id)?[]:[rectWithScreenClearance2D(layout.bounds,VERTICAL_PLAN_MIN_CLEARANCE_PX,scale)])];
      for(const zone of collisionZones){
        const old=result.get(zone.id)!;
        const fontPx=old.fontSize*scale;
        const modes:Array<{displayLabel:string;showSublabel:boolean;mode:NonNullable<ZonePlanLabelLayout['collisionMode']>}>=[
          {displayLabel:old.displayLabel,showSublabel:old.showSublabel,mode:'full'},
          ...(old.showSublabel?[{displayLabel:old.displayLabel,showSublabel:false,mode:'name-only' as const}]:[]),
          ...(zoneKindLabel(zone.kind)!==old.displayLabel?[{displayLabel:zoneKindLabel(zone.kind),showSublabel:false,mode:'compact-kind' as const}]:[]),
        ];
        let accepted:ZonePlanLabelLayout|undefined;
        for(const {displayLabel,showSublabel,mode} of modes){
          const legacyNeededPx=Math.max(displayLabel.length*fontPx*.68,showSublabel?old.sublabel.length*fontPx*.48:0)+14;
          const fullWidthTextPx=[...displayLabel].reduce((sum,c)=>sum+(/[\u3000-\u9fff\uff01-\uff60]/u.test(c)?fontPx:fontPx*.68),0);
          const neededPx=Math.max(legacyNeededPx,fullWidthTextPx+4);
          const labelWidth=mode==='full'?old.labelWidth:neededPx/scale;
          const labelDepth=mode==='full'?old.labelDepth:(fontPx*(showSublabel?2.45:1.35)+8)/scale;
          const screenAreaPx=mode==='full'?old.screenAreaPx:labelWidth*labelDepth*scale*scale;
          // Never use a tiny capped knockout for a longer compact text and
          // never increase area beyond the legacy budgeted card.
          if(mode!=='full'&&(labelWidth>zone.width*.92||screenAreaPx>old.screenAreaPx+1e-6))continue;
          const placement=findClearZoneLabelPlacement2D(zone,recoveryBlockers,labelWidth,labelDepth,scale,old.center);
          if(!placement)continue;
          accepted={...old,center:placement.center,bounds:placement.bounds,displayLabel,showSublabel,labelWidth,labelDepth,screenAreaPx,collisionMode:mode,collisionSearch:placement.search};
          break;
        }
        if(accepted){
          result.set(zone.id,accepted);
          recoveryBlockers.push(rectWithScreenClearance2D(accepted.bounds,VERTICAL_PLAN_MIN_CLEARANCE_PX,scale));
        }else{
          result.delete(zone.id);suppressed.add(zone.id);
        }
      }
    }
    return {layouts:result,suppressedByCollision:suppressed};
  }, [activeVerticalConnections, fixtures, obstacles, planAnnotationLod, planBounds.depth, planBounds.width, scale, selectedZone?.id, viewSettings.layers.annotations, viewSettings.layers.fixtures, viewSettings.layers.obstacles, viewSettings.layers.spaces, zones]);
  const zoneLabelScreenAreaPx = useMemo(
    () => [...zoneLabelLayouts.values()].reduce((sum, layout) => sum + layout.screenAreaPx, 0),
    [zoneLabelLayouts],
  );
  const exteriorAnnotationLayout = useMemo(() => layoutExteriorPlanAnnotations2D(
    planBounds,
    {
      facade: facadePlan ? facadeAnnotationSeed2D(facadePlan, primaryFacadeCanopyProjection) : undefined,
      streetLines: legacyShellEditingAvailable
        ? ['▼ 道路・入口側', `間口 ${project.frontage.toFixed(1)}m × 奥行 ${project.depth.toFixed(1)}m`]
        : [`建物外形範囲 ${planBounds.width.toFixed(1)}m × ${planBounds.depth.toFixed(1)}m`, `${footprintGeometry.regionCount}棟`],
    },
    scale,
  ), [facadePlan, footprintGeometry.regionCount, legacyShellEditingAvailable, planBounds, primaryFacadeCanopyProjection, project.depth, project.frontage, scale]);
  const verticalTagPlacements = useMemo(() => {
    const seeds = activeVerticalConnections.map(({ connection, geometry }) => {
      const point = verticalPlanPointMeters(geometry.point);
      const geometryBounds = verticalPlanPolygonBounds(geometry.envelope);
      const destination = verticalPlanDestinationLabel(geometry);
      const passThrough = geometry.kind === 'elevator' && geometry.stopKind === 'pass-through';
      const sourceLabel = passThrough ? 'EV SHAFT · 通過階' : `${connection.kind === 'elevator' ? 'EV' : 'ST'} ${geometry.travelLabel}${destination ? ` · ${destination}` : ''}`;
      return {
        id: connection.id,
        anchor: point,
        geometryBounds,
        label: planAnnotationLod.compactVerticalTags
          ? compactVerticalPlanLabel2D(connection.kind, geometry, destination)
          : sourceLabel,
        detail: `W${geometry.envelope.widthMm}×D${geometry.envelope.depthMm}`,
      };
    });
    return layoutVerticalConnectionTags2D(
      seeds,
      planBounds,
      [
        ...exteriorAnnotationLayout.blockers,
        ...[...zoneLabelLayouts.values()].map((layout) => layout.bounds),
        ...(viewSettings.layers.fixtures ? fixtures.map(fixtureBounds) : []),
        ...(viewSettings.layers.obstacles
          ? obstacles.map(({ x, y, width, depth }) => ({ x, y, width, depth }))
          : []),
      ],
      scale,
      { compact: planAnnotationLod.compactVerticalTags, preferHorizontalRails: planAnnotationLod.compactVerticalTags },
    );
  }, [activeVerticalConnections, exteriorAnnotationLayout.blockers, fixtures, obstacles, planAnnotationLod.compactVerticalTags, planBounds, scale, viewSettings.layers.fixtures, viewSettings.layers.obstacles, zoneLabelLayouts]);
  const selectedDimensionBlockers = useMemo((): Rect[] => {
    if (interactionMode !== 'viewing' || !selectedZone) return [];
    return [
      {
        x: selectedZone.x - 5 / scale,
        y: selectedZone.y - 29 / scale,
        width: selectedZone.width + 10 / scale,
        depth: 24 / scale,
      },
      {
        x: selectedZone.x + selectedZone.width + 5 / scale,
        y: selectedZone.y - 5 / scale,
        width: 26 / scale,
        depth: selectedZone.depth + 10 / scale,
      },
    ];
  }, [interactionMode, scale, selectedZone]);
  const showConstructionTags = interactionMode === 'viewing'
    && viewSettings.layers.openings
    && viewSettings.layers.annotations
    && scale >= 16;
  const openingAnnotationPlacements = useMemo(() => {
    if (!showConstructionTags) return new Map();
    const seeds = openings.flatMap((opening) => {
      const geometry = openingDrafting.get(opening.id);
      if (!geometry) return [];
      const dimensionLabel = `W${geometry.tag.nominalWidthMm}×H${geometry.tag.heightMm}`;
      return [{
        id: opening.id,
        anchor: geometry.placement.center,
        tangent: geometry.placement.frame.tangent,
        normal: geometry.placement.frame.normal,
        preferredNormalSign: (geometry.semantics.normalSign * -1) as -1 | 1,
        widthPx: Math.max(32, opening.name.length * 10.5 * 0.72 + 12, dimensionLabel.length * 10 * 0.58 + 8),
      }];
    });
    exteriorOpeningPlans.filter((plan) => plan.source === 'derived').forEach((plan) => {
      const { geometry } = plan;
      const dimensionLabel = `W${geometry.tag.nominalWidthMm}×H${geometry.tag.heightMm}`;
      seeds.push({
        id: plan.opening.id,
        anchor: geometry.placement.center,
        tangent: geometry.placement.frame.tangent,
        normal: geometry.placement.frame.normal,
        preferredNormalSign: (geometry.semantics.normalSign * -1) as -1 | 1,
        widthPx: Math.max(32, plan.mark.length * 10.5 * 0.72 + 12, dimensionLabel.length * 10 * 0.58 + 8),
      });
    });
    const protectedLabels = [...zoneLabelLayouts.values()].map((layout) => layout.bounds);
    return layoutOpeningAnnotations(seeds, scale, [
      ...protectedLabels,
      ...selectedDimensionBlockers,
      ...exteriorAnnotationLayout.blockers,
    ]);
  }, [exteriorAnnotationLayout.blockers, exteriorOpeningPlans, openingDrafting, openings, scale, selectedDimensionBlockers, showConstructionTags, zoneLabelLayouts]);
  const selectedZonePolygon = selectedZone?.polygon && selectedZone.polygon.length >= 3
    ? zoneGlobalPolygon2D(selectedZone)
    : [];
  const resizeHandlesSafe = selectedZone ? canShowZoneResizeHandles(selectedZone, scale) : false;
  const polygonHandlesSafe = selectedZonePolygon.length >= 3 && canShowZonePolygonHandles(selectedZonePolygon, scale);
  const showResizeHandles = Boolean(selectedZone && !selectedZone.polygon && !readOnly && !selectedZone.locked && resizeHandlesSafe);
  const showPolygonHandles = Boolean(selectedZone && selectedZonePolygon.length >= 3 && !readOnly && !selectedZone.locked && polygonHandlesSafe);
  const showShellVertexHandles = shellEditMode && legacyShellEditingAvailable && !readOnly && !sharedStructureReadOnly
    && canShowShellPolygonHandles(shellGeometry, scale);
  const resizeStatusHint = selectedZone && !readOnly && !selectedZone.locked
    ? selectedZonePolygon.length >= 3
      ? polygonHandlesSafe ? '頂点ドラッグ / 辺の＋で追加 / Alt+頂点で削除' : '拡大して頂点を編集'
      : zoneResizeStatusHint(selectedZone, scale)
    : null;
  const shellStatusHint = shellEditMode
    ? showShellVertexHandles
      ? '外形: Shift直交 / Ctrl平行 / Shift+Ctrl 15° / Alt削除'
      : '拡大して外形頂点を編集'
    : null;
  const viewportWidth = containerRef.current?.clientWidth ?? planBounds.width * scale;
  const viewportHeight = containerRef.current?.clientHeight ?? planBounds.depth * scale;
  const visiblePlan = {
    minX: clamp(-view.x / scale, planBounds.x, planBounds.x + planBounds.width),
    maxX: clamp((viewportWidth - view.x) / scale, planBounds.x, planBounds.x + planBounds.width),
    minY: clamp(-view.y / scale, planBounds.y, planBounds.y + planBounds.depth),
    maxY: clamp((viewportHeight - view.y) / scale, planBounds.y, planBounds.y + planBounds.depth),
  };

  return (
    <div className={`editor2d mode-${!readOnly && rotationFixtureId ? 'rotate' : 'move'}${readOnly ? ' read-only' : ''}`} ref={containerRef}>
      <svg
        ref={svgRef}
        className="editor2d-svg"
        onWheel={handleWheel}
        onPointerDownCapture={event=>{if(floorPointPilot){event.preventDefault();event.stopPropagation();if(readOnly||footprintDraft||shellEditMode||footprintCommitPending||rotationFixtureId||dragRef.current||!event.isPrimary||event.button!==0){floorPointPilot.onCancel();return;}svgRef.current?.focus();if(event.pointerType==='touch'){floorPointTapRef.current={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};try{event.currentTarget.setPointerCapture(event.pointerId);}catch{floorPointTapRef.current=null;floorPointPilot.onCancel();}return;}floorPointPilot.onPoint(floorPointPointerSample(event,toMeters,snapEnabled?snapStep:null),true);return;}if(overlapOpen)closeOverlapPanel();}}
        onPointerMoveCapture={event=>{if(floorPointPilot){event.stopPropagation();const tap=floorPointTapRef.current;if(tap&&tap.id===event.pointerId&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>8)tap.moved=true;if(event.pointerType==='mouse'&&event.buttons===0&&!floorPointPilot.chosen&&!floorPointPilot.numericDirty)floorPointPilot.onPoint(floorPointPointerSample(event,toMeters,snapEnabled?snapStep:null),false);}}}
        onPointerUpCapture={event=>{if(floorPointPilot){event.preventDefault();event.stopPropagation();const tap=floorPointTapRef.current;floorPointTapRef.current=null;if(event.pointerType==='touch'&&tap&&tap.id===event.pointerId&&!tap.moved&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<=8)floorPointPilot.onPoint(floorPointPointerSample(event,toMeters,snapEnabled?snapStep:null),true);}}}
        onPointerCancelCapture={event=>{if(floorPointPilot){event.stopPropagation();floorPointTapRef.current=null;floorPointPilot.onCancel();}}}
        onKeyDownCapture={event=>{if(!floorPointPilot)return;const key=event.key;if((event.ctrlKey||event.metaKey)&&['z','y'].includes(key.toLowerCase()))return;
          if(key==='Tab')return;
          event.preventDefault();event.stopPropagation();
          if(key==='Escape'){floorPointPilot.onCancel();return;}
          if(key==='Enter'){if(floorPointDraftMayCommit(floorPointPilot))floorPointPilot.onConfirm();return;}
          if(floorPointRotateShortcut(event)){floorPointPilot.onRotate();return;}
          if(floorPointPilot.numericDirty)return; // Unapplied numeric text must not be silently replaced by keyboard nudge.
          const p=floorPointPilot.point;if(!p)return;
          const n=event.shiftKey?10:1;const dx=key==='ArrowLeft'?-n:key==='ArrowRight'?n:0,dy=key==='ArrowUp'?-n:key==='ArrowDown'?n:0;
          if(dx||dy)floorPointPilot.onPoint(floorPointTicksFromNumeric(p.xDeciMm+dx,p.yDeciMm+dy),true);
        }}
        onPointerDown={handleBackgroundPointerDown}
        onPointerMove={handlePointerMove}
        onDoubleClick={(event)=>{
          // Pointer capture can retarget a native double click to the SVG after the two
          // pointer-up events; recover only the actual fixture under that exact point.
          // Rect handlers already stop propagation, so this is a fallback, not a second toggle.
          if(readOnly||floorPointPilot)return;
          const element=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-editor-entity="fixture"]');
          const fixture=fixtures.find(item=>element?.id===editorEntityDomId('fixture',item.id))??fixtureUnderWallHit(event.clientX,event.clientY);
          if(fixture&&!fixture.locked)handleFixtureDoubleClick(event,fixture);
        }}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={() => {
          setFootprintDraftCursor(null);
          writeCursorStatus(null);
        }}
        onKeyDown={handleEditorKeyDown}
        data-read-only={readOnly || undefined}
        data-footprint-source={footprintGeometry.source}
        data-footprint-set-id={footprintGeometry.setId}
        data-footprint-region-count={footprintGeometry.regionCount}
        data-footprint-hole-count={footprintGeometry.holeCount}
        data-footprint-failure-mode={!footprintGeometry.valid ? 'fail-closed' : undefined}
        data-footprint-issue-codes={!footprintGeometry.valid ? footprintGeometry.issueCodes.join(',') : undefined}
        aria-invalid={!footprintGeometry.valid || undefined}
        data-footprint-complex={!legacyShellEditingAvailable || undefined}
        data-footprint-authoring-mode={footprintDraft?.mode}
        data-footprint-authoring-points={footprintDraft?.points.length}
        aria-busy={footprintCommitPending || undefined}
        role="application"
        aria-label={interactionMode === 'viewing' ? '2D施工図ビューア、閲覧モード' : readOnly ? '2D平面ビューア、階はロック中' : '2D平面エディタ'}
        aria-describedby={`${statusId}${!legacyShellEditingAvailable ? ` ${shellEditDisabledReasonId}` : ''}`}
        aria-activedescendant={activeDescendant}
        aria-keyshortcuts={`B O H Enter Escape Backspace + - 0 N P${focusSource?' F':''}`}
        tabIndex={0}
      >
        <defs>
          <clipPath id="editor-shell-clip" clipPathUnits="userSpaceOnUse">
            <path d={footprintPath} fillRule="evenodd" clipRule="evenodd" />
          </clipPath>
          <pattern id="obstacle-hatch" width="0.28" height="0.28" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="0.28" height="0.28" fill="#6b7076" fillOpacity="0.55" />
            <line x1="0" y1="0" x2="0" y2="0.28" stroke="#2c3033" strokeWidth="0.08" />
          </pattern>
        </defs>
        <g ref={viewportGroupRef} transform={viewportTransform2D({x:view.x,y:view.y,scale})}>
          {/* 区画の床 */}
          {footprintGeometry.valid && <path
            d={footprintPath}
            className="shell-floor"
            data-role="footprint-floor"
            data-fit-extent="true"
            fillRule="evenodd"
            clipRule="evenodd"
          />}
          {!footprintGeometry.valid && <g
            data-role="footprint-fail-closed-diagnostic"
            data-footprint-issue-codes={footprintGeometry.issueCodes.join(',')}
            role="alert"
            aria-label={`建物外形を描画できません。${footprintGeometry.issueCodes.join('、')}`}
            pointerEvents="none"
          >
            <rect
              x={planBounds.x + planBounds.width * 0.12}
              y={planBounds.y + planBounds.depth * 0.38}
              width={planBounds.width * 0.76}
              height={planBounds.depth * 0.24}
              rx={8 / scale}
              fill="#fff4f1"
              stroke="#b42318"
              strokeWidth={1.5 / scale}
            />
            <text
              x={planBounds.x + planBounds.width / 2}
              y={planBounds.y + planBounds.depth * 0.48}
              textAnchor="middle"
              fill="#8a1c13"
              fontSize={13 / scale}
              fontWeight={800}
            >外形データが不正なため描画を停止しました</text>
            <text
              x={planBounds.x + planBounds.width / 2}
              y={planBounds.y + planBounds.depth * 0.54}
              textAnchor="middle"
              fill="#8a1c13"
              fontSize={10 / scale}
            >{footprintGeometry.issueCodes.join(' / ')}</text>
          </g>}
          <g
            data-role="footprint-clipped-content"
            clipPath={!legacyShellEditingAvailable ? 'url(#editor-shell-clip)' : undefined}
            pointerEvents={footprintDraft ? 'none' : undefined}
          >
          {viewSettings.layers.underlays && underlays.filter((item) => item.visible).map((underlay) => {
            const url = assetUrls[underlay.assetModelId];
            if (!url) return null;
            return <image key={underlay.id} href={url} x={underlay.x} y={underlay.y} width={project.frontage * underlay.scale} height={project.depth * underlay.scale} opacity={underlay.opacity} transform={`rotate(${underlay.rotation} ${underlay.x} ${underlay.y})`} preserveAspectRatio="xMinYMin meet" />;
          })}
          {viewSettings.layers.ceilings && ceilings.map((ceiling) => {
            const points = ceilingFootprint(ceiling).map((point) => `${point.x},${point.y}`).join(' ');
            return <g key={ceiling.id} className="editor-entity-node">
              <polygon
                points={points}
                fill="#ece9df"
                fillOpacity={0.2}
                stroke={hasSelection('ceiling', ceiling.id) ? '#e8b64c' : '#878c86'}
                strokeDasharray={`${5 / scale} ${3 / scale}`}
                strokeWidth={hasSelection('ceiling', ceiling.id) ? 2.2 : 0.8}
                vectorEffect="non-scaling-stroke"
                data-editor-entity="ceiling"
                id={editorEntityDomId('ceiling', ceiling.id)}
                role="button"
                tabIndex={-1}
                aria-label={`天井 ${ceiling.name}${ceiling.locked || readOnly ? '、閲覧専用' : ''}`}
                aria-pressed={hasSelection('ceiling', ceiling.id)}
                onKeyDown={(event) => handleEntityKeyDown(event, { type: 'ceiling', id: ceiling.id })}
                onPointerDown={(event) => { event.stopPropagation(); onSelect({ type: 'ceiling', id: ceiling.id }, event.shiftKey); }}
              />
              <PolygonFocusRing points={points} />
            </g>;
          })}
          {minorGrid.length > 0 && <path d={minorGrid.join(' ')} className="grid-line grid-line-half" style={{ strokeWidth: 0.55 / scale }} clipPath="url(#editor-shell-clip)" />}
          {majorGrid.length > 0 && <path d={majorGrid.join(' ')} className="grid-line" style={{ strokeWidth: 0.85 / scale }} clipPath="url(#editor-shell-clip)" />}

          {/* ゾーン */}
          {viewSettings.layers.spaces && zones.map((zone) => {
            const isSelected = hasSelection('zone', zone.id);
            const points = zonePolygon(zone).map((point) => `${point.x},${point.y}`).join(' ');
            const area = zoneArea(zone);
            return (
              <g key={zone.id} className="editor-entity-node">
                <polygon
                  points={points}
                  fill={zone.color}
                  fillOpacity={isSelected ? 0.72 : 0.5}
                  stroke={isSelected ? '#e8b64c' : '#3c4a44'}
                  strokeWidth={isSelected ? 2.4 : 1.2}
                  vectorEffect="non-scaling-stroke"
                  data-editor-entity="zone"
                  id={editorEntityDomId('zone', zone.id)}
                  className={zone.locked ? 'zone-rect locked' : 'zone-rect'}
                  style={readOnly ? { cursor: 'pointer' } : undefined}
                  role="button"
                  tabIndex={-1}
                  aria-label={`ゾーン ${zone.name}、${formatArea(area)}、${formatZoneDimensions(zone.width,zone.depth)}${zone.locked || readOnly ? '、閲覧専用' : ''}`}
                  aria-pressed={isSelected}
                  onKeyDown={(event) => handleEntityKeyDown(event, { type: 'zone', id: zone.id })}
                  onPointerDown={(event) => handleZonePointerDown(event, zone)}
                />
                <PolygonFocusRing points={points} />
              </g>
            );
          })}

          {planningReservationDisplay && <PlanningReservationOverlay display={planningReservationDisplay} project={project} activeLevelId={activeLevelId} scale={scale}/>}
          {/* 什器 */}
          {viewSettings.layers.fixtures && fixturePaintOrder.map((fixture) => {
            const isSelected = hasSelection('fixture', fixture.id);
            const cx = fixture.x + fixture.width / 2;
            const cy = fixture.y + fixture.depth / 2;
            return (
              <g key={fixture.id} className="editor-entity-node" transform={`rotate(${fixture.rotation} ${cx} ${cy})`}>
                <rect
                  x={fixture.x}
                  y={fixture.y}
                  width={fixture.width}
                  height={fixture.depth}
                  rx={0.05}
                  fill={fixture.color}
                  fillOpacity={0.92}
                  stroke={isSelected ? '#e8b64c' : '#2d2a24'}
                  strokeWidth={isSelected ? 2.2 : 0.9}
                  vectorEffect="non-scaling-stroke"
                  data-editor-entity="fixture"
                  id={editorEntityDomId('fixture', fixture.id)}
                  className={fixture.locked ? 'fixture-rect locked' : 'fixture-rect'}
                  style={readOnly ? { cursor: 'pointer' } : fixture.locked ? { cursor: 'not-allowed' } : undefined}
                  role="button"
                  tabIndex={-1}
                  aria-label={`什器 ${fixture.name}、幅${formatFixtureDimensionMm(fixture.width)}mm、奥行${formatFixtureDimensionMm(fixture.depth)}mm、回転${formatFixtureHeading(fixture.rotation)}度${isMgtxNominalReference(fixture)?'、公称参考外形・実前面突出未確認':''}${fixture.locked || readOnly ? '、閲覧専用' : ''}`}
                  aria-pressed={isSelected}
                  onKeyDown={(event) => handleEntityKeyDown(event, { type: 'fixture', id: fixture.id })}
                  onPointerDown={(event) => handleFixturePointerDown(event, fixture)}
                  onDoubleClick={readOnly ? undefined : (event) => handleFixtureDoubleClick(event, fixture)}
                />
                <RectFocusRing x={fixture.x} y={fixture.y} width={fixture.width} height={fixture.depth} rx={0.05} />
                {fixture.supportFixtureId && (
                  <rect
                    x={fixture.x + Math.min(0.05, fixture.width * 0.12)}
                    y={fixture.y + Math.min(0.05, fixture.depth * 0.12)}
                    width={Math.max(0.01, fixture.width - Math.min(0.1, fixture.width * 0.24))}
                    height={Math.max(0.01, fixture.depth - Math.min(0.1, fixture.depth * 0.24))}
                    rx={0.035}
                    fill="none"
                    stroke="#dffdf5"
                    strokeDasharray={`${4 / scale} ${2 / scale}`}
                    strokeWidth={1.1 / scale}
                    pointerEvents="none"
                  />
                )}
                {/* 向きを示すノッチ（上辺=正面） */}
                <line
                  x1={cx - fixture.width * 0.18}
                  y1={fixture.y + 0.06}
                  x2={cx + fixture.width * 0.18}
                  y2={fixture.y + 0.06}
                  stroke="#ffffff"
                  strokeOpacity={0.75}
                  strokeWidth={1.4 / scale}
                  pointerEvents="none"
                />
                <FixturePlanSymbol fixture={fixture} fixtures={fixtures} refrigeration={strictRefrigerationDrawingReference(fixture,fixtureTypes,levelIds,assets)} bwWidth={bwWidthDrawingReference(fixture,fixtureTypes,levelIds,assets)} checkoutProofer={checkoutProoferDrawingReference(fixture,fixtureTypes,levelIds,assets)} bs096={bs096DrawingReference(fixture,fixtureTypes,levelIds,assets)} sar350={sar350tvcDrawingReference(fixture,fixtureTypes,levelIds,assets)} kzBoard={kzBoardDrawingReference(fixture,fixtureTypes,levelIds,assets)} treNb={treWtNbDrawingReference(fixture,fixtureTypes,levelIds,assets)} hr120bt={hr120btDrawingReference(fixture,fixtureTypes,levelIds,assets)} mrycl06={mrycl06DrawingReference(fixture,fixtureTypes,levelIds,assets)} mbk4={mbk4DrawingReference(fixture,fixtureTypes,levelIds,assets)} mihl10={mihl10DrawingReference(fixture,fixtureTypes,levelIds,assets)} mrs060={mrs060DrawingReference(fixture,fixtureTypes,levelIds,assets)} mpr3={mpr3DrawingReference(fixture,fixtureTypes,levelIds,assets)} vtb20={vtb20DrawingReference(fixture,fixtureTypes,levelIds,assets)} nkb120={nkb120DrawingReference(fixture,fixtureTypes,levelIds,assets)} cutaway={checkoutCutawayDrawingReference(fixture,fixtureTypes,levelIds,assets)} scale={scale} bkwHostValid={levels.some(level=>level.id===fixture.levelId&&hasValidBkw62kWallReference(fixture,walls,level.height,ceilings,openings))} />
              </g>
            );
          })}

          {/* 障害物（柱・シャフト・既存設備・使用不可） */}
          {viewSettings.layers.obstacles && obstacles.map((obstacle) => {
            const isSelected = hasSelection('obstacle', obstacle.id);
            const meta = OBSTACLE_KINDS[obstacle.kind];
            const useHatch = obstacle.kind === 'blocked';
            const isOpening = obstacle.kind === 'door' || obstacle.kind === 'window';
            return (
              <g key={obstacle.id} className="editor-entity-node">
                <rect
                  x={obstacle.x}
                  y={obstacle.y}
                  width={obstacle.width}
                  height={obstacle.depth}
                  fill={useHatch ? 'url(#obstacle-hatch)' : meta.color}
                  fillOpacity={isOpening ? 0.22 : useHatch ? 1 : 0.9}
                  stroke={isSelected ? '#e8b64c' : '#23272a'}
                  strokeWidth={isSelected ? 2.2 : 1}
                  vectorEffect="non-scaling-stroke"
                  data-editor-entity="obstacle"
                  id={editorEntityDomId('obstacle', obstacle.id)}
                  className="obstacle-rect"
                  style={readOnly ? { cursor: 'pointer' } : undefined}
                  role="button"
                  tabIndex={-1}
                  aria-label={`${meta.label} ${obstacle.name}${obstacle.locked || readOnly ? '、閲覧専用' : ''}`}
                  aria-pressed={isSelected}
                  onKeyDown={(event) => handleEntityKeyDown(event, { type: 'obstacle', id: obstacle.id })}
                  onPointerDown={(event) => handleObstaclePointerDown(event, obstacle)}
                />
                <RectFocusRing x={obstacle.x} y={obstacle.y} width={obstacle.width} height={obstacle.depth} />
                {obstacle.kind === 'door' && (
                  <g pointerEvents="none" fill="none" stroke="#e9fff9" strokeWidth={1.2 / scale}>
                    <path d={`M ${obstacle.x} ${obstacle.y + obstacle.depth} A ${obstacle.width} ${obstacle.width} 0 0 1 ${obstacle.x + obstacle.width} ${obstacle.y}`} />
                    <line x1={obstacle.x} y1={obstacle.y + obstacle.depth} x2={obstacle.x + obstacle.width} y2={obstacle.y + obstacle.depth} />
                  </g>
                )}
                {obstacle.kind === 'window' && (
                  <g pointerEvents="none" stroke="#eaf7ff" strokeWidth={1 / scale}>
                    <line x1={obstacle.x + 0.08} y1={obstacle.y + obstacle.depth * 0.35} x2={obstacle.x + obstacle.width - 0.08} y2={obstacle.y + obstacle.depth * 0.35} />
                    <line x1={obstacle.x + 0.08} y1={obstacle.y + obstacle.depth * 0.65} x2={obstacle.x + obstacle.width - 0.08} y2={obstacle.y + obstacle.depth * 0.65} />
                  </g>
                )}
                {obstacle.kind === 'column' && (
                  <g pointerEvents="none" stroke="#dfe4e6" strokeOpacity={0.5} strokeWidth={0.9 / scale}>
                    <line x1={obstacle.x} y1={obstacle.y} x2={obstacle.x + obstacle.width} y2={obstacle.y + obstacle.depth} />
                    <line x1={obstacle.x + obstacle.width} y1={obstacle.y} x2={obstacle.x} y2={obstacle.y + obstacle.depth} />
                  </g>
                )}
              </g>
            );
          })}

          {/* 明示的な壁・開口。開口は壁中心線上にホストされる。 */}
          {viewSettings.layers.walls && walls.map((wall) => {
            const selected = hasSelection('wall', wall.id);
            const drafting = wallDrafting.get(wall.id);
            const wallStroke = selected ? '#e8b64c' : wall.phase === 'demolish' ? '#cb554c' : '#27332f';
            const solids = drafting?.solids ?? [];
            const solidPath = solids.map((solid) => `M ${solid.centerline.start.x} ${solid.centerline.start.y} L ${solid.centerline.end.x} ${solid.centerline.end.y}`).join(' ');
            return <g key={wall.id} className="editor-entity-node">
              {solids.map((solid) => <g key={`${wall.id}-solid-${solid.index}`} pointerEvents="none">
                <line
                  data-wall-solid={`${wall.id}:${solid.index}`}
                  x1={solid.centerline.start.x}
                  y1={solid.centerline.start.y}
                  x2={solid.centerline.end.x}
                  y2={solid.centerline.end.y}
                  stroke={wallStroke}
                  strokeDasharray={wall.phase === 'demolish' ? `${5 / scale} ${3 / scale}` : undefined}
                  strokeWidth={Math.max(wall.thickness, (selected ? 5 : 3) / scale)}
                  strokeLinecap="butt"
                />
                {interactionMode === 'viewing' && wall.phase !== 'demolish' && <>
                  {[solid.negativeFace, solid.positiveFace].map((face) => <line
                    key={face.role}
                    data-wall-face={face.role}
                    x1={face.start.x}
                    y1={face.start.y}
                    x2={face.end.x}
                    y2={face.end.y}
                    stroke={selected ? '#8a5c18' : '#111b18'}
                    strokeWidth={0.75}
                    vectorEffect="non-scaling-stroke"
                  />)}
                </>}
              </g>)}
              {solidPath && <path
                d={solidPath}
                stroke="transparent"
                fill="none"
                strokeWidth={Math.max(wall.thickness, 24 / scale)}
                strokeLinecap="butt"
                data-editor-entity="wall"
                id={editorEntityDomId('wall', wall.id)}
                data-wall-hit-segments={solids.length}
                role="button"
                tabIndex={-1}
                aria-label={`壁 ${wall.name}、長さ${formatMeters(Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y))}${wall.locked || readOnly ? '、閲覧専用' : ''}`}
                aria-pressed={selected}
                onKeyDown={(event) => handleEntityKeyDown(event, { type: 'wall', id: wall.id })}
                onPointerDown={(event) => {
                  if(event.button!==0||spaceRef.current||event.altKey)return;
                  const fixture=fixtureUnderWallHit(event.clientX,event.clientY);
                  if(fixture){
                    // The native pointer target is still the wall path. Once its default
                    // focus has settled, match a direct fixture click without stealing
                    // any intervening user focus or preventing native click/double-click.
                    const wallTarget=event.currentTarget;
                    handleFixturePointerDown(event,fixture);
                    requestAnimationFrame(()=>{
                      if(document.activeElement!==wallTarget)return;
                      const target=document.getElementById(editorEntityDomId('fixture',fixture.id));
                      if(target instanceof SVGElement&&svgRef.current?.contains(target))target.focus({preventScroll:true});
                    });
                    return;
                  }
                  event.stopPropagation();onSelect({ type: 'wall', id: wall.id }, event.shiftKey);
                }}
              />}
              {solidPath && <PathFocusRing d={solidPath} />}
            </g>;
          })}
          {viewSettings.layers.openings && openings.map((opening) => {
            const wall = wallById.get(opening.hostWallId);
            if (!wall) return null;
            const geometry = openingDrafting.get(opening.id);
            if (!geometry) return null;
            const selected = hasSelection('opening', opening.id);
            const stroke = selected ? '#e8b64c' : opening.kind === 'window' ? '#267f9f' : opening.kind === 'passage' ? '#2f544c' : '#285f55';
            const detailSegments = [
              ...geometry.jambCenterlines,
              ...geometry.slidingTracks,
              ...geometry.slidingMotionArrows,
              ...geometry.glazingLines,
            ];
            const tagPlacement = openingAnnotationPlacements.get(opening.id);
            return <g
              key={opening.id}
              className="editor-entity-node"
              data-editor-entity="opening"
              id={editorEntityDomId('opening', opening.id)}
              role="button"
              tabIndex={-1}
              aria-label={`${opening.kind === 'door' ? 'ドア' : opening.kind === 'window' ? '窓' : '開口'} ${opening.name}、幅${formatMeters(opening.width)}${opening.locked || readOnly ? '、閲覧専用' : ''}`}
              aria-pressed={selected}
              onKeyDown={(event) => handleEntityKeyDown(event, { type: 'opening', id: opening.id })}
              onPointerDown={(event) => { event.stopPropagation(); onSelect({ type: 'opening', id: opening.id }, event.shiftKey); }}
            >
              {interactionMode === 'viewing' && geometry.swingEnvelopes.map((envelope, index) => <polygon
                key={`swing-envelope-${index}`}
                data-opening-role="door-swing-clearance"
                points={envelope.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="#4fb6a2"
                fillOpacity={0.055}
                stroke={stroke}
                strokeOpacity={0.22}
                strokeDasharray={`${3 / scale} ${3 / scale}`}
                strokeWidth={0.7}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />)}
              {geometry.jambBodies.map((body) => <polygon
                key={body.role}
                data-opening-role={body.role}
                points={body.outline.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="#27332f"
                stroke={stroke}
                strokeWidth={selected ? 1.8 : 0.85}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />)}
              {[...geometry.leafBodies, ...geometry.slidingPanels].map((body) => <polygon
                key={body.role}
                data-opening-role={body.role}
                points={body.outline.map((point) => `${point.x},${point.y}`).join(' ')}
                fill={selected ? '#e8b64c' : '#f4f1e8'}
                stroke={stroke}
                strokeWidth={selected ? 1.9 : 1.1}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />)}
              {detailSegments.map((segment) => <line
                key={segment.role}
                data-opening-role={segment.role}
                x1={segment.start.x}
                y1={segment.start.y}
                x2={segment.end.x}
                y2={segment.end.y}
                stroke={stroke}
                strokeWidth={segment.role.startsWith('window-glazing') ? 1.15 : segment.role.startsWith('opening-jamb') ? 1.3 : 0.95}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />)}
              {geometry.swingArcs.map((arc) => <polyline
                key={arc.role}
                data-opening-role={arc.role}
                points={arc.points.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke={stroke}
                strokeWidth={selected ? 1.8 : 1}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />)}
              <line
                x1={geometry.placement.start.x}
                y1={geometry.placement.start.y}
                x2={geometry.placement.end.x}
                y2={geometry.placement.end.y}
                stroke="transparent"
                strokeWidth={Math.max(wall.thickness, 24 / scale)}
                pointerEvents="stroke"
              />
              {showConstructionTags && tagPlacement && <g
                className="opening-plan-tag"
                data-fit-extent="true"
                pointerEvents="none"
                aria-hidden="true"
                data-opening-tag={opening.name}
                data-tag-x={tagPlacement.bounds.x}
                data-tag-y={tagPlacement.bounds.y}
                data-tag-width={tagPlacement.bounds.width}
                data-tag-depth={tagPlacement.bounds.depth}
              >
                {tagPlacement.displaced && <line
                  data-opening-role="opening-tag-leader"
                  x1={tagPlacement.leaderStart.x}
                  y1={tagPlacement.leaderStart.y}
                  x2={tagPlacement.leaderEnd.x}
                  y2={tagPlacement.leaderEnd.y}
                  stroke={stroke}
                  strokeOpacity={0.62}
                  strokeDasharray={`${2 / scale} ${2 / scale}`}
                  strokeWidth={0.85}
                  vectorEffect="non-scaling-stroke"
                />}
                <circle cx={tagPlacement.center.x} cy={tagPlacement.center.y} r={13 / scale} fill="#f8f7f1" fillOpacity={0.96} stroke={stroke} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
                <text x={tagPlacement.center.x} y={tagPlacement.center.y + 3.5 / scale} textAnchor="middle" fontSize={10.5 / scale} fontWeight={800} fill="#1f312c">{opening.name}</text>
                <text x={tagPlacement.center.x} y={tagPlacement.center.y + 25 / scale} textAnchor="middle" fontSize={10 / scale} fontWeight={700} fill="#314d46" style={{ paintOrder: 'stroke fill', stroke: '#f8f7f1', strokeWidth: 3 / scale }}>
                  W{geometry.tag.nominalWidthMm}×H{geometry.tag.heightMm}
                </text>
              </g>}
              <LineFocusRing x1={geometry.placement.start.x} y1={geometry.placement.start.y} x2={geometry.placement.end.x} y2={geometry.placement.end.y} className="editor-focus-ring-nested" />
            </g>;
          })}
          {viewSettings.layers.openings && exteriorOpeningPlans.filter((plan) => plan.source === 'derived').map((plan) => {
            const { geometry } = plan;
            const stroke = '#176f65';
            const tagPlacement = openingAnnotationPlacements.get(plan.opening.id);
            const detailSegments = [
              ...geometry.slidingTracks,
              ...geometry.slidingMotionArrows,
            ];
            return <g
              key={plan.opening.id}
              data-role={plan.role === 'entrance' ? 'derived-storefront-opening' : 'derived-service-opening'}
              data-exterior-opening-mark={plan.mark}
              data-exterior-zone-id={plan.zoneId}
              data-opening-id={plan.opening.id}
              pointerEvents="none"
              aria-hidden="true"
            >
              {geometry.jambBodies.map((body) => <polygon
                key={body.role}
                data-role={plan.role === 'entrance' ? 'storefront-opening-frame' : 'service-opening-frame'}
                data-storefront-geometry-role={body.role}
                points={body.outline.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="#163f3b"
                stroke={stroke}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />)}
              {geometry.slidingPanels.map((body) => <polygon
                key={body.role}
                data-role={plan.role === 'entrance' ? 'storefront-sliding-panel' : 'service-sliding-panel'}
                data-storefront-geometry-role={body.role}
                points={body.outline.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="#d9eeeb"
                fillOpacity={0.82}
                stroke={stroke}
                strokeWidth={1.15}
                vectorEffect="non-scaling-stroke"
              />)}
              {detailSegments.map((segment) => <line
                key={segment.role}
                data-role={`${plan.role === 'entrance' ? 'storefront' : 'service'}-${segment.role.startsWith('sliding-track') ? 'sliding-track' : 'sliding-motion'}`}
                data-storefront-geometry-role={segment.role}
                x1={segment.start.x}
                y1={segment.start.y}
                x2={segment.end.x}
                y2={segment.end.y}
                stroke={stroke}
                strokeWidth={segment.role.startsWith('sliding-track') ? 1.05 : 0.9}
                vectorEffect="non-scaling-stroke"
              />)}
              {showConstructionTags && tagPlacement && <g
                className="opening-plan-tag"
                data-fit-extent="true"
                data-opening-tag={plan.mark}
                data-tag-x={tagPlacement.bounds.x}
                data-tag-y={tagPlacement.bounds.y}
                data-tag-width={tagPlacement.bounds.width}
                data-tag-depth={tagPlacement.bounds.depth}
              >
                {tagPlacement.displaced && <line
                  data-opening-role="opening-tag-leader"
                  x1={tagPlacement.leaderStart.x}
                  y1={tagPlacement.leaderStart.y}
                  x2={tagPlacement.leaderEnd.x}
                  y2={tagPlacement.leaderEnd.y}
                  stroke={stroke}
                  strokeOpacity={0.62}
                  strokeDasharray={`${2 / scale} ${2 / scale}`}
                  strokeWidth={0.85}
                  vectorEffect="non-scaling-stroke"
                />}
                <circle cx={tagPlacement.center.x} cy={tagPlacement.center.y} r={13 / scale} fill="#f8f7f1" fillOpacity={0.96} stroke={stroke} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
                <text x={tagPlacement.center.x} y={tagPlacement.center.y + 3.5 / scale} textAnchor="middle" fontSize={10.5 / scale} fontWeight={800} fill="#1f312c">{plan.mark}</text>
                <text x={tagPlacement.center.x} y={tagPlacement.center.y + 25 / scale} textAnchor="middle" fontSize={10 / scale} fontWeight={700} fill="#314d46" style={{ paintOrder: 'stroke fill', stroke: '#f8f7f1', strokeWidth: 3 / scale }}>
                  W{geometry.tag.nominalWidthMm}×H{geometry.tag.heightMm}
                </text>
              </g>}
            </g>;
          })}

          {/* ゾーン注記は什器・壁より上。overviewでは面積予算内へ優先表示し、全値はmetadataに保持する。 */}
          {viewSettings.layers.spaces && viewSettings.layers.annotations && <g
            data-role="zone-annotations"
            data-annotation-lod={planAnnotationLod.name}
            data-zone-count={zones.length}
            data-visible-zone-label-count={zoneLabelLayouts.size}
            data-suppressed-zone-label-count={zones.length - zoneLabelLayouts.size}
            data-collision-suppressed-zone-label-count={suppressedByCollision.size}
            data-zone-label-area-ratio={(zoneLabelScreenAreaPx / Math.max(1, planBounds.width * planBounds.depth * scale * scale)).toFixed(4)}
            data-zone-label-area-budget={planAnnotationLod.zoneLabelAreaRatio}
          >
            <metadata data-role="zone-annotation-index">{JSON.stringify(zones.map((zone) => ({
              id: zone.id,
              name: zone.name,
              detail: `${formatArea(zoneArea(zone))} ${formatZoneDimensions(zone.width,zone.depth)}`,
              visible: zoneLabelLayouts.has(zone.id),
              ...(zoneLabelLayouts.get(zone.id)?.collisionMode?{collisionMode:zoneLabelLayouts.get(zone.id)?.collisionMode,collisionSearch:zoneLabelLayouts.get(zone.id)?.collisionSearch}:{}),
              ...(suppressedByCollision.has(zone.id)?{suppressedReason:'collision-no-clear-marker'}:{}),
            })))}</metadata>
            {zones.map((zone) => {
              const layout = zoneLabelLayouts.get(zone.id);
              if (!layout) return null;
              const { center, fontSize, sublabel, showSublabel, labelWidth, labelDepth, displayLabel } = layout;
              return (
                <g
                  key={`label-${zone.id}`}
                  pointerEvents="none"
                  aria-hidden="true"
                  data-zone-label={zone.id}
                  data-label-x={layout.bounds.x}
                  data-label-y={layout.bounds.y}
                  data-label-width={layout.bounds.width}
                  data-label-depth={layout.bounds.depth}
                  data-source-label={zone.name}
                  data-source-detail={sublabel}
                  data-screen-font-px={fontSize * scale}
                  data-label-mode={layout.collisionMode}
                  data-collision-search={layout.collisionSearch}
                >
                  <rect
                    x={center.x - labelWidth / 2}
                    y={center.y - labelDepth / 2}
                    width={labelWidth}
                    height={labelDepth}
                    rx={4 / scale}
                    fill="#f8f7f1"
                    fillOpacity={0.78}
                    stroke="#ffffff"
                    strokeOpacity={0.64}
                    strokeWidth={1 / scale}
                  />
                  <text
                    x={center.x}
                    y={center.y - (showSublabel ? fontSize * 0.28 : -fontSize * 0.34)}
                    className="zone-label"
                    fontSize={fontSize}
                    style={{ paintOrder: 'stroke fill', stroke: '#f8f7f1', strokeWidth: 3.2 / scale, strokeLinejoin: 'round' }}
                  >
                    {displayLabel}
                    {showSublabel && <tspan x={center.x} dy="1.2em" className="zone-sublabel">{sublabel}</tspan>}
                  </text>
                </g>
              );
            })}
          </g>}
          </g>

          {/* CADスマートガイド。磁着した軸・対象・確定座標をドラッグ中だけ表示する。 */}
          {snapGuides.map((guide) => {
            const vertical = guide.axis === 'x';
            const label = `${vertical ? 'X' : 'Y'} ${formatSnapCoordinate(guide.value, snapStep)}m · ${SNAP_GUIDE_LABEL[guide.targetType]}`;
            const labelX = vertical
              ? clamp(guide.value + 5 / scale, visiblePlan.minX + 5 / scale, Math.max(visiblePlan.minX + 5 / scale, visiblePlan.maxX - 72 / scale))
              : visiblePlan.minX + 6 / scale;
            const labelY = vertical
              ? visiblePlan.minY + 14 / scale
              : clamp(guide.value - 5 / scale, visiblePlan.minY + 12 / scale, visiblePlan.maxY - 4 / scale);
            return (
              <g key={`${guide.axis}-${guide.value}-${guide.targetType}-${guide.targetId ?? 'shell'}`} pointerEvents="none" aria-hidden="true">
                <line
                  x1={vertical ? guide.value : planBounds.x}
                  y1={vertical ? planBounds.y : guide.value}
                  x2={vertical ? guide.value : planBounds.x + planBounds.width}
                  y2={vertical ? planBounds.y + planBounds.depth : guide.value}
                  stroke="#00a98f"
                  strokeWidth={1.35 / scale}
                  strokeDasharray={`${7 / scale} ${3 / scale}`}
                />
                <circle cx={vertical ? guide.value : planBounds.x} cy={vertical ? planBounds.y : guide.value} r={3.2 / scale} fill="#00a98f" stroke="#ecfffa" strokeWidth={1 / scale} />
                <text
                  x={labelX}
                  y={labelY}
                  fontSize={10 / scale}
                  fill="#075c51"
                  fontWeight={700}
                  style={{ paintOrder: 'stroke', stroke: '#ecfffa', strokeWidth: 3 / scale, strokeLinejoin: 'round' }}
                >{label}</text>
              </g>
            );
          })}

          {/* 選択ゾーンのリサイズハンドル */}
          {selectedZone && (
            <g data-fit-extent="true">
              <g data-role="selection-dimensions" data-dimension-unit={interactionMode === 'viewing' ? 'mm' : 'm'} pointerEvents="none" stroke="#bd8214" fill="none" strokeWidth={1 / scale}>
                <line x1={selectedZone.x} y1={selectedZone.y - 12 / scale} x2={selectedZone.x + selectedZone.width} y2={selectedZone.y - 12 / scale} />
                <line x1={selectedZone.x} y1={selectedZone.y} x2={selectedZone.x} y2={selectedZone.y - 9 / scale} />
                <line x1={selectedZone.x + selectedZone.width} y1={selectedZone.y} x2={selectedZone.x + selectedZone.width} y2={selectedZone.y - 9 / scale} />
                <line x1={selectedZone.x} y1={selectedZone.y - 15 / scale} x2={selectedZone.x} y2={selectedZone.y - 9 / scale} />
                <line x1={selectedZone.x + selectedZone.width} y1={selectedZone.y - 15 / scale} x2={selectedZone.x + selectedZone.width} y2={selectedZone.y - 9 / scale} />
                <line x1={selectedZone.x + selectedZone.width + 12 / scale} y1={selectedZone.y} x2={selectedZone.x + selectedZone.width + 12 / scale} y2={selectedZone.y + selectedZone.depth} />
                <line x1={selectedZone.x + selectedZone.width} y1={selectedZone.y} x2={selectedZone.x + selectedZone.width + 9 / scale} y2={selectedZone.y} />
                <line x1={selectedZone.x + selectedZone.width} y1={selectedZone.y + selectedZone.depth} x2={selectedZone.x + selectedZone.width + 9 / scale} y2={selectedZone.y + selectedZone.depth} />
                <line x1={selectedZone.x + selectedZone.width + 9 / scale} y1={selectedZone.y} x2={selectedZone.x + selectedZone.width + 15 / scale} y2={selectedZone.y} />
                <line x1={selectedZone.x + selectedZone.width + 9 / scale} y1={selectedZone.y + selectedZone.depth} x2={selectedZone.x + selectedZone.width + 15 / scale} y2={selectedZone.y + selectedZone.depth} />
              </g>
              <text x={selectedZone.x + selectedZone.width / 2} y={selectedZone.y - 17 / scale} textAnchor="middle" className="dimension-label" fontSize={10 / scale} style={{ strokeWidth: 3 / scale }}>{interactionMode === 'viewing' ? Math.round(selectedZone.width * 1_000) : `${selectedZone.width.toFixed(3)}m`}</text>
              <text x={selectedZone.x + selectedZone.width + 17 / scale} y={selectedZone.y + selectedZone.depth / 2} textAnchor="middle" className="dimension-label" fontSize={10 / scale} style={{ strokeWidth: 3 / scale }} transform={`rotate(90 ${selectedZone.x + selectedZone.width + 17 / scale} ${selectedZone.y + selectedZone.depth / 2})`}>{interactionMode === 'viewing' ? Math.round(selectedZone.depth * 1_000) : `${selectedZone.depth.toFixed(3)}m`}</text>
              {showResizeHandles && HANDLES.map((handle) => {
                const hx = handle.includes('w') ? selectedZone.x : handle.includes('e') ? selectedZone.x + selectedZone.width : selectedZone.x + selectedZone.width / 2;
                const hy = handle.includes('n') ? selectedZone.y : handle.includes('s') ? selectedZone.y + selectedZone.depth : selectedZone.y + selectedZone.depth / 2;
                const visualSize = RESIZE_HANDLE_VISUAL_PX / scale;
                const hitSize = RESIZE_HANDLE_HIT_PX / scale;
                return (
                  <g
                    key={handle}
                    data-resize-handle={handle}
                    style={{ cursor: `${handle}-resize` }}
                    onPointerDown={(event) => handleHandlePointerDown(event, selectedZone, handle)}
                  >
                    <rect
                      x={hx - hitSize / 2}
                      y={hy - hitSize / 2}
                      width={hitSize}
                      height={hitSize}
                      className="resize-handle-hit"
                      data-resize-hit-px={RESIZE_HANDLE_HIT_PX}
                      fill="transparent"
                      pointerEvents="all"
                    />
                    <rect
                      x={hx - visualSize / 2}
                      y={hy - visualSize / 2}
                      width={visualSize}
                      height={visualSize}
                      className="resize-handle"
                      data-resize-visual-px={RESIZE_HANDLE_VISUAL_PX}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                  </g>
                );
              })}
              {showPolygonHandles && selectedZonePolygon.map((point, edgeIndex) => {
                const end = selectedZonePolygon[(edgeIndex + 1) % selectedZonePolygon.length];
                const mx = (point.x + end.x) / 2;
                const my = (point.y + end.y) / 2;
                const hitSize = POLYGON_VERTEX_HIT_PX / scale;
                const visualSize = POLYGON_EDGE_VISUAL_PX / scale;
                return <g
                  key={`polygon-edge-${edgeIndex}`}
                  data-zone-edge-insert={edgeIndex}
                  style={{ cursor: 'copy' }}
                  onPointerDown={(event) => handleZoneEdgePointerDown(event, selectedZone, edgeIndex)}
                >
                  <circle cx={mx} cy={my} r={hitSize / 2} fill="transparent" pointerEvents="all" />
                  <rect
                    x={mx - visualSize / 2}
                    y={my - visualSize / 2}
                    width={visualSize}
                    height={visualSize}
                    rx={visualSize * 0.14}
                    fill="#fffaf0"
                    stroke="#a86c09"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                    transform={`rotate(45 ${mx} ${my})`}
                    pointerEvents="none"
                  />
                  <path
                    d={`M ${mx - visualSize * 0.22} ${my} H ${mx + visualSize * 0.22} M ${mx} ${my - visualSize * 0.22} V ${my + visualSize * 0.22}`}
                    stroke="#7d4c00"
                    strokeWidth={0.85}
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                </g>;
              })}
              {showPolygonHandles && selectedZonePolygon.map((point, vertexIndex) => (
                <g
                  key={`polygon-vertex-${vertexIndex}`}
                  data-zone-vertex={vertexIndex}
                  style={{ cursor: 'crosshair' }}
                  onPointerDown={(event) => handleZoneVertexPointerDown(event, selectedZone, vertexIndex)}
                >
                  <circle cx={point.x} cy={point.y} r={POLYGON_VERTEX_HIT_PX / scale / 2} fill="transparent" pointerEvents="all" />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={POLYGON_VERTEX_VISUAL_PX / scale / 2}
                    fill="#fffaf0"
                    stroke="#b87808"
                    strokeWidth={1.25}
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                </g>
              ))}
            </g>
          )}

          {/* 選択RTまたはその載置機器の支持天板：モデル外形と実載置範囲を区別 */}
          {viewSettings.layers.fixtures && selection?.type==='fixture' && (()=>{
            const overlay=coldWorktableDeckOverlay(fixtures,selection.id);
            if(!overlay)return null;
            const points=(polygon:Point[])=>polygon.map(p=>`${p.x},${p.y}`).join(' ');
            const all=[...overlay.deck,...overlay.handleStrip];
            const labelX=(Math.min(...all.map(p=>p.x))+Math.max(...all.map(p=>p.x)))/2;
            const labelY=Math.min(...all.map(p=>p.y))-24/scale;
            const label=overlay.fit==='inside'?' / 包含':overlay.fit==='touching'?' / 接触':overlay.fit==='overhang'?' / はみ出し':overlay.fit==='unverified'?' / 未確認':'';
            const deckColor=overlay.fit==='overhang'||overlay.fit==='unverified'?'#f15b4e':'#20bda7';
            return <g data-role="cold-worktable-deck-overlay" data-support-id={overlay.supportId} data-fit-relation={overlay.fit??'support'} pointerEvents="none">
              <polygon data-role="cold-worktable-deck" points={points(overlay.deck)} fill={deckColor} fillOpacity={0.09} stroke={deckColor} strokeWidth={1.8} strokeDasharray={`${6/scale} ${3/scale}`} vectorEffect="non-scaling-stroke" />
              <polygon data-role="cold-worktable-handle-exclusion" points={points(overlay.handleStrip)} fill="#eea732" fillOpacity={0.72} stroke="#f3b34d" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
              <text x={labelX} y={labelY} textAnchor="middle" fontSize={11/scale} className="dimension-label" style={{strokeWidth:3/scale}} fill={deckColor}>天板 D{overlay.deckDepthMm} / 取手26mm除外{label}</text>
            </g>;
          })()}

          {/* 選択什器の外接枠 */}
          {viewSettings.layers.fixtures && selection?.type === 'fixture' &&
            (() => {
              const fixture = fixtures.find((f) => f.id === selection.id);
              if (!fixture) return null;
              const footprint = fixturePolygon(fixture).map((point) => `${point.x},${point.y}`).join(' ');
              const rotating = !readOnly && rotationFixtureId === fixture.id;
              const cx = fixture.x + fixture.width / 2;
              const cy = fixture.y + fixture.depth / 2;
              const radius = fixtureRotationGuideRadius(fixture, scale);
              const radians = (fixture.rotation * Math.PI) / 180;
              return (
                <g pointerEvents="none" data-fit-extent="true">
                  <polygon
                    points={footprint}
                    fill="none"
                    stroke={rotating ? '#43d8b4' : '#ffd34e'}
                    strokeDasharray={`${6 / scale} ${4 / scale}`}
                    strokeWidth={1.45}
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                  />
                  {!readOnly && (rotating ? (
                    <g fill="none" stroke="#43d8b4">
                      <circle data-rotation-guide="ring" cx={cx} cy={cy} r={radius} strokeDasharray={`${8 / scale} ${4 / scale}`} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                      <line x1={cx} y1={cy} x2={cx + Math.sin(radians) * radius} y2={cy - Math.cos(radians) * radius} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                      <circle cx={cx + Math.sin(radians) * radius} cy={cy - Math.cos(radians) * radius} r={4 / scale} fill="#43d8b4" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                    </g>
                  ) : (
                    <g stroke="#ffd34e">
                      <line x1={cx - 10 / scale} y1={cy} x2={cx + 10 / scale} y2={cy} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                      <line x1={cx} y1={cy - 10 / scale} x2={cx} y2={cy + 10 / scale} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
                    </g>
                  ))}
                </g>
              );
            })()}

          {footprintDraft && <g
            data-role="footprint-ring-draft"
            data-draft-mode={footprintDraft.mode}
            data-draft-valid={footprintDraftCandidate?.ok || undefined}
            className={`footprint-ring-draft ${footprintDraftCandidate?.ok ? 'is-valid' : footprintDraft.points.length >= 3 ? 'is-invalid' : 'is-open'}`}
          >
            {footprintDraft.points.length >= 3 && <polygon
              className="footprint-draft-fill"
              points={footprintDraft.points.map((point) => `${point.x},${point.y}`).join(' ')}
              fill={footprintDraft.mode === 'hole' ? 'rgba(255, 158, 103, 0.12)' : 'rgba(85, 228, 194, 0.12)'}
              stroke="none"
              pointerEvents="none"
            />}
            {footprintDraft.points.length >= 2 && <polyline
              className="footprint-draft-confirmed-edges"
              points={footprintDraft.points.map((point) => `${point.x},${point.y}`).join(' ')}
              fill="none"
              strokeWidth={2 / scale}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />}
            {footprintDraft.points.length >= 3 && (() => {
              const closure = footprintDraftEdgeAnnotation2D(
                footprintDraft.points[footprintDraft.points.length - 1],
                footprintDraft.points[0],
              );
              if (!closure) return null;
              return <g data-role="footprint-draft-closure-preview" pointerEvents="none">
                <line
                  x1={closure.start.x}
                  y1={closure.start.y}
                  x2={closure.end.x}
                  y2={closure.end.y}
                  className="footprint-draft-closure-edge"
                  strokeWidth={1.5 / scale}
                  strokeDasharray={`${5 / scale} ${4 / scale}`}
                  vectorEffect="non-scaling-stroke"
                />
              </g>;
            })()}
            {footprintDraftEdges.map((edge, index) => {
              const labelAt = footprintDraftEdgeLabelPositions[index]
                ?? footprintDraftAnnotationPosition2D(edge, FOOTPRINT_DRAFT_LABEL_OFFSET_PX / scale, index);
              const estimatedLabelWidthPx = footprintDraftEstimatedLabelWidthPx2D(edge.lengthLabel);
              return <text
                key={`edge-${index}`}
                x={labelAt.x}
                y={labelAt.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="footprint-draft-dimension"
                fontSize={FOOTPRINT_DRAFT_LABEL_PX / scale}
                style={{ strokeWidth: 4 / scale }}
                data-role="footprint-draft-edge-dimension"
                data-edge-index={index}
                data-length-mm={Math.round(edge.lengthMeters * 1_000)}
                data-angle-degrees={edge.angleDegrees.toFixed(1)}
                data-screen-size-px={FOOTPRINT_DRAFT_LABEL_PX}
                data-label-lane={index % 2 === 0 ? 'upper' : 'lower'}
                data-label-min-gap-px={FOOTPRINT_DRAFT_LABEL_MIN_GAP_PX}
                data-label-estimated-width-px={estimatedLabelWidthPx}
                data-label-box-height-px={FOOTPRINT_DRAFT_LABEL_BOX_HEIGHT_PX}
                data-vertex-clearance-px={FOOTPRINT_DRAFT_VERTEX_CLEARANCE_PX}
                pointerEvents="none"
              >{edge.lengthLabel}</text>;
            })}
            {footprintDraftLiveEdge && footprintDraftCursor && (() => {
              const labelAt = footprintDraftAnnotationPosition2D(footprintDraftLiveEdge, FOOTPRINT_DRAFT_LABEL_OFFSET_PX / scale, 0);
              const placeRight = footprintDraftCursor.point.x < visiblePlan.minX + (visiblePlan.maxX - visiblePlan.minX) * 0.62;
              const coordinateX = footprintDraftCursor.point.x + (placeRight ? 13 : -13) / scale;
              const coordinateY = footprintDraftCursor.point.y + 17 / scale;
              return <g data-role="footprint-draft-live-measurement" pointerEvents="none">
                <line
                  x1={footprintDraftLiveEdge.start.x}
                  y1={footprintDraftLiveEdge.start.y}
                  x2={footprintDraftLiveEdge.end.x}
                  y2={footprintDraftLiveEdge.end.y}
                  className="footprint-draft-live-edge"
                  strokeWidth={1.6 / scale}
                  strokeDasharray={`${6 / scale} ${4 / scale}`}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={labelAt.x}
                  y={labelAt.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="footprint-draft-dimension footprint-draft-live-label"
                  fontSize={FOOTPRINT_DRAFT_LABEL_PX / scale}
                  style={{ strokeWidth: 4 / scale }}
                  data-live-length-mm={Math.round(footprintDraftLiveEdge.lengthMeters * 1_000)}
                  data-live-angle-degrees={footprintDraftLiveEdge.angleDegrees.toFixed(1)}
                  data-screen-size-px={FOOTPRINT_DRAFT_LABEL_PX}
                >{footprintDraftLiveEdge.lengthLabel} · {footprintDraftLiveEdge.angleDegrees.toFixed(1)}°</text>
                <line
                  x1={footprintDraftCursor.point.x - 7 / scale}
                  y1={footprintDraftCursor.point.y}
                  x2={footprintDraftCursor.point.x + 7 / scale}
                  y2={footprintDraftCursor.point.y}
                  className="footprint-draft-cursor-crosshair"
                  strokeWidth={1.25 / scale}
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={footprintDraftCursor.point.x}
                  y1={footprintDraftCursor.point.y - 7 / scale}
                  x2={footprintDraftCursor.point.x}
                  y2={footprintDraftCursor.point.y + 7 / scale}
                  className="footprint-draft-cursor-crosshair"
                  strokeWidth={1.25 / scale}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={coordinateX}
                  y={coordinateY}
                  textAnchor={placeRight ? 'start' : 'end'}
                  className="footprint-draft-coordinate"
                  fontSize={FOOTPRINT_DRAFT_LABEL_PX / scale}
                  style={{ strokeWidth: 4 / scale }}
                  data-role="footprint-draft-coordinate"
                  data-screen-size-px={FOOTPRINT_DRAFT_LABEL_PX}
                >
                  <tspan x={coordinateX}>X {formatFootprintDraftCoordinate2D(footprintDraftCursor.point.x)} · Y {formatFootprintDraftCoordinate2D(footprintDraftCursor.point.y)}</tspan>
                  <tspan x={coordinateX} dy={13 / scale} className="footprint-draft-constraint">{footprintDraftConstraintLabel2D(footprintDraftCursor.constraint, snapStep)}</tspan>
                </text>
              </g>;
            })()}
            {footprintDraft.points.map((point, index) => <g
              key={`${index}-${point.x}-${point.y}`}
              data-role="footprint-draft-vertex"
              data-vertex-index={index}
              data-x-mm={Math.round(point.x * 1_000)}
              data-y-mm={Math.round(point.y * 1_000)}
              pointerEvents="none"
            >
              <circle
                cx={point.x}
                cy={point.y}
                r={(index === 0 && footprintDraft.points.length >= 3 ? 9 : 7.5) / scale}
                className={index === 0 && footprintDraft.points.length >= 3 ? 'footprint-draft-close' : 'footprint-draft-point'}
                strokeWidth={1.5 / scale}
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="footprint-draft-point-index"
                fontSize={FOOTPRINT_DRAFT_POINT_LABEL_PX / scale}
                data-screen-size-px={FOOTPRINT_DRAFT_POINT_LABEL_PX}
              >{index + 1}</text>
            </g>)}
          </g>}

          {(viewSettings.layers.walls || viewSettings.layers.annotations) && (activeVerticalConnections.length > 0 || activeVerticalDiagnostics.length > 0) && <g
            data-role="vertical-circulation-plan"
            data-vertical-lod={verticalPlanLod.name}
            data-scale-px-per-m={scale}
            data-direction-font-px={verticalPlanLod.directionFontPx}
            data-major-stroke-px={verticalPlanLod.majorStrokePx}
            data-tread-stride={verticalPlanLod.treadStride}
            data-annotation-lod={planAnnotationLod.name}
            data-min-clearance-px={VERTICAL_PLAN_MIN_CLEARANCE_PX}
            pointerEvents="none"
            aria-hidden="true"
          >
            {activeVerticalConnections.map(({ connection, geometry }) => {
              const point = verticalPlanPointMeters(geometry.point);
              const destination = verticalPlanDestinationLabel(geometry);
              const passThrough = geometry.kind === 'elevator' && geometry.stopKind === 'pass-through';
              const sourceLabel = passThrough ? 'EV SHAFT · 通過階' : `${connection.kind === 'elevator' ? 'EV' : 'ST'} ${geometry.travelLabel}${destination ? ` · ${destination}` : ''}`;
              const label = planAnnotationLod.compactVerticalTags
                ? compactVerticalPlanLabel2D(connection.kind, geometry, destination)
                : sourceLabel;
              const detail = `W${geometry.envelope.widthMm}×D${geometry.envelope.depthMm}`;
              const tag = verticalTagPlacements.get(connection.id);
              if (geometry.kind === 'elevator') {
                const evBackdropWidthPx = verticalPlanLod.labelBackdropWidthPx + 24;
                if (geometry.stopKind === 'pass-through') {
                  const [cornerA, cornerB, cornerC, cornerD] = geometry.envelope.polygon;
                  return <g
                    key={connection.id}
                    data-vertical-connection={connection.id}
                    data-vertical-kind="elevator"
                    data-elevator-stop-kind="pass-through"
                    data-vertical-design-id={geometry.designId}
                    data-vertical-design-valid={geometry.valid}
                    data-traversed-level-id={geometry.levelId}
                    data-travel={geometry.travel}
                    data-rotation-mdeg={geometry.envelope.rotationMilliDegrees}
                  >
                    {viewSettings.layers.walls && <g data-role="vertical-circulation-structure" data-structure-layer="walls">
                      <polygon data-role="elevator-pass-through-shaft" data-geometry-id={geometry.envelope.id} points={verticalPlanPolygonPoints(geometry.envelope)} fill="#d8e4e2" fillOpacity={0.78} stroke="#255c58" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
                      <line data-role="elevator-pass-through-opening" x1={cornerA.xMm / 1_000} y1={cornerA.yMm / 1_000} x2={cornerC.xMm / 1_000} y2={cornerC.yMm / 1_000} stroke="#397a74" strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
                      <line data-role="elevator-pass-through-opening" x1={cornerB.xMm / 1_000} y1={cornerB.yMm / 1_000} x2={cornerD.xMm / 1_000} y2={cornerD.yMm / 1_000} stroke="#397a74" strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
                    </g>}
                    {viewSettings.layers.annotations && <g data-role="vertical-circulation-operational-symbols" data-essential-symbol-layer="walls">
                      <text data-role="elevator-pass-through-label" x={point.x} y={point.y + verticalPlanLod.directionFontPx * 0.34 / scale} textAnchor="middle" fontSize={verticalPlanLod.directionFontPx / scale} fontWeight={850} fill="#123f3a">EV 通過</text>
                      <VerticalConnectionPlanTag connectionId={connection.id} placement={tag} label={label} detail={detail} sourceLabel={sourceLabel} sourceDetail={detail} annotationLod={planAnnotationLod.name} scale={scale} stroke="#214b47" />
                    </g>}
                  </g>;
                }
                return <g key={connection.id} data-vertical-connection={connection.id} data-vertical-kind="elevator" data-vertical-design-id={geometry.designId} data-vertical-design-valid={geometry.valid} data-served-level-id={geometry.levelId} data-travel={geometry.travel} data-rotation-mdeg={geometry.envelope.rotationMilliDegrees}>
                  {viewSettings.layers.walls && <g data-role="vertical-circulation-structure" data-structure-layer="walls">
                    <polygon data-role="elevator-shaft-envelope" data-geometry-id={geometry.envelope.id} points={verticalPlanPolygonPoints(geometry.envelope)} fill="#d8e4e2" fillOpacity={0.94} stroke={geometry.valid ? '#255c58' : '#b4513f'} strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
                    <polygon data-role="elevator-car" data-geometry-id={geometry.car.id} points={verticalPlanPolygonPoints(geometry.car)} fill="#eff5f3" stroke="#397a74" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
                    <line data-role="elevator-door-clear-opening" x1={geometry.doorOpening.start.xMm / 1_000} y1={geometry.doorOpening.start.yMm / 1_000} x2={geometry.doorOpening.end.xMm / 1_000} y2={geometry.doorOpening.end.yMm / 1_000} stroke="#f7faf8" strokeWidth={3.6} vectorEffect="non-scaling-stroke" />
                    {geometry.doorLeaves.map((leaf, leafIndex) => <line key={leafIndex} data-role="elevator-door-leaf" x1={leaf.start.xMm / 1_000} y1={leaf.start.yMm / 1_000} x2={leaf.end.xMm / 1_000} y2={leaf.end.yMm / 1_000} stroke="#397a74" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />)}
                  </g>}
                  {(viewSettings.layers.walls || viewSettings.layers.annotations) && <g
                    data-role="vertical-circulation-operational-symbols"
                    data-essential-symbol-layer="walls"
                  >
                    {viewSettings.layers.annotations && <polygon data-role="elevator-front-clearance" data-geometry-id={geometry.lobby.id} points={verticalPlanPolygonPoints(geometry.lobby)} fill="none" stroke="#46766f" strokeDasharray={`${4 / scale} ${3 / scale}`} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />}
                    <g
                      data-role="elevator-call-panel"
                      data-semantic-id={geometry.callPanel.id}
                      data-floor-label={geometry.callPanel.floorLabel}
                      data-mounting-height-mm={geometry.callPanel.mountingHeightMm}
                      data-screen-width-px={4.5}
                      transform={`translate(${geometry.callPanel.point.xMm / 1_000} ${geometry.callPanel.point.yMm / 1_000}) rotate(${geometry.callPanel.rotationMilliDegrees / 1_000})`}
                    >
                      <rect x={-2.25 / scale} y={-2.25 / scale} width={4.5 / scale} height={4.5 / scale} rx={0.8 / scale} fill="#fff7d1" stroke="#325e59" strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
                      <circle cx={0} cy={0} r={0.75 / scale} fill="#d89a25" />
                    </g>
                    <g
                      data-role="elevator-floor-indicator"
                      data-semantic-id={geometry.floorIndicator.id}
                      data-floor-label={geometry.floorIndicator.floorLabel}
                      data-mounting-height-mm={geometry.floorIndicator.mountingHeightMm}
                      data-screen-width-px={7}
                      transform={`translate(${geometry.floorIndicator.point.xMm / 1_000} ${geometry.floorIndicator.point.yMm / 1_000}) rotate(${geometry.floorIndicator.rotationMilliDegrees / 1_000})`}
                    >
                      <rect x={-3.5 / scale} y={-1.25 / scale} width={7 / scale} height={2.5 / scale} rx={0.65 / scale} fill="#193e3a" stroke="#edf9f4" strokeWidth={0.65} vectorEffect="non-scaling-stroke" />
                      <path d={`M ${-1.65 / scale} ${0.45 / scale} L ${-0.75 / scale} ${-0.45 / scale} L ${0.15 / scale} ${0.45 / scale}`} fill="none" stroke="#ffd46a" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
                      <path d={`M ${0.55 / scale} ${-0.45 / scale} L ${1.45 / scale} ${0.45 / scale} L ${2.35 / scale} ${-0.45 / scale}`} fill="none" stroke="#ffd46a" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
                    </g>
                    <rect
                      data-role="elevator-direction-backdrop"
                      x={point.x - evBackdropWidthPx / scale / 2}
                      y={point.y - verticalPlanLod.labelBackdropHeightPx / scale / 2}
                      width={evBackdropWidthPx / scale}
                      height={verticalPlanLod.labelBackdropHeightPx / scale}
                      rx={4 / scale}
                      fill="#f5fbf9"
                      fillOpacity={0.96}
                      stroke="#397a74"
                      strokeWidth={0.8}
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      data-role="elevator-direction-label"
                      data-screen-font-px={verticalPlanLod.directionFontPx}
                      data-contrast-ratio="11.15"
                      x={point.x}
                      y={point.y + verticalPlanLod.directionFontPx * 0.34 / scale}
                      textAnchor="middle"
                      fontSize={verticalPlanLod.directionFontPx / scale}
                      fontWeight={850}
                      fill="#123f3a"
                    >EV {geometry.travelLabel}</text>
                    {viewSettings.layers.annotations && <VerticalConnectionPlanTag connectionId={connection.id} placement={tag} label={label} detail={detail} sourceLabel={sourceLabel} sourceDetail={detail} annotationLod={planAnnotationLod.name} scale={scale} stroke="#214b47" />}
                  </g>}
                </g>;
              }
              const directionLabelPoint = geometry.intermediateLanding?.center
                ?? geometry.direction.path[Math.floor((geometry.direction.path.length - 1) / 2)]
                ?? geometry.point;
              return <g key={connection.id} data-vertical-connection={connection.id} data-vertical-kind="stair" data-vertical-design-id={geometry.designId} data-vertical-design-valid={geometry.valid} data-served-level-id={geometry.levelId} data-travel={geometry.travel} data-rotation-mdeg={geometry.envelope.rotationMilliDegrees}>
                {viewSettings.layers.walls && <g data-role="vertical-circulation-structure" data-structure-layer="walls">
                  <polygon data-role="stair-envelope" data-geometry-id={geometry.envelope.id} points={verticalPlanPolygonPoints(geometry.envelope)} fill="#eee7d8" fillOpacity={0.94} stroke={geometry.valid ? '#725b36' : '#b4513f'} strokeWidth={1.7} vectorEffect="non-scaling-stroke" />
                  {geometry.intermediateLanding && <polygon
                    data-role="stair-intermediate-landing"
                    data-geometry-id={geometry.intermediateLanding.id}
                    points={verticalPlanPolygonPoints(geometry.intermediateLanding)}
                    fill="#d8c8aa"
                    stroke="#725634"
                    strokeWidth={1.15}
                    vectorEffect="non-scaling-stroke"
                  />}
                  {geometry.flights.map((flight) => {
                    const visibleTreadIndexes = visibleStairTreadIndexes2D(flight.treadCount, verticalPlanLod.treadStride);
                    const visibleTreadIndexSet = new Set(visibleTreadIndexes);
                    return <g
                      key={flight.index}
                      data-role="stair-flight"
                      data-flight-index={flight.index}
                      data-flight-lane={flight.lane}
                      data-flight-direction={flight.direction}
                      data-tread-count={flight.treadCount}
                      data-tread-mm={flight.treadMm}
                      data-rendered-tread-count={visibleTreadIndexes.length}
                      data-tread-stride={verticalPlanLod.treadStride}
                    >
                      <polygon data-geometry-id={flight.footprint.id} points={verticalPlanPolygonPoints(flight.footprint)} fill={flight.lane === 0 ? '#f6eddc' : '#e9ddc7'} stroke="#9b7a4e" strokeWidth={0.85} vectorEffect="non-scaling-stroke" />
                      {flight.treads.map((tread, treadIndex) => visibleTreadIndexSet.has(treadIndex) && <line
                        key={treadIndex}
                        data-role="stair-tread"
                        data-flight-index={flight.index}
                        data-tread-index={treadIndex}
                        data-tread-lod={verticalPlanLod.name}
                        x1={tread.start.xMm / 1_000}
                        y1={tread.start.yMm / 1_000}
                        x2={tread.end.xMm / 1_000}
                        y2={tread.end.yMm / 1_000}
                        stroke="#795a32"
                        strokeWidth={verticalPlanLod.name === 'overview' ? 1.05 : 0.9}
                        vectorEffect="non-scaling-stroke"
                      />)}
                    </g>;
                  })}
                </g>}
                {(viewSettings.layers.walls || viewSettings.layers.annotations) && <g
                  data-role="vertical-circulation-operational-symbols"
                  data-essential-symbol-layer="walls"
                >
                  <polyline
                    data-role="stair-direction-arrow"
                    data-travel={geometry.travel}
                    data-fold={geometry.flights.length === 1 ? 'straight' : 'u-return'}
                    data-screen-stroke-px={verticalPlanLod.majorStrokePx}
                    points={geometry.direction.path.map((travelPoint) => `${travelPoint.xMm / 1_000},${travelPoint.yMm / 1_000}`).join(' ')}
                    fill="none"
                    stroke="#3a2a16"
                    strokeWidth={verticalPlanLod.majorStrokePx}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  {geometry.direction.arrowheads.map((head) => <polygon key={head.travel} data-role="stair-direction-arrowhead" data-travel={head.travel} points={head.polygon.map((headPoint) => `${headPoint.xMm / 1_000},${headPoint.yMm / 1_000}`).join(' ')} fill="#3a2a16" stroke="#fffaf0" strokeWidth={0.65} vectorEffect="non-scaling-stroke" />)}
                  <rect
                    data-role="stair-direction-backdrop"
                    x={directionLabelPoint.xMm / 1_000 - verticalPlanLod.labelBackdropWidthPx / scale / 2}
                    y={directionLabelPoint.yMm / 1_000 - verticalPlanLod.labelBackdropHeightPx / scale / 2}
                    width={verticalPlanLod.labelBackdropWidthPx / scale}
                    height={verticalPlanLod.labelBackdropHeightPx / scale}
                    rx={4 / scale}
                    fill="#fffaf0"
                    fillOpacity={0.96}
                    stroke="#725634"
                    strokeWidth={0.8}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    data-role="stair-direction-label"
                    data-screen-font-px={verticalPlanLod.directionFontPx}
                    data-contrast-ratio="13.26"
                    x={directionLabelPoint.xMm / 1_000}
                    y={directionLabelPoint.yMm / 1_000 + verticalPlanLod.directionFontPx * 0.34 / scale}
                    textAnchor="middle"
                    fontSize={verticalPlanLod.directionFontPx / scale}
                    fontWeight={850}
                    fill="#3a2a16"
                  >{geometry.travelLabel}</text>
                  {viewSettings.layers.annotations && <VerticalConnectionPlanTag connectionId={connection.id} placement={tag} label={label} detail={detail} sourceLabel={sourceLabel} sourceDetail={detail} annotationLod={planAnnotationLod.name} scale={scale} stroke="#574327" />}
                </g>}
              </g>;
            })}
            {activeVerticalDiagnostics.map(({ connection, diagnostic }) => {
              const x = diagnostic.point.xMm / 1_000;
              const y = diagnostic.point.yMm / 1_000;
              const radius = 11 / scale;
              return <g
                key={diagnostic.id}
                data-role="vertical-circulation-diagnostic"
                data-diagnostic-id={diagnostic.id}
                data-vertical-connection={connection.id}
                data-vertical-kind={connection.kind}
                data-issue-codes={diagnostic.issueCodes.join(' ')}
              >
                <circle cx={x} cy={y} r={radius} fill="#fff5f1" stroke="#b33f2e" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
                <line x1={x - radius * 0.58} y1={y - radius * 0.58} x2={x + radius * 0.58} y2={y + radius * 0.58} stroke="#b33f2e" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
                <line x1={x + radius * 0.58} y1={y - radius * 0.58} x2={x - radius * 0.58} y2={y + radius * 0.58} stroke="#b33f2e" strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
                {viewSettings.layers.annotations && <text x={x} y={y + radius + 12 / scale} textAnchor="middle" fontSize={11 / scale} fontWeight={800} fill="#8f2f22">{connection.kind === 'elevator' ? 'EV' : '階段'} 計画無効</text>}
              </g>;
            })}
          </g>}

          {validationFocus && validationFocus.levelId === activeLevelId && <g
            data-role="validation-focus-overlay"
            data-validation-focus-issue={validationFocus.issueId}
            data-validation-focus-type={validationFocus.sourceSelection.type}
            pointerEvents="none"
            aria-hidden="true"
          >
            {validationFocusIds.map((id) => {
              const shared = { className: 'validation-focus-ring', validationIssueId: validationFocus.issueId };
              if (validationFocus.sourceSelection.type === 'zone') {
                const zone = zones.find((item) => item.id === id);
                return zone ? <g key={id} data-validation-focus-target={id}><PolygonFocusRing points={zonePolygon(zone).map((point) => `${point.x},${point.y}`).join(' ')} {...shared} /></g> : null;
              }
              if (validationFocus.sourceSelection.type === 'fixture') {
                const fixture = fixtures.find((item) => item.id === id);
                if (!fixture) return null;
                const cx = fixture.x + fixture.width / 2;
                const cy = fixture.y + fixture.depth / 2;
                return <g key={id} data-validation-focus-target={id} transform={`rotate(${fixture.rotation} ${cx} ${cy})`}><RectFocusRing x={fixture.x} y={fixture.y} width={fixture.width} height={fixture.depth} rx={0.05} {...shared} /></g>;
              }
              if (validationFocus.sourceSelection.type === 'obstacle') {
                const obstacle = obstacles.find((item) => item.id === id);
                return obstacle ? <g key={id} data-validation-focus-target={id}><RectFocusRing x={obstacle.x} y={obstacle.y} width={obstacle.width} height={obstacle.depth} {...shared} /></g> : null;
              }
              if (validationFocus.sourceSelection.type === 'wall') {
                const wall = walls.find((item) => item.id === id);
                return wall ? <g key={id} data-validation-focus-target={id}><LineFocusRing x1={wall.start.x} y1={wall.start.y} x2={wall.end.x} y2={wall.end.y} {...shared} /></g> : null;
              }
              if (validationFocus.sourceSelection.type === 'opening') {
                const geometry = openingDrafting.get(id);
                return geometry ? <g key={id} data-validation-focus-target={id}><LineFocusRing x1={geometry.placement.start.x} y1={geometry.placement.start.y} x2={geometry.placement.end.x} y2={geometry.placement.end.y} {...shared} /></g> : null;
              }
              if (validationFocus.sourceSelection.type === 'ceiling') {
                const ceiling = ceilings.find((item) => item.id === id);
                return ceiling ? <g key={id} data-validation-focus-target={id}><PolygonFocusRing points={ceilingFootprint(ceiling).map((point) => `${point.x},${point.y}`).join(' ')} {...shared} /></g> : null;
              }
              const vertical = activeVerticalConnections.find((item) => item.connection.id === id);
              if (vertical) return <g key={id} data-validation-focus-target={id}><PolygonFocusRing points={verticalPlanPolygonPoints(vertical.geometry.envelope)} {...shared} /></g>;
              const diagnostic = activeVerticalDiagnostics.find((item) => item.connection.id === id)?.diagnostic;
              return diagnostic ? <g key={id} data-validation-focus-target={id}><RectFocusRing x={diagnostic.point.xMm / 1_000 - 0.15} y={diagnostic.point.yMm / 1_000 - 0.15} width={0.3} height={0.3} rx={0.15} {...shared} /></g> : null;
            })}
          </g>}

          {viewSettings.layers.annotations && facadePlan && (() => {
            const elevation = facadePlan.primaryFacadeElevation;
            const edge = facadePlan.primaryFacadeEdge;
            const tangent = { x: (edge.end.x - edge.start.x) / Math.max(0.001, edge.length), y: (edge.end.y - edge.start.y) / Math.max(0.001, edge.length) };
            const pointAt = (station: number) => ({ x: edge.start.x + tangent.x * station, y: edge.start.y + tangent.y * station });
            const awningProjection = primaryFacadeCanopyProjection;
            const facadeAnnotation = exteriorAnnotationLayout.facade;
            return <g
              data-role="facade-design-plan"
              data-fit-extent="true"
              data-facade-design-id={facadePlan.id}
              data-facade-revision={facadePlan.revisionKey}
              data-facade-assembly-id={facadeAssembly?.id}
              data-facade-storey-role={facadePlan.storeyRole}
              data-facade-canopy-count={facadeCanopyTops.length}
              data-facade-edge-id={edge.id}
              data-facade-footprint-set-id={edge.footprintSetId}
              data-facade-boundary-count={facadePlan.facadeElevations.length}
              data-facade-courtyard-boundary-count={facadePlan.facadeElevations.filter((item) => item.ringRole === 'courtyard').length}
              data-annotation-x={facadeAnnotation?.bounds.x}
              data-annotation-y={facadeAnnotation?.bounds.y}
              data-annotation-width={facadeAnnotation?.bounds.width}
              data-annotation-depth={facadeAnnotation?.bounds.depth}
              data-annotation-lod={planAnnotationLod.name}
              data-source-label={facadeAnnotation?.sourceLines[0]}
              pointerEvents="none"
              aria-hidden="true"
            >
              {facadePlan.facadeElevations.map((boundaryElevation) => {
                const boundaryEdge = facadePlan.edges.find((candidate) => candidate.id === boundaryElevation.edgeId);
                return boundaryEdge ? <line
                  key={boundaryElevation.id}
                  data-role="facade-envelope-edge"
                  data-facade-elevation-id={boundaryElevation.id}
                  data-facade-edge-id={boundaryEdge.id}
                  data-footprint-region-id={boundaryEdge.regionId}
                  data-footprint-ring-id={boundaryEdge.ringId}
                  data-footprint-ring-role={boundaryEdge.ringRole}
                  x1={boundaryEdge.start.x}
                  y1={boundaryEdge.start.y}
                  x2={boundaryEdge.end.x}
                  y2={boundaryEdge.end.y}
                  stroke={project.facade?.frameColor ?? '#4f5652'}
                  strokeDasharray={boundaryEdge.ringRole === 'courtyard' ? `${3 / scale} ${2 / scale}` : undefined}
                  strokeWidth={1.1}
                  vectorEffect="non-scaling-stroke"
                /> : null;
              })}
              {facadeCanopyTops.map((canopy) => {
                const canopyElevation = facadePlan.facadeElevations.find((candidate) => candidate.id === canopy.elevationId);
                const canopyEdge = canopyElevation
                  ? facadePlan.edges.find((candidate) => candidate.id === canopyElevation.edgeId)
                  : undefined;
                if (!canopyEdge) return null;
                const canopyEdgeLength = Math.max(0.001, canopyEdge.length);
                const canopyTangent = {
                  x: (canopyEdge.end.x - canopyEdge.start.x) / canopyEdgeLength,
                  y: (canopyEdge.end.y - canopyEdge.start.y) / canopyEdgeLength,
                };
                const canopyStartStation = canopy.rect.xMm / 1_000;
                const canopyEndStation = (canopy.rect.xMm + canopy.rect.widthMm) / 1_000;
                const canopyProjection = (canopy.projectionMm ?? 0) / 1_000;
                const canopyStart = {
                  x: canopyEdge.start.x + canopyTangent.x * canopyStartStation,
                  y: canopyEdge.start.y + canopyTangent.y * canopyStartStation,
                };
                const canopyEnd = {
                  x: canopyEdge.start.x + canopyTangent.x * canopyEndStation,
                  y: canopyEdge.start.y + canopyTangent.y * canopyEndStation,
                };
                return <polygon
                  key={canopy.id}
                  data-role={canopy.sourceOpeningId ? 'facade-entrance-canopy-footprint' : 'facade-awning-footprint'}
                  data-facade-canopy-kind={canopy.sourceOpeningId ? 'entrance' : 'awning'}
                  data-facade-element-id={canopy.id}
                  data-facade-elevation-id={canopy.elevationId}
                  data-source-opening-id={canopy.sourceOpeningId}
                  data-projection-mm={canopy.projectionMm}
                  points={[
                    canopyStart,
                    canopyEnd,
                    { x: canopyEnd.x + canopyEdge.outwardNormal.x * canopyProjection, y: canopyEnd.y + canopyEdge.outwardNormal.y * canopyProjection },
                    { x: canopyStart.x + canopyEdge.outwardNormal.x * canopyProjection, y: canopyStart.y + canopyEdge.outwardNormal.y * canopyProjection },
                  ].map((point) => `${point.x},${point.y}`).join(' ')}
                  fill={project.facade?.accentColor ?? '#b9874e'}
                  fillOpacity={0.16}
                  stroke={project.facade?.accentColor ?? '#8b6238'}
                  strokeDasharray={`${5 / scale} ${3 / scale}`}
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                />;
              })}
              <line x1={edge.start.x} y1={edge.start.y} x2={edge.end.x} y2={edge.end.y} stroke={project.facade?.accentColor ?? '#9b7040'} strokeWidth={3.2} vectorEffect="non-scaling-stroke" />
              {elevation.bays.slice(1).map((bay) => {
                const point = pointAt(bay.startStation);
                return <line key={bay.id} data-role="facade-bay-axis" data-bay-id={bay.id} x1={point.x - edge.outwardNormal.x * 0.12} y1={point.y - edge.outwardNormal.y * 0.12} x2={point.x + edge.outwardNormal.x * Math.max(0.24, awningProjection)} y2={point.y + edge.outwardNormal.y * Math.max(0.24, awningProjection)} stroke="#6e5940" strokeWidth={1} vectorEffect="non-scaling-stroke" />;
              })}
              {facadeAnnotation && <text
                data-role="facade-design-label"
                data-screen-font-px="11"
                data-source-label={facadeAnnotation.sourceLines[0]}
                x={facadeAnnotation.baselines[0].x}
                y={facadeAnnotation.baselines[0].y}
                textAnchor="middle"
                fontSize={11 / scale}
                fontWeight={800}
                fill="#5b452d"
                style={{ paintOrder: 'stroke fill', stroke: '#f8f7f1', strokeWidth: 3 / scale }}
              >{facadeAnnotation.lines[0]}</text>}
            </g>;
          })()}

          {/* 外周 */}
          {footprintGeometry.valid && exteriorOpeningPlans.length > 0 ? <g data-role="storefront-shell-outline" pointerEvents="none" aria-hidden="true">
            {exteriorShellSegments.map((segment, index) => <line
              key={`${segment.boundaryEdgeId}-${segment.role}-${index}`}
              data-role={segment.role}
              data-boundary-edge-id={segment.boundaryEdgeId}
              data-footprint-region-id={segment.regionId}
              data-footprint-ring-id={segment.ringId}
              data-footprint-ring-role={segment.ringRole}
              x1={segment.start.x}
              y1={segment.start.y}
              x2={segment.end.x}
              y2={segment.end.y}
              className="shell-outline"
              strokeWidth={(interactionMode === 'viewing' ? 4.5 : 3) / scale}
            />)}
            {exteriorOpeningPlans.map((plan) => <line
              key={`gap-${plan.opening.id}`}
              data-role={plan.role === 'entrance' ? 'storefront-opening-gap' : 'service-opening-gap'}
              data-exterior-opening-mark={plan.mark}
              data-exterior-zone-id={plan.zoneId}
              data-boundary-edge-id={plan.gap.boundaryEdgeId}
              data-footprint-ring-id={plan.gap.ringId}
              data-footprint-ring-role={plan.gap.ringRole}
              x1={plan.gap.start.x}
              y1={plan.gap.start.y}
              x2={plan.gap.end.x}
              y2={plan.gap.end.y}
              stroke="none"
            />)}
          </g> : footprintGeometry.valid && legacyShellEditingAvailable
            ? <polygon points={shellPoints} className="shell-outline" strokeWidth={(interactionMode === 'viewing' ? 4.5 : 3) / scale} />
            : footprintGeometry.valid ? <path
                d={footprintPath}
                className="shell-outline"
                data-role="v4-footprint-outline"
                fill="none"
                fillRule="evenodd"
                strokeWidth={(interactionMode === 'viewing' ? 4.5 : 3) / scale}
                pointerEvents="none"
                aria-hidden="true"
              /> : null}
          {tenantContextDisplay && <TenantContextOverlay display={tenantContextDisplay} activeLevelId={activeLevelId} scale={scale}/>}
          {/* 選択寸法の前景表示：外周線に文字を遮らせず、選択枠・操作ハンドルは元の描画順を維持。
              分割した枠と文字の fit extent の和集合、基準位置、文字寸法は従来と同じ。 */}
          {viewSettings.layers.fixtures && selection?.type === 'fixture' && (() => {
            const fixture = fixtures.find((f) => f.id === selection.id);
            if (!fixture) return null;
            return <SelectedFixtureDimensionLabel2D key={fixture.id} fixture={fixture} view={view} zoneLabels={zoneLabelLayouts} fixtures={fixtures}/>;
          })()}
          {shellEditMode && legacyShellEditingAvailable && !readOnly && !sharedStructureReadOnly && <g data-shell-edit-controls="true">
            <polygon
              points={shellPoints}
              className="shell-edit-outline"
              fill="none"
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
              aria-hidden="true"
            />
            {showShellVertexHandles && shellGeometry.map((point, edgeIndex) => {
              if (!canShowShellEdgeInsertHandle(shellGeometry, edgeIndex, scale)) return null;
              const end = shellGeometry[(edgeIndex + 1) % shellGeometry.length];
              const mx = (point.x + end.x) / 2;
              const my = (point.y + end.y) / 2;
              const hitRadius = SHELL_VERTEX_HIT_PX / scale / 2;
              const visualSize = SHELL_EDGE_VISUAL_PX / scale;
              return <g
                key={`shell-edge-${edgeIndex}`}
                data-shell-edge-insert={edgeIndex}
                data-shell-edge-hit-px={SHELL_VERTEX_HIT_PX}
                style={{ cursor: 'copy' }}
                onPointerDown={(event) => handleShellEdgePointerDown(event, edgeIndex)}
              >
                <circle cx={mx} cy={my} r={hitRadius} fill="transparent" pointerEvents="all" />
                <rect
                  x={mx - visualSize / 2}
                  y={my - visualSize / 2}
                  width={visualSize}
                  height={visualSize}
                  rx={visualSize * 0.14}
                  className="shell-edge-insert-handle"
                  strokeWidth={1.15}
                  vectorEffect="non-scaling-stroke"
                  transform={`rotate(45 ${mx} ${my})`}
                  pointerEvents="none"
                />
                <path
                  d={`M ${mx - visualSize * 0.22} ${my} H ${mx + visualSize * 0.22} M ${mx} ${my - visualSize * 0.22} V ${my + visualSize * 0.22}`}
                  className="shell-edge-insert-plus"
                  strokeWidth={0.95}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              </g>;
            })}
            {showShellVertexHandles && shellGeometry.map((point, vertexIndex) => (
              <g
                key={`shell-vertex-${vertexIndex}`}
                data-shell-vertex={vertexIndex}
                data-shell-vertex-visual-px={SHELL_VERTEX_VISUAL_PX}
                data-shell-vertex-hit-px={SHELL_VERTEX_HIT_PX}
                style={{ cursor: 'crosshair' }}
                onPointerDown={(event) => handleShellVertexPointerDown(event, vertexIndex)}
              >
                <circle cx={point.x} cy={point.y} r={SHELL_VERTEX_HIT_PX / scale / 2} fill="transparent" pointerEvents="all" />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={SHELL_VERTEX_VISUAL_PX / scale / 2}
                  className="shell-vertex-handle"
                  strokeWidth={1.35}
                  vectorEffect="non-scaling-stroke"
                  pointerEvents="none"
                />
              </g>
            ))}
          </g>}
          {marquee && <rect
            x={marquee.x}
            y={marquee.y}
            width={marquee.width}
            height={marquee.depth}
            fill={marquee.crossing ? '#4f8cff' : '#43d8b4'}
            fillOpacity={0.14}
            stroke={marquee.crossing ? '#78a8ff' : '#43d8b4'}
            strokeDasharray={marquee.crossing ? `${3 / scale} ${3 / scale}` : undefined}
            strokeWidth={1.3 / scale}
            pointerEvents="none"
          />}
          {viewSettings.layers.annotations && <g
            data-role="street-annotation"
            data-fit-extent="true"
            data-annotation-lod={planAnnotationLod.name}
            data-source-lines={JSON.stringify(exteriorAnnotationLayout.street.sourceLines)}
            data-annotation-x={exteriorAnnotationLayout.street.bounds.x}
            data-annotation-y={exteriorAnnotationLayout.street.bounds.y}
            data-annotation-width={exteriorAnnotationLayout.street.bounds.width}
            data-annotation-depth={exteriorAnnotationLayout.street.bounds.depth}
            pointerEvents="none"
            aria-hidden="true"
          >
            {exteriorAnnotationLayout.street.lines.map((line, index) => <text
              key={`${index}-${line}`}
              x={exteriorAnnotationLayout.street.baselines[index].x}
              y={exteriorAnnotationLayout.street.baselines[index].y}
              className={index === 0 ? 'street-label' : 'street-label street-label-detail'}
              data-screen-font-px={index === 0 ? 13 : 11}
              fontSize={(index === 0 ? 13 : 11) / scale}
            >{line}</text>)}
          </g>}
          {floorPointPilot&&<FloorPointPilotGhost session={floorPointPilot} scale={scale}/>}
        </g>
      </svg>
      {floorPointPilot&&<FloorPointPilotControls key={floorPointPilot.presetId} session={floorPointPilot}/>}

      <div className="editor2d-tools" role="toolbar" aria-label="2D表示・スナップ設定">
        <MobileFootprintTools2D active={!!footprintDraft||shellEditMode||footprintCommitPending}>
        <button
          type="button"
          data-footprint-outer-toggle="true"
          className={footprintDraft?.mode === 'outer' ? 'icon-tool active footprint-author-tool' : 'icon-tool footprint-author-tool'}
          title="現在階に建物の外周を追加（O）— 3点以上をクリック、始点またはEnterで確定。Shiftで直交"
          aria-label="現在階に外周リングを追加"
          aria-keyshortcuts="O"
          aria-pressed={footprintDraft?.mode === 'outer'}
          disabled={readOnly || footprintCommitPending || !footprintGeometry.valid}
          onClick={() => beginFootprintDraft('outer')}
        >
          <span className="footprint-author-label" aria-hidden="true">外周</span>
          <kbd className="tool-shortcut" aria-hidden="true">O</kbd>
        </button>
        <button
          type="button"
          data-footprint-hole-toggle="true"
          className={footprintDraft?.mode === 'hole' ? 'icon-tool active footprint-author-tool hole' : 'icon-tool footprint-author-tool hole'}
          title="現在階に中庭・吹抜けなどの穴を追加（H）— 外周内で3点以上をクリック。Shiftで直交"
          aria-label="現在階に穴リングを追加"
          aria-keyshortcuts="H"
          aria-pressed={footprintDraft?.mode === 'hole'}
          disabled={readOnly || footprintCommitPending || !footprintGeometry.valid}
          onClick={() => beginFootprintDraft('hole')}
        >
          <span className="footprint-author-label" aria-hidden="true">穴</span>
          <kbd className="tool-shortcut" aria-hidden="true">H</kbd>
        </button>
        <button
          type="button"
          data-shell-edit-toggle="true"
          className={shellEditMode ? 'icon-tool active' : 'icon-tool'}
          title={!legacyShellEditingAvailable
            ? '複数棟・中庭・階別外形は単一リング編集で安全に変更できません'
            : sharedStructureReadOnly ? 'ロック階があるため全館共通の外形は編集できません' : '建物外形をキャンバス編集 (B)'}
          aria-label={`建物外形をキャンバス編集${!legacyShellEditingAvailable ? '、複雑v4外形では使用不可' : ''}`}
          aria-describedby={!legacyShellEditingAvailable ? shellEditDisabledReasonId : undefined}
          aria-keyshortcuts="B"
          aria-pressed={shellEditMode}
          disabled={readOnly || sharedStructureReadOnly || !legacyShellEditingAvailable}
          onClick={toggleShellEditMode}
        >
          <span aria-hidden="true">◇</span>
        </button>
        </MobileFootprintTools2D>
        <button type="button" className={snapEnabled ? 'icon-tool active' : 'icon-tool'} title={readOnly ? '閲覧専用ではスナップを使用しません' : `マグネット: 端・中心 / グリッド ${snapStep}m`} aria-label={`マグネットスナップ、グリッド間隔${snapStep}メートル`} aria-pressed={snapEnabled} disabled={readOnly} onClick={onToggleSnap}>
          <Magnet size={15} aria-hidden="true" />
        </button>
        <button type="button" className={showGrid ? 'icon-tool active' : 'icon-tool'} title="グリッド表示" aria-label="グリッド表示" aria-pressed={showGrid} onClick={onToggleGrid}>
          <Grid3X3 size={15} aria-hidden="true" />
        </button>
        <button type="button" className="icon-tool" title="縮小" aria-label="図面を縮小" onClick={() => zoomBy(1 / 1.25)}>
          <ZoomOut size={15} aria-hidden="true" />
        </button>
        <button type="button" className="icon-tool" title="拡大" aria-label="図面を拡大" onClick={() => zoomBy(1.25)}>
          <ZoomIn size={15} aria-hidden="true" />
        </button>
        <button type="button" className="icon-tool" title="全体表示" aria-label="図面全体を表示" onClick={fitView}>
          <Crosshair size={15} aria-hidden="true" />
        </button>
        {overlapSource && <button type="button" ref={overlapButtonRef}
          className={overlapOpen ? 'icon-tool active fixture-overlap-tool' : 'icon-tool fixture-overlap-tool'}
          aria-label="選択什器に重なる什器を選択" aria-expanded={overlapOpen} aria-controls={overlapPanelId}
          title="選択什器を拡大（F）・図面上で重なる別の什器を選択（図面の変更なし）"
          onClick={() => overlapOpen ? closeOverlapPanel() : setOverlapSourceId(overlapSource.id)}>
          重なり
        </button>}
      </div>
      {overlapSource && <div id={overlapPanelId} ref={overlapPanelRef} className="fixture-overlap-panel"
        role="region" aria-label="選択中の重なり什器" tabIndex={-1} hidden={!overlapOpen}
        data-overlap-source-id={overlapSource.id}
        onKeyDown={event => {
          // Picker focus must never invoke App-level Delete/nudge/rotate/Undo shortcuts.
          event.stopPropagation();
          if (event.key === 'Escape') { event.preventDefault(); closeOverlapPanel(true); }
        }}>
        <div className="fixture-overlap-heading">
          <strong>重なり候補 {overlapCandidates.length}件</strong>
          <button type="button" className="icon-tool" aria-label="重なり候補を閉じる" onClick={() => closeOverlapPanel(true)}>×</button>
        </div>
        <p>選択中：{overlapSource.name}</p>
        {focusSource && <button type="button" className="icon-tool fixture-overlap-tool" style={{width:'100%',minHeight:44}}
          aria-label="選択什器を拡大" aria-keyshortcuts="F" title="選択什器の外形を画面中央に表示（F、図面の変更なし）"
          onClick={focusSelectedFixture}>選択什器を拡大 (F)</button>}
        <p>平面外形・登録参照のみ。支持有効性や施工条件の確認ではありません。</p>
        {overlapCandidates.length === 0 ? <p role="status">図面上で重なる別の什器はありません。</p> :
          <ul>{overlapCandidates.map(({ fixture, relation }) => <li key={fixture.id}>
            <button type="button" data-overlap-candidate-id={fixture.id}
              aria-label={overlapFixtureAriaLabel(fixture)}
              onClick={() => {
                closeOverlapPanel();
                setRotationFixtureId(null);
                onSelect({ type: 'fixture', id: fixture.id });
                svgRef.current?.focus({ preventScroll: true });
              }}>
              <strong>{fixture.name}</strong>
              <small>{overlapRelationLabel[relation]} · <span data-role="overlap-fixture-dimensions">{formatOverlapFixtureDimensions(fixture)}</span>{fixture.locked ? ' · ロック中' : ''}{fixture.phase === 'demolish' ? ' · 撤去' : ''}</small>
              <small>{overlapFixtureModelLabel(fixture)?`型番: ${overlapFixtureModelLabel(fixture)} · `:''}登録ID: {fixture.id}</small>
            </button>
          </li>)}</ul>}
      </div>}

      <form
        className="footprint-numeric-entry"
        data-footprint-numeric-entry="true"
        aria-label="外形の数値作図"
        aria-describedby={footprintNumericFeedbackId}
        hidden={!footprintDraft}
        noValidate
        onSubmit={addFootprintNumericVertex}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          cancelFootprintDraft();
        }}
      >
        <div className="footprint-numeric-heading">
          <strong>次辺を数値作図</strong>
          <span>1 mm量子化</span>
        </div>
        <div className="footprint-numeric-fields">
          <label>
            <span>長さ <b>mm</b></span>
            <input
              ref={footprintLengthInputRef}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={footprintLengthMmInput}
              placeholder="例 2500"
              aria-label="次辺の長さ、ミリメートル"
              aria-keyshortcuts="Enter Escape"
              aria-invalid={footprintNumericErrorField === 'length' || footprintNumericErrorField === 'point' || undefined}
              data-footprint-numeric-key-handler="explicit"
              disabled={!footprintDraft || footprintDraft.points.length === 0 || footprintCommitPending}
              onKeyDown={handleFootprintNumericInputKeyDown}
              onChange={(event) => {
                setFootprintLengthMmInput(event.target.value);
                setFootprintNumericErrorField(null);
                setFootprintNumericFeedback(null);
              }}
            />
          </label>
          <label>
            <span>角度 <b>°</b></span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={footprintAngleInput}
              placeholder="例 90"
              aria-label="次辺の平面角度、度"
              aria-keyshortcuts="Enter Escape"
              aria-invalid={footprintNumericErrorField === 'angle' || footprintNumericErrorField === 'point' || undefined}
              data-footprint-numeric-key-handler="explicit"
              disabled={!footprintDraft || footprintDraft.points.length === 0 || footprintCommitPending}
              onKeyDown={handleFootprintNumericInputKeyDown}
              onChange={(event) => {
                setFootprintAngleInput(event.target.value);
                setFootprintNumericErrorField(null);
                setFootprintNumericFeedback(null);
              }}
            />
          </label>
          <button
            type="submit"
            className="footprint-numeric-apply"
            aria-label="数値を適用して次頂点を追加"
            aria-keyshortcuts="Enter"
            disabled={!footprintDraft || footprintDraft.points.length === 0 || footprintCommitPending}
          >次点を追加 <kbd aria-hidden="true">Enter</kbd></button>
        </div>
        <p
          id={footprintNumericFeedbackId}
          className={footprintNumericErrorField ? 'footprint-numeric-feedback is-error' : 'footprint-numeric-feedback'}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {!footprintDraft || footprintDraft.points.length === 0
            ? '初点をキャンバスでクリックすると入力できます'
            : footprintNumericFeedback ?? '角度は右向き0°・上向き90°（−360°〜360°）'}
        </p>
      </form>

      <div className={`editor2d-status${footprintDraft ? ' is-footprint-drafting' : ''}`} id={statusId} role="status">
        {footprintDraft ? <>
          <span className="editor2d-footprint-draft-hint">
            {footprintDraft.mode === 'outer' ? '外周' : '穴'} · {footprintDraft.points.length}点
          </span>
          <span className="dim">｜Shift直交｜Enter確定｜BS戻す｜Esc取消</span>
        </> : <>
          <CursorReadout2D
            ref={cursorReadoutRef}
            formatter={cursorStatusText}
            marqueeText={marquee
              ? `${marquee.crossing ? '交差選択（触れた要素）' : '囲い選択（完全に含む要素）'} / ${marquee.width.toFixed(2)} × ${marquee.depth.toFixed(2)}m`
              : undefined}
          />
          <span className="dim editor2d-status-desktop">｜ズーム {Math.round(scale)}px/m｜{readOnly ? 'ドラッグ:範囲選択 / Alt・Space:パン' : 'ドラッグ:選択 / 右→左:交差選択 / Alt・Space:パン'}</span>
          <span className="dim editor2d-status-mobile">｜{Math.round(scale)}px/m｜0:全体｜Alt:パン</span>
          {resizeStatusHint && <span className="editor2d-resize-hint">｜{resizeStatusHint}</span>}
          {shellStatusHint && <span className="editor2d-shell-hint">｜{shellStatusHint}</span>}
          {shellEditFeedback && <span className="editor2d-shell-error">｜{shellEditFeedback}</span>}
        </>}
        {footprintDraftFeedback && <span
          className="editor2d-footprint-draft-feedback"
          title={footprintDraftFeedback}
        >｜{compactFootprintDraftFeedback2D(footprintDraftFeedback)}</span>}
        {!legacyShellEditingAvailable && <span
          id={shellEditDisabledReasonId}
          className={`editor2d-shell-lock-hint${footprintDraft ? ' sr-only' : ''}`}
        >
          {footprintGeometry.valid
            ? '｜複雑v4外形: 単一外周編集(B)は無効。外周追加(O)・穴追加(H)は現在階へ安全に作図可能'
            : `｜外形v4をfail-closedで拒否: ${footprintGeometry.issueCodes.join(' / ')}`}
        </span>}
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {footprintDraft
          ? `現在階のみの${footprintDraft.mode === 'outer' ? '外周' : '穴'}作図、${footprintDraft.points.length}点。${footprintDraftEdges.length > 0 ? `最新確定辺は${footprintDraftEdges[footprintDraftEdges.length - 1].lengthLabel}、角度${footprintDraftEdges[footprintDraftEdges.length - 1].angleDegrees.toFixed(1)}度。` : ''}クリックで頂点追加、Shiftで直交、始点またはキャンバス上のEnterで確定、Backspaceで1点戻す、Escapeで取消。初点の後は長さミリメートルと角度を入力し、適用または入力欄のEnterで次頂点を追加できます。${snapEnabled ? `グリッド${Math.round(snapStep * 1_000)}ミリメートル。` : '自由座標は10ミリメートル単位。'}${footprintNumericFeedback ?? ''}${footprintDraftFeedback ?? ''}`
          : footprintDraftFeedback ?? ''}
      </div>
    </div>
  );
}

function FixturePlanSymbol({ fixture, fixtures, scale, bkwHostValid,refrigeration,bwWidth,checkoutProofer,bs096,sar350,kzBoard,treNb,hr120bt,mrycl06,mbk4,mihl10,mrs060,mpr3,vtb20,nkb120,cutaway }: { fixture: Fixture; fixtures: Fixture[]; scale: number; bkwHostValid:boolean; refrigeration:ReturnType<typeof strictRefrigerationDrawingReference>; bwWidth:ReturnType<typeof bwWidthDrawingReference>; checkoutProofer:ReturnType<typeof checkoutProoferDrawingReference>; bs096:ReturnType<typeof bs096DrawingReference>; sar350:ReturnType<typeof sar350tvcDrawingReference>; kzBoard:ReturnType<typeof kzBoardDrawingReference>; treNb:ReturnType<typeof treWtNbDrawingReference>; hr120bt:ReturnType<typeof hr120btDrawingReference>; mrycl06:ReturnType<typeof mrycl06DrawingReference>; mbk4:ReturnType<typeof mbk4DrawingReference>; mihl10:ReturnType<typeof mihl10DrawingReference>; mrs060:ReturnType<typeof mrs060DrawingReference>; mpr3:ReturnType<typeof mpr3DrawingReference>; vtb20:ReturnType<typeof vtb20DrawingReference>; nkb120:ReturnType<typeof nkb120DrawingReference>; cutaway:ReturnType<typeof checkoutCutawayDrawingReference> }) {
  if (Math.min(fixture.width, fixture.depth) * scale < 12) return null;
  const { x, y, width, depth } = fixture;
  const cx = x + width / 2;
  const cy = y + depth / 2;
  const inset = Math.max(0.01, Math.min(0.08, width * 0.16, depth * 0.16));
  const strokeWidth = 0.75 / scale;
  const shared = { fill: 'none', stroke: '#26312d', strokeWidth } as const;
  const markerRadius = Math.max(1.5 / scale, Math.min(width, depth) * 0.08);
  const symbol = fixture.shapeKey ?? fixture.kind;
  if(cutaway){
    if(!cutaway.valid||nkb120||vtb20||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=checkoutCutawayPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <line data-role="fixture-cutaway-step-split" data-reference-kind="estimated-cutaway-model-projection" strokeDasharray={`${2/scale} ${1/scale}`} {...p.split}/>
      <line data-role="fixture-cutaway-rear-cap" data-reference-kind="estimated-cutaway-model-projection" strokeDasharray={`${2/scale} ${1/scale}`} {...p.cap}/>
    </g>;
  }
  if(nkb120){
    if(!nkb120.valid||vtb20||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=nkb120PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-nkb120-tray-projection" data-reference-kind="stacked-box-trays-d320-estimated-width-position" strokeDasharray={`${2/scale} ${1/scale}`} {...p.tray}/>
      {p.posts.map((r,i)=><rect key={i} data-role="fixture-nkb120-rear-post" data-reference-kind="estimated-open-back-post" {...r}/>)}
      {p.tracks.map((r,i)=><rect key={i} data-role="fixture-nkb120-closed-door-track" data-reference-kind="estimated-closed-sliding-door-projection" {...r}/>)}
    </g>;
  }
  if(vtb20){
    if(!vtb20.valid||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=vtb20PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-vtb20-body" data-reference-kind="manufacturer-nominal-body-projection" {...p.body}/>
      <rect data-role="fixture-vtb20-front-outlet" data-reference-kind="source-front-bracket-and-schematic-outlet" {...p.outlet}/>
      <rect data-role="fixture-vtb20-rear-estimate" data-reference-kind="rear-projection-estimated-not-sweep" strokeDasharray={`${2/scale} ${1/scale}`} {...p.rear}/>
    </g>;
  }
  if(mpr3){
    if(!mpr3.valid||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=mpr3PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-mpr3-deck-reference" data-reference-kind="schematic-open-grate-not-support" {...p.deck}/>
      {p.cage.map((l,i)=><line key={i} data-role="fixture-mpr3-three-side-cage" data-reference-kind="schematic-static-not-sweep" {...l}/>)}
      <line data-role="fixture-mpr3-closed-bar" data-reference-kind="overhead-static-reference" strokeDasharray={`${2/scale} ${1/scale}`} {...p.bar}/>
      {p.grate.map((l,i)=><line key={i} data-role="fixture-mpr3-grate-schematic" {...l}/>)}
    </g>;
  }
  if(mrs060){
    if(!mrs060.valid||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=mrs060PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <rect data-role="fixture-mrs060-nominal-body-reference" {...p.body}/>
      <rect data-role="fixture-mrs060-rear-strip-reference" data-reference-kind="projection-envelope-only" strokeDasharray={`${2/scale} ${1/scale}`} {...p.rearStrip}/>
      <rect data-role="fixture-mrs060-front-strip-reference" data-reference-kind="projection-envelope-only" strokeDasharray={`${2/scale} ${1/scale}`} {...p.frontStrip}/>
      <line data-role="fixture-mrs060-door-reference" data-reference-kind="closed-reference" {...p.door}/>
    </g>;
  }
  if(mihl10){
    if(!mihl10.valid||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=mihl10PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <rect data-role="fixture-mihl10-nominal-body-reference" {...p.body}/>
      <rect data-role="fixture-mihl10-front-strip-reference" data-reference-kind="estimated-projection-envelope-only" strokeDasharray={`${2/scale} ${1/scale}`} {...p.frontStrip}/>
      <rect data-role="fixture-mihl10-plate-reference" {...p.plate}/>
      <rect data-role="fixture-mihl10-guard-reference" {...p.guard}/>
      {p.rings.map((a,i)=><ellipse key={i} data-role="fixture-mihl10-ring-reference" data-reference-kind="estimated-inactive-marking" strokeDasharray={`${2/scale} ${1/scale}`} {...a}/>)}
    </g>;
  }
  if(mbk4){
    if(!mbk4.valid||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <line data-role="fixture-mbk4-hidden-divider-reference" data-reference-kind="occluded-under-top" strokeDasharray={`${2/scale} ${1/scale}`} {...mbk4PlanMarks(cx,cy,width,depth)}/>
    </g>;
  }
  if(mrycl06){
    if(!mrycl06.valid||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      {mrycl06PlanMarks(cx,cy,width,depth).map((p,i)=><ellipse key={i} data-role="fixture-mrycl06-closed-shutter-reference" data-reference-kind="closed-cover-estimated" strokeDasharray={`${2/scale} ${1/scale}`} {...p}/>)}
    </g>;
  }
  if(hr120bt){
    if(!hr120bt.valid||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=hr120btPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <rect data-role="fixture-hr120bt-nominal-body-reference" data-reference-kind="nominal-body" {...p.body}/>
      <rect data-role="fixture-hr120bt-handle-strip-reference" data-reference-kind="projection-envelope-only" strokeDasharray={`${2/scale} ${1/scale}`} {...p.frontStrip}/>
    </g>;
  }
  if(treNb){
    if(!treNb.valid||!treNb.details||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=treWtNbPlanMarks(cx,cy,width,depth,treNb.details).top;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}><rect data-role="fixture-tre-nb-top-reference" data-reference-kind="schematic-visible-top-only" strokeDasharray={`${2/scale} ${1/scale}`} {...p}/></g>;
  }
  if(kzBoard){
    if(!kzBoard.valid||!kzBoard.details||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=kzBoardPlanMarks(cx,cy,width,depth,kzBoard.details);
    const black=kzBoard.details.id==='storeexpress-61-535-29-1-black-board-double';
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared} stroke={black?KZ_BOARD_BLACK_GLYPH_STROKE:shared.stroke}>
      {p.stages.map((b,i)=><rect key={i} data-role="fixture-kz-board-stage-reference" data-reference-kind="independent-static-approximation" {...b}/>)}
      {p.posts.map((b,i)=><rect key={i} data-role="fixture-kz-board-post-reference" data-reference-kind="independent-static-approximation" {...b}/>)}
      <rect data-role="fixture-kz-board-solid-panel-reference" data-reference-kind="independent-static-approximation" {...p.board}/>
    </g>;
  }
  if(sar350){
    if(!sar350.valid||bs096||checkoutProofer||bwWidth||refrigeration)return null;
    const p=sar350tvcPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      {p.sideGlass.map((g,i)=><line key={i} data-role="fixture-sar350-side-glass-reference" data-reference-kind="independent-static-approximation" {...g}/>)}
      <line data-role="fixture-sar350-rear-band-reference" data-reference-kind="independent-static-approximation" {...p.rearBand}/>
      <line data-role="fixture-sar350-shelf-projection-reference" data-reference-kind="independent-static-approximation" data-reference-shelf-count="3" strokeDasharray={`${2/scale} ${1/scale}`} {...p.shelfProjection}/>
    </g>;
  }
  if(bs096){
    if(!bs096.valid||!bs096.details||checkoutProofer||bwWidth||refrigeration)return null;
    const {backguard,bowls,drains}=bs096PlanMarks(cx,cy,width,depth,bs096.details);
    const dx=width*20/900,dy=depth*20/600;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <rect data-role="fixture-bs096-backguard-reference" data-reference-kind="independent-static-approximation" {...backguard}/>
      {bowls.map((b,i)=><rect key={i} data-role="fixture-bs096-bowl-reference" data-reference-kind="independent-static-approximation" {...b}/>)}
      {drains.map((d,i)=><g key={i}><line data-role="fixture-bs096-drain-center-reference" data-reference-kind="schematic-center-only" x1={d.x-dx} y1={d.y} x2={d.x+dx} y2={d.y}/><line data-role="fixture-bs096-drain-center-reference" data-reference-kind="schematic-center-only" x1={d.x} y1={d.y-dy} x2={d.x} y2={d.y+dy}/></g>)}
    </g>;
  }
  if(checkoutProofer){
    if(!checkoutProofer.valid||bwWidth||refrigeration)return null;
    const p=checkoutProoferPlanMarks(cx,cy,width,depth,checkoutProofer.details);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {p.staffEdge?<line data-role="fixture-checkout-flat-staff-edge-reference" data-reference-kind="open-storage-facing-reference" strokeDasharray={`${2/scale} ${1/scale}`} {...p.staffEdge}/>:<>
       <rect data-role="fixture-mbkh-body-reference" data-reference-kind="nominal-body" {...p.body!}/>
       <rect data-role="fixture-mbkh-front-strip-reference" data-reference-kind="not-support-plane" strokeDasharray={`${2/scale} ${1/scale}`} {...p.frontStrip!}/>
      </>}
    </g>;
  }
  if(bwWidth){
    if(!bwWidth.valid||refrigeration)return null;
    const {backguard,flatDeck}=bwWidthPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-bw-width-backguard-reference" data-reference-kind="independent-static-approximation" {...backguard}/>
      <rect data-role="fixture-bw-width-flat-deck-reference" data-reference-kind="independent-geometry-not-support" strokeDasharray={`${2/scale} ${1/scale}`} {...flatDeck}/>
    </g>;
  }
  if(refrigeration){
    if(!refrigeration.valid)return null;
    const {body,frontStrip}=refrigerationPlanMarks(cx,cy,width,depth,refrigeration.details);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-refrigeration-body-reference" data-reference-kind="nominal-body" {...body}/>
      <rect data-role="fixture-refrigeration-front-projection-reference" data-reference-kind="not-support-plane" strokeDasharray={`${2/scale} ${1/scale}`} {...frontStrip}/>
    </g>;
  }

  if (symbol === 'lateral-glass-showcase-closed') {
    const {lines,shelf}=lateralShowcasePlanMarks(cx,cy,width,depth,Math.min(width,depth)*scale>=144);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.9} {...shared}>
      {lines.map((line,i)=><line key={i} data-role={line.role} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={line.stroke}/>)}
      {shelf&&<rect data-role="fixture-lateral-shelf-reference" {...shelf}/>}
    </g>;
  }

  if(symbol==='dining-table-rounded-splayed'&&fixture.assetPresetId==='ikea-vedbo-10417456-white'){
    const {top}=vedboPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-vedbo-rounded-top-reference" data-reference-kind="independent-static-approximation" {...top} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  if (isTableOnlyFixture(fixture)) {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.72} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} rx={1 / scale} />
    </g>;
  }
  if (symbol === 'chair-counter-high') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}><rect x={x+width*.05} y={y+depth*.15} width={width*.9} height={depth*(340/420)} rx={markerRadius*.7}/><path d={`M${x+width*.06},${y+depth*.08} Q${cx},${y} ${x+width*.94},${y+depth*.08}`}/></g>;
  }
  if (fixture.kind === 'chair') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} rx={markerRadius * .45} />
      <rect x={x + inset} y={y + depth * .76} width={width - inset * 2} height={depth * .12} rx={1 / scale} />
    </g>;
  }
  if (fixture.kind === 'table2' || fixture.kind === 'table4' || symbol === 'table-light') {
    const sideSeatW = Math.max(3 / scale, width * 0.14);
    const sideSeatD = Math.max(4 / scale, depth * 0.32);
    const endSeatW = Math.max(4 / scale, width * 0.28);
    const endSeatD = Math.max(3 / scale, depth * 0.14);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.72} {...shared}>
      <rect x={x + width * 0.16} y={y + depth * 0.18} width={width * 0.68} height={depth * 0.64} rx={Math.min(width, depth) * 0.12} />
      <rect x={x + inset * 0.35} y={cy - sideSeatD / 2} width={sideSeatW} height={sideSeatD} rx={2 / scale} fill="#f3e7d2" fillOpacity={0.42} />
      <rect x={x + width - inset * 0.35 - sideSeatW} y={cy - sideSeatD / 2} width={sideSeatW} height={sideSeatD} rx={2 / scale} fill="#f3e7d2" fillOpacity={0.42} />
      {fixture.kind === 'table4' && <>
        <rect x={cx - endSeatW / 2} y={y + inset * 0.35} width={endSeatW} height={endSeatD} rx={2 / scale} fill="#f3e7d2" fillOpacity={0.42} />
        <rect x={cx - endSeatW / 2} y={y + depth - inset * 0.35 - endSeatD} width={endSeatW} height={endSeatD} rx={2 / scale} fill="#f3e7d2" fillOpacity={0.42} />
      </>}
    </g>;
  }

  if(symbol==='bookcase-six-bay-anchoring-reference'&&fixture.assetPresetId==='ikea-billy-80-202'){
    const {back}=billyPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <line data-role="fixture-billy-back-reference" data-reference-kind="independent-rear-board-not-anchor" {...back} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  // Upright KALLAX has a closed top board: do not draw hidden bay or anchoring geometry.
  if(symbol==='shelf-cube-eight-open-upright')return null;

  if(symbol==='baby-seat-wall-open-reference'){
    if(!bkw62kOpenNominal(fixture)||!bkwHostValid)return null;
    const {back,seat,guardLines,frontCover}=bkw62kPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-bkw62k-back-reference" data-reference-kind="static-visual-not-restraint" {...back}/>
      <rect data-role="fixture-bkw62k-seat-reference" data-reference-kind="static-visual-not-restraint" {...seat}/>
      {guardLines.map((line,i)=><line key={i} data-role="fixture-bkw62k-guard-reference" data-reference-kind="static-visual-not-restraint" {...line}/>)}
      <rect data-role="fixture-bkw62k-front-cover-reference" data-reference-kind="static-visual-not-restraint" {...frontCover}/>
    </g>;
  }
  // Closed opaque top: do not draw concealed shelves, hinges, pull or swing from overhead.
  if(symbol==='cleaning-locker-single-door-closed')return null;
  if(symbol==='basket-stand-three-tier-open'){
    if(!basketStandNominal(fixture))return null;
    const {basket,gridLines,feet}=netBasketStandPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-netbasket-projection-reference" data-reference-kind="schematic-overlapping-three-baskets" data-basket-count="3" {...basket}/>
      {gridLines.map((line,i)=><line key={i} data-role="fixture-netbasket-schematic-wire" {...line}/>)}
      {feet.map((foot,i)=><rect key={i} data-role="fixture-netbasket-foot-reference" data-reference-kind="stationary-approximate" {...foot}/>)}
    </g>;
  }
  if(symbol==='chest-freezer-lid-closed'){
    if(!jcmc310ClosedNominal(fixture))return null;
    const {lid,hinges}=jcmc310PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-jcmc-lid-reference" data-reference-kind="opaque-closed-not-support" {...lid}/>
      {hinges.map((hinge,i)=><rect key={i} data-role="fixture-jcmc-hinge-reference" data-reference-kind="static-approximate" {...hinge}/>)}
    </g>;
  }
  if(symbol==='wire-wagon-single-lowest-reference'){
    if(!wireWagonNominal(fixture))return null;
    const {shelf,gridLines}=wireWagonPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-wirewagon-shelf-reference" data-reference-kind="schematic-lowest-shelf-projection-not-wire-spacing" {...shelf}/>
      {gridLines.map((line,i)=><line key={i} data-role="fixture-wirewagon-schematic-wire" {...line}/>)}
    </g>;
  }

  if(symbol==='coffee-grinder-empty-hopper-static'){
    if(!hasValidMod2Support(fixture,fixtures))return null;
    const {hopper,tray,bezel}=mod2PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <ellipse data-role="fixture-mod2-hopper-reference" data-reference-kind="static-approximation" {...hopper}/>
      <ellipse data-role="fixture-mod2-tray-reference" data-reference-kind="static-approximation" {...tray}/>
      <rect data-role="fixture-mod2-bezel-reference" data-reference-kind="static-approximation" {...bezel}/>
    </g>;
  }
  if(symbol==='espresso-two-group-static'&&hasValidCimbaliM26Support(fixture,fixtures)){
    const {body,handles,cupTable,cupRail}=cimbaliM26PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-cimbali-body-reference" data-reference-kind="independent-fixed-reference" {...body}/>
      {handles.map((handle,i)=><rect key={i} data-role="fixture-cimbali-handle-reference" data-reference-kind="independent-projection" {...handle}/>)}
      <rect data-role="fixture-cimbali-cup-table-reference" data-reference-kind="not-support-plane" {...cupTable}/>
      {cupRail.map((rail,i)=><rect key={i} data-role="fixture-cimbali-cup-rail-reference" data-reference-kind="not-support-plane" {...rail}/>)}
    </g>;
  }
  if(symbol==='combi-oven-static-glass-closed'&&hasValidSsc05msdSupport(fixture,fixtures)){
    const {body,handle,sideValve,topCaps}=ssc05msdPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-ssc-body-reference" data-reference-kind="independent-fixed-reference" {...body}/>
      <rect data-role="fixture-ssc-handle-reference" {...handle}/>
      <rect data-role="fixture-ssc-valve-reference" data-reference-kind="static-not-utility" {...sideValve}/>
      {topCaps.map((cap,i)=><ellipse key={i} data-role="fixture-ssc-top-cap-reference" data-reference-kind="static-not-utility" {...cap}/>)}
    </g>;
  }
  if(symbol==='showcase-three-glass-mirror-closed'&&agvG390xNominal(fixture)){
    const {body,handleStrip,handle,glass,mirror}=agvPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-agv-body-reference" {...body}/>
      <rect data-role="fixture-agv-handle-exclusion-reference" data-reference-kind="not-support-plane" {...handleStrip} strokeDasharray={`${3/scale} ${2/scale}`}/>
      <line data-role="fixture-agv-handle-reference" {...handle}/>
      {glass.map((line,i)=><line key={i} data-role="fixture-agv-glass-reference" data-reference-kind="independent-projection" {...line}/>)}
      <line data-role="fixture-agv-opaque-rear-reference" data-reference-kind="independent-projection-not-optical" {...mirror}/>
    </g>;
  }
  if(symbol==='gondola-single-mesh-base'&&zapA25706Nominal(fixture)){
    const {stage,priceRail,posts,mesh}=zapA25706PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-zap-stage-reference" data-reference-kind="independent-geometry-not-support" {...stage}/>
      <rect data-role="fixture-zap-price-rail-reference" data-reference-kind="independent-projection" {...priceRail}/>
      {posts.map((post,i)=><rect key={i} data-role="fixture-zap-post-reference" data-reference-kind="independent-projection" {...post}/>)}
      <line data-role="fixture-zap-mesh-reference" data-reference-kind="independent-projection" {...mesh}/>
    </g>;
  }
  if(symbol==='gondola-single-two-shelves'&&fixture.assetPresetId==='rakudana-fos-900-470-1500-single-2shelf'){
    const {base,upper,posts,back}=fosSinglePlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-fos-base-reference" data-reference-kind="not-support-plane" {...base}/>
      <rect data-role="fixture-fos-upper-shelves-reference" data-reference-kind="overlapping-projection-not-support-plane" data-reference-count="2" {...upper} strokeDasharray={`${3/scale} ${2/scale}`}/>
      {posts.map((post,i)=><rect key={i} data-role="fixture-fos-upright-reference" data-reference-kind="independent-static-approximation" {...post}/>)}
      <line data-role="fixture-fos-back-reference" data-reference-kind="independent-static-approximation" {...back}/>
    </g>;
  }
  if(symbol==='frameless-glass-counter-closed'&&fixture.assetPresetId==='chiyoda-epd0945c-m-closed'){
    const {stage,glass,lightBar}=epdPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-epd-stage-reference" data-reference-kind="independent-geometry-not-support" {...stage}/>
      {glass.map((line,i)=><line key={i} data-role="fixture-epd-glass-reference" data-reference-kind="independent-static-approximation" {...line}/>)}
      <line data-role="fixture-epd-off-light-bar-reference" data-reference-kind="static-off" {...lightBar}/>
    </g>;
  }
  if(symbol==='rack-five-level-open-medium'&&fixture.assetPresetId==='okamura-6h75lg-za75-single1240'){
    const {deck,posts}=okamura6hPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-6h-top-deck-reference" data-reference-kind="independent-geometry-not-support" {...deck}/>
      {posts.map((post,i)=><rect key={i} data-role="fixture-6h-post-reference" data-reference-kind="independent-static-approximation" {...post}/>)}
    </g>;
  }
  if(symbol==='cabinet-open-three-drawers'&&fixture.assetPresetId==='ikea-metod-h80-5-open-drawers'){
    const {rearPanel}=metodH80PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <line data-role="fixture-h80-rear-panel-reference" data-reference-kind="independent-projection-not-anchor" strokeDasharray={`${width*2/800} ${width/800}`} {...rearPanel}/>
    </g>;
  }
  if (fixture.kind === 'shelf' || fixture.kind === 'rack' || symbol === 'shelf-open' || symbol === 'shelf-gondola' || symbol === 'shelf-glass') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.68} {...shared}>
      <line x1={x + inset} y1={y + depth * 0.34} x2={x + width - inset} y2={y + depth * 0.34} />
      <line x1={x + inset} y1={y + depth * 0.66} x2={x + width - inset} y2={y + depth * 0.66} />
      <line x1={x + width * 0.12} y1={y + inset} x2={x + width * 0.12} y2={y + depth - inset} />
      <line x1={x + width * 0.88} y1={y + inset} x2={x + width * 0.88} y2={y + depth - inset} />
    </g>;
  }

  if(symbol==='sink-drainboard-right-backguard'&&fixture.assetPresetId==='maruzen-bsm1-126r-bg950'){
    const {backguard,bowl,drainboard,drainCenter}=bsm126rPlanMarks(cx,cy,width,depth);
    const dx=width*20/1200,dy=depth*20/600;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-bsm126r-backguard-reference" data-reference-kind="independent-static-approximation" {...backguard}/>
      <rect data-role="fixture-bsm126r-bowl-reference" data-reference-kind="independent-static-approximation" {...bowl}/>
      <rect data-role="fixture-bsm126r-drainboard-reference" data-reference-kind="not-support-plane" {...drainboard}/>
      <line data-role="fixture-bsm126r-drain-center-reference" data-reference-kind="schematic-center-only" x1={drainCenter.x-dx} y1={drainCenter.y} x2={drainCenter.x+dx} y2={drainCenter.y}/>
      <line data-role="fixture-bsm126r-drain-center-reference" data-reference-kind="schematic-center-only" x1={drainCenter.x} y1={drainCenter.y-dy} x2={drainCenter.x} y2={drainCenter.y+dy}/>
    </g>;
  }
  if(symbol==='coldtable-single-left-unit-closed'&&fixture.assetPresetId==='hoshizaki-ft90snj-handle626'){
    const {body,handleStrip,handle}=ft90PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-ft90-body-reference" data-reference-kind="independent-static-approximation" {...body}/>
      <rect data-role="fixture-ft90-handle-exclusion-reference" data-reference-kind="not-support-plane" strokeDasharray={`${width*2/900} ${width/900}`} {...handleStrip}/>
      <line data-role="fixture-ft90-handle-reference" data-reference-kind="independent-static-approximation" {...handle}/>
    </g>;
  }
  if(symbol==='worktable-backguard-shelf-open'&&fixture.assetPresetId==='maruzen-bw126-bg950'){
    const {backguard,flatDeck}=bw126PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-bw126-backguard-reference" data-reference-kind="independent-static-approximation" {...backguard}/>
      <rect data-role="fixture-bw126-flat-deck-reference" data-reference-kind="independent-geometry-not-support" strokeDasharray={`${width*2/1200} ${width/1200}`} {...flatDeck}/>
    </g>;
  }
  if(symbol==='sink-triple-backguard-open'&&fixture.assetPresetId==='tanico-tre3s120-bg1000'){
    const {backguard,bowls,drains}=tre3sPlanMarks(cx,cy,width,depth);
    const dx=width*20/1200,dy=depth*20/600;
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-tre3s-backguard-reference" data-reference-kind="independent-static-approximation" {...backguard}/>
      {bowls.map((bowl,i)=><rect key={i} data-role="fixture-tre3s-bowl-reference" data-reference-kind="independent-static-approximation" {...bowl}/>)}
      {drains.map((drain,i)=><g key={i}><line data-role="fixture-tre3s-drain-center-reference" data-reference-kind="schematic-center-only" x1={drain.x-dx} y1={drain.y} x2={drain.x+dx} y2={drain.y}/><line data-role="fixture-tre3s-drain-center-reference" data-reference-kind="schematic-center-only" x1={drain.x} y1={drain.y-dy} x2={drain.x} y2={drain.y+dy}/></g>)}
    </g>;
  }
  if (fixture.kind === 'sink' || symbol === 'sink-single' || symbol === 'sink-multi') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.74} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} rx={Math.min(width, depth) * 0.18} />
      <circle cx={cx} cy={cy} r={markerRadius * 0.55} />
      {symbol === 'sink-multi' && <line x1={cx} y1={y + inset} x2={cx} y2={y + depth - inset} />}
    </g>;
  }

  if (symbol === 'toilet-tankless-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}><rect x={x+width*.07} y={y+depth*.1} width={width*.86} height={depth*.84} rx={width*.4}/></g>;
  }
  if (fixture.kind === 'toilet') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x + width * 0.18} y={y + depth * 0.08} width={width * 0.64} height={depth * 0.24} rx={markerRadius * 0.45} />
      <ellipse cx={cx} cy={y + depth * 0.62} rx={width * 0.32} ry={depth * 0.28} />
      <ellipse cx={cx} cy={y + depth * 0.62} rx={width * 0.17} ry={depth * 0.15} />
      {/(?:バリアフリー|車椅子|手摺)/.test(fixture.name) && <>
        <line x1={x + width * 0.05} y1={y + depth * 0.32} x2={x + width * 0.05} y2={y + depth * 0.9} strokeWidth={1.5 / scale} />
        <line x1={x + width * 0.05} y1={y + depth * 0.9} x2={x + width * 0.38} y2={y + depth * 0.9} strokeWidth={1.5 / scale} />
      </>}
    </g>;
  }

  if (symbol === 'washbasin-vessel') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}><ellipse cx={cx} cy={cy} rx={width*.47} ry={depth*.47}/><ellipse cx={cx} cy={cy} rx={width*.39} ry={depth*.39}/><circle cx={cx} cy={cy} r={Math.min(width,depth)*.045}/></g>;
  }
  if (fixture.kind === 'washbasin') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} rx={Math.min(width, depth) * 0.24} />
      <ellipse cx={cx} cy={cy} rx={width * 0.23} ry={depth * 0.24} />
      <circle cx={cx} cy={cy} r={markerRadius * 0.35} />
      <line x1={cx} y1={y + inset} x2={cx} y2={y + depth * 0.28} />
    </g>;
  }

  if (symbol === 'electric-griddle-countertop') {
    // MEG-066 authored outline: normalized reference geometry only. Local -Y
    // is the front after the verified GLB's 180° correction. No service clearance.
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-meg-plate" x={cx-width*275/600} y={cy-depth*180/630} width={width*550/600} height={depth*470/630}/>
      <line data-role="fixture-meg-guard" x1={cx-width*275/600} y1={cy+depth*292.5/630} x2={cx+width*275/600} y2={cy+depth*292.5/630}/>
      {[-1,1].map(d=><line key={d} data-role="fixture-meg-guard" x1={cx+d*width*272.5/600} y1={cy-depth*180/630} x2={cx+d*width*272.5/600} y2={cy+depth*290/630}/>)}
      <rect data-role="fixture-meg-grease-opening" x={cx-width*50/600} y={cy-depth*254/630} width={width*100/600} height={depth*68/630}/>
      {[-1,1].map(d=><ellipse key={d} data-role="fixture-meg-control" cx={cx+d*width*171/600} cy={cy-depth*299/630} rx={width*14/600} ry={depth*9/630}/>)}
    </g>;
  }

  if(symbol==='gas-table-four-ring-backguard-nominal'&&fixture.assetPresetId==='maruzen-mgtx126f-backguard1000'){
    const {guard,large,small}=mgtxNominalPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-mgtx-backguard" data-reference-depth-mm="20" data-reference-kind="nominal-fixed-backguard" {...guard}/>
      {large.map((r,i)=><ellipse key={i} data-role="fixture-mgtx-visual-ring-large" data-reference-kind="nominal-visual-ring-only" {...r}/>)}
      {small.map((r,i)=><ellipse key={i} data-role="fixture-mgtx-visual-ring-small" data-reference-kind="nominal-visual-ring-only" {...r}/>)}
    </g>;
  }
  if (fixture.kind === 'stove' || symbol === 'stove-tabletop' || symbol === 'stove-range') {
    const radius = Math.max(1.5 / scale, Math.min(width, depth) * 0.12);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.74} {...shared}>
      {[0.3, 0.7].flatMap((px) => [0.32, 0.7].map((py) => <circle key={`${px}-${py}`} cx={x + width * px} cy={y + depth * py} r={radius} />))}
    </g>;
  }

  if(symbol==='cold-freezer-worktable-closed'&&fixture.assetPresetId==='hoshizaki-rft120mtcj-handle476'){
    const {deck,handleStrip,handles}=rftColdTablePlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-rft-deck" data-reference-depth-mm="450" data-reference-rear-offset-mm="13" data-reference-local="proportional-static-schematic" {...deck}/>
      <rect data-role="fixture-rft-handle-exclusion-reference" data-reference-depth-mm="26" data-reference-kind="not-support-plane" {...handleStrip} fill="#e9dfc5" fillOpacity={.35} strokeDasharray={`${3/scale} ${2/scale}`}/>
      {handles.map((line,i)=><line key={i} data-role="fixture-rft-handle-reference" data-reference-kind="independent-static-approximation" {...line}/>)}
    </g>;
  }
  if(symbol==='showcase-island-open-glass'&&fixture.assetPresetId==='panasonic-sar-es120fu-open-glass'){
    const {inner,glass,casters}=sarOpenGlassPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-sar-inner-tray" data-reference-width-mm="1090" data-reference-depth-mm="697" data-reference-kind="nominal-inner-tray-not-support" {...inner}/>
      {glass.map((line,i)=><line key={i} data-role="fixture-sar-glass-reference" data-reference-kind="independent-glass-centerline" {...line}/>)}
      {casters.map((caster,i)=><ellipse key={i} data-role="fixture-sar-caster-center-reference" data-reference-kind="nominal-center-schematic" {...caster} strokeDasharray={`${3/scale} ${2/scale}`} fill="none"/>)}
    </g>;
  }
  if(symbol==='blast-chiller-handleless-split-closed'&&fixture.assetPresetId==='fujimak-frbc121eb-closed'){
    const {frontBand,divider}=frbcClosedPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-frbc-front-cap-reference" data-reference-kind="independent-static-facade-projection" {...frontBand}/>
      <line data-role="fixture-frbc-facade-divider-projection-reference" data-reference-kind="independent-static-facade-projection" {...divider} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  if (fixture.kind === 'fridge' || fixture.kind === 'freezer' || symbol === 'fridge-vertical' || symbol === 'fridge-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.68} {...shared}>
      <line x1={cx} y1={y + inset} x2={cx} y2={y + depth - inset} />
      <line x1={cx - 2 / scale} y1={cy} x2={cx - 2 / scale} y2={y + depth * 0.75} />
      <line x1={cx + 2 / scale} y1={cy} x2={cx + 2 / scale} y2={y + depth * 0.75} />
    </g>;
  }

  if (symbol==='cart-in-disinfection-cabinet-ramp-reference'&&fixture.assetPresetId==='maruzen-mshc30se-ramp-reference') {
    const {body,ramp,bodyFront}=mshcRampPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.85} {...shared}>
      <rect data-role="fixture-mshc-body" data-reference-depth-mm="1000" data-reference-local="proportional-static-schematic" {...body}/>
      <rect data-role="fixture-mshc-ramp-reference" data-reference-depth-mm="300" data-reference-kind="installation-example-not-standard" data-reference-rise-mm="25" data-reference-rise-status="estimated" data-reference-local="proportional-static-schematic" {...ramp} fill="#e9dfc5" fillOpacity={.35} strokeDasharray={`${3/scale} ${2/scale}`}/>
      <line data-role="fixture-mshc-body-front" {...bodyFront}/>
    </g>;
  }

  if (String(symbol)==='pos-checkout-lane-tower'&&fixture.assetPresetId==='teraoka-webspeeza-sl-s') {
    const {tower,monitorFront}=checkoutLanePlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-checkout-tower" data-reference-counter-top-mm="630" data-reference-tower-height-mm="750" data-reference-local="proportional-static-schematic" {...tower} strokeDasharray={`${3/scale} ${2/scale}`}/>
      <line data-role="fixture-checkout-monitor-front" {...monitorFront}/>
    </g>;
  }

  if(symbol==='pos-portrait-156-fixed20'&&fixture.assetPresetId==='toshibatec-ssu1-156-20deg'){
    const {base,screen}=ssu1PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-ssu1-base-reference" data-reference-kind="not-support-plane" {...base}/>
      <rect data-role="fixture-ssu1-screen-reference" data-reference-kind="independent-static-approximation" data-reference-tilt-deg="20" {...screen} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  if(symbol==='pos-flat-12-fixed18'&&fixture.assetPresetId==='toshibatec-qt30h-12-black-18deg'){
    const {screen}=qt30hPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-qt30h-screen-reference" data-reference-kind="independent-static-approximation" data-reference-tilt-deg="18" {...screen} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  if(symbol==='pos-compact-15-integrated-printer'&&fixture.assetPresetId==='toshibatec-qt300-15-white-max419'){
    const {base,screen}=qt300PlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-qt300-base" data-reference-local="proportional-static-schematic" {...base}/>
      <rect data-role="fixture-qt300-screen-reference" data-reference-kind="independent-static-approximation" {...screen} strokeDasharray={`${3/scale} ${2/scale}`}/>
    </g>;
  }
  if (fixture.kind === 'register' || symbol === 'pos-compact' || symbol === 'pos-flat' || symbol === 'pos-self-checkout') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.74} {...shared}>
      <rect x={x + width * 0.22} y={y + depth * 0.2} width={width * 0.56} height={depth * 0.38} rx={Math.min(width, depth) * 0.08} />
      <line x1={cx} y1={y + depth * 0.58} x2={cx} y2={y + depth * 0.78} />
      <line x1={x + width * 0.34} y1={y + depth * 0.78} x2={x + width * 0.66} y2={y + depth * 0.78} />
    </g>;
  }

  if (fixture.kind === 'sofa') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.68} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} rx={Math.min(width, depth) * 0.14} />
      <line x1={cx} y1={y + inset} x2={cx} y2={y + depth - inset} />
      <line x1={x + inset} y1={y + depth * 0.3} x2={x + width - inset} y2={y + depth * 0.3} />
    </g>;
  }

  if (fixture.kind === 'plant') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.72} {...shared}>
      <circle cx={cx} cy={cy} r={Math.min(width, depth) * 0.33} />
      {[0, 45, 90, 135].map((angle) => {
        const radians = angle * Math.PI / 180;
        const dx = Math.cos(radians) * Math.min(width, depth) * 0.3;
        const dy = Math.sin(radians) * Math.min(width, depth) * 0.3;
        return <line key={angle} x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} />;
      })}
    </g>;
  }

  if (symbol === 'sink-double-no-backguard') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {[-1,1].map(d=><g key={d}><rect x={cx+width*(d*287.5-272.5)/1200} y={cy-depth*230/600} width={width*545/1200} height={depth*460/600} rx={Math.min(width,depth)*18/600}/><ellipse cx={cx+d*width*290/1200} cy={cy+depth*25/600} rx={width*24/1200} ry={depth*24/600}/></g>)}
    </g>;
  }
  if (symbol === 'signage-digital-a-frame-open') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.04} y={y+depth*.05} width={width*.92} height={depth*.44}/>
      <rect x={x+width*.04} y={y+depth*.51} width={width*.92} height={depth*.44}/>
      <line x1={cx-width*114/330} y1={y+depth*.18} x2={cx+width*114/330} y2={y+depth*.18}/>
    </g>;
  }
  if (symbol === 'shoe-mirror-stool-dual-ended') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={cx-width*160/760} y={cy-depth*150/355} width={width*320/760} height={depth*300/355} rx={Math.min(width,depth)*14/355}/>
      {[-1,1].map(d=><rect key={d} x={cx+width*(d*255-89)/760} y={cy-depth*140/355} width={width*178/760} height={depth*280/355}/>)}
    </g>;
  }
  if (symbol === 'fitting-room-curtainless-open-top') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <path d={`M ${x+width*60/870},${y} H ${x} V ${y+depth} H ${x+width} V ${y} H ${x+width*810/870}`}/>
      <rect x={x+width*25/870} y={y+depth*37.5/900} width={width*820/870} height={depth*825/900}/>
    </g>;
  }
  if (symbol === 'garment-rack-h-base-min1160') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <line x1={cx-width*590/1250} y1={cy} x2={cx+width*590/1250} y2={cy}/>
      {[-1,1].map(d=><g key={d}><line x1={cx+d*width*601/1250} y1={y+depth*20/470} x2={cx+d*width*601/1250} y2={y+depth*450/470}/>{[-1,1].map(e=><ellipse key={e} cx={cx+d*width*601/1250} cy={cy+e*depth*215/470} rx={width*18/1250} ry={depth*18/470}/>)}</g>)}
    </g>;
  }
  if (symbol === 'shopping-basket-perforated-folded') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.035} y={y+depth*.045} width={width*.93} height={depth*.91} rx={Math.min(width,depth)*.05}/>
      {[-1,1].map(d=><path key={d} d={`M ${cx+d*width*.05},${y+depth*.10} H ${cx+d*width*.415} V ${y+depth*.90} H ${cx+d*width*.05}`}/>)}
    </g>;
  }
  if (symbol === 'shopping-cart-two-tier-empty') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.08} y={y+depth*.18} width={width*.84} height={depth*.68} rx={Math.min(width,depth)*.05}/>
      <line x1={x+width*.08} y1={y+depth*.06} x2={x+width*.92} y2={y+depth*.06}/>
    </g>;
  }
  if (symbol === 'three-seat-plywood-bench') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {[0,500,1000].map(dx=><rect key={dx} x={x+width*dx/1480} y={y} width={width*480/1480} height={depth} rx={Math.min(width,depth)*36/395}/>)}
    </g>;
  }
  if (symbol === 'stand-support-chair-min600') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x} y={y} width={width} height={depth} rx={Math.min(width,depth)*9/375}/>
      <rect x={cx-width*187.5/430} y={cy-depth*69/375} width={width*375/430} height={depth*180/375} rx={Math.min(width,depth)*39/375}/>
      <line x1={cx-width*151/430} y1={cy+depth*115/375} x2={cx+width*151/430} y2={cy+depth*115/375}/>
    </g>;
  }
  if (symbol === 'bakery-rack-cart-empty') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {[31.5,425.5].map(dx=><rect key={dx} x={x+width*dx/495} y={y+depth*10/620} width={width*38/495} height={depth*600/620}/>)}
      {[0,455].flatMap(dx=>[0,580].map(dy=><rect key={dx+'-'+dy} x={x+width*dx/495} y={y+depth*dy/620} width={width*40/495} height={depth*40/620}/>))}
    </g>;
  }
  if (symbol === 'sign-brilliant-c-blank') {
    const outline=[[-59,-150],[59,-150],[230,-63],[230,63],[59,150],[-59,150],[-230,63],[-230,-63]];
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <polygon points={outline.map(([dx,dy])=>`${cx+width*dx/460},${cy+depth*dy/300}`).join(' ')}/>
      <rect x={cx-width*225/460} y={cy-depth*27.5/300} width={width*450/460} height={depth*55/300}/>
    </g>;
  }
  if (symbol === 'guide-pole-belt-stowed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <ellipse cx={cx} cy={cy} rx={width*.5} ry={depth*.5}/>
      <ellipse cx={cx} cy={cy} rx={width*49/406} ry={depth*49/406}/>
      <ellipse cx={cx-width*96/406} cy={cy+depth*45/406} rx={width*25/406} ry={depth*25/406}/>
    </g>;
  }
  if (symbol === 'umbrella-stand-octo-open') {
    const corners=[[-20,-36],[20,-36],[32,-24],[32,24],[20,36],[-20,36],[-32,24],[-32,-24]];
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {[52,156].flatMap(row=>Array.from({length:12},(_,i)=><polygon key={row+'-'+i} points={corners.map(([dx,dy])=>`${x+width*(40.5+81*i+dx)/972},${y+depth*(row+dy)/208}`).join(' ')}/>))}
    </g>;
  }
  if (symbol === 'x-frame-dust-cart-open') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*40/710} y={y+depth*40/660} width={width*630/710} height={depth*580/660}/>
      <rect x={x+width*125/710} y={y+depth*65/660} width={width*460/710} height={depth*530/660}/>
    </g>;
  }
  if (symbol === 'open-lift-dish-dispenser') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*10/530} y={y+depth*10/640} width={width*510/530} height={depth*510/640}/>
      <rect x={x+width*158/530} y={y+depth*512/640} width={width*214/530} height={depth*124/640}/>
      <line x1={x+width*158/530} y1={y+depth*512/640} x2={x+width*372/530} y2={y+depth*512/640}/>
    </g>;
  }
  if (symbol === 'knife-board-cabinet-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.035} y={y+depth*.035} width={width*.93} height={depth*.93}/>
      <line x1={x+width*.055} y1={y+depth*.10} x2={x+width*.945} y2={y+depth*.10}/>
      <line x1={cx} y1={y+depth*.035} x2={cx} y2={y+depth*.10}/>
      {[.39,.57].map(t=><line key={t} x1={x+width*t} y1={y+depth*.055} x2={x+width*(t+.04)} y2={y+depth*.055}/>)}
    </g>;
  }
  if (symbol === 'tea-dispenser-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.045} y={y+depth*.035} width={width*.91} height={depth*.93} rx={markerRadius*.3}/>
      <rect x={x+width*.10} y={y+depth*.07} width={width*.80} height={depth*.26}/>
      {[.28,.50,.72].map(t=><circle key={t} cx={x+width*t} cy={y+depth*.22} r={markerRadius*.5}/>)}
    </g>;
  }
  if (symbol === 'dual-inlet-wastebin') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.035} y={y+depth*.035} width={width*.93} height={depth*.93} rx={markerRadius*.3}/>
      <line x1={x+width*.035} y1={cy} x2={x+width*.965} y2={cy}/>
      {[.24,.76].map(t=><ellipse key={t} cx={cx} cy={y+depth*t} rx={width*.10} ry={depth*.065}/>)}
    </g>;
  }
  if (symbol === 'handwash-dispenser-stand') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.10} y={y+depth*.08} width={width*.8} height={depth*.68} rx={markerRadius*.5}/>
      <line x1={x+width*.04} y1={y+depth*.85} x2={x+width*.96} y2={y+depth*.85}/>
      {[.12,.70].map(t=><rect key={t} x={x+width*t} y={y+depth*.76} width={width*.18} height={depth*.18}/>)}
      <circle cx={cx} cy={y+depth*.68} r={markerRadius*.65}/>
    </g>;
  }
  if (symbol === 'cold-worktable-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x} y={y+depth*26/626} width={width} height={depth*600/626}/>
      <line x1={x+width*.2667} y1={y+depth*26/626} x2={x+width*.2667} y2={y+depth*.16}/>
      <line x1={x+width*.6333} y1={y+depth*26/626} x2={x+width*.6333} y2={y+depth*.16}/>
      {[.36,.72].map(t=><line key={t} x1={x+width*t} y1={y+depth*.012} x2={x+width*(t+.18)} y2={y+depth*.012}/>)}
    </g>;
  }
  if (symbol === 'combi-oven-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.02} y={y+depth*53/553} width={width*.96} height={depth*500/553}/>
      <line x1={x+width*.20} y1={y+depth*53/553} x2={x+width*.20} y2={y+depth*.24}/>
      <rect x={x+width*.60} y={y+depth*.012} width={width*.27} height={depth*.07} rx={markerRadius*.2}/>
    </g>;
  }
  if (symbol === 'dish-cupboard-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.034} y={y+depth*.035} width={width*.932} height={depth*.93} rx={markerRadius*.3}/>
      <line x1={x+width*.04} y1={y+depth*.11} x2={x+width*.96} y2={y+depth*.11}/>
      <line x1={cx} y1={y+depth*.035} x2={cx} y2={y+depth*.11}/>
      <line x1={x+width*.17} y1={y+depth*.075} x2={x+width*.42} y2={y+depth*.075}/>
      <line x1={x+width*.58} y1={y+depth*.075} x2={x+width*.83} y2={y+depth*.075}/>
    </g>;
  }
  if (symbol === 'rice-cart-low') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.035} y={y+depth*.035} width={width*.93} height={depth*.93} rx={markerRadius*.3}/>
      <path d={`M ${x+width*.17} ${y+depth*.13} V ${y+depth*.055} H ${x+width*.83} V ${y+depth*.13}`} />
    </g>;
  }
  if (symbol === 'fryer-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.10} y={y+depth*.08} width={width*.8} height={depth*.66} rx={markerRadius*.3}/>
      <rect x={x+width*.06} y={y+depth*.78} width={width*.88} height={depth*.17}/>
      <circle cx={x+width*.25} cy={y+depth*.865} r={markerRadius*.5}/>
    </g>;
  }
  if (symbol === 'digital-scale-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={cx-width*115/248} y={y+depth*30/270} width={width*230/248} height={depth*230/270} rx={markerRadius*.3}/>
      <rect x={cx-width*.24} y={y+depth*.025} width={width*.48} height={depth*.07}/>
    </g>;
  }
  if (symbol === 'water-dispenser-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.06} y={y+depth*.06} width={width*.88} height={depth*.88} rx={markerRadius*.3}/>
      <rect x={x+width*.17} y={y+depth*.09} width={width*.66} height={depth*.20}/>
      <circle cx={cx} cy={y+depth*.25} r={markerRadius*.7}/>
    </g>;
  }
  if (symbol === 'rice-cooker-closed') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <ellipse cx={cx} cy={cy} rx={width*.43} ry={depth*.36}/>
      <rect x={x+width*.03} y={cy-depth*.11} width={width*.09} height={depth*.22} rx={markerRadius*.3}/>
      <rect x={x+width*.88} y={cy-depth*.11} width={width*.09} height={depth*.22} rx={markerRadius*.3}/>
      <line x1={cx-width*.16} y1={y+depth*.13} x2={cx+width*.16} y2={y+depth*.13}/>
    </g>;
  }
  if (symbol === 'dishwasher-undercounter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.045} y={y+depth*.05} width={width*.91} height={depth*.9} rx={markerRadius*.3}/>
      <line x1={x+width*.08} y1={y+depth*.12} x2={x+width*.92} y2={y+depth*.12}/>
      <line x1={x+width*.15} y1={y+depth*.18} x2={x+width*.85} y2={y+depth*.18}/>
    </g>;
  }
  if (symbol === 'microwave-counter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.055} y={y+depth*.05} width={width*.89} height={depth*.9} rx={markerRadius*.4}/>
      <line x1={x+width*.12} y1={y+depth*.12} x2={x+width*.88} y2={y+depth*.12}/>
      <line x1={x+width*.22} y1={y+depth*.2} x2={x+width*.78} y2={y+depth*.2}/>
    </g>;
  }
  if (symbol === 'ice-maker-undercounter') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={x+width*.06} y={y+depth*.05} width={width*.88} height={depth*.9} rx={markerRadius*.4}/>
      <line x1={x+width*.12} y1={y+depth*.12} x2={x+width*.88} y2={y+depth*.12}/>
      <line x1={x+width*.23} y1={y+depth*.2} x2={x+width*.77} y2={y+depth*.2}/>
    </g>;
  }
  if (String(symbol) === 'aircon-wall-dual-side-pods') {
    const {pods,fascia,grille}=nocriaWallPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      {pods.map((p,i)=><line key={i} data-role="fixture-nocria-pod-seam" {...p}/>)}
      <line data-role="fixture-nocria-front-fascia" {...fascia}/>
      <rect data-role="fixture-nocria-upper-grille" {...grille}/>
    </g>;
  }
  if (symbol==='linear-led-base-light-surface'&&fixture.assetPresetId==='panasonic-xfx450denle9') {
    const {cover}=xfxLinearLightPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-xfx-cover-reference" data-reference-kind="independent-static-approximation" {...cover}/>
    </g>;
  }
  if(symbol==='ceiling-cassette-compact-panel-visible'&&fixture.assetPresetId==='daikin-byfp56d-visible8'){
    const {intake,outlets}=byfpPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-byfp-intake-reference" data-reference-kind="independent-visible-projection" {...intake}/>
      {outlets.map((outlet,i)=><rect key={i} data-role="fixture-byfp-outlet-reference" data-reference-kind="independent-visible-projection" {...outlet}/>)}
    </g>;
  }
  if (symbol === 'aircon-cassette-panel') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect x={cx-width*254/950} y={cy-depth*254/950} width={width*508/950} height={depth*508/950}/>
      {[.12,.88].map(t=><g key={t}><line x1={cx-width*265/950} y1={y+depth*t} x2={cx+width*265/950} y2={y+depth*t}/><line x1={x+width*t} y1={cy-depth*265/950} x2={x+width*t} y2={cy+depth*265/950}/></g>)}
    </g>;
  }
  if (symbol==='aircon-wall-closed-rounded'&&fixture.assetPresetId==='daikin-f40ztep-w-indoor-closed') {
    const {fascia,grille}=daikinClosedWallPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <line data-role="fixture-daikin-closed-fascia-reference" data-reference-kind="independent-static-approximation" {...fascia}/>
      <rect data-role="fixture-daikin-top-grille-reference" data-reference-kind="independent-static-approximation" {...grille}/>
    </g>;
  }
  if (fixture.kind === 'aircon' || symbol === 'aircon-cassette' || symbol === 'aircon-wall') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.68} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} />
      <line x1={x + inset} y1={y + inset} x2={cx} y2={cy} />
      <line x1={x + width - inset} y1={y + inset} x2={cx} y2={cy} />
      <line x1={x + inset} y1={y + depth - inset} x2={cx} y2={cy} />
      <line x1={x + width - inset} y1={y + depth - inset} x2={cx} y2={cy} />
    </g>;
  }

  if(symbol==='hot-storage-glass-double-closed'&&fixture.assetPresetId==='maruzen-mehx-t126-closed632'){
    const {body,handleStrip,handles}=mehxClosedPlanMarks(cx,cy,width,depth);
    return <g pointerEvents="none" aria-hidden="true" opacity={0.78} {...shared}>
      <rect data-role="fixture-mehx-nominal-body-reference" data-reference-kind="closed-body-reference" {...body}/>
      <rect data-role="fixture-mehx-closed-handle-band-reference" data-reference-kind="not-support-plane" {...handleStrip} strokeDasharray={`${3/scale} ${2/scale}`}/>
      {handles.map((line,i)=><line key={i} data-role="fixture-mehx-closed-handle-reference" data-reference-kind="closed-only" {...line}/>) }
    </g>;
  }
  if (fixture.kind === 'counter' || symbol === 'worktable-open' || symbol === 'cabinet-solid') {
    return <g pointerEvents="none" aria-hidden="true" opacity={0.66} {...shared}>
      <rect x={x + inset} y={y + inset} width={width - inset * 2} height={depth - inset * 2} />
      <line x1={x + width * 0.5} y1={y + inset} x2={x + width * 0.5} y2={y + depth - inset} />
    </g>;
  }

  return null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName);
}

function normalizeRotation30(value: number): number {
  return ((Math.round(value / 30) * 30) % 360 + 360) % 360;
}

function normalizeAngle(value: number): number {
  return Math.round((((value % 360) + 360) % 360) * 10) / 10;
}

/** Display the authored heading to the supported 0.001° input precision; do not
 * change the deliberately coarser transient rotation-gesture policy above. */
function formatFixtureHeading(value:number):number {
  if(!Number.isFinite(value))return 0;
  const normalized=value>=0&&value<360?value:((value%360)+360)%360;
  return Number(normalized.toFixed(3))%360;
}

/** Selected fixture dimensions use the same 0.1 mm precision as the editor input. */
export function formatFixtureDimensionMm(value:number):string {
  return Number.isFinite(value)&&value>0?formatLengthInput(value,'mm'):'—';
}
export function formatSelectedFixtureDimensions(fixture:Pick<Fixture,'width'|'depth'|'rotation'>):string {
  return `${formatFixtureDimensionMm(fixture.width)} × ${formatFixtureDimensionMm(fixture.depth)} mm · ${formatFixtureHeading(fixture.rotation)}°`;
}

/** Overlap rows identify authored dimensions only; unknown height is never inferred. */
export function formatOverlapFixtureDimensions(fixture:Pick<Fixture,'width'|'depth'|'height'>):string {
  return `W${formatFixtureDimensionMm(fixture.width)} × D${formatFixtureDimensionMm(fixture.depth)} × H${formatFixtureDimensionMm(fixture.height??NaN)} mm`;
}
export function overlapFixtureModelLabel(fixture:Pick<Fixture,'name'|'model'>):string|null {
  const model=fixture.model?.trim();
  return model&&!fixture.name.includes(model)?model:null;
}
export function overlapFixtureAriaLabel(fixture:Pick<Fixture,'id'|'name'|'width'|'depth'|'height'|'model'>):string {
  const height=typeof fixture.height==='number'&&Number.isFinite(fixture.height)&&fixture.height>0?`高さ${formatFixtureDimensionMm(fixture.height)}mm`:'高さ未確認';
  const model=overlapFixtureModelLabel(fixture);
  return `重なり候補を選択: ${fixture.name}（${fixture.id}）、幅${formatFixtureDimensionMm(fixture.width)}mm、奥行${formatFixtureDimensionMm(fixture.depth)}mm、${height}${model?`、型番${model}`:''}`;
}


/**
 * Eight handles place an edge midpoint between each pair of corners. Requiring
 * half of both screen-space spans to be at least one hit target prevents the
 * 24px hit regions from overlapping at overview zooms.
 */
export function canShowZoneResizeHandles(zone: Pick<Zone, 'width' | 'depth'>, scale: number): boolean {
  if (!Number.isFinite(scale) || scale <= 0) return false;
  return zone.width * scale >= RESIZE_HANDLE_MIN_SPAN_PX && zone.depth * scale >= RESIZE_HANDLE_MIN_SPAN_PX;
}

export function zoneResizeStatusHint(zone: Pick<Zone, 'width' | 'depth'>, scale: number): string | null {
  return canShowZoneResizeHandles(zone, scale) ? null : '拡大してサイズ変更';
}

/** Keeps fixed-pixel vertex hit targets from overlapping on short polygon edges. */
export function canShowZonePolygonHandles(points: Point[], scale: number): boolean {
  if (points.length < 3 || !Number.isFinite(scale) || scale <= 0) return false;
  return points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - point.x, next.y - point.y) * scale >= POLYGON_HANDLE_MIN_GAP_PX;
  });
}

/** Shell handles remain fixed in screen pixels and disappear before hit targets overlap. */
export function canShowShellPolygonHandles(points: readonly Point[], scale: number): boolean {
  if (points.length < 3 || !Number.isFinite(scale) || scale <= 0) return false;
  return points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - point.x, next.y - point.y) * scale >= SHELL_VERTEX_MIN_GAP_PX;
  });
}

/** An insertion target needs room between both endpoint hit discs. */
export function canShowShellEdgeInsertHandle(points: readonly Point[], edgeIndex: number, scale: number): boolean {
  if (!canShowShellPolygonHandles(points, scale) || edgeIndex < 0 || edgeIndex >= points.length) return false;
  const start = points[edgeIndex];
  const end = points[(edgeIndex + 1) % points.length];
  return Math.hypot(end.x - start.x, end.y - start.y) * scale >= SHELL_EDGE_INSERT_MIN_LENGTH_PX;
}

function shellEditInvalidReasonLabel(reason: ShellPolygonInvalidReason2D): string {
  switch (reason) {
    case 'too-few-vertices': return '外形には3点以上必要です';
    case 'non-finite-coordinate': return '座標が数値ではありません';
    case 'outside-project-bounds': return '間口・奥行の範囲外です';
    case 'edge-too-short': return '辺が10mm未満になります';
    case 'self-intersection': return '辺が自己交差します';
    case 'winding-flip': return '外形の表裏が反転します';
    default: return '面積0または退化した形状になります';
  }
}

function footprintDraftIssueLabel(
  result: Extract<ReturnType<typeof authorFootprintRingForLevelV4>, { ok: false }>,
): string {
  const code = result.issues[0]?.code;
  switch (code) {
    case 'too-few-vertices': return '3つ以上の異なる点が必要です';
    case 'duplicate-vertex': return '同じ頂点が重複しています';
    case 'degenerate-ring': return '面積0または1mm精度で退化する形状です';
    case 'self-intersection': return '辺が自己交差または接触しています';
    case 'hole-outside-outer': return '穴は1つの外周の内側から作図してください';
    case 'hole-intersects-outer': return '穴が外周へ接触または交差しています';
    case 'holes-intersect': return '既存の穴へ接触または交差しています';
    case 'regions-intersect':
    case 'regions-overlap': return '既存の建物外周へ接触または重なっています';
    case 'coordinate-out-of-range': return '座標は±10km以内で指定してください';
    case 'non-finite-coordinate': return '有限の座標を指定してください';
    case 'complexity-limit': return '外形の複雑度上限を超えています';
    default: return result.reason === 'no-containing-region'
      ? '穴は既存の穴を避け、1つの外周内に作図してください'
      : 'v4外形トポロジー契約を満たしていません';
  }
}

/** Drafting dimensions use millimetres below 1 m and metres above it. */
export function formatFootprintDraftLength2D(lengthMeters: number): string {
  if (!Number.isFinite(lengthMeters) || lengthMeters < 0) return '—';
  if (lengthMeters < 1) return `${Math.round(lengthMeters * 1_000)} mm`;
  return `${lengthMeters.toFixed(3)} m`;
}

/** Screen Y grows downward, so negate dy to report a conventional plan angle. */
export function footprintDraftEdgeAnnotation2D(
  start: Point | undefined,
  end: Point | undefined,
): FootprintDraftEdgeAnnotation2D | null {
  if (!start || !end || ![start.x, start.y, end.x, end.y].every(Number.isFinite)) return null;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthMeters = Math.hypot(dx, dy);
  if (lengthMeters < 0.0005) return null;
  const rawAngle = Math.atan2(-dy, dx) * 180 / Math.PI;
  const angleDegrees = Math.round((((rawAngle % 360) + 360) % 360) * 10) / 10;
  return {
    start,
    end,
    midpoint: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
    lengthMeters,
    angleDegrees,
    lengthLabel: formatFootprintDraftLength2D(lengthMeters),
  };
}

/** Every explicitly placed segment gets an engineering dimension annotation. */
export function footprintDraftEdgeAnnotations2D(points: readonly Point[]): FootprintDraftEdgeAnnotation2D[] {
  const annotations: FootprintDraftEdgeAnnotation2D[] = [];
  for (let index = 1; index < points.length; index += 1) {
    const annotation = footprintDraftEdgeAnnotation2D(points[index - 1], points[index]);
    if (annotation) annotations.push(annotation);
  }
  return annotations;
}

export function footprintDraftAnnotationPosition2D(
  edge: FootprintDraftEdgeAnnotation2D,
  offset: number,
  laneIndex = 0,
): Point {
  const dx = edge.end.x - edge.start.x;
  const dy = edge.end.y - edge.start.y;
  const length = Math.max(0.0005, edge.lengthMeters);
  let nx = -dy / length;
  let ny = dx / length;
  // Prefer above/right labels so horizontal text does not sit over the line.
  if (ny > 0 || (Math.abs(ny) < 0.01 && nx < 0)) {
    nx *= -1;
    ny *= -1;
  }
  const side = laneIndex < 0 ? -1 : 1;
  const laneOffset = offset * (Math.abs(laneIndex) % 2 === 1 ? 1.28 : 1);
  return {
    x: edge.midpoint.x + nx * laneOffset * side,
    y: edge.midpoint.y + ny * laneOffset * side,
  };
}

/**
 * Resolves compact engineering labels in screen space. Short adjacent edges
 * alternate above/below, then move by at least 24px until nearby labels clear.
 */
export function footprintDraftAnnotationPositions2D(
  edges: readonly FootprintDraftEdgeAnnotation2D[],
  scale: number,
  minimumGapPx = FOOTPRINT_DRAFT_LABEL_MIN_GAP_PX,
): Point[] {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const gap = Math.max(1, minimumGapPx);
  const vertices = edges.flatMap((edge, index) => index === 0 ? [edge.start, edge.end] : [edge.end]);
  const labelHalfHeight = FOOTPRINT_DRAFT_LABEL_BOX_HEIGHT_PX / 2;
  const vertexClearanceExtent = FOOTPRINT_DRAFT_VERTEX_MAX_RADIUS_PX + FOOTPRINT_DRAFT_VERTEX_CLEARANCE_PX;
  const screenPositions: Point[] = [];
  return edges.map((edge, index) => {
    const base = footprintDraftAnnotationPosition2D(edge, FOOTPRINT_DRAFT_LABEL_OFFSET_PX / safeScale, index);
    const direction = index % 2 === 0 ? -1 : 1;
    const labelHalfWidth = footprintDraftEstimatedLabelWidthPx2D(edge.lengthLabel) / 2;
    let screenPoint = { x: base.x * safeScale, y: base.y * safeScale + direction * 5 };
    for (let pass = 0; pass < edges.length + vertices.length + 2; pass += 1) {
      const vertexCollision = vertices.find((vertex) => {
        const vertexScreen = { x: vertex.x * safeScale, y: vertex.y * safeScale };
        return Math.abs(vertexScreen.x - screenPoint.x) < labelHalfWidth + vertexClearanceExtent
          && Math.abs(vertexScreen.y - screenPoint.y) < labelHalfHeight + vertexClearanceExtent;
      });
      if (vertexCollision) {
        screenPoint = {
          ...screenPoint,
          y: vertexCollision.y * safeScale + direction * (labelHalfHeight + vertexClearanceExtent),
        };
        continue;
      }
      const collision = screenPositions.find((previous) => (
        Math.abs(previous.x - screenPoint.x) < FOOTPRINT_DRAFT_LABEL_COLLISION_WIDTH_PX
        && Math.abs(previous.y - screenPoint.y) < gap
      ));
      if (!collision) break;
      screenPoint = { ...screenPoint, y: collision.y + direction * gap };
    }
    screenPositions.push(screenPoint);
    return { x: screenPoint.x / safeScale, y: screenPoint.y / safeScale };
  });
}

export function footprintDraftEstimatedLabelWidthPx2D(label: string): number {
  return Math.max(34, label.length * 6.5 + 8);
}

/**
 * Explicit input-key routing avoids browser-dependent implicit form submit.
 * Backspace and all editing keys deliberately remain native input operations.
 */
export function handleFootprintNumericInputKey2D(
  event: FootprintNumericInputKeyEvent2D,
  actions: FootprintNumericInputKeyActions2D,
): 'submit' | 'cancel' | 'edit' {
  if (event.isComposing) return 'edit';
  if (event.key === 'Enter') {
    event.preventDefault();
    event.stopPropagation();
    actions.submit();
    return 'submit';
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    actions.cancel();
    return 'cancel';
  }
  return 'edit';
}

interface FootprintDraftUnmountTransition2D {
  clearChildren: () => void;
  focusEditor: () => void;
  scheduleFrame: (callback: () => void) => void;
  isMounted: () => boolean;
  unmountDraft: () => void;
}

/**
 * A draft with SVG Text children is dismantled over two commits. Focus leaves
 * the numeric input while it is still mounted, then the outer draft/form
 * subtree unmounts on the next animation frame.
 */
export function stageFootprintDraftUnmount2D(transition: FootprintDraftUnmountTransition2D): void {
  transition.clearChildren();
  transition.focusEditor();
  transition.scheduleFrame(() => {
    if (transition.isMounted()) transition.unmountDraft();
  });
}

/** Converts length/plan-angle input into a deterministic 1mm endpoint. */
export function footprintNumericVertex2D(
  origin: Point,
  lengthMillimetres: number,
  angleDegrees: number,
): FootprintNumericVertexResult2D {
  if (![origin.x, origin.y, lengthMillimetres, angleDegrees].every(Number.isFinite)) {
    return { ok: false, reason: 'non-finite' };
  }
  if (lengthMillimetres < 1) return { ok: false, reason: 'length-too-short' };
  if (lengthMillimetres > 20_000_000) return { ok: false, reason: 'length-out-of-range' };
  if (angleDegrees < -360 || angleDegrees > 360) return { ok: false, reason: 'angle-out-of-range' };
  const normalizedAngleDegrees = ((angleDegrees % 360) + 360) % 360;
  const radians = normalizedAngleDegrees * Math.PI / 180;
  const quantizeMillimetre = (value: number) => {
    const quantized = Math.round(value * 1_000) / 1_000;
    return Object.is(quantized, -0) ? 0 : quantized;
  };
  const point = {
    x: quantizeMillimetre(origin.x + lengthMillimetres / 1_000 * Math.cos(radians)),
    y: quantizeMillimetre(origin.y - lengthMillimetres / 1_000 * Math.sin(radians)),
  };
  if (Math.abs(point.x) > 10_000 || Math.abs(point.y) > 10_000) {
    return { ok: false, reason: 'coordinate-out-of-range' };
  }
  if (Math.hypot(point.x - origin.x, point.y - origin.y) < 0.0005) {
    return { ok: false, reason: 'duplicate-after-quantization' };
  }
  return { ok: true, point, normalizedAngleDegrees };
}

function footprintNumericVertexIssueLabel2D(reason: Extract<FootprintNumericVertexResult2D, { ok: false }>['reason']): {
  message: string;
  field: FootprintNumericErrorField2D;
} {
  switch (reason) {
    case 'non-finite': return { message: '長さと角度を数値で入力してください', field: 'point' };
    case 'length-too-short': return { message: '長さは1 mm以上で入力してください', field: 'length' };
    case 'length-out-of-range': return { message: '長さは20,000,000 mm以下で入力してください', field: 'length' };
    case 'angle-out-of-range': return { message: '角度は−360°から360°で入力してください', field: 'angle' };
    case 'coordinate-out-of-range': return { message: '次頂点が作図範囲±10 kmを超えます', field: 'point' };
    default: return { message: '1 mm量子化後に直前点と重なるため追加できません', field: 'point' };
  }
}

export function formatFootprintDraftCoordinate2D(valueMeters: number): string {
  if (!Number.isFinite(valueMeters)) return '—';
  const millimetres = Math.round(valueMeters * 1_000);
  const sign = millimetres < 0 ? '-' : '';
  const digits = Math.abs(millimetres).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${digits} mm`;
}

function footprintDraftConstraintLabel2D(constraint: FootprintDraftConstraint2D, snapStep: number): string {
  const grid = `${Math.round(snapStep * 1_000)} mmグリッド`;
  switch (constraint) {
    case 'orthogonal-grid': return `Shift直交 · ${grid}`;
    case 'orthogonal': return 'Shift直交 · 自由座標 10 mm';
    case 'grid': return grid;
    default: return '自由座標 10 mm';
  }
}

function compactFootprintDraftFeedback2D(feedback: string): string {
  if (feedback.includes('確定中')) return '検証・保存中…';
  if (feedback.startsWith('確定を保留')) return '確定不可 · 詳細を確認';
  if (feedback.includes('失敗')) return '保存失敗 · 下書き保持';
  if (feedback.includes('確定しました')) return '確定済み · Undo可';
  if (feedback.includes('取り消')) return '下書きを取消';
  return feedback.length > 24 ? `${feedback.slice(0, 23)}…` : feedback;
}

/** Rotation affordance stays a fixed 8 screen pixels outside the true footprint. */
export function fixtureRotationGuideRadius(fixture: Pick<Fixture, 'width' | 'depth'>, scale: number): number {
  return Math.hypot(fixture.width, fixture.depth) / 2 + 8 / Math.max(0.001, scale);
}

function normalizeRect(x1: number, y1: number, x2: number, y2: number) {
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), depth: Math.abs(y2 - y1) };
}

function formatSnapCoordinate(value: number, snapStep: number): string {
  const decimals = snapStep < 0.05 ? 3 : snapStep < 0.5 ? 2 : 1;
  return value.toFixed(decimals).replace(/\.?0+$/, '');
}

interface EditorFootprintGeometry2D {
  source: 'legacy' | 'v4';
  valid: boolean;
  issueCodes: string[];
  setId: string;
  regionCount: number;
  holeCount: number;
  compoundPath: string;
  bounds: Rect;
  legacyCompatible: boolean;
  legacyRing: Point[];
}

interface FootprintSetGeometry2D {
  regions: readonly {
    outer: { points: readonly Point[] };
    holes: readonly { points: readonly Point[] }[];
  }[];
}

function ringPath2D(points: readonly Point[]): string {
  if (points.length < 3) return '';
  return `M ${points[0].x} ${points[0].y} ${points.slice(1).map((point) => `L ${point.x} ${point.y}`).join(' ')} Z`;
}

/** One even-odd compound path retains every building outer and every void. */
export function footprintSetCompoundPath2D(footprint: FootprintSetGeometry2D): string {
  return footprint.regions.flatMap((region) => [
    ringPath2D(region.outer.points),
    ...region.holes.map((hole) => ringPath2D(hole.points)),
  ]).filter(Boolean).join(' ');
}

/** Bounds use all active-level outer rings; holes cannot expand the extent. */
export function footprintSetBounds2D(footprint: FootprintSetGeometry2D, fallback: Rect): Rect {
  const points = footprint.regions.flatMap((region) => region.outer.points);
  if (points.length === 0) return fallback;
  const minX = Math.min(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxX = Math.max(...points.map((point) => point.x));
  const maxY = Math.max(...points.map((point) => point.y));
  if (![minX, minY, maxX, maxY].every(Number.isFinite) || maxX <= minX || maxY <= minY) return fallback;
  return { x: minX, y: minY, width: maxX - minX, depth: maxY - minY };
}

function resolveEditorFootprintGeometry2D(project: StoreProject, activeLevelId: string): EditorFootprintGeometry2D {
  const fallbackRing = shellPolygon(project).map((point) => ({ ...point }));
  const fallbackBounds = { x: 0, y: 0, width: Math.max(0.01, project.frontage), depth: Math.max(0.01, project.depth) };
  if (!project.footprint) {
    const fallbackSet = { regions: [{ outer: { points: fallbackRing }, holes: [] }] };
    return {
      source: 'legacy', setId: 'legacy-shell', regionCount: 1, holeCount: 0,
      valid: true, issueCodes: [],
      compoundPath: footprintSetCompoundPath2D(fallbackSet), bounds: fallbackBounds,
      legacyCompatible: true, legacyRing: fallbackRing,
    };
  }
  const resolved = resolveProjectFootprintRegions2D(project, activeLevelId);
  if (!resolved.ok) return {
    source: 'v4', valid: false, issueCodes: resolved.issues.map((issue) => issue.code),
    setId: project.footprint.base?.id ?? 'invalid-authoritative-v4', regionCount: 0, holeCount: 0,
    compoundPath: '', bounds: fallbackBounds, legacyCompatible: false, legacyRing: [],
  };
  const activeSet: FootprintSetGeometry2D = {
    regions: resolved.regions.map((region) => ({
      outer: { points: region.outer },
      holes: region.holes.map((points) => ({ points })),
    })),
  };
  const legacyCompatible = project.footprint.levelOverrides.length === 0
    && activeSet.regions.length === 1
    && activeSet.regions[0].holes.length === 0;
  const firstOuter = activeSet.regions[0]?.outer.points;
  return {
    source: 'v4',
    valid: true,
    issueCodes: [],
    setId: project.footprint.levelOverrides.find((override) => override.levelId === activeLevelId)?.footprint.id
      ?? project.footprint.base.id,
    regionCount: activeSet.regions.length,
    holeCount: activeSet.regions.reduce((sum, region) => sum + region.holes.length, 0),
    compoundPath: footprintSetCompoundPath2D(activeSet),
    bounds: footprintSetBounds2D(activeSet, fallbackBounds),
    legacyCompatible,
    legacyRing: (firstOuter && firstOuter.length >= 3 ? firstOuter : fallbackRing).map((point) => ({ ...point })),
  };
}

function buildAdaptiveGridForBounds(bounds: Rect, scale: number): { minor: string[]; major: string[] } {
  const width = Math.max(0, Number.isFinite(bounds.width) ? bounds.width : 0);
  const depth = Math.max(0, Number.isFinite(bounds.depth) ? bounds.depth : 0);
  const minX = Number.isFinite(bounds.x) ? bounds.x : 0;
  const minY = Number.isFinite(bounds.y) ? bounds.y : 0;
  const maxX = minX + width;
  const maxY = minY + depth;
  const { minorStep, majorStep } = selectAdaptiveGridSteps(width, depth, scale);
  const minor: string[] = [];
  const major: string[] = [];
  const pushLine = (value: number, vertical: boolean) => {
    const coordinate = Math.round(value * 1000) / 1000;
    const path = vertical ? `M ${coordinate} ${minY} V ${maxY}` : `M ${minX} ${coordinate} H ${maxX}`;
    (isMultiple(coordinate, majorStep) ? major : minor).push(path);
  };
  const startX = Math.ceil(minX / minorStep - 1e-7);
  const endX = Math.floor(maxX / minorStep + 1e-7);
  const startY = Math.ceil(minY / minorStep - 1e-7);
  const endY = Math.floor(maxY / minorStep + 1e-7);
  for (let index = startX; index <= endX; index += 1) pushLine(index * minorStep, true);
  for (let index = startY; index <= endY; index += 1) pushLine(index * minorStep, false);
  return { minor, major };
}

function isMultiple(value: number, step: number): boolean {
  if (step <= 0) return false;
  return Math.abs(value / step - Math.round(value / step)) < 1e-6;
}

function rectContainsRect(outer: Rect, inner: Rect, tolerance = 0.0001): boolean {
  return inner.x >= outer.x - tolerance && inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance && inner.y + inner.depth <= outer.y + outer.depth + tolerance;
}

function rectsIntersectInclusive(a: Rect, b: Rect, tolerance = 0.0001): boolean {
  return a.x <= b.x + b.width + tolerance && b.x <= a.x + a.width + tolerance &&
    a.y <= b.y + b.depth + tolerance && b.y <= a.y + a.depth + tolerance;
}

function openingFootprint(opening: Opening, walls: Wall[]): { x: number; y: number }[] | null {
  const wall = walls.find((item) => item.id === opening.hostWallId);
  if (!wall) return null;
  const placement = placeOpeningOnWall(wall, opening);
  return placement
    ? orientedSegmentRect(placement.start, placement.end, Math.max(0.06, wall.thickness))
    : null;
}

function ceilingFootprint(ceiling: Ceiling): { x: number; y: number }[] {
  const local = ceiling.polygon && ceiling.polygon.length >= 3
    ? ceiling.polygon
    : [{ x: 0, y: 0 }, { x: ceiling.width, y: 0 }, { x: ceiling.width, y: ceiling.depth }, { x: 0, y: ceiling.depth }];
  return local.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }));
}

function mergeSelections(current: EntitySelection[], added: EntitySelection[]): EntitySelection[] {
  const seen = new Set<string>();
  return [...current, ...added].filter((item) => {
    const key = `${item.type}:${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
