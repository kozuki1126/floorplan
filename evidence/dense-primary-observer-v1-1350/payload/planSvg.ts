import {checkoutCutawayDrawingReference,checkoutCutawayPlanMarks,checkoutCutawayReferenceNote,checkoutCutawayReferenceMetadata} from './checkoutCutawayDrawingReference';
import {nkb120DrawingReference,nkb120PlanMarks,nkb120ReferenceNote,nkb120ReferenceMetadata} from './nkb120DrawingReference';
import {vtb20DrawingReference,vtb20PlanMarks,vtb20ReferenceNote,vtb20ReferenceMetadata} from './vtb20DrawingReference';
import {mpr3DrawingReference,mpr3PlanMarks,mpr3ReferenceNote,mpr3ReferenceMetadata} from './mpr3DrawingReference';
import { formatZoneDimensions } from './units';
import { fixtureAuthoredMm, hasFractionalAuthoredMm } from './fixtureAuthoredDimensions';
import {sourceAabbMetadataEnabled,sourceAabbMetadataV2,type FixtureProjectionMetadataProfile} from './fixtureProjectionMetadataV2';
import { storeTypeLabel, zoneKindLabel } from '../data/templates';
import { fixtureDrawingMount } from './fixtureDrawingMount';
import { orderedPlanFixtures } from './fixturePlanPaintOrder';
import { lateralShowcasePlanMarks } from './lateralShowcasePlanSymbol';
import { nocriaWallPlanMarks } from './nocriaWallPlanSymbol';
import { checkoutLanePlanMarks } from './checkoutLanePlanSymbol';
import {cimbaliM26DrawingReference,CIMBALI_M26_CLOSED_NOTE,CIMBALI_M26_REVIEW_NOTE,cimbaliM26TopNote} from './cimbaliM26DrawingReference';
import {cimbaliM26PlanMarks} from './cimbaliM26PlanSymbol';
import {ssc05msdPlanMarks} from './ssc05msdPlanSymbol';
import {ssc05msdDrawingReference,SSC05MSD_CLOSED_NOTE,SSC05MSD_REVIEW_NOTE,ssc05msdTopNote} from './ssc05msdDrawingReference';
import {agvPlanMarks} from './agvPlanSymbol';
import {agvDrawingReference,AGV_CLOSED_NOTE,AGV_REVIEW_NOTE} from './agvDrawingReference';
import {zapA25706PlanMarks} from './zapA25706PlanSymbol';
import {kzDoubleDrawingReference,KZ_DOUBLE_NOTE,KZ_DOUBLE_REVIEW} from './kzDoubleDrawingReference';
import {zapA25706DrawingReference,ZAP_A25706_CLOSED_NOTE,ZAP_A25706_REVIEW_NOTE} from './zapA25706DrawingReference';
import {byfpPlanMarks} from './byfpPlanSymbol';
import {epdPlanMarks} from './epdPlanSymbol';
import {epdDrawingReference,EPD_CLOSED_NOTE,EPD_REVIEW_NOTE} from './epdDrawingReference';
import {okamura6hPlanMarks} from './okamura6hPlanSymbol';
import {okamura6hDrawingReference,OKAMURA6H_CLOSED_NOTE,OKAMURA6H_REVIEW_NOTE} from './okamura6hDrawingReference';
import {metodH80PlanMarks} from './metodH80PlanSymbol';
import {mih02cDrawingReference,MIH02C_NOTE,MIH02C_REVIEW_NOTE,mih02cTopNote} from './mih02cDrawingReference';
import {mih02cPlanMarks} from './mih02cPlanSymbol';
import {yh650DrawingReference,YH650_NOTE,YH650_REVIEW_NOTE} from './yh650DrawingReference';
import {yh650PlanMarks} from './yh650PlanSymbol';
import {jtsb116lhDrawingReference,JTSB116LH_NOTE,JTSB116LH_REVIEW_NOTE} from './jtsb116lhDrawingReference';
import {jtsb116lhPlanMarks} from './jtsb116lhPlanSymbol';
import {gk2509s3DrawingReference,GK2509S3_NOTE,GK2509S3_REVIEW_NOTE} from './gk2509s3DrawingReference';
import {gk2509s3PlanMarks} from './gk2509s3PlanSymbol';
import {cl513DrawingReference,CL513_CLOSED_NOTE,CL513_REVIEW_NOTE} from './cl513DrawingReference';
import {mod2DrawingReference,MOD2_CLOSED_NOTE,MOD2_REVIEW_NOTE,mod2TopNote} from './mod2DrawingReference';
import {mod2PlanMarks} from './mod2PlanSymbol';
import {bkw62kDrawingReference,BKW62K_ANCHOR_WARNING,BKW62K_OPEN_NOTE,BKW62K_REVIEW_NOTE} from './bkw62kDrawingReference';
import {bkw62kPlanMarks} from './bkw62kPlanSymbol';
import {basketStandDrawingReference,BASKET_STAND_CLOSED_NOTE,BASKET_STAND_REVIEW_NOTE} from './basketStandDrawingReference';
import {netBasketStandPlanMarks} from './netBasketStandPlanSymbol';
import {jcmc310DrawingReference,JCMC310_CLOSED_NOTE,JCMC310_REVIEW_NOTE} from './jcmc310DrawingReference';
import {jcmc310PlanMarks} from './jcmc310PlanSymbol';
import {wireWagonDrawingReference,WIRE_WAGON_CLOSED_NOTE,WIRE_WAGON_REVIEW_NOTE} from './wireWagonDrawingReference';
import {wireWagonPlanMarks} from './wireWagonPlanSymbol';
import {kallaxDrawingReference,KALLAX_ANCHOR_WARNING,KALLAX_CLOSED_NOTE,KALLAX_REVIEW_NOTE} from './kallaxDrawingReference';
import {h80DrawingReference,H80_ANCHOR_WARNING,H80_CLOSED_NOTE,H80_REVIEW_NOTE} from './h80DrawingReference';
import {as25cDrawingReference,as25cReferenceNote,as25cReferenceMetadata} from './as25cDrawingReference';
import {mrs060DrawingReference,mrs060ReferenceNote,mrs060ReferenceMetadata,mrs060PlanMarks} from './mrs060DrawingReference';
import {mihl10DrawingReference,mihl10ReferenceNote,mihl10ReferenceMetadata,mihl10PlanMarks} from './mihl10DrawingReference';
import {mbk4DrawingReference,mbk4ReferenceNote,mbk4ReferenceMetadata,mbk4PlanMarks} from './mbk4DrawingReference';
import {mrycl06DrawingReference,mrycl06ReferenceNote,mrycl06ReferenceMetadata,mrycl06PlanMarks} from './mrycl06DrawingReference';
import {hr120btDrawingReference,hr120btReferenceNote,hr120btReferenceMetadata,hr120btPlanMarks} from './hr120btDrawingReference';
import {treWtNbDrawingReference,treWtNbReferenceNote,treWtNbReferenceMetadata,treWtNbPlanMarks} from './treWtNbDrawingReference';
import {kzBoardDrawingReference,kzBoardReferenceNote,kzBoardReferenceMetadata,kzBoardPlanMarks,KZ_BOARD_BLACK_GLYPH_STROKE} from './kzBoardDrawingReference';
import {sar350tvcDrawingReference,sar350tvcReferenceNote,sar350tvcReferenceMetadata,sar350tvcPlanMarks} from './sar350tvcDrawingReference';
import {bs096DrawingReference,bs096ReferenceNote,bs096ReferenceMetadata,bs096PlanMarks} from './bs096DrawingReference';
import {checkoutSmalltopDrawingReference,checkoutSmalltopReferenceNote,checkoutSmalltopReferenceMetadata} from './checkoutSmalltopDrawingReference';
import {mgf18kDrawingReference,mgf18kReferenceNote,mgf18kReferenceMetadata} from './mgf18kDrawingReference';
import {checkoutProoferDrawingReference,checkoutProoferReferenceNote,checkoutProoferReferenceMetadata,checkoutProoferPlanMarks} from './checkoutProoferDrawingReference';
import {bwWidthDrawingReference,bwWidthReferenceNote,bwWidthReferenceMetadata,bwWidthPlanMarks} from './bwWidthVariantDrawingReference';
import {strictRefrigerationDrawingReference,refrigerationReferenceNote,refrigerationPlanMarks,refrigerationReferenceMetadata} from './strictRefrigerationDrawingReference';
import {ft90PlanMarks} from './ft90PlanSymbol';
import {ft90DrawingReference,FT90_CLOSED_NOTE,FT90_REVIEW_NOTE} from './ft90DrawingReference';
import {bw126PlanMarks} from './bw126PlanSymbol';
import {bw126DrawingReference,BW126_CLOSED_NOTE,BW126_REVIEW_NOTE} from './bw126DrawingReference';
import {tre3sPlanMarks} from './tre3sPlanSymbol';
import {tre3sDrawingReference,TRE3S_CLOSED_NOTE,TRE3S_REVIEW_NOTE} from './tre3sDrawingReference';
import {vedboPlanMarks} from './vedboPlanSymbol';
import {vedboDrawingReference,VEDBO_CLOSED_NOTE,VEDBO_REVIEW_NOTE} from './vedboDrawingReference';
import {fosSinglePlanMarks} from './fosSinglePlanSymbol';
import {fosDrawingReference,FOS_CLOSED_NOTE,FOS_REVIEW_NOTE} from './fosDrawingReference';
import {frbcClosedPlanMarks} from './frbcClosedPlanSymbol';
import {frbcDrawingReference,FRBC_CLOSED_NOTE,FRBC_REVIEW_NOTE} from './frbcDrawingReference';
import {bsm126rPlanMarks} from './bsm126rPlanSymbol';
import {bsm126rDrawingReference,BSM126R_CLOSED_NOTE,BSM126R_REVIEW_NOTE} from './bsm126rDrawingReference';
import {ssu1PlanMarks} from './ssu1PlanSymbol';
import {ssu1DrawingReference,SSU1_CLOSED_NOTE,SSU1_REVIEW_NOTE,ssu1TopNote} from './ssu1DrawingReference';
import {daikinClosedWallPlanMarks} from './daikinClosedWallPlanSymbol';
import {daikinDrawingReference,DAIKIN_CLOSED_NOTE,DAIKIN_REVIEW_NOTE} from './daikinDrawingReference';
import { mehxClosedPlanMarks } from './mehxClosedPlanSymbol';
import {mehxDrawingReference,MEHX_CLOSED_WARNING,MEHX_REVIEW_WARNING} from './mehxDrawingReference';
import { billyPlanMarks } from './billyPlanSymbol';
import { billyDrawingReference,BILLY_ANCHOR_WARNING } from './billyDrawingReference';
import { qt30hPlanMarks } from './qt30hPlanSymbol';
import { qt30hDrawingReference } from './qt30hDrawingReference';
import { qt300PlanMarks } from './qt300PlanSymbol';
import { mgtxDrawingReference } from './mgtxDrawingReference';
import { sarOpenGlassDrawingReference } from './sarOpenGlassDrawingReference';
import { rftDeckDrawingReference } from './rftDeckDrawingReference';
import { rftColdTablePlanMarks } from './rftColdTablePlanSymbol';
import { sarOpenGlassPlanMarks } from './sarOpenGlassPlanSymbol';
import { mgtxNominalPlanMarks } from './mgtxNominalPlanSymbol';
import { mshcRampPlanMarks } from './mshcRampPlanSymbol';
import { fixtureCeilingDrawingReference } from './fixtureCeilingDrawingReference';
import { xfxLinearLightPlanMarks } from './xfxLinearLightPlanSymbol';
import { isTableOnlyFixture } from '../data/fixtures';
import { OBSTACLE_KINDS } from '../data/obstacles';
import type { Ceiling, Fixture, FloorplanDocument, Opening, Point, ProjectPhase, VerticalConnection, Wall, Zone } from '../types';
import { findZoneLabelCenter, fixtureBounds, fixturePolygon, formatArea, orientedSegmentRect, pointInPolygon, polygonArea, polygonBounds, polygonCentroid, projectFootprintRegions, rectInsidePolygon, resolveProjectFootprintRegions2D, shellArea, zoneArea, zonePolygon, type ProjectFootprintRegion2D, type Rect } from './geometry';
import { buildOpeningPlanGeometry, resolveOpeningPlanSemantics, splitWallAtOpenings, type OpeningPlanGeometry } from './openingGeometry2D';
import { buildExteriorShellSegments2D, deriveExteriorOpeningPlans2D } from './storefrontPlan2D';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { resolveVerticalPlanDiagnosticMm, resolveVerticalPlanGeometryMm, type VerticalPlanGeometryMm, type VerticalPlanPolygonMm } from './verticalPlanGeometry2D';
import { deriveFacadeDesign, facadeStoreyRoleForLevel } from './facadeDesign';
import { deriveFacadeAssembly, facadeOpeningIntervalsFromPlans } from './facadeAssembly';
import { resolveWallJoints } from './wallJoints2D';

const VIEW_W = 1400;
const VIEW_H = 990;
const SHEET_WIDTH_MM = 420;
const SHEET_HEIGHT_MM = 297;
const SVG_UNITS_PER_MM = VIEW_W / SHEET_WIDTH_MM;
const MARGIN = 70;
const TITLE_H = 142;
const ANNOTATION_H = 72;
const PORTRAIT_SCHEDULE_W = 390;
const PANEL_GAP = 36;
const MIN_PRINT_TEXT = 14;
const LABEL_CLEARANCE_M = 0.12;
const OVERALL_DIMENSION_LINE_OFFSET_PX = 18;
const OVERALL_DIMENSION_TEXT_OFFSET_PX = 37;
const STREET_LABEL_OFFSET_PX = 61;
const EXTERIOR_ANNOTATION_ROW_GAP_PX = MIN_PRINT_TEXT + 8;
const FACADE_CANOPY_LABEL_CLEARANCE_PX = 18;
const EXTERIOR_TEXT_DESCENT_PX = MIN_PRINT_TEXT / 2;
const VERTICAL_SCHEDULE_FONT_SIZE = 12.5;
const VERTICAL_SCHEDULE_LINE_HEIGHT = 15;
const VERTICAL_SCHEDULE_COLUMN_GAP = 10;
const FALLBACK_DOCUMENT_TIMESTAMP = '2000-01-01T00:00:00.000Z';

export interface PlanSvgOptions {
  /** IndexedDB上の下図をexporter側でdata URLへ解決して渡す。 */
  underlayDataUrls?: Readonly<Record<string, string>>;
  /** 未指定時は先頭（既定）階。全階を一枚へ重ねない。 */
  levelId?: string;
  /** trueの場合のみ、編集画面のレイヤー表示状態を図面へ反映する。 */
  respectLayerVisibility?: boolean;
  /** JIS系の標準尺度でA3に配置する。fitは帳票内の参考図用で尺度非表示。 */
  drawingScaleMode?: PlanDrawingScaleMode;
  /** Explicit optional analytic source AABB metadata. Absent keeps legacy bytes. */
  fixtureProjectionMetadata?: FixtureProjectionMetadataProfile;
}

export type PlanDrawingScaleMode = 'jis' | 'fit';

export interface PlanDrawingScaleResolution {
  mode: PlanDrawingScaleMode;
  denominator: number | null;
  label: string;
  svgUnitsPerMeter: number;
  physicalMillimetersPerMeter: number | null;
}

/** A3平面図で用いる縮尺の1-2-5系列。店舗一般図は1:50を上限に自動選択する。 */
export const PLAN_STANDARD_SCALE_DENOMINATORS = [50, 100, 200, 500, 1_000, 2_000, 5_000] as const;

function nextPreferredScaleDenominator(current: number): number {
  const exponent = 10 ** Math.floor(Math.log10(current));
  const mantissa = current / exponent;
  if (mantissa < 2 - 1e-9) return 2 * exponent;
  if (mantissa < 5 - 1e-9) return 5 * exponent;
  return 10 * exponent;
}

/**
 * 印刷実寸とSVG viewBoxの対応を1か所で決定する。
 * jisは1:50から始まる1-2-5系列で、対象が図面領域に収まる最大尺度を選ぶ。
 */
export function resolvePlanDrawingScale(
  frontageMeters: number,
  depthMeters: number,
  availableWidthSvg: number,
  availableHeightSvg: number,
  mode: PlanDrawingScaleMode = 'jis',
): PlanDrawingScaleResolution {
  const frontage = Math.max(0.001, Number.isFinite(frontageMeters) ? frontageMeters : 0.001);
  const depth = Math.max(0.001, Number.isFinite(depthMeters) ? depthMeters : 0.001);
  const availableWidth = Math.max(0.001, Number.isFinite(availableWidthSvg) ? availableWidthSvg : 0.001);
  const availableHeight = Math.max(0.001, Number.isFinite(availableHeightSvg) ? availableHeightSvg : 0.001);
  const fitSvgUnitsPerMeter = Math.min(availableWidth / frontage, availableHeight / depth);
  if (mode === 'fit') {
    return {
      mode,
      denominator: null,
      label: 'NTS',
      svgUnitsPerMeter: fitSvgUnitsPerMeter,
      physicalMillimetersPerMeter: null,
    };
  }

  let denominator: number = PLAN_STANDARD_SCALE_DENOMINATORS.find((candidate) => (
    (1_000 / candidate) * SVG_UNITS_PER_MM <= fitSvgUnitsPerMeter + 1e-9
  )) ?? PLAN_STANDARD_SCALE_DENOMINATORS[PLAN_STANDARD_SCALE_DENOMINATORS.length - 1];
  while ((1_000 / denominator) * SVG_UNITS_PER_MM > fitSvgUnitsPerMeter + 1e-9) {
    denominator = nextPreferredScaleDenominator(denominator);
  }
  return {
    mode,
    denominator,
    label: `1:${denominator}`,
    svgUnitsPerMeter: (1_000 / denominator) * SVG_UNITS_PER_MM,
    physicalMillimetersPerMeter: 1_000 / denominator,
  };
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

interface WrappedScheduleLine {
  text: string;
  estimatedWidth: number;
}

/**
 * SVG export cannot rely on a browser canvas/font measurement.  This
 * deliberately conservative advance model keeps full-width Japanese glyphs at
 * 1em and uses typical sans-serif advances for Latin/numeric construction
 * notation.  It is deterministic in browsers, workers and Vitest.
 */
function estimateScheduleTextWidth(text: string, fontSize: number): number {
  return Array.from(text).reduce((width, glyph) => {
    if (glyph === ' ' || glyph === '\t') return width + fontSize * 0.34;
    if (glyph === '\u3000') return width + fontSize;
    if (/^[A-Z0-9]$/.test(glyph)) return width + fontSize * 0.64;
    if (/^[a-z]$/.test(glyph)) return width + fontSize * 0.56;
    if (/^[.,:;!?'"`|/\\()\[\]{}+\-=]$/.test(glyph)) return width + fontSize * 0.38;
    if (/^[\u0020-\u007e]$/.test(glyph)) return width + fontSize * 0.68;
    return width + fontSize;
  }, 0);
}

function wrapScheduleText(text: string, maximumWidth: number, fontSize: number): WrappedScheduleLine[] {
  const normalized = text.trim().replace(/\s+/gu, ' ');
  if (!normalized) return [{ text: '', estimatedWidth: 0 }];
  const words = normalized.split(' ');
  const lines: WrappedScheduleLine[] = [];
  let current = '';

  const pushCurrent = () => {
    if (!current) return;
    lines.push({ text: current, estimatedWidth: estimateScheduleTextWidth(current, fontSize) });
    current = '';
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateScheduleTextWidth(candidate, fontSize) <= maximumWidth + 1e-6) {
      current = candidate;
      continue;
    }
    pushCurrent();
    if (estimateScheduleTextWidth(word, fontSize) <= maximumWidth + 1e-6) {
      current = word;
      continue;
    }

    // A user-entered name may contain no spaces. Split it by Unicode code
    // point so no single tspan can cross the audited schedule-column bound.
    for (const glyph of Array.from(word)) {
      const glyphCandidate = `${current}${glyph}`;
      if (current && estimateScheduleTextWidth(glyphCandidate, fontSize) > maximumWidth + 1e-6) {
        pushCurrent();
      }
      current += glyph;
    }
  }
  pushCurrent();
  return lines;
}

function safeColor(color: string, fallback = '#8a918c'): string {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color.trim()) ? color.trim() : fallback;
}

function safeImageDataUrl(value: string | undefined): string | null {
  if (!value) return null;
  return /^data:image\/(?:png|jpeg|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value) ? value : null;
}

function documentTimestamp(value: string): string {
  const parsed = new Date(value);
  const source = Number.isFinite(parsed.getTime()) ? parsed : new Date(FALLBACK_DOCUMENT_TIMESTAMP);
  const jst = new Date(source.getTime() + 9 * 60 * 60 * 1000);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${jst.getUTCFullYear()}/${pad(jst.getUTCMonth() + 1)}/${pad(jst.getUTCDate())} ${pad(jst.getUTCHours())}:${pad(jst.getUTCMinutes())}:${pad(jst.getUTCSeconds())} JST`;
}

function planMillimeters(value: number | undefined): string {
  return Number.isFinite(value) ? String(Math.round(value! * 1000)) : '未登録';
}

function verticalConnectionMark(connection: VerticalConnection, index: number): string {
  return `${connection.kind === 'elevator' ? 'EV' : 'ST'}${String(index + 1).padStart(2, '0')}`;
}

function verticalOuterDimensionLabel(connection: VerticalConnection): string {
  return `外形 ${planMillimeters(connection.width)}×${planMillimeters(connection.depth)}`;
}

function verticalConstructionSummary(connection: VerticalConnection): string {
  if (connection.kind === 'stair' && connection.stairSpecification) {
    const spec = connection.stairSpecification;
    return `有効W${planMillimeters(spec.clearWidth)} T${planMillimeters(spec.treadDepth)}/R${planMillimeters(spec.riserHeight)} ${spec.riserCount}段 踊場D${planMillimeters(spec.landingDepth)} ガードH${planMillimeters(spec.guardHeight)}`;
  }
  if (connection.kind === 'elevator' && connection.elevatorSpecification) {
    const spec = connection.elevatorSpecification;
    return `シャフト${planMillimeters(spec.shaftWidth)}×${planMillimeters(spec.shaftDepth)} かご${planMillimeters(spec.carClearWidth)}×${planMillimeters(spec.carClearDepth)} 出入口W${planMillimeters(spec.doorClearWidth)} 前面D${planMillimeters(spec.frontClearDepth)}`;
  }
  return '施工仕様未登録（編集パネルで計画値を登録）';
}

function verticalPlanDestinationLabel(geometry: Readonly<VerticalPlanGeometryMm>): string {
  if (geometry.travel === 'both') return [geometry.adjacentLevelNames.down, geometry.adjacentLevelNames.up].filter(Boolean).join(' / ');
  return geometry.adjacentLevelNames[geometry.travel] ?? '';
}

function footprintPathData(
  regions: readonly ProjectFootprintRegion2D[],
  sx: (meters: number) => number,
  sy: (meters: number) => number,
): string {
  return regions
    .flatMap((region) => [region.outer, ...region.holes])
    .filter((ring) => ring.length >= 3)
    .map((ring) => ring.map((point, index) => `${index === 0 ? 'M' : 'L'} ${sx(point.x)} ${sy(point.y)}`).join(' ') + ' Z')
    .join(' ');
}

function polygonInteriorAnnotationPoint(points: Point[]): Point {
  const centroid = polygonCentroid(points);
  if (pointInPolygon(centroid, points, 0.001)) return centroid;
  const bounds = polygonBounds(points);
  for (const yFraction of [0.5, 0.25, 0.75, 0.125, 0.875]) {
    for (const xFraction of [0.5, 0.25, 0.75, 0.125, 0.875]) {
      const candidate = { x: bounds.x + bounds.width * xFraction, y: bounds.y + bounds.depth * yFraction };
      if (pointInPolygon(candidate, points, 0.001)) return candidate;
    }
  }
  return points[0] ?? { x: 0, y: 0 };
}

function ceilingPolygon(ceiling: Ceiling): Point[] {
  if (ceiling.polygon && ceiling.polygon.length >= 3) {
    return ceiling.polygon.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }));
  }
  return [
    { x: ceiling.x, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y + ceiling.depth },
    { x: ceiling.x, y: ceiling.y + ceiling.depth },
  ];
}

interface OpeningGeometry extends OpeningPlanGeometry {
  wall: Wall;
}

function openingGeometry(opening: Opening, walls: Wall[]): OpeningGeometry | null {
  const wall = walls.find((candidate) => candidate.id === opening.hostWallId);
  if (!wall) return null;
  const geometry = buildOpeningPlanGeometry(wall, opening);
  return geometry ? { ...geometry, wall } : null;
}

function openingAnnotationBounds(opening: Opening, walls: Wall[]): Rect | null {
  const geometry = openingGeometry(opening, walls);
  if (!geometry) return null;
  const points = [
    geometry.placement.start,
    geometry.placement.end,
    // Match the established callout footprint while supporting both leaves of a double
    // door. Arc interiors, jamb thickness and panel outlines remain inside this envelope.
    ...geometry.swingArcs.map((arc) => arc.end),
  ];
  const bounds = polygonBounds(points);
  const padding = opening.kind === 'passage' ? 0.32 : 0.18;
  return {
    x: bounds.x - padding,
    y: bounds.y - padding,
    width: bounds.width + padding * 2,
    depth: bounds.depth + padding * 2,
  };
}

function phaseStyle(phase: ProjectPhase): { stroke: string; fill: string; dash?: string; label: string } {
  if (phase === 'demolish') return { stroke: '#b34943', fill: '#f5ddda', dash: '14 8', label: '撤去' };
  if (phase === 'existing') return { stroke: '#697570', fill: '#e8ebe8', dash: '10 5 2 5', label: '既存' };
  return { stroke: '#31433d', fill: '#dfe6e1', label: '新設' };
}

function rectOverlapArea(a: Rect, b: Rect): number {
  const width = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const depth = Math.max(0, Math.min(a.y + a.depth, b.y + b.depth) - Math.max(a.y, b.y));
  return width * depth;
}

function expandRect(rect: Rect, padding: number): Rect {
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    depth: rect.depth + padding * 2,
  };
}

function rectDistance(a: Rect, b: Rect): number {
  const dx = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), 0);
  const dy = Math.max(b.y - (a.y + a.depth), a.y - (b.y + b.depth), 0);
  return Math.hypot(dx, dy);
}

function pointInsideRect(point: Point, rect: Rect): boolean {
  return point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.depth;
}

function segmentIntersectsRect(start: Point, end: Point, rect: Rect): boolean {
  if (pointInsideRect(start, rect) || pointInsideRect(end, rect)) return true;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let lower = 0;
  let upper = 1;
  const clips: Array<[number, number]> = [
    [-dx, start.x - rect.x],
    [dx, rect.x + rect.width - start.x],
    [-dy, start.y - rect.y],
    [dy, rect.y + rect.depth - start.y],
  ];
  for (const [direction, distance] of clips) {
    if (Math.abs(direction) < 1e-9) {
      if (distance < 0) return false;
      continue;
    }
    const ratio = distance / direction;
    if (direction < 0) lower = Math.max(lower, ratio);
    else upper = Math.min(upper, ratio);
    if (lower > upper) return false;
  }
  return lower <= upper;
}

interface LeaderRoute {
  points: Point[];
  mode: 'direct' | 'orthogonal' | 'detour';
  clear: boolean;
}

function leaderRouteLength(points: Point[]): number {
  return points.slice(1).reduce(
    (sum, point, index) => sum + Math.hypot(point.x - points[index].x, point.y - points[index].y),
    0,
  );
}

function pointToRectDistance(point: Point, rect: Rect): number {
  const dx = Math.max(rect.x - point.x, point.x - (rect.x + rect.width), 0);
  const dy = Math.max(rect.y - point.y, point.y - (rect.y + rect.depth), 0);
  return Math.hypot(dx, dy);
}

function pointToSegmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared < 1e-12) return Math.hypot(point.x - start.x, point.y - start.y);
  const ratio = Math.min(1, Math.max(0, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + ratio * dx), point.y - (start.y + ratio * dy));
}

function segmentToRectDistance(start: Point, end: Point, rect: Rect): number {
  if (segmentIntersectsRect(start, end, rect)) return 0;
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.depth },
    { x: rect.x, y: rect.y + rect.depth },
  ];
  return Math.min(
    pointToRectDistance(start, rect),
    pointToRectDistance(end, rect),
    ...corners.map((corner) => pointToSegmentDistance(corner, start, end)),
  );
}

function leaderRouteClearance(points: Point[], blockers: Rect[]): number {
  if (blockers.length === 0) return Number.POSITIVE_INFINITY;
  return Math.min(...points.slice(1).flatMap((point, index) => (
    blockers.map((blocker) => segmentToRectDistance(points[index], point, blocker))
  )));
}

function routeLeader(
  start: Point,
  end: Point,
  blockers: Rect[],
  bounds: Rect,
  clearance: number,
): LeaderRoute {
  const expandedBlockers = blockers
    .map((blocker) => expandRect(blocker, clearance));
  const dedupe = (points: Point[]) => points.filter((point, index) => (
    index === 0 || Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) > 1e-6
  ));
  const candidates: LeaderRoute[] = [
    { points: [start, end], mode: 'direct', clear: false },
    { points: dedupe([start, { x: end.x, y: start.y }, end]), mode: 'orthogonal', clear: false },
    { points: dedupe([start, { x: start.x, y: end.y }, end]), mode: 'orthogonal', clear: false },
  ];
  const detourOffset = Math.max(clearance * 0.3, 0.02);
  // A blocker outside the start/end envelope cannot obstruct the direct or either
  // orthogonal route. Keep it in final collision validation, but do not manufacture
  // four detour candidates from it. Dense schedules otherwise turn routing into O(n²)
  // candidate growth for every label without changing the selected route.
  const routeEnvelope = {
    x: Math.min(start.x, end.x) - clearance,
    y: Math.min(start.y, end.y) - clearance,
    width: Math.abs(end.x - start.x) + clearance * 2,
    depth: Math.abs(end.y - start.y) + clearance * 2,
  };
  const detourBlockers = expandedBlockers.filter((blocker) => rectOverlapArea(blocker, routeEnvelope) > 0);
  detourBlockers.forEach((blocker) => {
    [blocker.x - detourOffset, blocker.x + blocker.width + detourOffset].forEach((x) => {
      candidates.push({ points: dedupe([start, { x, y: start.y }, { x, y: end.y }, end]), mode: 'detour', clear: false });
    });
    [blocker.y - detourOffset, blocker.y + blocker.depth + detourOffset].forEach((y) => {
      candidates.push({ points: dedupe([start, { x: start.x, y }, { x: end.x, y }, end]), mode: 'detour', clear: false });
    });
  });
  [bounds.x + clearance, bounds.x + bounds.width - clearance].forEach((x) => {
    candidates.push({ points: dedupe([start, { x, y: start.y }, { x, y: end.y }, end]), mode: 'detour', clear: false });
  });
  [bounds.y + clearance, bounds.y + bounds.depth - clearance].forEach((y) => {
    candidates.push({ points: dedupe([start, { x: start.x, y }, { x: end.x, y }, end]), mode: 'detour', clear: false });
  });
  const clearCandidates = candidates.filter((candidate) => (
    candidate.points.slice(1, -1).every((point) => pointInsideRect(point, bounds))
    && candidate.points.slice(1).every((point, index) => (
      expandedBlockers.every((blocker) => !segmentIntersectsRect(candidate.points[index], point, blocker))
    ))
  ));
  const chosen = (clearCandidates.length > 0 ? clearCandidates : candidates)
    .sort((first, second) => {
      return leaderRouteLength(first.points) + first.points.length * clearance * 0.12
        - leaderRouteLength(second.points) - second.points.length * clearance * 0.12;
    })[0];
  return { ...chosen, clear: clearCandidates.length > 0 };
}

function centeredRect(center: Point, width: number, depth: number): Rect {
  return { x: center.x - width / 2, y: center.y - depth / 2, width, depth };
}

function closestPointOnRoundedRect(from: Point, rect: Rect, radius: number): Point {
  const halfWidth = rect.width / 2;
  const halfDepth = rect.depth / 2;
  const safeRadius = Math.max(0, Math.min(radius, halfWidth, halfDepth));
  const center = { x: rect.x + halfWidth, y: rect.y + halfDepth };
  const core = {
    x: Math.min(center.x + halfWidth - safeRadius, Math.max(center.x - halfWidth + safeRadius, from.x)),
    y: Math.min(center.y + halfDepth - safeRadius, Math.max(center.y - halfDepth + safeRadius, from.y)),
  };
  const dx = from.x - core.x;
  const dy = from.y - core.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 1e-9) {
    return { x: core.x + dx / distance * safeRadius, y: core.y + dy / distance * safeRadius };
  }
  const distances = [
    { distance: from.x - rect.x, point: { x: rect.x, y: from.y } },
    { distance: rect.x + rect.width - from.x, point: { x: rect.x + rect.width, y: from.y } },
    { distance: from.y - rect.y, point: { x: from.x, y: rect.y } },
    { distance: rect.y + rect.depth - from.y, point: { x: from.x, y: rect.y + rect.depth } },
  ];
  return distances.sort((first, second) => first.distance - second.distance)[0].point;
}

/**
 * Keep the leader origin inside its zone while guaranteeing that the complete
 * anchor dot footprint remains clear of opaque annotation cards.
 */
function findVisibleZoneAnchors(zone: Zone, blockers: Rect[], footprint: number): Point[] {
  const polygon = zonePolygon(zone);
  const bounds = polygonBounds(polygon);
  const preferred = findZoneLabelCenter(zone, [], footprint, footprint);
  const boundaryInset = Math.max(0.06, footprint / 2 + 0.01);
  // A deterministic 9×9 interior lattice is sufficient for the short leader probe.
  // The former 17×17 lattice was repeatedly expanded across every dense-zone label.
  const fractions = Array.from({ length: 9 }, (_, index) => (index + 1) / 10);
  const candidates = [
    preferred,
    ...fractions.flatMap((fy) => fractions.map((fx) => ({
      x: bounds.x + bounds.width * fx,
      y: bounds.y + bounds.depth * fy,
    }))),
  ]
    .map((center) => ({ center, rect: centeredRect(center, footprint, footprint) }))
    .filter(({ center }) => center.x > bounds.x + boundaryInset
      && center.x < bounds.x + bounds.width - boundaryInset
      && center.y > bounds.y + boundaryInset
      && center.y < bounds.y + bounds.depth - boundaryInset)
    .filter((candidate) => rectInsidePolygon(candidate.rect, polygon, 0.002))
    .filter((candidate) => blockers.every((blocker) => rectOverlapArea(candidate.rect, blocker) < 1e-9))
    .sort((first, second) => (
      Math.hypot(first.center.x - preferred.x, first.center.y - preferred.y)
      - Math.hypot(second.center.x - preferred.x, second.center.y - preferred.y)
    ));
  if (candidates.length > 0) return candidates.map((candidate) => candidate.center);
  const fallback = findZoneLabelCenter(zone, blockers, footprint, footprint);
  const inset = boundaryInset + 0.01;
  const safeFallback = {
    x: Math.min(bounds.x + bounds.width - inset, Math.max(bounds.x + inset, fallback.x)),
    y: Math.min(bounds.y + bounds.depth - inset, Math.max(bounds.y + inset, fallback.y)),
  };
  return pointInPolygon(safeFallback, polygon) ? [safeFallback] : [fallback];
}

function rectInsideRect(rect: Rect, bounds: Rect): boolean {
  return rect.x >= bounds.x
    && rect.y >= bounds.y
    && rect.x + rect.width <= bounds.x + bounds.width
    && rect.y + rect.depth <= bounds.y + bounds.depth;
}

function perimeterCenters(bounds: Rect, width: number, depth: number, slots = 18): Point[] {
  return Array.from({ length: slots }, (_, index) => (index + 0.5) / slots).flatMap((fraction) => [
    { x: bounds.x + bounds.width * fraction, y: bounds.y + depth / 2 },
    { x: bounds.x + bounds.width * fraction, y: bounds.y + bounds.depth - depth / 2 },
    { x: bounds.x + width / 2, y: bounds.y + bounds.depth * fraction },
    { x: bounds.x + bounds.width - width / 2, y: bounds.y + bounds.depth * fraction },
  ]);
}

interface ZoneLabelPlacement {
  center: Point;
  rect: Rect;
  mode: 'internal' | 'callout' | 'reference';
  anchor: Point;
}

function placeZoneLabel(
  zone: Zone,
  blockers: Rect[],
  labelWidth: number,
  labelDepth: number,
  calloutBounds: Rect,
  referenceWidth: number,
  referenceDepth: number,
  referenceClearance: number,
): ZoneLabelPlacement {
  const polygon = zonePolygon(zone);
  const bounds = polygonBounds(polygon);
  const internalCenter = findZoneLabelCenter(zone, blockers, labelWidth, labelDepth);
  const internalRect = centeredRect(internalCenter, labelWidth, labelDepth);
  const internalCollision = blockers.reduce((sum, blocker) => sum + rectOverlapArea(internalRect, blocker), 0);
  if (rectInsidePolygon(internalRect, polygon, 0.002) && internalCollision < 0.0001) {
    return { center: internalCenter, rect: internalRect, mode: 'internal', anchor: internalCenter };
  }

  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.depth / 2;
  const gap = LABEL_CLEARANCE_M;
  const horizontalFractions = [0.5, 0.25, 0.75];
  const verticalFractions = [0.5, 0.25, 0.75];
  const candidates: Point[] = [
    ...horizontalFractions.flatMap((fraction) => [
      { x: bounds.x + bounds.width * fraction, y: bounds.y - labelDepth / 2 - gap },
      { x: bounds.x + bounds.width * fraction, y: bounds.y + bounds.depth + labelDepth / 2 + gap },
    ]),
    ...verticalFractions.flatMap((fraction) => [
      { x: bounds.x - labelWidth / 2 - gap, y: bounds.y + bounds.depth * fraction },
      { x: bounds.x + bounds.width + labelWidth / 2 + gap, y: bounds.y + bounds.depth * fraction },
    ]),
    ...perimeterCenters(calloutBounds, labelWidth, labelDepth),
  ];
  const ranked = candidates
    .map((center) => ({ center, rect: centeredRect(center, labelWidth, labelDepth) }))
    .filter((candidate) => rectInsideRect(candidate.rect, calloutBounds))
    .map((candidate) => ({
      ...candidate,
      collision: blockers.reduce((sum, blocker) => sum + rectOverlapArea(candidate.rect, blocker), 0),
      score: rectOverlapArea(candidate.rect, bounds) * 200 + Math.hypot(candidate.center.x - centerX, candidate.center.y - centerY),
    }))
    .filter((candidate) => candidate.collision < 0.0001)
    .sort((a, b) => a.score - b.score);
  const chosen = ranked.at(0);
  const chosenDistance = chosen ? Math.hypot(chosen.center.x - centerX, chosen.center.y - centerY) : Number.POSITIVE_INFINITY;
  if (chosen && chosenDistance <= Math.max(2.2, Math.max(bounds.width, bounds.depth) * 1.4)) {
    const anchor = {
      x: Math.min(bounds.x + bounds.width, Math.max(bounds.x, chosen.center.x)),
      y: Math.min(bounds.y + bounds.depth, Math.max(bounds.y, chosen.center.y)),
    };
    return { center: chosen.center, rect: chosen.rect, mode: 'callout', anchor };
  }

  // 全文札を置けない密集部は番号バブルへ縮退し、全文はゾーン表で必ず保持する。
  const referenceGap = LABEL_CLEARANCE_M;
  const referenceLocalCandidates = [
    ...[0.2, 0.5, 0.8].flatMap((fraction) => [
      { x: bounds.x + bounds.width * fraction, y: bounds.y - referenceDepth / 2 - referenceGap },
      { x: bounds.x + bounds.width * fraction, y: bounds.y + bounds.depth + referenceDepth / 2 + referenceGap },
      { x: bounds.x - referenceWidth / 2 - referenceGap, y: bounds.y + bounds.depth * fraction },
      { x: bounds.x + bounds.width + referenceWidth / 2 + referenceGap, y: bounds.y + bounds.depth * fraction },
    ]),
    ...[-1, 1].flatMap((horizontalSide) => [-1, 1].map((verticalSide) => ({
      x: horizontalSide < 0
        ? bounds.x - referenceWidth / 2 - referenceGap
        : bounds.x + bounds.width + referenceWidth / 2 + referenceGap,
      y: verticalSide < 0
        ? bounds.y - referenceDepth / 2 - referenceGap
        : bounds.y + bounds.depth + referenceDepth / 2 + referenceGap,
    }))),
  ];
  // 標準尺度では長い室名札がモデル空間上大きくなる。固定の20/50/80%候補だけで
  // 局所的な空きを見落とし、用紙外周へ長いleaderを引かないよう近傍を決定的に細査する。
  const referenceSearchRadius = Math.max(2.4, Math.max(bounds.width, bounds.depth) * 1.35);
  const referenceSearchStep = Math.max(0.14, Math.min(0.25, referenceDepth / 4));
  const referenceSearchSteps = Math.ceil(referenceSearchRadius * 2 / referenceSearchStep);
  const referenceGridCandidates = Array.from({ length: referenceSearchSteps + 1 }, (_, yIndex) => (
    Array.from({ length: referenceSearchSteps + 1 }, (_unused, xIndex) => ({
      x: centerX - referenceSearchRadius + xIndex * (referenceSearchRadius * 2 / referenceSearchSteps),
      y: centerY - referenceSearchRadius + yIndex * (referenceSearchRadius * 2 / referenceSearchSteps),
    }))
  )).flat();
  const referenceCandidates = [
    ...referenceLocalCandidates,
    ...[0.2, 0.5, 0.8].flatMap((fy) => [0.2, 0.5, 0.8].map((fx) => ({
      x: bounds.x + bounds.width * fx,
      y: bounds.y + bounds.depth * fy,
    }))),
    ...referenceGridCandidates,
    ...perimeterCenters(calloutBounds, referenceWidth, referenceDepth, 24),
  ]
    .map((center) => ({ center, rect: centeredRect(center, referenceWidth, referenceDepth) }))
    .filter((candidate) => rectInsideRect(candidate.rect, calloutBounds))
    .filter((candidate) => blockers.every((blocker) => rectOverlapArea(expandRect(candidate.rect, LABEL_CLEARANCE_M * 0.65), blocker) < 0.0001))
    .sort((a, b) => Math.hypot(a.center.x - centerX, a.center.y - centerY) - Math.hypot(b.center.x - centerX, b.center.y - centerY))
    .slice(0, 12);
  const routeAnchors = findVisibleZoneAnchors(
    zone,
    blockers.map((blocker) => expandRect(blocker, referenceClearance * 0.3)),
    Math.max(0.02, Math.min(referenceClearance, 0.14)),
  ).slice(0, 6);
  const routedReferences = referenceCandidates.map((candidate) => {
    const routes = routeAnchors.map((anchor) => {
      const labelEdge = closestPointOnRoundedRect(anchor, candidate.rect, candidate.rect.depth / 2);
      const route = routeLeader(anchor, labelEdge, blockers, calloutBounds, referenceClearance);
      return { anchor, route, length: leaderRouteLength(route.points) };
    });
    const bestRoute = (routes.some((route) => route.route.clear)
      ? routes.filter((route) => route.route.clear)
      : routes).sort((first, second) => first.length - second.length)[0];
    return {
      ...candidate,
      routeClear: bestRoute?.route.clear ?? false,
      routeLength: bestRoute?.length ?? Number.POSITIVE_INFINITY,
      anchor: bestRoute?.anchor,
    };
  }).sort((first, second) => (
    Number(second.routeClear) - Number(first.routeClear)
    || first.routeLength - second.routeLength
    || Math.hypot(first.center.x - centerX, first.center.y - centerY) - Math.hypot(second.center.x - centerX, second.center.y - centerY)
  ));
  const reference = routedReferences[0] ?? {
    center: { x: calloutBounds.x + referenceWidth / 2, y: calloutBounds.y + referenceDepth / 2 },
    rect: { x: calloutBounds.x, y: calloutBounds.y, width: referenceWidth, depth: referenceDepth },
    anchor: undefined,
  };
  const anchor = reference.anchor ?? {
    x: Math.min(bounds.x + bounds.width, Math.max(bounds.x, reference.center.x)),
    y: Math.min(bounds.y + bounds.depth, Math.max(bounds.y, reference.center.y)),
  };
  return { center: reference.center, rect: reference.rect, mode: 'reference', anchor };
}

function openingMarkPrefix(kind: Opening['kind']): string {
  return kind === 'door' ? 'D' : kind === 'window' ? 'W' : 'P';
}

function openingKindLabel(kind: Opening['kind']): string {
  return kind === 'door' ? '扉' : kind === 'window' ? '窓' : '通路';
}

function openingScheduleName(opening: Opening, mark: string): string {
  const compactName = opening.name.replace(/[^a-z0-9]/gi, '').toUpperCase();
  const compactMark = mark.replace(/[^a-z0-9]/gi, '').toUpperCase();
  const generatedMarkName = /^[DWP]\d+$/.test(compactName);
  return compactName === compactMark || generatedMarkName
    ? openingKindLabel(opening.kind)
    : `${opening.name}・${openingKindLabel(opening.kind)}`;
}

function openingOperationLabel(opening: Opening): string {
  const semantics = resolveOpeningPlanSemantics(opening);
  if (semantics.variant === 'window') return semantics.operation === 'sliding' ? '引違い窓' : 'FIX';
  if (semantics.variant === 'passage') return 'OPEN';
  if (semantics.variant === 'sliding') return semantics.leafCount === 1 ? '片引き' : '引違い';
  if (semantics.operation === 'swing-in' || semantics.operation === 'swing-out') {
    const leaf = semantics.variant === 'double' ? '両開き' : '片開き';
    return `${leaf} ${semantics.opensToward === 'positive-normal' ? 'N+' : 'N-'} ${semantics.handing === 'left' ? 'L' : 'R'}`;
  }
  return '建具';
}

function fixtureSymbolSvg(fixture: Fixture, sx: (m: number) => number, sy: (m: number) => number, scale: number, allFixtures:Fixture[],validWallHost=false,refrigeration:ReturnType<typeof strictRefrigerationDrawingReference>=null,bwWidth:ReturnType<typeof bwWidthDrawingReference>=null,checkoutProofer:ReturnType<typeof checkoutProoferDrawingReference>=null,bs096:ReturnType<typeof bs096DrawingReference>=null,sar350:ReturnType<typeof sar350tvcDrawingReference>=null,kzBoard:ReturnType<typeof kzBoardDrawingReference>=null,treNb:ReturnType<typeof treWtNbDrawingReference>=null,hr120bt:ReturnType<typeof hr120btDrawingReference>=null,mrycl06:ReturnType<typeof mrycl06DrawingReference>=null,mbk4:ReturnType<typeof mbk4DrawingReference>=null,mihl10:ReturnType<typeof mihl10DrawingReference>=null,mrs060:ReturnType<typeof mrs060DrawingReference>=null,mpr3:ReturnType<typeof mpr3DrawingReference>=null,vtb20:ReturnType<typeof vtb20DrawingReference>=null,nkb120:ReturnType<typeof nkb120DrawingReference>=null,cutaway:ReturnType<typeof checkoutCutawayDrawingReference>=null): string[] {
  if (Math.min(fixture.width, fixture.depth) * scale < 14) return [];
  const x = sx(fixture.x);
  const y = sy(fixture.y);
  const width = fixture.width * scale;
  const depth = fixture.depth * scale;
  const cx = x + width / 2;
  const cy = y + depth / 2;
  const inset = Math.max(2, Math.min(7, width * 0.14, depth * 0.14));
  const radius = Math.max(2, Math.min(width, depth) * 0.1);
  const rotation = Number.isFinite(fixture.rotation) ? fixture.rotation : 0;
  const open = `<g transform="rotate(${rotation} ${cx} ${cy})" fill="none" stroke="#26312d" stroke-opacity="0.68" stroke-width="0.8">`;
  const close = '</g>';
  const symbol = fixture.shapeKey ?? fixture.kind;
  if(cutaway){
    if(!cutaway.valid||nkb120||vtb20||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=checkoutCutawayPlanMarks(cx,cy,width,depth);
    const l=(role:string,v:typeof p.cap)=>`<line data-role="${role}" data-reference-kind="estimated-cutaway-model-projection" x1="${v.x1}" y1="${v.y1}" x2="${v.x2}" y2="${v.y2}" stroke-dasharray="2 1"/>`;
    return [open,l('fixture-cutaway-step-split',p.split),l('fixture-cutaway-rear-cap',p.cap),close];
  }
  if(nkb120){
    if(!nkb120.valid||vtb20||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=nkb120PlanMarks(cx,cy,width,depth);
    const r=(role:string,a:typeof p.tray,extra='')=>`<rect data-role="${role}" x="${a.x}" y="${a.y}" width="${a.width}" height="${a.height}"${extra}/>`;
    return [open,r('fixture-nkb120-tray-projection',p.tray,' stroke-dasharray="2 1" data-reference-kind="stacked-box-trays-d320-estimated-width-position"'),...p.posts.map(a=>r('fixture-nkb120-rear-post',a,' data-reference-kind="estimated-open-back-post"')),...p.tracks.map(a=>r('fixture-nkb120-closed-door-track',a,' data-reference-kind="estimated-closed-sliding-door-projection"')),close];
  }
  if(vtb20){
    if(!vtb20.valid||mpr3||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=vtb20PlanMarks(cx,cy,width,depth);
    const r=(role:string,a:typeof p.body,extra='')=>`<rect data-role="${role}" x="${a.x}" y="${a.y}" width="${a.width}" height="${a.height}"${extra}/>`;
    return [open,r('fixture-vtb20-body',p.body,' data-reference-kind="manufacturer-nominal-body-projection"'),r('fixture-vtb20-front-outlet',p.outlet,' data-reference-kind="source-front-bracket-and-schematic-outlet"'),r('fixture-vtb20-rear-estimate',p.rear,' stroke-dasharray="2 1" data-reference-kind="rear-projection-estimated-not-sweep"'),close];
  }
  if(mpr3){
    if(!mpr3.valid||mrs060||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=mpr3PlanMarks(cx,cy,width,depth);
    const l=(role:string,a:typeof p.bar,extra='')=>`<line data-role="${role}" x1="${a.x1}" y1="${a.y1}" x2="${a.x2}" y2="${a.y2}"${extra}/>`;
    return [open,`<rect data-role="fixture-mpr3-deck-reference" data-reference-kind="schematic-open-grate-not-support" x="${p.deck.x}" y="${p.deck.y}" width="${p.deck.width}" height="${p.deck.height}"/>`,...p.cage.map(a=>l('fixture-mpr3-three-side-cage',a,' data-reference-kind="schematic-static-not-sweep"')),l('fixture-mpr3-closed-bar',p.bar,' stroke-dasharray="2 1" data-reference-kind="overhead-static-reference"'),...p.grate.map(a=>l('fixture-mpr3-grate-schematic',a)),close];
  }
  if(mrs060){
    if(!mrs060.valid||mihl10||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=mrs060PlanMarks(cx,cy,width,depth);
    const rr=(role:string,b:typeof p.body,extra='')=>`<rect data-role="${role}" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"${extra}/>`;
    return [open,rr('fixture-mrs060-nominal-body-reference',p.body),rr('fixture-mrs060-rear-strip-reference',p.rearStrip,' stroke-dasharray="2 1" data-reference-kind="projection-envelope-only"'),rr('fixture-mrs060-front-strip-reference',p.frontStrip,' stroke-dasharray="2 1" data-reference-kind="projection-envelope-only"'),`<line data-role="fixture-mrs060-door-reference" data-reference-kind="closed-reference" x1="${p.door.x1}" y1="${p.door.y1}" x2="${p.door.x2}" y2="${p.door.y2}"/>`,close];
  }
  if(mihl10){
    if(!mihl10.valid||mbk4||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=mihl10PlanMarks(cx,cy,width,depth);
    const rr=(role:string,b:typeof p.body,extra='')=>`<rect data-role="${role}" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"${extra}/>`;
    return [open,rr('fixture-mihl10-nominal-body-reference',p.body),rr('fixture-mihl10-front-strip-reference',p.frontStrip,' stroke-dasharray="2 1" data-reference-kind="estimated-projection-envelope-only"'),rr('fixture-mihl10-plate-reference',p.plate),rr('fixture-mihl10-guard-reference',p.guard),...p.rings.map(a=>`<ellipse data-role="fixture-mihl10-ring-reference" data-reference-kind="estimated-inactive-marking" cx="${a.cx}" cy="${a.cy}" rx="${a.rx}" ry="${a.ry}" stroke-dasharray="2 1"/>`),close];
  }
  if(mbk4){
    if(!mbk4.valid||mrycl06||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=mbk4PlanMarks(cx,cy,width,depth);
    return [open,`<line data-role="fixture-mbk4-hidden-divider-reference" data-reference-kind="occluded-under-top" x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke-dasharray="2 1"/>`,close];
  }
  if(mrycl06){
    if(!mrycl06.valid||hr120bt||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    return [open,...mrycl06PlanMarks(cx,cy,width,depth).map(p=>`<ellipse data-role="fixture-mrycl06-closed-shutter-reference" data-reference-kind="closed-cover-estimated" cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" stroke-dasharray="2 1"/>`),close];
  }
  if(hr120bt){
    if(!hr120bt.valid||treNb||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=hr120btPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-hr120bt-nominal-body-reference" data-reference-kind="nominal-body" x="${p.body.x}" y="${p.body.y}" width="${p.body.width}" height="${p.body.height}"/>`,`<rect data-role="fixture-hr120bt-handle-strip-reference" data-reference-kind="projection-envelope-only" x="${p.frontStrip.x}" y="${p.frontStrip.y}" width="${p.frontStrip.width}" height="${p.frontStrip.height}" stroke-dasharray="2 1"/>`,close];
  }
  if(treNb){
    if(!treNb.valid||!treNb.details||kzBoard||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=treWtNbPlanMarks(cx,cy,width,depth,treNb.details).top;
    return [open,`<rect data-role="fixture-tre-nb-top-reference" data-reference-kind="schematic-visible-top-only" x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}" stroke-dasharray="2 1"/>`,close];
  }
  if(kzBoard){
    if(!kzBoard.valid||!kzBoard.details||sar350||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=kzBoardPlanMarks(cx,cy,width,depth,kzBoard.details);
    const kzOpen=kzBoard.details.id==='storeexpress-61-535-29-1-black-board-double'?open.replace('stroke="#26312d"',`stroke="${KZ_BOARD_BLACK_GLYPH_STROKE}"`):open;
    const rr=(role:string,b:typeof p.board)=>`<rect data-role="${role}" data-reference-kind="independent-static-approximation" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"/>`;
    return [kzOpen,...p.stages.map(b=>rr('fixture-kz-board-stage-reference',b)),...p.posts.map(b=>rr('fixture-kz-board-post-reference',b)),rr('fixture-kz-board-solid-panel-reference',p.board),close];
  }
  if(sar350){
    if(!sar350.valid||bs096||checkoutProofer||bwWidth||refrigeration)return [];
    const p=sar350tvcPlanMarks(cx,cy,width,depth);
    const ln=(role:string,l:typeof p.rearBand,extra='')=>`<line data-role="${role}" data-reference-kind="independent-static-approximation" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" ${extra}/>`;
    return [open,...p.sideGlass.map(l=>ln('fixture-sar350-side-glass-reference',l)),ln('fixture-sar350-rear-band-reference',p.rearBand),ln('fixture-sar350-shelf-projection-reference',p.shelfProjection,' data-reference-shelf-count="3" stroke-dasharray="2 1"'),close];
  }
  if(bs096){
    if(!bs096.valid||!bs096.details||checkoutProofer||bwWidth||refrigeration)return [];
    const {backguard,bowls,drains}=bs096PlanMarks(cx,cy,width,depth,bs096.details);
    const rr=(role:string,b:typeof backguard)=>`<rect data-role="${role}" data-reference-kind="independent-static-approximation" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"/>`;
    return [open,rr('fixture-bs096-backguard-reference',backguard),...bowls.map(b=>rr('fixture-bs096-bowl-reference',b)),...drains.flatMap(d=>[`<line data-role="fixture-bs096-drain-center-reference" data-reference-kind="schematic-center-only" x1="${d.x-width*20/900}" y1="${d.y}" x2="${d.x+width*20/900}" y2="${d.y}"/>`,`<line data-role="fixture-bs096-drain-center-reference" data-reference-kind="schematic-center-only" x1="${d.x}" y1="${d.y-depth*20/600}" x2="${d.x}" y2="${d.y+depth*20/600}"/>`]),close];
  }
  if(checkoutProofer){
    if(!checkoutProofer.valid||bwWidth||refrigeration)return [];
    const p=checkoutProoferPlanMarks(cx,cy,width,depth,checkoutProofer.details);
    if(p.staffEdge)return [open,`<line data-role="fixture-checkout-flat-staff-edge-reference" data-reference-kind="open-storage-facing-reference" x1="${p.staffEdge.x1}" y1="${p.staffEdge.y1}" x2="${p.staffEdge.x2}" y2="${p.staffEdge.y2}" stroke-dasharray="2 1"/>`,close];
    const b=p.body!,q=p.frontStrip!;
    return [open,`<rect data-role="fixture-mbkh-body-reference" data-reference-kind="nominal-body" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"/>`,`<rect data-role="fixture-mbkh-front-strip-reference" data-reference-kind="not-support-plane" x="${q.x}" y="${q.y}" width="${q.width}" height="${q.height}" stroke-dasharray="2 1"/>`,close];
  }
  if(bwWidth){
    if(!bwWidth.valid||refrigeration)return [];
    const {backguard,flatDeck}=bwWidthPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-bw-width-backguard-reference" data-reference-kind="independent-static-approximation" x="${backguard.x}" y="${backguard.y}" width="${backguard.width}" height="${backguard.height}"/>`,`<rect data-role="fixture-bw-width-flat-deck-reference" data-reference-kind="independent-geometry-not-support" x="${flatDeck.x}" y="${flatDeck.y}" width="${flatDeck.width}" height="${flatDeck.height}" stroke-dasharray="2 1"/>`,close];
  }
  if(refrigeration){
    if(!refrigeration.valid)return [];
    const {body,frontStrip}=refrigerationPlanMarks(cx,cy,width,depth,refrigeration.details);
    return [open,`<rect data-role="fixture-refrigeration-body-reference" data-reference-kind="nominal-body" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-refrigeration-front-projection-reference" data-reference-kind="not-support-plane" x="${frontStrip.x}" y="${frontStrip.y}" width="${frontStrip.width}" height="${frontStrip.height}" stroke-dasharray="2 1"/>`,close];
  }

  if (symbol === 'lateral-glass-showcase-closed') {
    const {lines,shelf}=lateralShowcasePlanMarks(cx,cy,width,depth,Math.min(width,depth)>=144);
    return [open,...lines.map(l=>`<line data-role="${l.role}" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="${l.stroke}" stroke-opacity="0.9"/>`),...(shelf?[`<rect data-role="fixture-lateral-shelf-reference" x="${shelf.x}" y="${shelf.y}" width="${shelf.width}" height="${shelf.height}" stroke="${shelf.stroke}" stroke-opacity="0.9"/>`]:[]),close];
  }

  if (String(symbol)==='gas-table-four-ring-backguard-nominal' && fixture.assetPresetId==='maruzen-mgtx126f-backguard1000') {
    const {guard,large,small}=mgtxNominalPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-mgtx-backguard" data-reference-depth-mm="20" data-reference-kind="nominal-fixed-backguard" x="${guard.x}" y="${guard.y}" width="${guard.width}" height="${guard.height}"/>`,...large.map(c=>`<ellipse data-role="fixture-mgtx-visual-ring-large" data-reference-kind="nominal-visual-ring-only" cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}"/>`),...small.map(c=>`<ellipse data-role="fixture-mgtx-visual-ring-small" data-reference-kind="nominal-visual-ring-only" cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}"/>`),close];
  }
  if (fixture.kind === 'stove' || symbol === 'stove-tabletop' || symbol === 'stove-range') {
    return [open, ...[0.3, 0.7].flatMap((px) => [0.32, 0.7].map((py) => `<circle cx="${x + width * px}" cy="${y + depth * py}" r="${radius}"/>`)), close];
  }
  if (String(symbol)==='espresso-two-group-static' && cimbaliM26DrawingReference(fixture,allFixtures)?.valid) {
    const {body,handles,cupTable,cupRail}=cimbaliM26PlanMarks(cx,cy,width,depth);
    const rr=(role:string,r:typeof body)=>`<rect data-role="${role}" data-reference-kind="independent-fixed-reference" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}"/>`;
    return [open,rr('fixture-cimbali-body-reference',body),...handles.map(r=>rr('fixture-cimbali-handle-reference',r)),rr('fixture-cimbali-cup-table-reference',cupTable),...cupRail.map(r=>rr('fixture-cimbali-cup-rail-reference',r)),close];
  }
  if (String(symbol)==='combi-oven-static-glass-closed' && ssc05msdDrawingReference(fixture,allFixtures)?.valid) {
    const {body,handle,sideValve,topCaps}=ssc05msdPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-ssc-body-reference" data-reference-kind="independent-fixed-reference" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-ssc-handle-reference" x="${handle.x}" y="${handle.y}" width="${handle.width}" height="${handle.height}"/>`,`<rect data-role="fixture-ssc-valve-reference" data-reference-kind="static-not-utility" x="${sideValve.x}" y="${sideValve.y}" width="${sideValve.width}" height="${sideValve.height}"/>`,...topCaps.map(c=>`<ellipse data-role="fixture-ssc-top-cap-reference" data-reference-kind="static-not-utility" cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}"/>`),close];
  }
  if (String(symbol)==='showcase-three-glass-mirror-closed'  && agvDrawingReference(fixture)?.valid) {
    const {body,handleStrip,handle,glass,mirror}=agvPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-agv-body-reference" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-agv-handle-exclusion-reference" data-reference-kind="not-support-plane" x="${handleStrip.x}" y="${handleStrip.y}" width="${handleStrip.width}" height="${handleStrip.height}" stroke-dasharray="2 1"/>`,`<line data-role="fixture-agv-handle-reference" x1="${handle.x1}" y1="${handle.y1}" x2="${handle.x2}" y2="${handle.y2}"/>`,...glass.map(g=>`<line data-role="fixture-agv-glass-reference" data-reference-kind="independent-projection" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}"/>`),`<line data-role="fixture-agv-opaque-rear-reference" data-reference-kind="independent-projection-not-optical" x1="${mirror.x1}" y1="${mirror.y1}" x2="${mirror.x2}" y2="${mirror.y2}"/>`,close];
  }
  if(String(symbol)==='gondola-double-net-empty-static'&&kzDoubleDrawingReference(fixture)?.valid){
    const X=(v:number)=>cx+width*v/926,Y=(v:number)=>cy+depth*v/876;
    const stage=(lo:number)=>`<rect data-role="fixture-kz-stage-reference" data-reference-kind="independent-geometry-not-support" x="${X(-436.8)}" y="${Y(lo)}" width="${width*873.6/926}" height="${depth*400/876}"/>`;
    const posts=[-463,437].map(x=>`<rect data-role="fixture-kz-post-reference" x="${X(x)}" y="${Y(-40)}" width="${width*26/926}" height="${depth*80/876}"/>`);
    const mesh=`<line data-role="fixture-kz-mesh-reference" data-reference-kind="independent-projection" x1="${X(-437)}" y1="${cy}" x2="${X(437)}" y2="${cy}"/>`;
    return [open,stage(-438),stage(38),...posts,mesh,close];
  }
  if (String(symbol)==='gondola-single-mesh-base'  && zapA25706DrawingReference(fixture)?.valid) {
    const {stage,priceRail,posts,mesh}=zapA25706PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-zap-stage-reference" data-reference-kind="independent-geometry-not-support" x="${stage.x}" y="${stage.y}" width="${stage.width}" height="${stage.height}"/>`,`<rect data-role="fixture-zap-price-rail-reference" x="${priceRail.x}" y="${priceRail.y}" width="${priceRail.width}" height="${priceRail.height}"/>`,...posts.map(p=>`<rect data-role="fixture-zap-post-reference" x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}"/>`),`<line data-role="fixture-zap-mesh-reference" data-reference-kind="independent-projection" x1="${mesh.x1}" y1="${mesh.y1}" x2="${mesh.x2}" y2="${mesh.y2}"/>`,close];
  }
  if (String(symbol)==='ceiling-cassette-compact-panel-visible'  && fixture.assetPresetId==='daikin-byfp56d-visible8') {
    const {intake,outlets}=byfpPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-byfp-intake-reference" data-reference-kind="independent-visible-projection" x="${intake.x}" y="${intake.y}" width="${intake.width}" height="${intake.height}"/>`,...outlets.map(r=>`<rect data-role="fixture-byfp-outlet-reference" data-reference-kind="independent-visible-projection" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}"/>`),close];
  }
  if (String(symbol)==='frameless-glass-counter-closed'  && fixture.assetPresetId==='chiyoda-epd0945c-m-closed') {
    const {stage,glass,lightBar}=epdPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-epd-stage-reference" data-reference-kind="independent-geometry-not-support" x="${stage.x}" y="${stage.y}" width="${stage.width}" height="${stage.height}"/>`,...glass.map(p=>`<line data-role="fixture-epd-glass-reference" x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}"/>`),`<line data-role="fixture-epd-off-light-bar-reference" data-reference-kind="static-off" x1="${lightBar.x1}" y1="${lightBar.y1}" x2="${lightBar.x2}" y2="${lightBar.y2}"/>`,close];
  }
  if (String(symbol)==='rack-five-level-open-medium'  && fixture.assetPresetId==='okamura-6h75lg-za75-single1240') {
    const {deck,posts}=okamura6hPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-6h-top-deck-reference" data-reference-kind="independent-geometry-not-support" x="${deck.x}" y="${deck.y}" width="${deck.width}" height="${deck.height}"/>`,...posts.map(p=>`<rect data-role="fixture-6h-post-reference" x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}"/>`),close];
  }
  if (String(symbol)==='cleaning-locker-single-door-closed') return []; // opaque closed top, no hidden parts or opening arc
  if (String(symbol)==='induction-single-raised-rear-static' && mih02cDrawingReference(fixture,allFixtures)?.valid){
    const {plate,lip,grille,rings,ribs}=mih02cPlanMarks(cx,cy,width,depth);
    const rr=(role:string,q:typeof plate)=>`<rect data-role="${role}" data-reference-kind="static-approximation" x="${q.x}" y="${q.y}" width="${q.width}" height="${q.height}"/>`;
    return [open,rr('fixture-mih02c-plate-reference',plate),rr('fixture-mih02c-lip-reference',lip),rr('fixture-mih02c-grille-reference',grille),...rings.map(q=>`<ellipse data-role="fixture-mih02c-ring-reference" data-reference-kind="static-schematic-not-heating-or-airflow" cx="${q.cx}" cy="${q.cy}" rx="${q.rx}" ry="${q.ry}"/>`),...ribs.map(q=>`<line data-role="fixture-mih02c-rib-reference" data-reference-kind="static-schematic-not-heating-or-airflow" x1="${q.x1}" y1="${q.y1}" x2="${q.x2}" y2="${q.y2}"/>`),close];
  }
  if (String(symbol)==='coffee-grinder-empty-hopper-static' && mod2DrawingReference(fixture,allFixtures)?.valid){
    const {hopper,tray,bezel}=mod2PlanMarks(cx,cy,width,depth);
    const ee=(role:string,e:typeof hopper)=>`<ellipse data-role="${role}" data-reference-kind="static-approximation" cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}"/>`;
    return [open,ee('fixture-mod2-hopper-reference',hopper),ee('fixture-mod2-tray-reference',tray),`<rect data-role="fixture-mod2-bezel-reference" data-reference-kind="static-approximation" x="${bezel.x}" y="${bezel.y}" width="${bezel.width}" height="${bezel.height}"/>`,close];
  }
  if (String(symbol)==='paper-holder-dual-empty-wall-static' && validWallHost && yh650DrawingReference(fixture)?.valid){
    const {shelf}=yh650PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-yh650-shelf-reference" data-reference-kind="empty-static-not-load" x="${shelf.x}" y="${shelf.y}" width="${shelf.width}" height="${shelf.height}" rx="${shelf.rx}"/>`,close];
  }
  if (String(symbol)==='hand-dryer-wall-open-static' && validWallHost && jtsb116lhDrawingReference(fixture)?.valid){
    const {body,lipLines}=jtsb116lhPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-jtsb116lh-body-reference" data-reference-kind="side-open-static-not-hand-clearance" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,...lipLines.map(q=>`<line data-role="fixture-jtsb116lh-lip-reference" data-reference-kind="side-open-static-not-hand-clearance" x1="${q.x1}" y1="${q.y1}" x2="${q.x2}" y2="${q.y2}"/>`),close];
  }
  if (String(symbol)==='air-curtain-wall-horizontal-static' && validWallHost && gk2509s3DrawingReference(fixture)?.valid){
    const {body,plate,intake,ribs}=gk2509s3PlanMarks(cx,cy,width,depth);
    const rr=(role:string,r:typeof body)=>`<rect data-role="${role}" data-reference-kind="static-approximation" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}"/>`;
    return [open,rr('fixture-gk2509s3-body-reference',body),rr('fixture-gk2509s3-plate-reference',plate),rr('fixture-gk2509s3-intake-reference',intake),...ribs.map(l=>`<line data-role="fixture-gk2509s3-station-rib-reference" data-reference-kind="static-approximation" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`),close];
  }
  if (String(symbol)==='baby-seat-wall-open-reference' && validWallHost && bkw62kDrawingReference(fixture)?.valid){
    const {back,seat,guardLines,frontCover}=bkw62kPlanMarks(cx,cy,width,depth);
    const rr=(role:string,r:typeof back)=>`<rect data-role="${role}" data-reference-kind="static-visual-not-restraint" x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}"/>`;
    return [open,rr('fixture-bkw62k-back-reference',back),rr('fixture-bkw62k-seat-reference',seat),rr('fixture-bkw62k-front-cover-reference',frontCover),...guardLines.map(l=>`<line data-role="fixture-bkw62k-guard-reference" data-reference-kind="static-visual-not-restraint" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`),close];
  }
  if (String(symbol)==='basket-stand-three-tier-open' && basketStandDrawingReference(fixture)?.valid){
    const {basket,gridLines,feet}=netBasketStandPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-netbasket-projection-reference" data-reference-kind="schematic-overlapping-three-baskets" data-basket-count="3" x="${basket.x}" y="${basket.y}" width="${basket.width}" height="${basket.height}"/>`,...gridLines.map(l=>`<line data-role="fixture-netbasket-schematic-wire" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`),...feet.map(f=>`<rect data-role="fixture-netbasket-foot-reference" data-reference-kind="stationary-approximate" x="${f.x}" y="${f.y}" width="${f.width}" height="${f.height}"/>`),close];
  }
  if (String(symbol)==='chest-freezer-lid-closed' && jcmc310DrawingReference(fixture)?.valid){
    const {lid,hinges}=jcmc310PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-jcmc-lid-reference" data-reference-kind="opaque-closed-not-support" x="${lid.x}" y="${lid.y}" width="${lid.width}" height="${lid.height}"/>`,...hinges.map(h=>`<rect data-role="fixture-jcmc-hinge-reference" data-reference-kind="static-approximate" x="${h.x}" y="${h.y}" width="${h.width}" height="${h.height}"/>`),close];
  }
  if (String(symbol)==='wire-wagon-single-lowest-reference' && wireWagonDrawingReference(fixture)?.valid){
    const {shelf,gridLines}=wireWagonPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-wirewagon-shelf-reference" data-reference-kind="schematic-lowest-shelf-projection-not-wire-spacing" x="${shelf.x}" y="${shelf.y}" width="${shelf.width}" height="${shelf.height}"/>`,...gridLines.map(l=>`<line data-role="fixture-wirewagon-schematic-wire" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}"/>`),close];
  }
  if (String(symbol)==='shelf-cube-eight-open-upright') return []; // visible solid top; no hidden dividers/back panel
  if (String(symbol)==='cabinet-open-three-drawers'  && fixture.assetPresetId==='ikea-metod-h80-5-open-drawers') {
    const {rearPanel}=metodH80PlanMarks(cx,cy,width,depth);
    return [open,`<line data-role="fixture-h80-rear-panel-reference" data-reference-kind="independent-projection-not-anchor" x1="${rearPanel.x1}" y1="${rearPanel.y1}" x2="${rearPanel.x2}" y2="${rearPanel.y2}" stroke-dasharray="2 1"/>`,close];
  }
  if (String(symbol)==='coldtable-single-left-unit-closed'  && fixture.assetPresetId==='hoshizaki-ft90snj-handle626') {
    const {body,handleStrip,handle}=ft90PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-ft90-body-reference" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-ft90-handle-exclusion-reference" data-reference-kind="not-support-plane" x="${handleStrip.x}" y="${handleStrip.y}" width="${handleStrip.width}" height="${handleStrip.height}" stroke-dasharray="2 1"/>`,`<line data-role="fixture-ft90-handle-reference" x1="${handle.x1}" y1="${handle.y1}" x2="${handle.x2}" y2="${handle.y2}"/>`,close];
  }
  if (String(symbol)==='worktable-backguard-shelf-open'  && fixture.assetPresetId==='maruzen-bw126-bg950') {
    const {backguard,flatDeck}=bw126PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-bw126-backguard-reference" x="${backguard.x}" y="${backguard.y}" width="${backguard.width}" height="${backguard.height}"/>`,`<rect data-role="fixture-bw126-flat-deck-reference" data-reference-kind="independent-geometry-not-support" x="${flatDeck.x}" y="${flatDeck.y}" width="${flatDeck.width}" height="${flatDeck.height}" stroke-dasharray="2 1"/>`,close];
  }
  if (String(symbol)==='sink-triple-backguard-open'  && fixture.assetPresetId==='tanico-tre3s120-bg1000') {
    const {backguard,bowls,drains}=tre3sPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-tre3s-backguard-reference" x="${backguard.x}" y="${backguard.y}" width="${backguard.width}" height="${backguard.height}"/>`,...bowls.map(b=>`<rect data-role="fixture-tre3s-bowl-reference" data-reference-kind="independent-approximation" x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"/>`),...drains.flatMap(d=>[`<line data-role="fixture-tre3s-drain-center-reference" x1="${d.x-width*20/1200}" y1="${d.y}" x2="${d.x+width*20/1200}" y2="${d.y}"/>`,`<line data-role="fixture-tre3s-drain-center-reference" x1="${d.x}" y1="${d.y-depth*20/600}" x2="${d.x}" y2="${d.y+depth*20/600}"/>`]),close];
  }
  if (String(symbol)==='sink-drainboard-right-backguard'  && fixture.assetPresetId==='maruzen-bsm1-126r-bg950') {
    const {backguard,bowl,drainboard,drainCenter}=bsm126rPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-bsm126r-backguard-reference" x="${backguard.x}" y="${backguard.y}" width="${backguard.width}" height="${backguard.height}"/>`,`<rect data-role="fixture-bsm126r-bowl-reference" x="${bowl.x}" y="${bowl.y}" width="${bowl.width}" height="${bowl.height}"/>`,`<rect data-role="fixture-bsm126r-drainboard-reference" x="${drainboard.x}" y="${drainboard.y}" width="${drainboard.width}" height="${drainboard.height}"/>`,`<line data-role="fixture-bsm126r-drain-center-reference" x1="${drainCenter.x-width*20/1200}" y1="${drainCenter.y}" x2="${drainCenter.x+width*20/1200}" y2="${drainCenter.y}"/>`,`<line data-role="fixture-bsm126r-drain-center-reference" x1="${drainCenter.x}" y1="${drainCenter.y-depth*20/600}" x2="${drainCenter.x}" y2="${drainCenter.y+depth*20/600}"/>`,close];
  }
  if (fixture.kind === 'sink' || symbol === 'sink-single'  || symbol === 'sink-multi') {
    return [open, `<rect x="${x + inset}" y="${y + inset}" width="${Math.max(1, width - inset * 2)}" height="${Math.max(1, depth - inset * 2)}" rx="${Math.min(width, depth) * 0.14}"/>`, `<circle cx="${cx}" cy="${cy}" r="${radius * 0.55}"/>`, ...(symbol === 'sink-multi' ? [`<line x1="${cx}" y1="${y + inset}" x2="${cx}" y2="${y + depth - inset}"/>`] : []), close];
  }
  if (symbol === 'toilet-tankless-closed') {
    return [open, `<rect data-role="fixture-tankless-lid" x="${x+width*.07}" y="${y+depth*.1}" width="${width*.86}" height="${depth*.84}" rx="${width*.4}"/>`, close];
  }
  if (fixture.kind === 'toilet') {
    return [
      open,
      `<rect x="${x + width * 0.18}" y="${y + depth * 0.08}" width="${width * 0.64}" height="${depth * 0.24}" rx="${radius * 0.45}"/>`,
      `<ellipse cx="${cx}" cy="${y + depth * 0.62}" rx="${width * 0.32}" ry="${depth * 0.28}"/>`,
      `<ellipse cx="${cx}" cy="${y + depth * 0.62}" rx="${width * 0.17}" ry="${depth * 0.15}"/>`,
      ...(/(?:バリアフリー|車椅子|手摺)/.test(fixture.name) ? [
        `<line x1="${x + width * 0.05}" y1="${y + depth * 0.32}" x2="${x + width * 0.05}" y2="${y + depth * 0.9}" stroke-width="1.5"/>`,
        `<line x1="${x + width * 0.05}" y1="${y + depth * 0.9}" x2="${x + width * 0.38}" y2="${y + depth * 0.9}" stroke-width="1.5"/>`,
      ] : []),
      close,
    ];
  }
  if (symbol === 'washbasin-vessel') {
    return [open, `<ellipse data-role="fixture-vessel-rim" cx="${cx}" cy="${cy}" rx="${width*.47}" ry="${depth*.47}"/>`, `<ellipse cx="${cx}" cy="${cy}" rx="${width*.39}" ry="${depth*.39}"/>`, `<circle cx="${cx}" cy="${cy}" r="${Math.min(width,depth)*.045}"/>`, close];
  }
  if (fixture.kind === 'washbasin') {
    return [
      open,
      `<rect x="${x + inset}" y="${y + inset}" width="${Math.max(1, width - inset * 2)}" height="${Math.max(1, depth - inset * 2)}" rx="${Math.min(width, depth) * 0.24}"/>`,
      `<ellipse cx="${cx}" cy="${cy}" rx="${width * 0.23}" ry="${depth * 0.24}"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${radius * 0.35}"/>`,
      `<line x1="${cx}" y1="${y + inset}" x2="${cx}" y2="${y + depth * 0.28}"/>`,
      close,
    ];
  }
  if (String(symbol)==='pos-portrait-156-fixed20' && fixture.assetPresetId==='toshibatec-ssu1-156-20deg') {
    const {base,screen}=ssu1PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-ssu1-base-reference" data-reference-kind="base-not-support-plane" x="${base.x}" y="${base.y}" width="${base.width}" height="${base.height}"/>`,`<rect data-role="fixture-ssu1-screen-reference" x="${screen.x}" y="${screen.y}" width="${screen.width}" height="${screen.height}" stroke-dasharray="3 2"/>`,close];
  }
  if (String(symbol)==='aircon-wall-closed-rounded'  && fixture.assetPresetId==='daikin-f40ztep-w-indoor-closed') {
    const {fascia,grille}=daikinClosedWallPlanMarks(cx,cy,width,depth);
    return [open,`<line data-role="fixture-daikin-closed-fascia-reference" x1="${fascia.x1}" y1="${fascia.y1}" x2="${fascia.x2}" y2="${fascia.y2}"/>`,`<rect data-role="fixture-daikin-top-grille-reference" x="${grille.x}" y="${grille.y}" width="${grille.width}" height="${grille.height}"/>`,close];
  }
  if (String(symbol)==='hot-storage-glass-double-closed' && fixture.assetPresetId==='maruzen-mehx-t126-closed632') {
    const {body,handleStrip,handles}=mehxClosedPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-mehx-nominal-body-reference" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-mehx-closed-handle-band-reference" data-reference-kind="not-support-plane" x="${handleStrip.x}" y="${handleStrip.y}" width="${handleStrip.width}" height="${handleStrip.height}" fill="#e9dfc5" fill-opacity=".35" stroke-dasharray="3 2"/>`,...handles.map(h=>`<line data-role="fixture-mehx-closed-handle-reference" x1="${h.x1}" y1="${h.y1}" x2="${h.x2}" y2="${h.y2}"/>`),close];
  }
  if (String(symbol)==='bookcase-six-bay-anchoring-reference' && fixture.assetPresetId==='ikea-billy-80-202') {
    const {back}=billyPlanMarks(cx,cy,width,depth);
    return [open,`<line data-role="fixture-billy-back-reference" data-reference-kind="independent-rear-board-not-anchor" x1="${back.x1}" y1="${back.y1}" x2="${back.x2}" y2="${back.y2}"/>`,close];
  }
  if (String(symbol)==='gondola-single-two-shelves' && fixture.assetPresetId==='rakudana-fos-900-470-1500-single-2shelf') {
    const {base,upper,posts,back}=fosSinglePlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-fos-base-reference" x="${base.x}" y="${base.y}" width="${base.width}" height="${base.height}"/>`,`<rect data-role="fixture-fos-upper-shelves-reference" data-shelf-count="2" x="${upper.x}" y="${upper.y}" width="${upper.width}" height="${upper.height}" stroke-dasharray="3 2"/>`,...posts.map(p=>`<rect data-role="fixture-fos-upright-reference" x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}"/>`),`<line data-role="fixture-fos-back-reference" x1="${back.x1}" y1="${back.y1}" x2="${back.x2}" y2="${back.y2}"/>`,close];
  }
  if (fixture.kind === 'shelf' || fixture.kind === 'rack'  || String(symbol).startsWith('shelf-')) {
    return [open, `<line x1="${x + inset}" y1="${y + depth * 0.34}" x2="${x + width - inset}" y2="${y + depth * 0.34}"/>`, `<line x1="${x + inset}" y1="${y + depth * 0.66}" x2="${x + width - inset}" y2="${y + depth * 0.66}"/>`, `<line x1="${x + width * 0.12}" y1="${y + inset}" x2="${x + width * 0.12}" y2="${y + depth - inset}"/>`, `<line x1="${x + width * 0.88}" y1="${y + inset}" x2="${x + width * 0.88}" y2="${y + depth - inset}"/>`, close];
  }
  if (fixture.kind === 'plant') {
    return [open, `<circle cx="${cx}" cy="${cy}" r="${Math.min(width, depth) * 0.34}"/>`, `<line x1="${cx - width * 0.25}" y1="${cy}" x2="${cx + width * 0.25}" y2="${cy}"/>`, `<line x1="${cx}" y1="${cy - depth * 0.25}" x2="${cx}" y2="${cy + depth * 0.25}"/>`, close];
  }
  if (symbol === 'chair-counter-high') {
    return [open, `<rect data-role="fixture-counter-seat" x="${x+width*.05}" y="${y+depth*.15}" width="${width*.9}" height="${depth*(340/420)}" rx="${radius*.7}"/>`, `<path d="M${x+width*.06},${y+depth*.08} Q${cx},${y} ${x+width*.94},${y+depth*.08}"/>`, close];
  }
  if (fixture.kind === 'chair') {
    // The drawing footprint is the authored chair envelope; local +Y is the back.
    return [open,
      `<rect data-role="fixture-chair-seat" data-fixture-id="${esc(fixture.id)}" x="${x + inset}" y="${y + inset}" width="${Math.max(1,width - 2*inset)}" height="${Math.max(1,depth - 2*inset)}" rx="${Math.min(width,depth)*0.1}"/>`,
      `<line data-role="fixture-chair-back" x1="${x + inset}" y1="${y + depth - inset}" x2="${x + width - inset}" y2="${y + depth - inset}" stroke-width="1.3"/>`, close];
  }
  if (String(symbol)==='dining-table-rounded-splayed' && fixture.assetPresetId==='ikea-vedbo-10417456-white') {
    const {top}=vedboPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-vedbo-rounded-top-reference" data-reference-kind="independent-outline-not-certified-radius" x="${top.x}" y="${top.y}" width="${top.width}" height="${top.height}" rx="${top.rx}" ry="${top.ry}" stroke-dasharray="3 2"/>`,close];
  }
  if (isTableOnlyFixture(fixture)) {
    return [open, `<rect data-role="fixture-table-only-top" data-fixture-id="${esc(fixture.id)}" x="${x+1}" y="${y+1}" width="${width-2}" height="${depth-2}" rx="1"/>`, close];
  }
  if (fixture.kind === 'table2' || fixture.kind === 'table4' || symbol === 'table-light') {
    const sideSeatW = Math.max(3, width * 0.14);
    const sideSeatD = Math.max(4, depth * 0.32);
    const tableParts = [
      open,
      `<rect x="${x + width * 0.16}" y="${y + depth * 0.18}" width="${width * 0.68}" height="${depth * 0.64}" rx="${Math.min(width, depth) * 0.12}"/>`,
      `<rect data-role="fixture-bundled-seat" x="${x + inset * 0.35}" y="${cy - sideSeatD / 2}" width="${sideSeatW}" height="${sideSeatD}" rx="2"/>`,
      `<rect data-role="fixture-bundled-seat" x="${x + width - inset * 0.35 - sideSeatW}" y="${cy - sideSeatD / 2}" width="${sideSeatW}" height="${sideSeatD}" rx="2"/>`,
    ];
    if (fixture.kind === 'table4') {
      const endSeatW = Math.max(4, width * 0.28);
      const endSeatD = Math.max(3, depth * 0.14);
      tableParts.push(
        `<rect data-role="fixture-bundled-seat" x="${cx - endSeatW / 2}" y="${y + inset * 0.35}" width="${endSeatW}" height="${endSeatD}" rx="2"/>`,
        `<rect data-role="fixture-bundled-seat" x="${cx - endSeatW / 2}" y="${y + depth - inset * 0.35 - endSeatD}" width="${endSeatW}" height="${endSeatD}" rx="2"/>`,
      );
    }
    return [...tableParts, close];
  }
  if (String(symbol) === 'cart-in-disinfection-cabinet-ramp-reference' && fixture.assetPresetId === 'maruzen-mshc30se-ramp-reference') {
    const {body,ramp,bodyFront}=mshcRampPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-mshc-body" data-reference-depth-mm="1000" data-reference-local="proportional-static-schematic" x="${body.x}" y="${body.y}" width="${body.width}" height="${body.height}"/>`,`<rect data-role="fixture-mshc-ramp-reference" data-reference-depth-mm="300" data-reference-kind="installation-example-not-standard" data-reference-rise-mm="25" data-reference-rise-status="estimated" data-reference-local="proportional-static-schematic" x="${ramp.x}" y="${ramp.y}" width="${ramp.width}" height="${ramp.height}" fill="#e9dfc5" fill-opacity="0.35" stroke-dasharray="3 2"/>`,`<line data-role="fixture-mshc-body-front" x1="${bodyFront.x1}" y1="${bodyFront.y1}" x2="${bodyFront.x2}" y2="${bodyFront.y2}"/>`,close];
  }
  if (fixture.kind === 'counter' || symbol === 'worktable-open' || symbol === 'cabinet-solid') {
    return [open, `<rect x="${x + inset}" y="${y + inset}" width="${Math.max(1, width - inset * 2)}" height="${Math.max(1, depth - inset * 2)}"/>`, `<line x1="${cx}" y1="${y + inset}" x2="${cx}" y2="${y + depth - inset}"/>`, close];
  }
  if (String(symbol) === 'cold-freezer-worktable-closed' && fixture.assetPresetId === 'hoshizaki-rft120mtcj-handle476') {
    const {deck,handleStrip,handles}=rftColdTablePlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-rft-deck" data-reference-depth-mm="450" data-reference-rear-offset-mm="13" data-reference-local="proportional-static-schematic" x="${deck.x}" y="${deck.y}" width="${deck.width}" height="${deck.height}"/>`,`<rect data-role="fixture-rft-handle-exclusion-reference" data-reference-depth-mm="26" data-reference-kind="not-support-plane" x="${handleStrip.x}" y="${handleStrip.y}" width="${handleStrip.width}" height="${handleStrip.height}" fill="#e9dfc5" fill-opacity="0.35" stroke-dasharray="3 2"/>`,...handles.map(h=>`<line data-role="fixture-rft-handle-reference" data-reference-kind="independent-static-approximation" x1="${h.x1}" y1="${h.y1}" x2="${h.x2}" y2="${h.y2}"/>`),close];
  }
  if (String(symbol) === 'showcase-island-open-glass' && fixture.assetPresetId === 'panasonic-sar-es120fu-open-glass') {
    const {inner,glass,casters}=sarOpenGlassPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-sar-inner-tray" data-reference-width-mm="1090" data-reference-depth-mm="697" data-reference-kind="nominal-inner-tray-not-support" x="${inner.x}" y="${inner.y}" width="${inner.width}" height="${inner.height}"/>`,...glass.map(g=>`<line data-role="fixture-sar-glass-reference" data-reference-kind="independent-glass-centerline" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}"/>`),...casters.map(c=>`<ellipse data-role="fixture-sar-caster-center-reference" data-reference-kind="nominal-center-schematic" cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" stroke-dasharray="3 2" fill="none"/>`),close];
  }
  if (String(symbol)==='blast-chiller-handleless-split-closed' && fixture.assetPresetId==='fujimak-frbc121eb-closed') {
    const {frontBand,divider}=frbcClosedPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-frbc-front-cap-reference" x="${frontBand.x}" y="${frontBand.y}" width="${frontBand.width}" height="${frontBand.height}"/>`,`<line data-role="fixture-frbc-facade-divider-projection-reference" data-reference-kind="approximate-front-facade-not-roof-seam-or-swing" x1="${divider.x1}" y1="${divider.y1}" x2="${divider.x2}" y2="${divider.y2}" stroke-dasharray="3 2"/>`,close];
  }
  if (fixture.kind === 'fridge' || fixture.kind === 'freezer'  || String(symbol).startsWith('fridge-')) {
    return [open, `<line x1="${cx}" y1="${y + inset}" x2="${cx}" y2="${y + depth - inset}"/>`, close];
  }
  if (String(symbol) === 'pos-checkout-lane-tower' && fixture.assetPresetId === 'teraoka-webspeeza-sl-s') {
    const {tower,monitorFront}=checkoutLanePlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-checkout-tower" data-reference-counter-top-mm="630" data-reference-tower-height-mm="750" data-reference-local="proportional-static-schematic" x="${tower.x}" y="${tower.y}" width="${tower.width}" height="${tower.height}" stroke-dasharray="3 2"/>`,`<line data-role="fixture-checkout-monitor-front" x1="${monitorFront.x1}" y1="${monitorFront.y1}" x2="${monitorFront.x2}" y2="${monitorFront.y2}"/>`,close];
  }
  if (String(symbol) === 'pos-compact-15-integrated-printer' && fixture.assetPresetId === 'toshibatec-qt300-15-white-max419') {
    const {base,screen}=qt300PlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-qt300-base" data-reference-local="proportional-static-schematic" x="${base.x}" y="${base.y}" width="${base.width}" height="${base.height}"/>`,`<rect data-role="fixture-qt300-screen-reference" data-reference-kind="independent-static-approximation" x="${screen.x}" y="${screen.y}" width="${screen.width}" height="${screen.height}" stroke-dasharray="3 2"/>`,close];
  }
  if (String(symbol)==='pos-flat-12-fixed18' && fixture.assetPresetId==='toshibatec-qt30h-12-black-18deg') {
    const {screen}=qt30hPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-qt30h-screen-reference" data-reference-kind="independent-static-approximation" data-reference-tilt-deg="18" x="${screen.x}" y="${screen.y}" width="${screen.width}" height="${screen.height}" stroke-dasharray="3 2"/>`,close];
  }
  if (fixture.kind === 'register' || String(symbol).startsWith('pos-')) {
    return [open, `<rect x="${x + width * 0.22}" y="${y + depth * 0.2}" width="${width * 0.56}" height="${depth * 0.4}" rx="2"/>`, `<line x1="${cx}" y1="${y + depth * 0.6}" x2="${cx}" y2="${y + depth * 0.8}"/>`, close];
  }
  if (fixture.kind === 'sofa') {
    return [open, `<rect x="${x + inset}" y="${y + inset}" width="${Math.max(1, width - inset * 2)}" height="${Math.max(1, depth - inset * 2)}" rx="${Math.min(width, depth) * 0.14}"/>`, `<line x1="${cx}" y1="${y + inset}" x2="${cx}" y2="${y + depth - inset}"/>`, `<line x1="${x + inset}" y1="${y + depth * 0.3}" x2="${x + width - inset}" y2="${y + depth * 0.3}"/>`, close];
  }
  if (symbol === 'sink-double-no-backguard') {
    return [open,...[-1,1].flatMap(d=>[`<rect data-role="fixture-twin-sink-bowl" x="${cx+width*(d*287.5-272.5)/1200}" y="${cy-depth*230/600}" width="${width*545/1200}" height="${depth*460/600}" rx="${Math.min(width,depth)*18/600}"/>`,`<ellipse data-role="fixture-twin-sink-drain" cx="${cx+d*width*290/1200}" cy="${cy+depth*25/600}" rx="${width*24/1200}" ry="${depth*24/600}"/>`]),close];
  }
  if (symbol === 'signage-digital-a-frame-open') {
    return [open,`<rect data-role="fixture-signage-front-panel" x="${x+width*.04}" y="${y+depth*.05}" width="${width*.92}" height="${depth*.44}"/>`,`<rect data-role="fixture-signage-rear-panel" x="${x+width*.04}" y="${y+depth*.51}" width="${width*.92}" height="${depth*.44}"/>`,`<line data-role="fixture-signage-screen-front" x1="${cx-width*114/330}" y1="${y+depth*.18}" x2="${cx+width*114/330}" y2="${y+depth*.18}"/>`,close];
  }
  if (symbol === 'shoe-mirror-stool-dual-ended') {
    return [open,`<rect data-role="fixture-shoe-stool-seat" x="${cx-width*160/760}" y="${cy-depth*150/355}" width="${width*320/760}" height="${depth*300/355}" rx="${Math.min(width,depth)*14/355}"/>`,...[-1,1].map(d=>`<rect data-role="fixture-shoe-stool-end-mirror" x="${cx+width*(d*255-89)/760}" y="${cy-depth*140/355}" width="${width*178/760}" height="${depth*280/355}"/>`),close];
  }
  if (symbol === 'fitting-room-curtainless-open-top') {
    return [open,`<path data-role="fixture-fitting-room-open-walls" d="M ${x+width*60/870},${y} H ${x} V ${y+depth} H ${x+width} V ${y} H ${x+width*810/870}"/>`,`<rect data-role="fixture-fitting-room-stage" x="${x+width*25/870}" y="${y+depth*37.5/900}" width="${width*820/870}" height="${depth*825/900}"/>`,close];
  }
  if (symbol === 'garment-rack-h-base-min1160') {
    return [open,`<line data-role="fixture-garment-rack-bar" x1="${cx-width*590/1250}" y1="${cy}" x2="${cx+width*590/1250}" y2="${cy}"/>`,...[-1,1].flatMap(d=>[`<line data-role="fixture-garment-rack-h-base" x1="${cx+d*width*601/1250}" y1="${y+depth*20/470}" x2="${cx+d*width*601/1250}" y2="${y+depth*450/470}"/>`,...[-1,1].map(e=>`<ellipse data-role="fixture-garment-rack-foot" cx="${cx+d*width*601/1250}" cy="${cy+e*depth*215/470}" rx="${width*18/1250}" ry="${depth*18/470}"/>`)]),close];
  }
  if (symbol === 'shopping-basket-perforated-folded') {
    return [open,`<rect data-role="fixture-sl20-open-rim" x="${x+width*.035}" y="${y+depth*.045}" width="${width*.93}" height="${depth*.91}" rx="${Math.min(width,depth)*.05}"/>`,...[-1,1].map(d=>`<path data-role="fixture-sl20-folded-handle" d="M ${cx+d*width*.05},${y+depth*.10} H ${cx+d*width*.415} V ${y+depth*.90} H ${cx+d*width*.05}"/>`),close];
  }
  if (symbol === 'shopping-cart-two-tier-empty') {
    return [open,`<rect data-role="fixture-pvn901-upper-frame" x="${x+width*.08}" y="${y+depth*.18}" width="${width*.84}" height="${depth*.68}" rx="${Math.min(width,depth)*.05}"/>`,`<line data-role="fixture-pvn901-handle" x1="${x+width*.08}" y1="${y+depth*.06}" x2="${x+width*.92}" y2="${y+depth*.06}"/>`,close];
  }
  if (symbol === 'three-seat-plywood-bench') {
    return [open,...[0,500,1000].map(dx=>`<rect data-role="fixture-yb168-seat" x="${x+width*dx/1480}" y="${y}" width="${width*480/1480}" height="${depth}" rx="${Math.min(width,depth)*36/395}"/>`),close];
  }
  if (symbol === 'stand-support-chair-min600') {
    return [open,`<rect data-role="fixture-yb-standing-plate" x="${x}" y="${y}" width="${width}" height="${depth}" rx="${Math.min(width,depth)*9/375}"/>`,`<rect data-role="fixture-yb-seat" x="${cx-width*187.5/430}" y="${cy-depth*69/375}" width="${width*375/430}" height="${depth*180/375}" rx="${Math.min(width,depth)*39/375}"/>`,`<line x1="${cx-width*151/430}" y1="${cy+depth*115/375}" x2="${cx+width*151/430}" y2="${cy+depth*115/375}"/>`,close];
  }
  if (symbol === 'bakery-rack-cart-empty') {
    return [open,...[31.5,425.5].map(dx=>`<rect data-role="fixture-mbrc-side-rail" x="${x+width*dx/495}" y="${y+depth*10/620}" width="${width*38/495}" height="${depth*600/620}"/>`),...[0,455].flatMap(dx=>[0,580].map(dy=>`<rect x="${x+width*dx/495}" y="${y+depth*dy/620}" width="${width*40/495}" height="${depth*40/620}"/>`)),close];
  }
  if (symbol === 'sign-brilliant-c-blank') {
    const outline=[[-59,-150],[59,-150],[230,-63],[230,63],[59,150],[-59,150],[-230,63],[-230,-63]];
    return [open,`<polygon data-role="fixture-sign-c-base" points="${outline.map(([dx,dy])=>`${cx+width*dx/460},${cy+depth*dy/300}`).join(' ')}"/>`,`<rect data-role="fixture-sign-c-top" x="${cx-width*225/460}" y="${cy-depth*27.5/300}" width="${width*450/460}" height="${depth*55/300}"/>`,close];
  }
  if (symbol === 'guide-pole-belt-stowed') {
    return [open,`<ellipse data-role="fixture-guide-pole-base" cx="${cx}" cy="${cy}" rx="${width*.5}" ry="${depth*.5}"/>`,`<ellipse cx="${cx}" cy="${cy}" rx="${width*49/406}" ry="${depth*49/406}"/>`,`<ellipse cx="${cx-width*96/406}" cy="${cy+depth*45/406}" rx="${width*25/406}" ry="${depth*25/406}"/>`,close];
  }
  if (symbol === 'umbrella-stand-octo-open') {
    const corners=[[-20,-36],[20,-36],[32,-24],[32,24],[20,36],[-20,36],[-32,24],[-32,-24]];
    return [open,...[52,156].flatMap(row=>Array.from({length:12},(_,i)=>`<polygon data-role="fixture-p24-octo-slot" points="${corners.map(([dx,dy])=>`${x+width*(40.5+81*i+dx)/972},${y+depth*(row+dy)/208}`).join(' ')}"/>`)),close];
  }
  if (symbol === 'x-frame-dust-cart-open') {
    return [open,`<rect x="${x+width*40/710}" y="${y+depth*40/660}" width="${width*630/710}" height="${depth*580/660}"/>`,`<rect data-role="fixture-xj-open-bag" x="${x+width*125/710}" y="${y+depth*65/660}" width="${width*460/710}" height="${depth*530/660}"/>`,close];
  }
  if (symbol === 'open-lift-dish-dispenser') {
    return [open,`<rect data-role="fixture-dish-dispenser-receiver" x="${x+width*10/530}" y="${y+depth*10/640}" width="${width*510/530}" height="${depth*510/640}"/>`,`<rect x="${x+width*158/530}" y="${y+depth*512/640}" width="${width*214/530}" height="${depth*124/640}"/>`,`<line x1="${x+width*158/530}" y1="${y+depth*512/640}" x2="${x+width*372/530}" y2="${y+depth*512/640}"/>`,close];
  }
  if (symbol === 'knife-board-cabinet-closed') {
    return [open,`<rect data-role="fixture-knife-board-cabinet" x="${x+width*.035}" y="${y+depth*.035}" width="${width*.93}" height="${depth*.93}"/>`,`<line x1="${x+width*.055}" y1="${y+depth*.10}" x2="${x+width*.945}" y2="${y+depth*.10}"/>`,`<line x1="${cx}" y1="${y+depth*.035}" x2="${cx}" y2="${y+depth*.10}"/>`,...[.39,.57].map(t=>`<line x1="${x+width*t}" y1="${y+depth*.055}" x2="${x+width*(t+.04)}" y2="${y+depth*.055}"/>`),close];
  }
  if (symbol === 'tea-dispenser-counter') {
    return [open,`<rect data-role="fixture-tea-dispenser" x="${x+width*.045}" y="${y+depth*.035}" width="${width*.91}" height="${depth*.93}"/>`,`<rect x="${x+width*.10}" y="${y+depth*.07}" width="${width*.80}" height="${depth*.26}"/>`,...[.28,.50,.72].map(t=>`<circle cx="${x+width*t}" cy="${y+depth*.22}" r="${radius*.5}"/>`),close];
  }
  if (symbol === 'dual-inlet-wastebin') {
    return [open,`<rect data-role="fixture-wastebin-outline" x="${x+width*.035}" y="${y+depth*.035}" width="${width*.93}" height="${depth*.93}"/>`,`<line x1="${x+width*.035}" y1="${cy}" x2="${x+width*.965}" y2="${cy}"/>`,...[.24,.76].map(t=>`<ellipse cx="${cx}" cy="${y+depth*t}" rx="${width*.10}" ry="${depth*.065}"/>`),close];
  }
  if (symbol === 'handwash-dispenser-stand') {
    return [open,`<rect data-role="fixture-handwash-dry-basin" x="${x+width*.10}" y="${y+depth*.08}" width="${width*.8}" height="${depth*.68}" rx="${radius*.5}"/>`,`<line x1="${x+width*.04}" y1="${y+depth*.85}" x2="${x+width*.96}" y2="${y+depth*.85}"/>`,...[.12,.70].map(t=>`<rect x="${x+width*t}" y="${y+depth*.76}" width="${width*.18}" height="${depth*.18}"/>`),`<circle cx="${cx}" cy="${y+depth*.68}" r="${radius*.65}"/>`,close];
  }
  if (symbol === 'cold-worktable-closed') {
    return [open,`<rect data-role="fixture-cold-worktable-deck" x="${x}" y="${y+depth*26/626}" width="${width}" height="${depth*600/626}"/>`,...[.2667,.6333].map(t=>`<line x1="${x+width*t}" y1="${y+depth*26/626}" x2="${x+width*t}" y2="${y+depth*.16}"/>`),...[.36,.72].map(t=>`<line x1="${x+width*t}" y1="${y+depth*.012}" x2="${x+width*(t+.18)}" y2="${y+depth*.012}"/>`),close];
  }
  if (symbol === 'combi-oven-closed') {
    return [open,`<rect data-role="fixture-combi-oven-case" x="${x+width*.02}" y="${y+depth*53/553}" width="${width*.96}" height="${depth*500/553}"/>`,`<line x1="${x+width*.20}" y1="${y+depth*53/553}" x2="${x+width*.20}" y2="${y+depth*.24}"/>`,`<rect x="${x+width*.60}" y="${y+depth*.012}" width="${width*.27}" height="${depth*.07}" rx="${radius*.2}"/>`,close];
  }
  if (symbol === 'dish-cupboard-closed') {
    return [open,`<rect data-role="fixture-dish-cupboard" x="${x+width*.034}" y="${y+depth*.035}" width="${width*.932}" height="${depth*.93}"/>`,`<line x1="${x+width*.04}" y1="${y+depth*.11}" x2="${x+width*.96}" y2="${y+depth*.11}"/>`,`<line x1="${cx}" y1="${y+depth*.035}" x2="${cx}" y2="${y+depth*.11}"/>`, ...[.17,.58].map(t=>`<line x1="${x+width*t}" y1="${y+depth*.075}" x2="${x+width*(t+.25)}" y2="${y+depth*.075}"/>`),close];
  }
  if (symbol === 'rice-cart-low') {
    return [open,`<rect data-role="fixture-rice-cart-deck" x="${x+width*.035}" y="${y+depth*.035}" width="${width*.93}" height="${depth*.93}" rx="${radius*.3}"/>`,`<path d="M ${x+width*.17} ${y+depth*.13} V ${y+depth*.055} H ${x+width*.83} V ${y+depth*.13}"/>`,close];
  }
  if (symbol === 'electric-griddle-countertop') {
    // Local -Y is the operator front. Fixed MEG envelope 600×630mm;
    // normalized only as a schematic when registered geometry is edited.
    const X=(mm:number)=>cx+width*mm/600, Y=(mm:number)=>cy+depth*mm/630;
    return [open,
      `<rect data-role="fixture-meg-plate" x="${X(-275)}" y="${Y(-180)}" width="${width*550/600}" height="${depth*470/630}"/>`,
      `<line data-role="fixture-meg-guard" x1="${X(-275)}" y1="${Y(292.5)}" x2="${X(275)}" y2="${Y(292.5)}"/>`,
      ...[-272.5,272.5].map(dx=>`<line data-role="fixture-meg-guard" x1="${X(dx)}" y1="${Y(-180)}" x2="${X(dx)}" y2="${Y(290)}"/>`),
      `<rect data-role="fixture-meg-grease-opening" x="${X(-50)}" y="${Y(-254)}" width="${width*100/600}" height="${depth*68/630}"/>`,
      ...[-171,171].map(dx=>`<ellipse data-role="fixture-meg-control" cx="${X(dx)}" cy="${Y(-299)}" rx="${width*14/600}" ry="${depth*9/630}"/>`),close];
  }
  if (symbol === 'fryer-counter') {
    return [open, `<rect data-role="fixture-fryer-dry-well" x="${x+width*.10}" y="${y+depth*.08}" width="${width*.8}" height="${depth*.66}" rx="${radius*.3}"/>`,`<rect x="${x+width*.06}" y="${y+depth*.78}" width="${width*.88}" height="${depth*.17}"/>`,`<circle cx="${x+width*.25}" cy="${y+depth*.865}" r="${radius*.5}"/>`,close];
  }
  if (symbol === 'digital-scale-counter') {
    return [open, `<rect data-role="fixture-scale-tray" x="${cx-width*115/248}" y="${y+depth*30/270}" width="${width*230/248}" height="${depth*230/270}" rx="${radius*.3}"/>`,`<rect x="${cx-width*.24}" y="${y+depth*.025}" width="${width*.48}" height="${depth*.07}"/>`,close];
  }
  if (symbol === 'water-dispenser-counter') {
    return [open, `<rect data-role="fixture-water-dispenser" x="${x+width*.06}" y="${y+depth*.06}" width="${width*.88}" height="${depth*.88}" rx="${radius*.3}"/>`,`<rect x="${x+width*.17}" y="${y+depth*.09}" width="${width*.66}" height="${depth*.20}"/>`,`<circle cx="${cx}" cy="${y+depth*.25}" r="${radius*.7}"/>`,close];
  }
  if (symbol === 'rice-cooker-closed') {
    return [open, `<ellipse data-role="fixture-rice-cooker-closed" cx="${cx}" cy="${cy}" rx="${width*.43}" ry="${depth*.36}"/>`,`<rect x="${x+width*.03}" y="${cy-depth*.11}" width="${width*.09}" height="${depth*.22}" rx="${radius*.3}"/>`,`<rect x="${x+width*.88}" y="${cy-depth*.11}" width="${width*.09}" height="${depth*.22}" rx="${radius*.3}"/>`,`<line x1="${cx-width*.16}" y1="${y+depth*.13}" x2="${cx+width*.16}" y2="${y+depth*.13}"/>`,close];
  }
  if (symbol === 'dishwasher-undercounter') {
    return [open, `<rect data-role="fixture-dishwasher-closed" x="${x+width*.045}" y="${y+depth*.05}" width="${width*.91}" height="${depth*.9}" rx="${radius*.3}"/>`,`<line x1="${x+width*.08}" y1="${y+depth*.12}" x2="${x+width*.92}" y2="${y+depth*.12}"/>`,`<line x1="${x+width*.15}" y1="${y+depth*.18}" x2="${x+width*.85}" y2="${y+depth*.18}"/>`,close];
  }
  if (symbol === 'microwave-counter') {
    return [open, `<rect data-role="fixture-microwave-closed" x="${x+width*.055}" y="${y+depth*.05}" width="${width*.89}" height="${depth*.9}" rx="${radius*.4}"/>`,`<line x1="${x+width*.12}" y1="${y+depth*.12}" x2="${x+width*.88}" y2="${y+depth*.12}"/>`,`<line x1="${x+width*.22}" y1="${y+depth*.2}" x2="${x+width*.78}" y2="${y+depth*.2}"/>`,close];
  }
  if (symbol === 'ice-maker-undercounter') {
    return [open, `<rect data-role="fixture-ice-maker-closed" x="${x+width*.06}" y="${y+depth*.05}" width="${width*.88}" height="${depth*.9}" rx="${radius*.4}"/>`,`<line x1="${x+width*.12}" y1="${y+depth*.12}" x2="${x+width*.88}" y2="${y+depth*.12}"/>`,`<line x1="${x+width*.23}" y1="${y+depth*.2}" x2="${x+width*.77}" y2="${y+depth*.2}"/>`,close];
  }
  if (String(symbol) === 'aircon-wall-dual-side-pods') {
    const {pods,fascia,grille}=nocriaWallPlanMarks(cx,cy,width,depth);
    return [open,...pods.map(p=>`<line data-role="fixture-nocria-pod-seam" x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}"/>`),`<line data-role="fixture-nocria-front-fascia" x1="${fascia.x1}" y1="${fascia.y1}" x2="${fascia.x2}" y2="${fascia.y2}"/>`,`<rect data-role="fixture-nocria-upper-grille" x="${grille.x}" y="${grille.y}" width="${grille.width}" height="${grille.height}"/>`,close];
  }
  if (String(symbol)==='linear-led-base-light-surface'&&fixture.assetPresetId==='panasonic-xfx450denle9') {
    const {cover}=xfxLinearLightPlanMarks(cx,cy,width,depth);
    return [open,`<rect data-role="fixture-xfx-cover-reference" data-reference-kind="independent-static-approximation" x="${cover.x}" y="${cover.y}" width="${cover.width}" height="${cover.height}"/>`,close];
  }
  if (symbol === 'aircon-cassette-panel') {
    return [open, `<rect data-role="fixture-cassette-panel-intake" x="${cx-width*254/950}" y="${cy-depth*254/950}" width="${width*508/950}" height="${depth*508/950}"/>`, ...[.12,.88].flatMap(t=>[`<line x1="${cx-width*265/950}" y1="${y+depth*t}" x2="${cx+width*265/950}" y2="${y+depth*t}"/>`,`<line x1="${x+width*t}" y1="${cy-depth*265/950}" x2="${x+width*t}" y2="${cy+depth*265/950}"/>`]), close];
  }
  if (fixture.kind === 'aircon' || String(symbol).startsWith('aircon-')) {
    return [open, `<rect x="${x + inset}" y="${y + inset}" width="${Math.max(1, width - inset * 2)}" height="${Math.max(1, depth - inset * 2)}"/>`, `<line x1="${x + inset}" y1="${y + inset}" x2="${cx}" y2="${cy}"/>`, `<line x1="${x + width - inset}" y1="${y + inset}" x2="${cx}" y2="${cy}"/>`, `<line x1="${x + inset}" y1="${y + depth - inset}" x2="${cx}" y2="${cy}"/>`, `<line x1="${x + width - inset}" y1="${y + depth - inset}" x2="${cx}" y2="${cy}"/>`, close];
  }
  return [];
}

/** 図面SVG（1400×980）を文字列で生成する。SVG/PNG/PDF出力の共通ソース。 */
/** Independent optional observer, never serialized into the ordinary SVG or document. */
export interface PlanOpeningScheduleObservation {
  projectId:string; levelId:string|undefined; revision:string;
  allPlans:number; geometryEntries:number; rowStep:number; openingColumns:number;
  headerY:number; separatorY:number;
  rows:ReadonlyArray<{
    openingId:string; hostWallId:string; mark:string; origin:'registered'|'derived';
    derivedZoneId:string|null; derivedBoundaryEdgeId:string|null; derivedRole:'entrance'|'receiving'|null;
    kind:Opening['kind']; widthM:number; heightM:number; offsetM:number; sillM:number;
    placedWidthM:number; placedCenterOffsetM:number; wallLengthM:number;
    operation:string; variant:string; handing:string; opensToward:string; leafCount:number;
    sourceText:string; x:number;y:number;safeRight:number; rowBottom:number;
    visibleLines:ReadonlyArray<{text:string;estimatedWidth:number}>;
  }>;
}
export function buildPlanSvg(document: FloorplanDocument, options: PlanSvgOptions = {}): string {
  return buildPlanSvgInternal(document,options);
}
/** Evidence-only API; same canonical generator, no alternate source or mutation. */
export function observePlanOpeningSchedule(document:FloorplanDocument,options:PlanSvgOptions={}):{svg:string;observation:PlanOpeningScheduleObservation|null} {
  let observation:PlanOpeningScheduleObservation|null=null;
  const svg=buildPlanSvgInternal(document,options,value=>{observation=value;});
  return {svg,observation};
}
/** Diagnostic only: captures the actual common primary geometry prefix before a
 * known dense table HOLD. This is not a complete SVG, export, or drawing admission. */
export interface DensePrimaryLayoutObservationV1 {
 projectId:string;levelId:string;revision:string;drawingNumber:string;drawingIdentity:string;
 paperMm:readonly [number,number];viewBox:readonly [number,number];scale:PlanDrawingScaleResolution;
 plan:{originX:number;originY:number;width:number;height:number;areaWidth:number};
 panel:{x:number;y:number;width:number;height:number;columns:number;rowsPerColumn:number;detailReserve:number};
 footprintOk:boolean;layersAllVisible:boolean;verticalCount:number;ceilingCount:number;verticalDiagnosticCount:number;
 wallPhaseLengthM:Readonly<Record<ProjectPhase,number>>;
 zoneRows:ReadonlyArray<{sourceId:string;rowNumber:number;name:string;kind:string;widthM:number;depthM:number;areaM2:number}>;
 openingRows:ReadonlyArray<{
  sourceId:string;hostWallId:string;mark:string;origin:'registered'|'derived';name:string;kind:Opening['kind'];
  widthM:number;heightM:number;offsetM:number;sillM:number;placedWidthM:number;placedCenterOffsetM:number;wallLengthM:number;
  operation:string;variant:string;handing:string;opensToward:string;leafCount:number;
  derivedZoneId:string|null;derivedBoundaryEdgeId:string|null;derivedRole:'entrance'|'receiving'|null;
 }>;
 allPlanOpeningIds:readonly string[];fixtureIds:readonly string[];wallIds:readonly string[];obstacleIds:readonly string[];
 commonPrefix:string;commonPrefixPartCount:number;
}
const DENSE_PRIMARY_HOLD_V1='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
/** Existing main renderer, real source and normal dense exception; no primary
 * SVG is returned even for ordinary-fitting sources, no catch-to-SVG fallback. */
export function observeDensePrimaryLayoutV1(document:FloorplanDocument,levelId:string):
 {ok:true;terminal:'DENSE_PRIMARY_LAYOUT_OBSERVATION_ONLY';observation:DensePrimaryLayoutObservationV1;ordinaryHold:string;primaryPlanRendered:false;drawingSetComplete:false}|
 {ok:false;issue:string;primaryPlanRendered:false;drawingSetComplete:false}{
 const fail=(issue:string)=>({ok:false as const,issue,primaryPlanRendered:false as const,drawingSetComplete:false as const});
 if(document.levels.filter(l=>l.id===levelId).length!==1)return fail('level-unconfirmed');
 let observation:DensePrimaryLayoutObservationV1|null=null;
 try{buildPlanSvgInternal(document,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false},undefined,value=>{observation=value;});return fail('ordinary-single-sheet-not-held');}
 catch(e){
  if(!(e instanceof Error)||e.message!==DENSE_PRIMARY_HOLD_V1)return fail('ordinary-plan-other-hold');
  const o=observation as DensePrimaryLayoutObservationV1|null;
  if(!o||o.projectId!==document.project.id||o.levelId!==levelId||o.revision!==document.updatedAt||!o.footprintOk||!o.layersAllVisible||o.scale.mode!=='jis'||o.scale.denominator===null||o.scale.physicalMillimetersPerMeter===null||o.verticalCount||o.ceilingCount||o.verticalDiagnosticCount||document.verticalConnections.length||o.drawingNumber!=='FP-01')return fail('unsupported-primary-layout');
  if(o.openingRows.length!==o.allPlanOpeningIds.length||new Set(o.openingRows.map(r=>r.mark)).size!==o.openingRows.length||new Set(o.allPlanOpeningIds).size!==o.allPlanOpeningIds.length||JSON.stringify(o.openingRows.map(r=>r.sourceId))!==JSON.stringify(o.allPlanOpeningIds))return fail('opening-geometry-lineage-unconfirmed');
  if(o.openingRows.some(r=>![r.widthM,r.heightM,r.offsetM,r.sillM,r.placedWidthM,r.placedCenterOffsetM,r.wallLengthM].every(Number.isFinite)||Math.abs(r.widthM-r.placedWidthM)>1e-9||Math.abs(r.offsetM-r.placedCenterOffsetM)>1e-9))return fail('opening-authored-placed-disagreement');
  if(new Set(o.zoneRows.map(r=>r.sourceId)).size!==o.zoneRows.length||new Set(o.zoneRows.map(r=>r.kind)).size>10||o.zoneRows.some((r,i)=>r.rowNumber!==i+1||![r.widthM,r.depthM,r.areaM2].every(Number.isFinite)))return fail('zone-layout-lineage-unconfirmed');
  if(!o.commonPrefix.startsWith('<svg ')||o.commonPrefix.endsWith('</svg>')||o.commonPrefix.includes('id="zone-schedule"'))return fail('common-prefix-unconfirmed');
  return {ok:true,terminal:'DENSE_PRIMARY_LAYOUT_OBSERVATION_ONLY',observation:o,ordinaryHold:DENSE_PRIMARY_HOLD_V1,primaryPlanRendered:false,drawingSetComplete:false};
 }
}
function buildPlanSvgInternal(document: FloorplanDocument, options: PlanSvgOptions, observe?: (value:PlanOpeningScheduleObservation)=>void, denseObserve?: (value:DensePrimaryLayoutObservationV1)=>void): string {
  const sourceAabbV2=sourceAabbMetadataEnabled(options.fixtureProjectionMetadata);

  const {
    project,
    zones: documentZones,
    fixtures: documentFixtures,
    obstacles: documentObstacles,
    walls: documentWalls,
    openings: documentOpenings,
    ceilings: documentCeilings,
    underlays: documentUnderlays,
    assets,
    levels,
    verticalConnections: documentVerticalConnections,
    viewSettings,
  } = document;
  const activeLevelId = options.levelId ?? levels[0]?.id;
  const belongsToActiveLevel = (entity: object): boolean => {
    const entityLevelId = (entity as { levelId?: string }).levelId;
    return !activeLevelId || !entityLevelId || entityLevelId === activeLevelId;
  };
  const zones = documentZones.filter(belongsToActiveLevel);
  const fixtures = documentFixtures.filter(belongsToActiveLevel);
  const obstacles = documentObstacles.filter(belongsToActiveLevel);
  const walls = documentWalls.filter(belongsToActiveLevel);
  const activeWallIds = new Set(walls.map((wall) => wall.id));
  const openings = documentOpenings.filter((opening) => activeWallIds.has(opening.hostWallId));
  const ceilings = documentCeilings.filter(belongsToActiveLevel);
  const underlays = documentUnderlays.filter(belongsToActiveLevel);
  const verticalConnections = documentVerticalConnections.flatMap<{
    connection: (typeof documentVerticalConnections)[number];
    geometry: VerticalPlanGeometryMm;
  }>((connection) => {
    const designResult = deriveVerticalConnectionDesign(connection, levels);
    const geometry = resolveVerticalPlanGeometryMm(connection, designResult, activeLevelId, levels);
    return geometry ? [{ connection, geometry }] : [];
  });
  const verticalDiagnostics = documentVerticalConnections.flatMap((connection) => {
    const designResult = deriveVerticalConnectionDesign(connection, levels);
    const diagnostic = resolveVerticalPlanDiagnosticMm(connection, designResult, activeLevelId, levels);
    return diagnostic ? [{ connection, diagnostic }] : [];
  });
  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const daikinReferences=new Map(fixtures.map(f=>[f.id,daikinDrawingReference(f)] as const));
  const mehxReferences=new Map(fixtures.map(f=>[f.id,mehxDrawingReference(f)] as const));
  const billyReferences=new Map(fixtures.map(f=>[f.id,billyDrawingReference(f)] as const));
  const qt30hReferences=new Map(fixtures.map(f=>[f.id,qt30hDrawingReference(f)] as const));
  const mgtxReferences=new Map(fixtures.map(f=>[f.id,mgtxDrawingReference(f)] as const));
  const sarReferences=new Map(fixtures.map(f=>[f.id,sarOpenGlassDrawingReference(f)] as const));
  const rftDecks=new Map(fixtures.map(f=>[f.id,rftDeckDrawingReference(f)] as const));
  const fixtureMounts=new Map(fixtures.map(f=>[f.id,fixtureDrawingMount(f,fixtures,walls,ceilings,activeLevel?.height??project.ceilingHeight,openings)] as const));
  // Same explicit direct-ceiling host gate as native geometry and A4 ledger.
  // An XFX record with wrong authored mode or spoofed identity still needs
  // review, not a fabricated floor/wall FL. Keep old Mitsubishi and generic
  // ceiling behavior unchanged.
  const ceilingPanelMounts=new Map(fixtures.flatMap(f=>{
    const level=levels.find(l=>l.id===f.levelId);
    const reference=fixtureCeilingDrawingReference(f,level?.height??NaN,ceilings);
    return reference?[[f.id,reference] as const]:[];
  }));
  const resolvedLevelId = activeLevel?.id ?? activeLevelId ?? 'default';
  const activeLevelIndex = Math.max(0, levels.findIndex((level) => level.id === resolvedLevelId));
  const drawingNumber = `FP-${String(activeLevelIndex + 1).padStart(2, '0')}`;
  const facadeDesignResult = deriveFacadeDesign({
    project,
    level: activeLevel ?? { id: activeLevelId ?? 'level', elevation: project.floorElevation, height: project.ceilingHeight },
    walls,
    openings,
    storeyRole: facadeStoreyRoleForLevel(levels, activeLevelId ?? activeLevel?.id ?? ''),
  });
  const facadePlan = facadeDesignResult.ok ? facadeDesignResult.design : null;
  const baseFootprintReferenceLabel = `${(levels[0]?.name ?? '基準階').split(/[・\s]/)[0]}外形`;
  // The storefront solver resolves the authoritative v4 set itself. Invalid v4 input therefore
  // fails closed, while multi-region/courtyard/level-override plans retain exact boundary IDs.
  const exteriorOpeningPlans = deriveExteriorOpeningPlans2D({ project, zones, walls, openings, levelId: activeLevelId });
  const facadeAssembly = facadePlan ? deriveFacadeAssembly({
    design: facadePlan,
    storeyRole: facadePlan.storeyRole,
    actualOpeningIntervals: facadeOpeningIntervalsFromPlans(facadePlan, exteriorOpeningPlans),
  }) : null;
  const facadeCanopyTops = facadeAssembly?.elements.filter((element) => (
    element.layer === 'canopy' && element.kind === 'canopy-top' && (element.projectionMm ?? 0) > 0
  )) ?? [];
  const derivedExteriorPlans = exteriorOpeningPlans.filter((plan) => plan.source === 'derived');
  const exteriorShellSegments = buildExteriorShellSegments2D(project, exteriorOpeningPlans, activeLevelId);
  const planOpenings = [...openings, ...derivedExteriorPlans.map((plan) => plan.opening)];
  const draftingWalls = [...walls, ...derivedExteriorPlans.map((plan) => plan.wall)];
  const layers = viewSettings?.layers;
  const layerEnabled = (key: keyof typeof layers): boolean => !options.respectLayerVisibility || layers?.[key] !== false;
  const showSpaces = layerEnabled('spaces');
  const showFixtures = layerEnabled('fixtures');
  const showObstacles = layerEnabled('obstacles');
  const showWalls = layerEnabled('walls');
  const showOpenings = layerEnabled('openings');
  const showCeilings = layerEnabled('ceilings');
  const showAnnotations = layerEnabled('annotations');
  const showUnderlays = layers?.underlays !== false;
  const drawW = VIEW_W - MARGIN * 2;
  const frontage = Math.max(0.01, Number.isFinite(project.frontage) ? project.frontage : 0.01);
  const depth = Math.max(0.01, Number.isFinite(project.depth) ? project.depth : 0.01);
  const titleTop = VIEW_H - TITLE_H;
  const plotTop = MARGIN;
  const plotBottom = titleTop - ANNOTATION_H;
  const drawH = plotBottom - plotTop;
  const portraitLayout = depth / frontage >= 1.18;
  const hasDetailSchedule = (showOpenings && planOpenings.length > 0)
    || verticalConnections.length > 0
    || (showCeilings && ceilings.length > 0);
  const sidePanelLayout = portraitLayout || hasDetailSchedule;
  const detailScheduleRowCount = Math.max(1, showOpenings ? planOpenings.length : 0)
    + Math.max(1, verticalConnections.length)
    + Math.max(1, showCeilings ? ceilings.length : 0);
  const detailScheduleReserve = hasDetailSchedule
    ? Math.min(drawH - 154, Math.max(284, 236 + Math.max(0, detailScheduleRowCount - 1) * 16))
    : 0;
  const scheduleRowsPerColumn = Math.max(1, Math.floor((drawH - 116 - detailScheduleReserve) / 38));
  const scheduleColumns = sidePanelLayout ? Math.max(1, Math.ceil(zones.length / scheduleRowsPerColumn)) : 0;
  const maxScheduleW = drawW - PANEL_GAP - 330;
  const scheduleW = sidePanelLayout
    ? Math.min(maxScheduleW, Math.max(PORTRAIT_SCHEDULE_W, scheduleColumns * 238))
    : 0;
  const planAreaW = drawW - scheduleW - (sidePanelLayout ? PANEL_GAP : 0);
  const primaryFacadeCanopyProjection = facadePlan
    ? facadeCanopyTops
        .filter((element) => element.elevationId === facadePlan.primaryFacadeElevation.id)
        .reduce((maximum, element) => Math.max(maximum, (element.projectionMm ?? 0) / 1_000), 0)
    : 0;
  const primaryFacadeEdge = facadePlan?.primaryFacadeEdge;
  const primaryFacadeIsHorizontal = primaryFacadeEdge
    ? Math.abs(primaryFacadeEdge.end.x - primaryFacadeEdge.start.x) >= Math.abs(primaryFacadeEdge.end.y - primaryFacadeEdge.start.y)
    : false;
  const facadeUsesBottomRail = Boolean(
    showAnnotations
    && primaryFacadeEdge
    && primaryFacadeIsHorizontal
    && primaryFacadeEdge.outwardNormal.y > 0.5,
  );
  const fullPlotHeight = titleTop - plotTop;
  // The footprint, projected canopy, two facade rows, dimensions and street note
  // must all fit above the title block.  Passing this reduced height into the
  // 1-2-5 resolver preserves a real standard scale instead of silently fitting.
  const maxScaleForBottomRail = facadeUsesBottomRail
    ? Math.min(
        (fullPlotHeight - (FACADE_CANOPY_LABEL_CLEARANCE_PX + EXTERIOR_ANNOTATION_ROW_GAP_PX * 2 + EXTERIOR_TEXT_DESCENT_PX))
          / Math.max(0.001, depth + primaryFacadeCanopyProjection),
        (fullPlotHeight - (OVERALL_DIMENSION_TEXT_OFFSET_PX + EXTERIOR_ANNOTATION_ROW_GAP_PX * 3 + EXTERIOR_TEXT_DESCENT_PX))
          / Math.max(0.001, depth),
      )
    : (fullPlotHeight - (STREET_LABEL_OFFSET_PX + EXTERIOR_TEXT_DESCENT_PX)) / Math.max(0.001, depth);
  const scaleAwareAvailableHeight = Math.max(0.001, Math.min(drawH, maxScaleForBottomRail * depth));
  const drawingScale = resolvePlanDrawingScale(
    frontage,
    depth,
    planAreaW,
    scaleAwareAvailableHeight,
    options.drawingScaleMode ?? 'jis',
  );
  const drawingProfile = drawingScale.mode === 'jis' ? 'a3-jis-plan' : 'a3-fit-reference';
  // drawingNumber is a human sheet label and may change when levels are reordered.
  // This key is the stable, machine-readable identity and therefore uses levelId.
  const drawingIdentity = `floorplan:${project.id}:level:${resolvedLevelId}:profile:${drawingProfile}`;
  const scale = drawingScale.svgUnitsPerMeter;
  const planW = frontage * scale;
  const planH = depth * scale;
  const bottomFacadeLabelOffsetPx = facadeUsesBottomRail
    ? Math.max(
        primaryFacadeCanopyProjection * scale + FACADE_CANOPY_LABEL_CLEARANCE_PX,
        OVERALL_DIMENSION_TEXT_OFFSET_PX + EXTERIOR_ANNOTATION_ROW_GAP_PX,
      )
    : 0;
  const bottomFacadeScheduleOffsetPx = facadeUsesBottomRail
    ? bottomFacadeLabelOffsetPx + EXTERIOR_ANNOTATION_ROW_GAP_PX
    : 0;
  const streetLabelOffsetPx = facadeUsesBottomRail
    ? Math.max(STREET_LABEL_OFFSET_PX, bottomFacadeScheduleOffsetPx + EXTERIOR_ANNOTATION_ROW_GAP_PX)
    : STREET_LABEL_OFFSET_PX;
  const bottomAnnotationExtentPx = streetLabelOffsetPx + EXTERIOR_TEXT_DESCENT_PX;
  const originX = MARGIN + (planAreaW - planW) / 2;
  const originY = plotTop + Math.max(0, (fullPlotHeight - planH - bottomAnnotationExtentPx) / 2);
  const sx = (m: number) => originX + m * scale;
  const sy = (m: number) => originY + m * scale;
  const planCalloutBounds: Rect = {
    x: (MARGIN + 6 - originX) / scale,
    y: (plotTop + 6 - originY) / scale,
    width: (planAreaW - 12) / scale,
    depth: (drawH - 12) / scale,
  };
  const footprintResolution = resolveProjectFootprintRegions2D(project, activeLevelId);
  const footprintRegions = footprintResolution.ok ? footprintResolution.regions : [];
  const footprintIssueCodes = footprintResolution.ok
    ? []
    : footprintResolution.issues.map((issue) => issue.code);
  const shellPath = footprintPathData(footprintRegions, sx, sy);
  const footprintOuterPoints = footprintRegions.flatMap((region) => region.outer);
  const footprintBounds = polygonBounds(footprintOuterPoints);
  // Witness origins are only valid when the exterior actually contains all four bounding-box corners.
  const overallCorners = [
    {x:footprintBounds.x,y:footprintBounds.y},
    {x:footprintBounds.x+footprintBounds.width,y:footprintBounds.y},
    {x:footprintBounds.x,y:footprintBounds.y+footprintBounds.depth},
    {x:footprintBounds.x+footprintBounds.width,y:footprintBounds.y+footprintBounds.depth},
  ];
  const rectangularOverall=footprintRegions.length===1 && footprintRegions[0].outer.length===4
    && overallCorners.every(corner=>footprintRegions[0].outer.some(point=>Math.abs(point.x-corner.x)<1e-6&&Math.abs(point.y-corner.y)<1e-6));
  const voidLayouts = footprintRegions.flatMap((region) => region.holes).map((hole, index) => {
    const center = polygonInteriorAnnotationPoint(hole);
    const width = Math.min(polygonBounds(hole).width * 0.86, 154 / scale);
    const depth = Math.min(polygonBounds(hole).depth * 0.7, 54 / scale);
    return {
      index,
      hole,
      center,
      area: polygonArea(hole),
      bounds: polygonBounds(hole),
      labelRect: { x: center.x - width / 2, y: center.y - depth / 2, width, depth },
    };
  });
  const hasLevelFootprintOverride = footprintResolution.ok && Boolean(
    activeLevelId && project.footprint?.levelOverrides.some((override) => override.levelId === activeLevelId),
  );
  const activeFootprintOverride = activeLevelId
    ? project.footprint?.levelOverrides.find((override) => override.levelId === activeLevelId)
    : undefined;
  const baseFootprintRegions = hasLevelFootprintOverride ? projectFootprintRegions(project) : [];
  const baseRegionById = new Map(baseFootprintRegions.map((region) => [region.id, region]));
  const activeRegionById = new Map(footprintRegions.map((region) => [region.id, region]));
  const footprintCorrespondences = activeFootprintOverride?.footprint.regions.flatMap((region) => {
    const sourceRegionId = region.sourceRegionId ?? (baseRegionById.has(region.id) ? region.id : undefined);
    const baseRegion = sourceRegionId ? baseRegionById.get(sourceRegionId) : undefined;
    const activeRegion = activeRegionById.get(region.id);
    return sourceRegionId && baseRegion && activeRegion ? [{ sourceRegionId, baseRegion, activeRegion }] : [];
  }) ?? [];
  const referencedBaseRegionIds = new Set(footprintCorrespondences.map((item) => item.sourceRegionId));
  const retiredBaseFootprintRegions = baseFootprintRegions.filter((region) => !referencedBaseRegionIds.has(region.id));
  const addedActiveFootprintRegions = activeFootprintOverride?.footprint.regions.filter((region) => (
    !region.sourceRegionId && !baseRegionById.has(region.id)
  )) ?? [];
  const matchedBaseFootprintRegions = footprintCorrespondences.map((item) => item.baseRegion);
  const matchedBaseShellPath = footprintPathData(matchedBaseFootprintRegions, sx, sy);
  const retiredBaseShellPath = footprintPathData(retiredBaseFootprintRegions, sx, sy);
  const setbackSummary = hasLevelFootprintOverride
    ? `階別外形比較　対応 ${footprintCorrespondences.length}棟 / 上階なし ${retiredBaseFootprintRegions.length}棟 / 上階新設 ${addedActiveFootprintRegions.length}棟`
    : '';
  const setbackBoxWidth = Math.min(430, Math.max(220, planAreaW - 16));
  const setbackFontSize = setbackBoxWidth < 390 ? 11 : MIN_PRINT_TEXT;
  const setbackDimensionSvg: string[] = [];
  if (hasLevelFootprintOverride) {
    footprintCorrespondences.forEach(({ sourceRegionId, baseRegion, activeRegion }, correspondenceIndex) => {
      const baseBounds = polygonBounds(baseRegion.outer);
      const activeBounds = polygonBounds(activeRegion.outer);
      const baseLeft = sx(baseBounds.x);
      const baseRight = sx(baseBounds.x + baseBounds.width);
      const baseTop = sy(baseBounds.y);
      const baseBottom = sy(baseBounds.y + baseBounds.depth);
      const activeLeft = sx(activeBounds.x);
      const activeRight = sx(activeBounds.x + activeBounds.width);
      const activeTop = sy(activeBounds.y);
      const activeBottom = sy(activeBounds.y + activeBounds.depth);
      const horizontalY = Math.max(plotTop + 40 + correspondenceIndex * 14, activeTop - 15);
      const verticalX = Math.max(MARGIN + 12 + correspondenceIndex * 12, baseLeft - 20);
      const addHorizontal = (side: 'left' | 'right', start: number, end: number, meters: number) => {
      if (Math.abs(meters) < 0.005) return;
      const center = (start + end) / 2;
      setbackDimensionSvg.push(
        `<line data-setback-region="${esc(sourceRegionId)}" data-setback-side="${side}" x1="${start}" y1="${horizontalY}" x2="${end}" y2="${horizontalY}" marker-start="url(#plan-dim-arrow)" marker-end="url(#plan-dim-arrow)"/>`,
        `<text data-dimension-value-mm="${Math.round(Math.abs(meters) * 1_000)}" x="${center}" y="${horizontalY - 7}" text-anchor="middle" stroke="#fffef9" stroke-width="3">${Math.round(Math.abs(meters) * 1_000)}</text>`,
      );
      };
      const addVertical = (side: 'top' | 'bottom', start: number, end: number, meters: number) => {
      if (Math.abs(meters) < 0.005) return;
      const center = (start + end) / 2;
      setbackDimensionSvg.push(
        `<line data-setback-region="${esc(sourceRegionId)}" data-setback-side="${side}" x1="${verticalX}" y1="${start}" x2="${verticalX}" y2="${end}" marker-start="url(#plan-dim-arrow)" marker-end="url(#plan-dim-arrow)"/>`,
        `<text data-dimension-value-mm="${Math.round(Math.abs(meters) * 1_000)}" x="${verticalX - 7}" y="${center}" text-anchor="middle" stroke="#fffef9" stroke-width="3" transform="rotate(-90 ${verticalX - 7} ${center})">${Math.round(Math.abs(meters) * 1_000)}</text>`,
      );
      };
      addHorizontal('left', baseLeft, activeLeft, activeBounds.x - baseBounds.x);
      addHorizontal('right', activeRight, baseRight, baseBounds.x + baseBounds.width - activeBounds.x - activeBounds.width);
      addVertical('top', baseTop, activeTop, activeBounds.y - baseBounds.y);
      addVertical('bottom', activeBottom, baseBottom, baseBounds.y + baseBounds.depth - activeBounds.y - activeBounds.depth);
    });
  }
  const verticalConnectionBlockers: Rect[] = verticalConnections.map(({ connection, geometry }) => {
    const xs = geometry.envelope.polygon.map((vertex) => vertex.xMm / 1_000);
    const ys = geometry.envelope.polygon.map((vertex) => vertex.yMm / 1_000);
    const envelopeBounds = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), depth: Math.max(...ys) - Math.min(...ys) };
    const widthPx = Math.max(34, Math.min(92, envelopeBounds.width * scale));
    const depthPx = Math.max(connection.kind === 'elevator' ? 34 : 44, Math.min(118, envelopeBounds.depth * scale));
    const marginPx = 14;
    const topLabelPx = 22;
    return {
      x: envelopeBounds.x - marginPx / scale,
      y: envelopeBounds.y - (marginPx + topLabelPx) / scale,
      width: (widthPx + marginPx * 2) / scale,
      depth: (depthPx + marginPx * 2 + topLabelPx) / scale,
    };
  });
  const setbackAnnotationBlockers: Rect[] = hasLevelFootprintOverride ? [{
    x: 8 / scale,
    y: (plotTop + 6 - originY) / scale,
    width: setbackBoxWidth / scale,
    depth: 27 / scale,
  }] : [];
  const accessibleRestroomClearances = zones.flatMap((zone) => {
    if (zone.kind !== 'restroom' || !/(?:バリアフリー|多目的|車椅子)/.test(zone.name)) return [];
    const ring = zonePolygon(zone);
    const bounds = polygonBounds(ring);
    const radius = 0.75;
    if (bounds.width + 0.001 < radius * 2 || bounds.depth + 0.001 < radius * 2) return [];
    const zoneFixtures = fixtures.filter((item) => pointInPolygon({ x: item.x + item.width / 2, y: item.y + item.depth / 2 }, ring));
    const candidates: Array<{ center: Point; rect: Rect; collision: number; distance: number }> = [];
    for (let ix = 0; ix <= 8; ix += 1) {
      for (let iy = 0; iy <= 8; iy += 1) {
        const center = {
          x: bounds.x + radius + Math.max(0, bounds.width - radius * 2) * ix / 8,
          y: bounds.y + radius + Math.max(0, bounds.depth - radius * 2) * iy / 8,
        };
        const circleInside = Array.from({ length: 24 }, (_, index) => {
          const angle = index / 24 * Math.PI * 2;
          return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
        }).every((point) => pointInPolygon(point, ring));
        if (!circleInside) continue;
        const rect = { x: center.x - radius, y: center.y - radius, width: radius * 2, depth: radius * 2 };
        const collision = zoneFixtures.reduce((sum, item) => sum + rectOverlapArea(rect, fixtureBounds(item)), 0);
        candidates.push({
          center,
          rect,
          collision,
          distance: Math.hypot(center.x - (bounds.x + bounds.width / 2), center.y - (bounds.y + bounds.depth / 2)),
        });
      }
    }
    const best = candidates.sort((a, b) => a.collision - b.collision || a.distance - b.distance)[0];
    if (!best) return [];
    const toilet = zoneFixtures.find((item) => item.kind === 'toilet');
    const washbasin = zoneFixtures.find((item) => item.kind === 'washbasin');
    const transferCandidates: Rect[] = toilet ? [
      { x: toilet.x - 0.8, y: toilet.y, width: 0.8, depth: Math.max(1.2, toilet.depth) },
      { x: toilet.x + toilet.width, y: toilet.y, width: 0.8, depth: Math.max(1.2, toilet.depth) },
    ] : [];
    const transferSpace = transferCandidates
      .filter((rect) => rectInsidePolygon(rect, ring, 0.002))
      .map((rect) => ({
        rect,
        collision: zoneFixtures
          .filter((item) => item.id !== toilet?.id)
          .reduce((sum, item) => sum + rectOverlapArea(rect, fixtureBounds(item)), 0),
      }))
      .sort((a, b) => a.collision - b.collision)[0];
    return [{
      zone,
      ...best,
      clear: best.collision < 0.0001,
      toilet,
      washbasin,
      transferSpace: transferSpace?.rect,
      transferClear: Boolean(transferSpace && transferSpace.collision < 0.0001),
    }];
  });
  const accessibilityClearanceBlockers = accessibleRestroomClearances.flatMap((layout) => [
    layout.rect,
    ...(layout.transferSpace ? [layout.transferSpace] : []),
  ]);
  const planDimensionBlockers: Rect[] = [
    {
      x: footprintBounds.x - 8 / scale,
      y: footprintBounds.y + footprintBounds.depth + 3 / scale,
      width: footprintBounds.width + 16 / scale,
      depth: 48 / scale,
    },
    {
      x: footprintBounds.x - 50 / scale,
      y: footprintBounds.y - 8 / scale,
      width: 46 / scale,
      depth: footprintBounds.depth + 16 / scale,
    },
  ];
  const openingCounters: Record<Opening['kind'], number> = { door: 0, window: 0, passage: 0 };
  const openingTagBlockers: Rect[] = [
    ...(showFixtures ? fixtures.map(fixtureBounds) : []),
    ...(showObstacles ? obstacles.map(({ x, y, width, depth: obstacleDepth }) => ({ x, y, width, depth: obstacleDepth })) : []),
    ...(showWalls ? walls.map((wall) => polygonBounds(orientedSegmentRect(wall.start, wall.end, Math.max(0.04, wall.thickness)))) : []),
    ...(showCeilings ? ceilings.map((ceiling) => polygonBounds(ceilingPolygon(ceiling))) : []),
    ...verticalConnectionBlockers,
    ...accessibilityClearanceBlockers,
    ...setbackAnnotationBlockers,
    ...voidLayouts.map((layout) => layout.bounds),
    ...planDimensionBlockers,
    ...planOpenings.map((opening) => openingAnnotationBounds(opening, draftingWalls)).filter((bounds): bounds is Rect => bounds !== null),
  ];
  const openingEntries = planOpenings.flatMap((opening) => {
    const geometry = openingGeometry(opening, draftingWalls);
    if (!geometry) return [];
    const exteriorPlan = derivedExteriorPlans.find((plan) => plan.opening.id === opening.id);
    if (!exteriorPlan) openingCounters[opening.kind] += 1;
    const mark = exteriorPlan
      ? exteriorPlan.mark
      : `${openingMarkPrefix(opening.kind)}${String(openingCounters[opening.kind]).padStart(2, '0')}`;
    const tagLabel = `${mark} W${Math.round(opening.width * 1000)} @${Math.round(opening.offset * 1000)}`;
    // 平面上はMARKだけを表示し、寸法・壁端位置・仕様は建具表へ一元化する。
    // 同じ図面内で長い寸法札と短いMARK札が混在しないため、密集部でも所属を追いやすい。
    const tagWidthPx = 48;
    const tagHeightPx = 25;
    const tagWidth = tagWidthPx / scale;
    const tagDepth = tagHeightPx / scale;
    const midpoint = geometry.placement.center;
    const preferredSide = geometry.swingArcs.length > 0 ? -geometry.semantics.normalSign : 1;
    const { tangent, normal } = geometry.placement.frame;
    const baseDistance = Math.max(0.22, geometry.wall.thickness / 2 + (tagHeightPx / 2 + 12) / scale);
    const tagCandidates = [
      ...[preferredSide, -preferredSide].flatMap((side) => (
        [0, 0.65, -0.65, 1.3, -1.3, 2, -2, 2.6, -2.6].flatMap((shift) => (
          [baseDistance + 0.14, baseDistance + 0.55, baseDistance + 0.95].map((normalDistance) => ({
            x: midpoint.x + normal.x * normalDistance * side + tangent.x * shift,
            y: midpoint.y + normal.y * normalDistance * side + tangent.y * shift,
          }))
        ))
      )),
      ...perimeterCenters(planCalloutBounds, tagWidth, tagDepth, 28),
    ]
      .map((center) => ({ center, rect: centeredRect(center, tagWidth, tagDepth) }))
      .filter((candidate) => rectInsideRect(candidate.rect, planCalloutBounds))
      .filter((candidate) => openingTagBlockers.every((blocker) => rectOverlapArea(candidate.rect, blocker) < 0.0001))
      .sort((a, b) => Math.hypot(a.center.x - midpoint.x, a.center.y - midpoint.y) - Math.hypot(b.center.x - midpoint.x, b.center.y - midpoint.y));
    const compactTag = tagCandidates[0] ?? {
      center: { x: planCalloutBounds.x + tagWidth / 2, y: planCalloutBounds.y + tagDepth / 2 },
      rect: { x: planCalloutBounds.x, y: planCalloutBounds.y, width: tagWidth, depth: tagDepth },
    };
    const tag = { ...compactTag, side: 0, shift: 0, mode: 'reference' as const };
    const renderedTagLabel = mark;
    const distanceToStart = Math.hypot(tag.center.x - geometry.placement.start.x, tag.center.y - geometry.placement.start.y);
    const distanceToEnd = Math.hypot(tag.center.x - geometry.placement.end.x, tag.center.y - geometry.placement.end.y);
    const leaderAnchor = distanceToStart <= distanceToEnd ? geometry.placement.start : geometry.placement.end;
    openingTagBlockers.push(tag.rect);
    return [{ opening, geometry, mark, tagLabel, renderedTagLabel, tagWidthPx, tagHeightPx, angle: 0, tag, leaderAnchor, exteriorPlan }];
  });
  const passageLabelRects: Rect[] = [];

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_WIDTH_MM}mm" height="${SHEET_HEIGHT_MM}mm" viewBox="0 0 ${VIEW_W} ${VIEW_H}" font-family="${PLAN_SVG_FONT_FAMILY}" data-sheet-size="A3-landscape" data-drafting-profile="jis-aligned" data-drawing-profile="${drawingProfile}" data-project-id="${esc(project.id)}" data-level-id="${esc(resolvedLevelId)}" data-drawing-number="${drawingNumber}" data-schema-version="${document.version}" data-document-revision="${esc(document.updatedAt)}" data-drawing-identity="${esc(drawingIdentity)}" data-scale-mode="${drawingScale.mode}" data-scale-denominator="${drawingScale.denominator ?? 'NTS'}" data-scale-label="${drawingScale.label}" data-scale-svg-units-per-meter="${drawingScale.svgUnitsPerMeter.toFixed(6)}" data-physical-mm-per-meter="${drawingScale.physicalMillimetersPerMeter?.toFixed(6) ?? 'NTS'}" data-dimension-unit="mm" data-layout="${portraitLayout ? 'portrait-with-schedule' : sidePanelLayout ? 'wide-with-schedule' : 'wide'}" data-vertical-diagnostic-count="${verticalDiagnostics.length}"${footprintResolution.ok ? '' : ` data-footprint-failure-mode="fail-closed" data-footprint-issue-codes="${esc(footprintIssueCodes.join(','))}"`}>`,
    `<title>${esc(project.name)} 2D平面図</title>`,
    `<desc>縮尺付きの店舗平面図。${activeLevel ? `対象階${esc(activeLevel.name)}。` : ''}ゾーン${zones.length}件、什器${fixtures.length}件、壁${walls.length}件、開口${planOpenings.length}件、天井${ceilings.length}件、垂直動線${verticalConnections.length}件、無効垂直動線${verticalDiagnostics.length}件、障害物${obstacles.length}件。</desc>`,
    `<metadata data-role="drawing-output-contract">${esc(JSON.stringify({ profile: 'JIS-aligned architectural concept drawing', drawingProfile, projectId: project.id, levelId: resolvedLevelId, drawingNumber, schemaVersion: document.version, revision: document.updatedAt, stableIdentity: drawingIdentity, primaryReference: 'JIS A 0150:1999', crossReferences: ['JIS Z 8310:2010', 'JIS Z 8311:1998', 'JIS Z 8317-1:2008'], supplementaryReference: 'JIS B 0001:2019 (mechanical drafting scope only)', conformityClaim: 'not-certified', sheet: 'A3 landscape', widthMm: SHEET_WIDTH_MM, heightMm: SHEET_HEIGHT_MM, scale: drawingScale.label, dimensionUnit: 'mm', printCondition: drawingScale.mode === 'jis' ? 'A3 100%' : 'not-to-scale' }))}</metadata>`,
    `<defs>`,
    `<clipPath id="plan-shell-clip"><path d="${shellPath}" fill-rule="evenodd" clip-rule="evenodd"/></clipPath>`,
    `<pattern id="plan-blocked-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#7d8385" fill-opacity="0.42"/><line x1="0" y1="0" x2="0" y2="12" stroke="#353b3d" stroke-width="3"/></pattern>`,
    `<pattern id="plan-ceiling-hatch" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M -3 3 L 3 -3 M 0 14 L 14 0 M 11 17 L 17 11" stroke="#526b79" stroke-opacity="0.38" stroke-width="1.35"/><circle cx="7" cy="7" r="1.15" fill="#526b79" fill-opacity="0.28"/></pattern>`,
    `<pattern id="plan-void-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#f7f9f8"/><line x1="0" y1="0" x2="0" y2="10" stroke="#9ca9a4" stroke-opacity="0.5" stroke-width="1.2"/></pattern>`,
    `<pattern id="plan-retired-footprint-hatch" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#eef1ef" fill-opacity="0.72"/><path d="M 0 6 H 12 M 6 0 V 12" stroke="#758680" stroke-opacity="0.32" stroke-width="0.8"/><circle cx="6" cy="6" r="1.35" fill="#758680" fill-opacity="0.62"/></pattern>`,
    `<marker id="plan-dim-arrow" markerWidth="7" markerHeight="7" refX="3.5" refY="3.5" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M 7 0 L 0 3.5 L 7 7 z" fill="#5c746b"/></marker>`,
    `</defs>`,
    `<rect width="${VIEW_W}" height="${VIEW_H}" fill="#fcfbf7"/>`,
    ...(footprintResolution.ok
      ? [`<path data-role="footprint-floor" d="${shellPath}" fill="#f6f3ea" fill-rule="evenodd" stroke="none"/>`]
      : []),
  );

  if (!footprintResolution.ok) {
    const diagnosticX = MARGIN + 28;
    const diagnosticY = plotTop + drawH * 0.38;
    const diagnosticWidth = Math.max(260, planAreaW - 56);
    parts.push(
      `<g data-role="footprint-fail-closed-diagnostic" data-footprint-issue-codes="${esc(footprintIssueCodes.join(','))}" role="alert">`,
      `<rect x="${diagnosticX}" y="${diagnosticY}" width="${diagnosticWidth}" height="118" rx="12" fill="#fff4f1" stroke="#b42318" stroke-width="2"/>`,
      `<text x="${diagnosticX + diagnosticWidth / 2}" y="${diagnosticY + 47}" text-anchor="middle" font-size="20" font-weight="bold" fill="#8a1c13">外形データが不正なため描画を停止しました</text>`,
      `<text x="${diagnosticX + diagnosticWidth / 2}" y="${diagnosticY + 82}" text-anchor="middle" font-size="15" fill="#8a1c13">${esc(footprintIssueCodes.join(' / '))}</text>`,
      `</g>`,
    );
  }

  if (hasLevelFootprintOverride) {
    parts.push(
      ...(matchedBaseFootprintRegions.length > 0 ? [
        `<g data-role="footprint-base-reference" fill="none" stroke="#758680" stroke-width="1.4" stroke-dasharray="10 6 2 6" opacity="0.76">`,
        `<title>${esc(baseFootprintReferenceLabel)}・対応region</title>`,
        `<path d="${matchedBaseShellPath}" fill-rule="evenodd"/>`,
        `</g>`,
      ] : []),
      ...(retiredBaseFootprintRegions.length > 0 ? [
        `<g data-role="footprint-retired-regions" fill="url(#plan-retired-footprint-hatch)" stroke="#758680" stroke-width="1.5" stroke-dasharray="10 6 2 6">`,
        `<path d="${retiredBaseShellPath}" fill-rule="evenodd"/>`,
        ...retiredBaseFootprintRegions.flatMap((region) => {
          const center = polygonInteriorAnnotationPoint(region.outer);
          return [
            `<g data-role="footprint-retired-region-label" data-source-region-id="${esc(region.id)}" transform="translate(${sx(center.x)} ${sy(center.y)})">`,
            `<rect x="-74" y="-21" width="148" height="42" rx="5" fill="#fffef9" fill-opacity="0.94" stroke="#758680" stroke-width="1" stroke-dasharray="none"/>`,
            `<text x="0" y="-3" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#455852" stroke="none">上階なし</text>`,
            `<text x="0" y="15" text-anchor="middle" font-size="12" fill="#66766f" stroke="none">${esc(baseFootprintReferenceLabel)}・下階屋根</text>`,
            `</g>`,
          ];
        }),
        `</g>`,
      ] : []),
      `<g data-role="footprint-setback-delta">`,
      `<rect x="${originX + 8}" y="${plotTop + 6}" width="${setbackBoxWidth}" height="27" rx="5" fill="#ffffff" fill-opacity="0.96" stroke="#758680" stroke-width="1"/>`,
      `<text x="${originX + 20}" y="${plotTop + 24}" font-size="${setbackFontSize}" font-weight="bold" fill="#455852">${setbackSummary}</text>`,
      `</g>`,
      `<g data-role="footprint-setback-dimensions" data-dimension-unit="mm" stroke="#5c746b" stroke-width="1.25" fill="#455852" font-size="12" font-weight="bold" paint-order="stroke fill" stroke-linecap="round">`,
      ...setbackDimensionSvg,
      `</g>`,
    );
  }

  // 表示中の画像下図。Blob URLは保存後に失効するため、exporterがdata URLへ埋め込む。
  if (showUnderlays) {
    parts.push('<g id="underlays" clip-path="url(#plan-shell-clip)">');
    underlays.filter((underlay) => underlay.visible).forEach((underlay) => {
      const asset = assets.find((candidate) => candidate.id === underlay.assetModelId);
      const href = safeImageDataUrl(options.underlayDataUrls?.[underlay.assetModelId]);
      if (!asset || !href || !asset.mimeType.startsWith('image/')) return;
      parts.push(
        `<image data-underlay-id="${esc(underlay.id)}" href="${href}" x="${sx(underlay.x)}" y="${sy(underlay.y)}" width="${frontage * underlay.scale * scale}" height="${depth * underlay.scale * scale}" opacity="${Math.min(1, Math.max(0, underlay.opacity))}" transform="rotate(${Number.isFinite(underlay.rotation) ? underlay.rotation : 0} ${sx(underlay.x)} ${sy(underlay.y)})" preserveAspectRatio="xMinYMin meet"/>`,
      );
    });
    parts.push('</g>');
  }

  // 1mグリッド
  parts.push('<g stroke="#d8d5c9" stroke-width="0.7" clip-path="url(#plan-shell-clip)">');
  for (let gx = 0; gx <= Math.floor(frontage); gx += 1) {
    parts.push(`<line x1="${sx(gx)}" y1="${sy(0)}" x2="${sx(gx)}" y2="${sy(depth)}"/>`);
  }
  for (let gy = 0; gy <= Math.floor(depth); gy += 1) {
    parts.push(`<line x1="${sx(0)}" y1="${sy(gy)}" x2="${sx(frontage)}" y2="${sy(gy)}"/>`);
  }
  parts.push('</g>');

  if (voidLayouts.length > 0) {
    parts.push('<g id="footprint-voids" data-role="footprint-void-annotations">');
    voidLayouts.forEach(({ index, hole, center, area, bounds }) => {
      const points = hole.map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
      const labelWidth = Math.min(168, Math.max(116, bounds.width * scale - 18));
      const labelHeight = 46;
      parts.push(
        `<polygon data-role="footprint-void" data-void-mark="H${String(index + 1).padStart(2, '0')}" points="${points}" fill="url(#plan-void-hatch)" stroke="#61736c" stroke-width="1.6" stroke-dasharray="8 5"/>`,
        `<g data-role="footprint-void-label" transform="translate(${sx(center.x)} ${sy(center.y)})">`,
        `<rect x="${-labelWidth / 2}" y="${-labelHeight / 2}" width="${labelWidth}" height="${labelHeight}" rx="5" fill="#ffffff" fill-opacity="0.94" stroke="#61736c" stroke-width="1"/>`,
        `<text x="0" y="-4" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#34463f">VOID H${String(index + 1).padStart(2, '0')}　中庭・吹抜</text>`,
        `<text x="0" y="14" text-anchor="middle" font-size="12" fill="#66766f">${bounds.width.toFixed(2)}×${bounds.depth.toFixed(2)}m · ${formatArea(area)}</text>`,
        `</g>`,
      );
    });
    parts.push('</g>');
  }

  // ゾーン
  if (showSpaces) {
    zones.forEach((zone) => {
      const points = zonePolygon(zone).map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
      parts.push(
        `<polygon data-print-zone-kind="${esc(zone.kind)}" points="${points}" fill="${safeColor(zone.color)}" fill-opacity="0.55" stroke="#4c5a52" stroke-width="1.6" stroke-linejoin="round"/>`,
      );
    });
  }

  // 天井参照はゾーン塗りの上へ独立した寒色ハッチ・複合破線で重ね、床ゾーニングと区別する。
  if (showCeilings && ceilings.length > 0) {
    parts.push('<g id="ceilings" data-role="ceiling-reference-overlay" fill="url(#plan-ceiling-hatch)" stroke="#526b79" stroke-opacity="0.88" stroke-width="1.45" stroke-dasharray="12 6 2 6" stroke-linejoin="round">');
    ceilings.forEach((ceiling, index) => {
      const points = ceilingPolygon(ceiling).map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
      parts.push(
        `<polygon data-ceiling-id="${esc(ceiling.id)}" data-ceiling-mark="C${String(index + 1).padStart(2, '0')}" points="${points}"><title>天井 ${esc(ceiling.name)} · FL+${ceiling.elevation.toFixed(2)}m</title></polygon>`,
      );
    });
    parts.push('</g>');
  }

  // 什器
  if (showFixtures) parts.push('<g id="fixtures" stroke="#4a443a" stroke-width="1.2" stroke-linejoin="round">');
  if (showFixtures) orderedPlanFixtures(fixtures).forEach((fixture) => {
    const points = fixturePolygon(fixture).map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
    const cx = fixture.x + fixture.width / 2;
    const cy = fixture.y + fixture.depth / 2;
    const radians = (fixture.rotation * Math.PI) / 180;
    const frontHalf = fixture.width * 0.22;
    const frontY = -fixture.depth / 2 + Math.min(0.06, fixture.depth * 0.18);
    const transform = (localX: number, localY: number) => ({
      x: sx(cx + localX * Math.cos(radians) - localY * Math.sin(radians)),
      y: sy(cy + localX * Math.sin(radians) + localY * Math.cos(radians)),
    });
    const notchA = transform(-frontHalf, frontY);
    const notchB = transform(frontHalf, frontY);
    const mount=fixtureMounts.get(fixture.id)!;const wallProjection=mount.mode==='wall';
    const projected=fixtureBounds(fixture);
    const panelMount=ceilingPanelMounts.get(fixture.id);
    const panelProjection=!!panelMount&&fixture.phase!=='demolish';
    const panelReview=panelProjection&&!panelMount.valid;
    const phaseStroke = fixture.phase === 'demolish' ? '#bd4f49' : panelReview?'#995500':panelProjection?'#526b79':'#4a443a';
    parts.push(
      `<polygon points="${points}" fill="${safeColor(fixture.color, '#a7a094')}" fill-opacity="${wallProjection||panelProjection?'0.18':'0.88'}" stroke="${phaseStroke}"${fixture.phase === 'demolish' ? ' stroke-dasharray="7 4"' : wallProjection||panelProjection?(panelReview?' stroke-dasharray="2 2" stroke-width="2"':' stroke-dasharray="5 3"'):''} data-fixture-id="${esc(fixture.id)}" data-fixture-kind="${fixture.kind}" data-fixture-placement="${mount.mode}" data-xy-anchor="unrotated-top-left" data-plan-axes="x-right-y-down" data-registered-width-mm="${fixtureAuthoredMm(fixture.width)}" data-registered-depth-mm="${agvDrawingReference(fixture)?(agvDrawingReference(fixture)?.depthMm??Math.round(fixture.depth*1000)):fixtureAuthoredMm(fixture.depth)}"${!ssu1DrawingReference(fixture,mount)&&fixture.height!==undefined&&hasFractionalAuthoredMm(fixture.height)?` data-registered-height-mm="${fixtureAuthoredMm(fixture.height)}"`:''} data-plan-x-min-mm="${Math.round(projected.x*1000)}" data-plan-y-min-mm="${Math.round(projected.y*1000)}" data-plan-x-width-mm="${Math.round(projected.width*1000)}" data-plan-y-width-mm="${Math.round(projected.depth*1000)}"${(()=>{const c=cimbaliM26DrawingReference(fixture,document.fixtures,mount);return c?(c.valid?' data-cimbali-reference-status="valid" data-cimbali-fixed-reference-mm="604 600 558" data-cimbali-nominal-mm="604 547 558" data-cimbali-actual-occupied-status="unverified"'+(c.topMm!==null?' data-cimbali-reference-fl-top-mm="'+c.topMm+'"':''):' data-cimbali-reference-status="needs-review" data-cimbali-actual-occupied-status="unverified"'):'';})()}${(()=>{const s=ssc05msdDrawingReference(fixture,document.fixtures,mount);return s?(s.valid?' data-ssc-reference-status="valid" data-ssc-fixed-reference-mm="740 625 715" data-ssc-body-mm="680 560 685" data-ssc-actual-occupied-status="unverified"'+(s.topMm!==null?' data-ssc-reference-fl-top-mm="'+s.topMm+'"':''):' data-ssc-reference-status="needs-review" data-ssc-actual-occupied-status="unverified"'):'';})()}${(()=>{const a=agvDrawingReference(fixture);return a?(a.valid?' data-agv-reference-status="valid" data-agv-body-d-mm="460" data-agv-closed-d-mm="474.5" data-agv-handle-projection-mm="14.5" data-agv-glass-sides="3" data-agv-top-support="unverified"':' data-agv-reference-status="needs-review" data-agv-top-support="unverified"'):'';})()}${(()=>{const k=kzDoubleDrawingReference(fixture);return k?' data-kz-double-reference-status="'+(k.valid?'valid':'needs-review')+'" data-kz-double-top-support="unverified"'+(k.valid?' data-kz-double-stage-d-mm="400" data-kz-double-stage-count="2" data-kz-double-grid-source-pitch-mm="50"':''):'';})()}${(()=>{const z=zapA25706DrawingReference(fixture);return z?(z.valid?' data-zap-a25706-reference-status="valid" data-zap-a25706-standalone-w-mm="925" data-zap-a25706-standalone-d-mm="515" data-zap-a25706-catalogue-w-mm="900" data-zap-a25706-catalogue-d-mm="450" data-zap-a25706-base-fl-mm="110" data-zap-a25706-upper-shelves="excluded" data-zap-a25706-top-support="unverified"':' data-zap-a25706-reference-status="needs-review" data-zap-a25706-top-support="unverified"'):'';})()}${(()=>{const e=epdDrawingReference(fixture);return e?(e.valid?' data-epd-reference-status="valid" data-epd-display-inner-h-mm="272" data-epd-display-inner-w-d="unverified" data-epd-closed-reference="static" data-epd-light-state="off-reference" data-epd-top-support="unverified"':' data-epd-reference-status="needs-review" data-epd-top-support="unverified"'):'';})()}${(()=>{const k=okamura6hDrawingReference(fixture);return k?(k.valid?' data-6h-reference-status="valid" data-6h-standalone-w-mm="1240" data-6h-catalogue-nominal-w-mm="1200" data-6h-linked-w-reference-mm="1200" data-6h-shelf-count="5" data-6h-shelf-positions="approximate" data-6h-top-support="unverified"':' data-6h-reference-status="needs-review" data-6h-top-support="unverified"'):'';})()}${(()=>{const c=cl513DrawingReference(fixture);return c?(c.valid?' data-cl513-reference-status="valid" data-cl513-closed-door="yes" data-cl513-interior-modeled="no" data-cl513-louvers-decorative="yes" data-cl513-actual-fixing="unverified" data-cl513-top-support="none"':' data-cl513-reference-status="needs-review" data-cl513-actual-fixing="unverified" data-cl513-top-support="none"'):'';})()}${(()=>{const m=mih02cDrawingReference(fixture,document.fixtures,mount);return m?(m.valid?' data-mih02c-reference-status="valid" data-mih02c-catalog-h-mm="120" data-mih02c-fixed-h-mm="135" data-mih02c-lip-h-mm="15" data-mih02c-top-support="none"':' data-mih02c-reference-status="needs-review"')+(m.topMm===null?'':` data-mih02c-reference-fl-top-mm="${m.topMm}"`):'';})()}${(()=>{const m=mod2DrawingReference(fixture,document.fixtures,mount);return m?(m.valid?' data-mod2-reference-status="valid" data-mod2-empty-hopper="yes" data-mod2-hopper-diameter-mm="190" data-mod2-receiver-fl-reference-mm="175" data-mod2-top-support="none"':' data-mod2-reference-status="needs-review" data-mod2-top-support="none"')+(m.topMm!==null?' data-mod2-reference-fl-top-mm="'+m.topMm+'"':''):'';})()}${(()=>{const y=yh650DrawingReference(fixture);return y?' data-yh650-actual-fixing="unverified" data-yh650-reference-status="'+(y.valid&&mount.validWallHost?'valid':'needs-review')+'"'+(y.valid?' data-yh650-shelf-thickness-mm="15" data-yh650-local-shelf-bottom-mm="82" data-yh650-local-shelf-top-mm="97" data-yh650-source-mount-height-applied="false"':''):'';})()}${(()=>{const t=jtsb116lhDrawingReference(fixture);return t?' data-jtsb116lh-actual-fixing="unverified" data-jtsb116lh-reference-status="'+(t.valid&&mount.validWallHost?'valid':'needs-review')+'"'+(t.valid?' data-jtsb116lh-body-d-mm="219" data-jtsb116lh-fixed-d-mm="221" data-jtsb116lh-rear-ref-mm="2"':''):'';})()}${(()=>{const g=gk2509s3DrawingReference(fixture);return g?' data-gk2509s3-actual-fixing="unverified" data-gk2509s3-reference-status="'+(g.valid&&mount.validWallHost?'valid':'needs-review')+'"'+(g.valid?' data-gk2509s3-body-d-mm="190" data-gk2509s3-projected-d-mm="215" data-gk2509s3-plate-ref-mm="25"':''):'';})()}${(()=>{const b=bkw62kDrawingReference(fixture);return b?' data-bkw62k-wall-fixing-required="true" data-bkw62k-reinforcement-required="true" data-bkw62k-install-status="unverified" data-bkw62k-reference-status="'+(b.valid&&mount.validWallHost?'valid':'needs-review')+'"'+(b.valid?' data-bkw62k-open-mm="286 280 676" data-bkw62k-closed-depth-source-mm="98" data-bkw62k-seat-fl-source-mm="450"':''):'';})()}${(()=>{const b=basketStandDrawingReference(fixture);return b?(b.valid?' data-basketstand-reference-status="valid" data-basketstand-count="3" data-basketstand-basket-mm="290 330 200" data-basketstand-bottom-fl-reference-mm="90 350 610" data-basketstand-elevation-status="approximate" data-basketstand-mesh-drawing="schematic" data-basketstand-top-support="none"':' data-basketstand-reference-status="needs-review" data-basketstand-top-support="none"'):'';})()}${(()=>{const j=jcmc310DrawingReference(fixture);return j?(j.valid?' data-jcmc-reference-status="valid" data-jcmc-closed-mm="1104 743 852" data-jcmc-body-mm="1100 690 716" data-jcmc-actual-occupied-status="unverified" data-jcmc-top-support="none"':' data-jcmc-reference-status="needs-review" data-jcmc-actual-occupied-status="unverified" data-jcmc-top-support="none"'):'';})()}${(()=>{const w=wireWagonDrawingReference(fixture);return w?(w.valid?' data-wirewagon-reference-status="valid" data-wirewagon-max-depth-mm="710" data-wirewagon-shelf-fl-reference-mm="150" data-wirewagon-shelf-fl-status="approximate" data-wirewagon-mesh-drawing="schematic" data-wirewagon-top-support="none"':' data-wirewagon-reference-status="needs-review" data-wirewagon-top-support="none"'):'';})()}${(()=>{const k=kallaxDrawingReference(fixture);return k?' data-kallax-wall-anchoring-required="true" data-kallax-anchoring-status="unverified" data-kallax-reference-status="'+(k.valid?'valid':'needs-review')+'"':'';})()}${(()=>{const h=h80DrawingReference(fixture);return h?' data-h80-wall-anchoring-required="true" data-h80-anchoring-status="unverified" data-h80-rail-included="false" data-h80-rail-inclusive-depth-reference-mm="415" data-h80-reference-status="'+(h.valid?'valid':'needs-review')+'"':'';})()}${Object.entries({...checkoutCutawayReferenceMetadata(checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)),...nkb120ReferenceMetadata(nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))}).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(vtb20ReferenceMetadata(vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mpr3ReferenceMetadata(mpr3DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mrs060ReferenceMetadata(mrs060DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mihl10ReferenceMetadata(mihl10DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mbk4ReferenceMetadata(mbk4DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mrycl06ReferenceMetadata(mrycl06DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(hr120btReferenceMetadata(hr120btDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(treWtNbReferenceMetadata(treWtNbDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(kzBoardReferenceMetadata(kzBoardDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(sar350tvcReferenceMetadata(sar350tvcDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(bs096ReferenceMetadata(bs096DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(checkoutSmalltopReferenceMetadata(checkoutSmalltopDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(mgf18kReferenceMetadata(mgf18kDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(as25cReferenceMetadata(as25cDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replace(/_/g,'-')}="${esc(v)}"`).join('')}${Object.entries(checkoutProoferReferenceMetadata(checkoutProoferDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replaceAll('_','-')}="${esc(v)}"`).join('')}${Object.entries(bwWidthReferenceMetadata(bwWidthDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replaceAll('_','-')}="${esc(v)}"`).join('')}${Object.entries(refrigerationReferenceMetadata(strictRefrigerationDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))).map(([k,v])=>` data-${k.toLowerCase().replaceAll('_','-')}="${esc(v)}"`).join('')}${(()=>{const t=ft90DrawingReference(fixture);return t?(t.valid?' data-ft90-reference-status="valid" data-ft90-body-d-mm="600" data-ft90-handle-projection-mm="26" data-ft90-closed-d-mm="626" data-ft90-open-d-reference-mm="1143" data-ft90-open-clearance="unverified" data-ft90-top-support="unverified"':' data-ft90-reference-status="needs-review" data-ft90-top-support="unverified"'):'';})()}${(()=>{const b=bw126DrawingReference(fixture);return b?(b.valid?' data-bw126-reference-status="valid" data-bw126-worktop-h-mm="800" data-bw126-backguard-h-mm="150" data-bw126-backguard-d-mm="60" data-bw126-full-reference-h-mm="950" data-bw126-nominal-deck-d-mm="540" data-bw126-model-flat-d-mm="530" data-bw126-top-support="unverified"':' data-bw126-reference-status="needs-review" data-bw126-top-support="unverified"'):'';})()}${(()=>{const t=tre3sDrawingReference(fixture);return t?(t.valid?' data-tre3s-reference-status="valid" data-tre3s-worktop-h-mm="850" data-tre3s-backguard-h-mm="150" data-tre3s-backguard-d-mm="60" data-tre3s-full-reference-h-mm="1000" data-tre3s-bowl-depth-mm="280" data-tre3s-bowl-plan="approximate" data-tre3s-top-support="none"':' data-tre3s-reference-status="needs-review" data-tre3s-top-support="none"'):'';})()}${(()=>{const v=vedboDrawingReference(fixture);return v?(v.valid?' data-vedbo-reference-status="valid" data-vedbo-table-only="yes" data-vedbo-explicit-seats="0" data-vedbo-top-support="none"':' data-vedbo-reference-status="needs-review" data-vedbo-table-only="yes" data-vedbo-explicit-seats="0" data-vedbo-top-support="none"'):'';})()}${(()=>{const f=fosDrawingReference(fixture);return f?(f.valid?' data-fos-reference-status="valid" data-fos-single-side="yes" data-fos-upper-shelf-count="2" data-fos-base-w-mm="880" data-fos-base-d-mm="410" data-fos-upper-w-mm="875" data-fos-upper-d-mm="360" data-fos-shelf-height-status="illustrative" data-fos-top-support="none"':' data-fos-reference-status="needs-review" data-fos-top-support="none"'):'';})()}${(()=>{const r=frbcDrawingReference(fixture);return r?(r.valid?' data-frbc-reference-status="valid" data-frbc-top-support="none" data-frbc-stage-count-source="12" data-frbc-internal-trays-modeled="no" data-frbc-opening-modeled="no"':' data-frbc-reference-status="needs-review" data-frbc-top-support="none"'):'';})()}${(()=>{const b=bsm126rDrawingReference(fixture);return b?(b.valid?' data-bsm126r-reference-status="valid" data-bsm126r-worktop-h-mm="800" data-bsm126r-backguard-h-mm="150" data-bsm126r-backguard-d-mm="60" data-bsm126r-full-reference-h-mm="950" data-bsm126r-top-support="none"':' data-bsm126r-reference-status="needs-review" data-bsm126r-top-support="none"'):'';})()}${(()=>{const s=ssu1DrawingReference(fixture,mount);return s?` data-ssu1-reference-status="${s.valid?"valid":"needs-review"}"${s.heightMm===null?"":` data-registered-height-mm="${s.heightMm}"`}${s.valid?' data-ssu1-fixed-tilt-deg="20" data-ssu1-base-w-mm="150" data-ssu1-base-d-mm="200"':""}${s.topMm===null?"":` data-reference-fl-top-mm="${s.topMm}"`}`:"";})()}${(()=>{const d=daikinReferences.get(fixture.id);return d?(d.valid?' data-daikin-closed-reference-status="valid" data-daikin-closed-body-d-mm="233" data-daikin-installed-reference-d-mm="235" data-daikin-open-reference-d-mm="414" data-daikin-actual-fixing-status="unverified"':' data-daikin-closed-reference-status="needs-review" data-daikin-actual-fixing-status="unverified"'):'';})()}${(()=>{const m=mehxReferences.get(fixture.id);return m?(m.valid?' data-mehx-reference-status="valid" data-mehx-nominal-body-d-mm="600" data-mehx-closed-reference-d-mm="632" data-mehx-closed-handle-mm="32" data-mehx-top-support="none"':' data-mehx-reference-status="needs-review" data-mehx-top-support="none"'):'';})()}${(()=>{const b=billyReferences.get(fixture.id);return b?` data-billy-wall-anchoring-required="true" data-billy-anchoring-status="unverified" data-billy-reference-status="${b.valid?"valid":"needs-review"}"`:'';})()}${(()=>{const q=qt30hReferences.get(fixture.id);return q?(q.valid?' data-qt30h-reference-status="valid" data-qt30h-fixed-tilt-deg="18"':' data-qt30h-reference-status="needs-review"'):'';})()}${(()=>{const m=mgtxReferences.get(fixture.id);return m?` data-dimension-scope="${m.scope}" data-actual-front-projection-status="unverified" data-mgtx-nominal-status="${m.valid?"valid":"needs-review"}"${m.valid?' data-mgtx-work-height-mm="800" data-mgtx-backguard-height-mm="200" data-mgtx-top-support="none"':''}`:'';})()}${(()=>{const sar=sarReferences.get(fixture.id);return sar?(sar.valid?' data-sar-open-top-reference="valid" data-sar-top-support="none" data-sar-nominal-inner-w-mm="1090" data-sar-nominal-inner-d-mm="697" data-sar-tray-floor-local-reference-mm="484"':' data-sar-open-top-reference="needs-review"') :'';})()}${(()=>{const deck=rftDecks.get(fixture.id);return deck?(deck.valid?' data-rft-support-deck-status="valid" data-rft-support-deck-w-mm="1200" data-rft-support-deck-d-mm="450" data-rft-support-deck-top-mm="800" data-rft-support-deck-rear-offset-mm="13" data-rft-excluded-handle-mm="26"':' data-rft-support-deck-status="needs-review"'):'';})()}${panelMount?.byfp?' data-byfp-visible-only="true" data-byfp-visible-lip-mm="8" data-byfp-hidden-assembly-modeled="false"'+(panelMount.topMm!==null?' data-byfp-reference-fl-top-mm="'+panelMount.topMm+'"':''):''}${panelMount?` data-projection-purpose="${panelMount.light?'ceiling-light':'ceiling-panel'}" data-ceiling-host-status="${panelMount.valid?'valid':'needs-review'}"${panelMount.baseMm!==null?` data-reference-fl-base-mm="${panelMount.baseMm}"`:''}`:wallProjection?` data-projection-purpose="wall-mounted" data-wall-host-id="${esc(mount.hostId)}" data-wall-host-status="${mount.validWallHost?'valid':'needs-review'}"${mount.referenceBaseMm!==null?` data-reference-fl-base-mm="${mount.referenceBaseMm}"`:''}`:mount.mode==='surface'?` data-surface-support-id="${esc(mount.supportId)}" data-surface-support-status="${mount.surfaceStatus}"${mount.referenceBaseMm!==null?` data-reference-fl-base-mm="${mount.referenceBaseMm}"`:''}`:''}${sourceAabbV2?Object.entries(sourceAabbMetadataV2(projected)).map(([k,v])=>` data-${k.toLowerCase().replaceAll('_','-')}="${esc(v)}"`).join(''):''}/>`,
      `<line x1="${notchA.x}" y1="${notchA.y}" x2="${notchB.x}" y2="${notchB.y}" stroke="#ffffff" stroke-opacity="0.82" stroke-width="1.5"/>`,
      ...fixtureSymbolSvg(fixture, sx, sy, scale, document.fixtures,mount.validWallHost,strictRefrigerationDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),bwWidthDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),checkoutProoferDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),bs096DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),sar350tvcDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),kzBoardDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),treWtNbDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),hr120btDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),mrycl06DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),mbk4DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),mihl10DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),mrs060DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),mpr3DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets),checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)),
      // A non-color review sign within the fixture's own footprint, omitted
      // at tiny scales where the legend/metadata remain the safer signal.
      ...(panelReview&&Math.min(fixture.width,fixture.depth)*scale>=(panelMount.light?14:20)?[`<g data-role="${panelMount.light?'ceiling-light':'ceiling-panel'}-review-sign" data-${panelMount.light?'ceiling-light':'ceiling-panel'}-review-id="${esc(fixture.id)}" pointer-events="none"><circle cx="${sx(cx)}" cy="${sy(cy)}" r="${panelMount.light?5:6.5}" fill="#fffef8" stroke="#995500" stroke-width="1.5"/><text x="${sx(cx)}" y="${sy(cy)+(panelMount.light?2.8:3.5)}" text-anchor="middle" font-size="${panelMount.light?8:10}" font-weight="bold" fill="#995500" stroke="none">!</text></g>`]:[]),
    );
  });
  if (showFixtures) parts.push('</g>');

  // バリアフリートイレは、24点の円周包含と什器干渉でφ1500回転空間を検査・表示する。
  if (accessibleRestroomClearances.length > 0) {
    parts.push('<g id="accessibility-clearances" data-role="accessibility-clearances" clip-path="url(#plan-shell-clip)" fill="none">');
    accessibleRestroomClearances.forEach(({ zone: restroom, center, clear, transferSpace, transferClear, washbasin }) => {
      const color = clear ? '#2f7768' : '#b34f49';
      if (transferSpace) {
        const transferColor = transferClear ? '#2f7768' : '#b34f49';
        parts.push(
          `<g data-role="accessible-transfer-space" data-zone-id="${esc(restroom.id)}" data-transfer-width="0.8" data-transfer-depth="1.2" data-clearance-status="${transferClear ? 'clear' : 'conflict'}">`,
          `<rect x="${sx(transferSpace.x)}" y="${sy(transferSpace.y)}" width="${transferSpace.width * scale}" height="${transferSpace.depth * scale}" stroke="${transferColor}" stroke-width="1.3" stroke-dasharray="5 4" fill="#ffffff" fill-opacity="0.16"/>`,
          `<text x="${sx(transferSpace.x + transferSpace.width / 2)}" y="${sy(transferSpace.y) + 12}" text-anchor="middle" font-size="10" font-weight="bold" fill="${transferColor}" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">移乗 800×1200</text>`,
          `</g>`,
        );
      }
      parts.push(
        `<g data-role="accessible-turning-clearance" data-zone-id="${esc(restroom.id)}" data-clearance-diameter="1.5" data-clearance-status="${clear ? 'clear' : 'conflict'}">`,
        `<circle cx="${sx(center.x)}" cy="${sy(center.y)}" r="${0.75 * scale}" stroke="${color}" stroke-width="1.5" stroke-dasharray="8 5" fill="#ffffff" fill-opacity="0.22"/>`,
        `<line x1="${sx(center.x - 0.75)}" y1="${sy(center.y)}" x2="${sx(center.x + 0.75)}" y2="${sy(center.y)}" stroke="${color}" stroke-width="1" marker-start="url(#plan-dim-arrow)" marker-end="url(#plan-dim-arrow)"/>`,
        `<text x="${sx(center.x)}" y="${sy(center.y) - 6}" text-anchor="middle" font-size="12" font-weight="bold" fill="${color}" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">φ1500 回転空間${clear ? '' : ' 要調整'}</text>`,
        `</g>`,
      );
      if (washbasin) {
        parts.push(
          `<text data-role="washbasin-knee-clearance" data-fixture-id="${esc(washbasin.id)}" data-clearance-depth="${washbasin.depth.toFixed(3)}" data-clearance-status="height-unverified" x="${sx(washbasin.x + washbasin.width / 2)}" y="${sy(washbasin.y + washbasin.depth) + 12}" text-anchor="middle" font-size="10" font-weight="bold" fill="#2f7768" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">下部 D${Math.round(washbasin.depth * 1000)} / H要確認</text>`,
        );
      }
    });
    parts.push('</g>');
  }

  // 障害物（柱・シャフト・既存設備・使用不可）
  if (showObstacles) parts.push('<g id="obstacles" stroke="#20262a" stroke-width="1.4">');
  if (showObstacles) obstacles.forEach((obstacle) => {
    const meta = OBSTACLE_KINDS[obstacle.kind];
    const px = sx(obstacle.x);
    const py = sy(obstacle.y);
    const pw = obstacle.width * scale;
    const ph = obstacle.depth * scale;
    parts.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${obstacle.kind === 'blocked' ? 'url(#plan-blocked-hatch)' : safeColor(meta.color)}" fill-opacity="${obstacle.kind === 'blocked' ? 1 : 0.92}"/>`);
    if (obstacle.kind === 'column') {
      parts.push(
        `<line x1="${px}" y1="${py}" x2="${px + pw}" y2="${py + ph}" stroke="#e6ebee" stroke-opacity="0.6" stroke-width="1"/>`,
        `<line x1="${px + pw}" y1="${py}" x2="${px}" y2="${py + ph}" stroke="#e6ebee" stroke-opacity="0.6" stroke-width="1"/>`,
      );
    }
  });
  if (showObstacles) parts.push('</g>');

  // 階段・EVは空間色ではなく、上下階接続を示す建築記号として全成果物へ明示する。
  if (verticalConnections.length > 0) {
    const verticalAnnotationRank = new Map(
      [...verticalConnections]
        .sort((first, second) => first.connection.id.localeCompare(second.connection.id))
        .map((entry, rank) => [entry.connection.id, rank] as const),
    );
    parts.push('<g id="vertical-connections" data-role="vertical-connections" stroke="#315b53" fill="#f8fbfa" stroke-linejoin="round">');
    verticalConnections.forEach(({ connection, geometry }, index) => {
      const mark = verticalConnectionMark(connection, index);
      const point = { x: geometry.point.xMm / 1_000, y: geometry.point.yMm / 1_000 };
      const centerX = sx(point.x);
      const centerY = sy(point.y);
      const travel = geometry.travel;
      const resolvedWidth = geometry.envelope.widthMm / 1_000;
      const resolvedDepth = geometry.envelope.depthMm / 1_000;
      const polygonPx = (polygon: Readonly<VerticalPlanPolygonMm>) => polygon.polygon.map((vertex) => ({ x: sx(vertex.xMm / 1_000), y: sy(vertex.yMm / 1_000) }));
      const polygonPoints = (polygon: Readonly<VerticalPlanPolygonMm>) => polygonPx(polygon).map((vertex) => `${vertex.x},${vertex.y}`).join(' ');
      const envelopePoints = polygonPx(geometry.envelope);
      const top = Math.min(...envelopePoints.map((vertex) => vertex.y));
      const bottom = Math.max(...envelopePoints.map((vertex) => vertex.y));
      const outerSpecification = verticalOuterDimensionLabel(connection);
      const constructionSpecification = verticalConstructionSummary(connection);
      const compactOuterDimension = `W${Math.round(resolvedWidth * 1_000)}×D${Math.round(resolvedDepth * 1_000)}`;
      const annotationRank = verticalAnnotationRank.get(connection.id) ?? index;
      const annotationOffsetMagnitude = Math.ceil(annotationRank / 2);
      const annotationOffsetDirection = annotationRank === 0 ? 0 : annotationRank % 2 === 1 ? -1 : 1;
      const annotationWidth = 152;
      const annotationHeight = 36;
      const annotationGap = 10;
      const desiredAnnotationX = centerX + annotationOffsetDirection * annotationOffsetMagnitude * (annotationWidth + 8);
      const annotationCenterX = Math.min(originX + planW - annotationWidth / 2 - 3, Math.max(originX + annotationWidth / 2 + 3, desiredAnnotationX));
      const placeAnnotationAbove = top - annotationGap - annotationHeight >= plotTop + 2;
      const annotationTop = placeAnnotationAbove ? top - annotationGap - annotationHeight : bottom + annotationGap;
      const annotationEdgeY = placeAnnotationAbove ? annotationTop + annotationHeight : annotationTop;
      const annotationAnchorY = placeAnnotationAbove ? top : bottom;
      const annotationElbowY = annotationEdgeY;
      const destinationLabel = verticalPlanDestinationLabel(geometry);
      const passThrough = geometry.kind === 'elevator' && geometry.stopKind === 'pass-through';
      const annotationTitle = passThrough ? `${mark} SHAFT · 通過階` : `${mark} ${geometry.travelLabel}${destinationLabel ? ` · ${destinationLabel}` : ''}`;
      // Preserve graphic direction and move the one readable text label to the external card.
      const annotationTitleMarkup = geometry.kind === 'stair'
        ? `<tspan data-role="stair-direction-label" data-direction-placement="external-callout" data-travel="${travel}">${esc(annotationTitle)}</tspan>`
        : esc(annotationTitle);
      // Expand compact external text only within the existing card. Geometry and schedule remain authoritative.
      const annotationFontSize = (text: string, min: number, max: number) =>
        Math.max(min, Math.min(max, (annotationWidth - 14) / Math.max(1, estimateScheduleTextWidth(text, 1))));
      const annotationTitleSize = annotationFontSize(annotationTitle, 11.5, 14);
      const annotationDetailSize = annotationFontSize(compactOuterDimension, 10, 12.5);
      const annotationMarkup = [
        `<path data-role="vertical-annotation-leader-knockout" d="M ${centerX} ${annotationAnchorY} L ${centerX} ${annotationElbowY} L ${annotationCenterX} ${annotationEdgeY}" fill="none" stroke="#fffef9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path data-role="vertical-annotation-leader" data-vertical-annotation-for="${esc(connection.id)}" data-annotation-rank="${annotationRank}" d="M ${centerX} ${annotationAnchorY} L ${centerX} ${annotationElbowY} L ${annotationCenterX} ${annotationEdgeY}" fill="none" stroke="${connection.kind === 'stair' ? '#725b36' : '#315b53'}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<rect data-role="vertical-annotation-background" data-vertical-annotation-for="${esc(connection.id)}" x="${annotationCenterX - annotationWidth / 2}" y="${annotationTop}" width="${annotationWidth}" height="${annotationHeight}" rx="4" fill="#fffef9" fill-opacity="0.97" stroke="${connection.kind === 'stair' ? '#725b36' : '#315b53'}" stroke-width="1"/>`,
        `<text data-role="vertical-annotation-title" x="${annotationCenterX}" y="${annotationTop + 14}" text-anchor="middle" font-size="${annotationTitleSize}" font-weight="bold" fill="${connection.kind === 'stair' ? '#574327' : '#315b53'}" stroke="none">${annotationTitleMarkup}</text>`,
        `<text data-role="vertical-annotation-detail" x="${annotationCenterX}" y="${annotationTop + 28}" text-anchor="middle" font-size="${annotationDetailSize}" fill="#4c5c55" stroke="none"><tspan data-role="vertical-outer-dimension" data-dimension-placement="external-callout">${compactOuterDimension}</tspan></text>`,
      ];
      if (geometry.kind === 'elevator') {
        const metricToPx = (metricPoint: { xMm: number; yMm: number }) => ({ x: sx(metricPoint.xMm / 1_000), y: sy(metricPoint.yMm / 1_000) });
        if (geometry.stopKind === 'pass-through') {
          const [cornerA, cornerB, cornerC, cornerD] = envelopePoints;
          parts.push(
            `<g data-vertical-connection-id="${esc(connection.id)}" data-vertical-kind="elevator" data-elevator-stop-kind="pass-through" data-travel="${travel}" data-mark="${mark}" data-traversed-level-id="${esc(geometry.levelId)}" data-rotation-mdeg="${geometry.envelope.rotationMilliDegrees}">`,
            `<title>${esc(connection.name)} · 非停止通過シャフト · ${esc(outerSpecification)} · ${esc(constructionSpecification)}</title>`,
            `<polygon data-role="elevator-pass-through-shaft" data-geometry-id="${esc(geometry.envelope.id)}" points="${polygonPoints(geometry.envelope)}" fill="#e5eeec" stroke="#315b53" stroke-width="1.8"/>`,
            `<line data-role="elevator-pass-through-opening" x1="${cornerA.x}" y1="${cornerA.y}" x2="${cornerC.x}" y2="${cornerC.y}" stroke="#4d776e" stroke-width="1.2"/>`,
            `<line data-role="elevator-pass-through-opening" x1="${cornerB.x}" y1="${cornerB.y}" x2="${cornerD.x}" y2="${cornerD.y}" stroke="#4d776e" stroke-width="1.2"/>`,
            `<text data-role="elevator-pass-through-label" x="${centerX}" y="${centerY + 5}" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#315b53" stroke="none">${mark} 通過</text>`,
            ...annotationMarkup,
            `</g>`,
          );
          return;
        }
        const doorOpeningStart = metricToPx(geometry.doorOpening.start);
        const doorOpeningEnd = metricToPx(geometry.doorOpening.end);
        const frontClearDepth = geometry.lobby.depthMm / 1_000;
        parts.push(
          `<g data-vertical-connection-id="${esc(connection.id)}" data-vertical-kind="elevator" data-travel="${travel}" data-mark="${mark}" data-served-level-id="${esc(geometry.levelId)}" data-rotation-mdeg="${geometry.envelope.rotationMilliDegrees}">`,
          `<title>${esc(connection.name)} · ${geometry.travelLabel}${connection.accessible ? ' · バリアフリー' : ''} · ${esc(outerSpecification)} · ${esc(constructionSpecification)}</title>`,
          `<polygon data-role="elevator-front-clearance" data-geometry-id="${esc(geometry.lobby.id)}" points="${polygonPoints(geometry.lobby)}" fill="none" stroke="#4d776e" stroke-width="1.2" stroke-dasharray="6 4"/>`,
          `<text x="${sx(geometry.lobby.center.xMm / 1_000)}" y="${sy(geometry.lobby.center.yMm / 1_000) + 4}" text-anchor="middle" font-size="10" fill="#41675f" stroke="none">前面D${planMillimeters(frontClearDepth)}</text>`,
          `<polygon data-role="elevator-shaft-envelope" data-geometry-id="${esc(geometry.envelope.id)}" points="${polygonPoints(geometry.envelope)}" stroke-width="1.8"/>`,
          `<polygon data-role="elevator-car" data-geometry-id="${esc(geometry.car.id)}" points="${polygonPoints(geometry.car)}" fill="#f8fbfa" stroke-width="1.1"/>`,
          `<line data-role="elevator-door-clear-opening" x1="${doorOpeningStart.x}" y1="${doorOpeningStart.y}" x2="${doorOpeningEnd.x}" y2="${doorOpeningEnd.y}" stroke="#fffef9" stroke-width="5"/>`,
          `<path data-role="elevator-door-leaves" d="${geometry.doorLeaves.map((leaf) => { const start = metricToPx(leaf.start); const end = metricToPx(leaf.end); return `M ${start.x} ${start.y} L ${end.x} ${end.y}`; }).join(' ')}" fill="none" stroke-width="1.5"/>`,
          `<text x="${centerX}" y="${centerY + 5}" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#315b53" stroke="none">${mark}</text>`,
          ...annotationMarkup,
          `</g>`,
        );
      } else {
        const px = (millimetres: number) => originX + millimetres / 1_000 * scale;
        const py = (millimetres: number) => originY + millimetres / 1_000 * scale;
        const arrowPoints = geometry.direction.path.map((arrowPoint) => ({ x: px(arrowPoint.xMm), y: py(arrowPoint.yMm) }));
        parts.push(
          `<g data-vertical-connection-id="${esc(connection.id)}" data-vertical-kind="stair" data-travel="${travel}" data-mark="${mark}" data-vertical-design-id="${esc(geometry.designId ?? '')}" data-served-level-id="${esc(geometry.levelId)}" data-segment-id="${esc(geometry.segmentId)}" data-layout="${geometry.flights.length === 1 ? 'straight' : 'u-return'}" data-rotation-mdeg="${geometry.envelope.rotationMilliDegrees}">`,
          `<title>${esc(connection.name)} · ${geometry.travelLabel} · ${esc(outerSpecification)} · ${esc(constructionSpecification)}</title>`,
          `<polygon data-role="stair-envelope" data-geometry-id="${esc(geometry.envelope.id)}" points="${polygonPoints(geometry.envelope)}" fill="#eee7d8" fill-opacity="0.9" stroke="#725b36" stroke-width="1.6"/>`,
          ...(geometry.intermediateLanding ? [`<polygon data-role="stair-intermediate-landing" data-geometry-id="${esc(geometry.intermediateLanding.id)}" data-landing-ids="${esc(geometry.intermediateLandingIds.join(' '))}" points="${polygonPoints(geometry.intermediateLanding)}" fill="#ddd0b7" stroke="#806640" stroke-width="1"/>`] : []),
          ...geometry.flights.flatMap((flight) => {
            const flightPoints = polygonPx(flight.footprint);
            return [
              `<g data-role="stair-flight" data-flight-id="${esc(flight.id)}" data-flight-index="${flight.index}" data-flight-lane="${flight.lane}" data-flight-direction="${flight.direction}" data-tread-count="${flight.treadCount}" data-tread-mm="${flight.treadMm}" data-run-mm="${flight.runMm}">`,
              `<polygon data-geometry-id="${esc(flight.footprint.id)}" points="${flightPoints.map((vertex) => `${vertex.x},${vertex.y}`).join(' ')}" fill="${flight.lane === 0 ? '#f3ead7' : '#eadfc9'}" stroke="#aa9167" stroke-width="0.8"/>`,
              `<line data-role="stair-guard" data-flight-index="${flight.index}" x1="${flightPoints[0].x}" y1="${flightPoints[0].y}" x2="${flightPoints[3].x}" y2="${flightPoints[3].y}" stroke="#806640" stroke-width="1.2"/>`,
              `<line data-role="stair-guard" data-flight-index="${flight.index}" x1="${flightPoints[1].x}" y1="${flightPoints[1].y}" x2="${flightPoints[2].x}" y2="${flightPoints[2].y}" stroke="#806640" stroke-width="1.2"/>`,
              ...flight.treads.map((tread, treadIndex) => `<line data-role="stair-tread" data-flight-index="${flight.index}" data-tread-index="${treadIndex + 1}" data-tread-count="${flight.treadCount}" data-tread-mm="${flight.treadMm}" x1="${px(tread.start.xMm)}" y1="${py(tread.start.yMm)}" x2="${px(tread.end.xMm)}" y2="${py(tread.end.yMm)}" stroke="#92754a" stroke-width="1"/>`),
              `</g>`,
            ];
          }),
          `<polyline data-role="stair-direction-arrow" data-travel="${travel}" data-fold="${geometry.flights.length === 1 ? 'straight' : 'u-return'}" points="${arrowPoints.map((arrowPoint) => `${arrowPoint.x},${arrowPoint.y}`).join(' ')}" fill="none" stroke="#5f4929" stroke-width="2" stroke-linejoin="round"/>`,
          ...geometry.direction.arrowheads.map((head) => `<polygon data-role="stair-direction-arrowhead" data-travel="${head.travel}" points="${head.polygon.map((headPoint) => `${px(headPoint.xMm)},${py(headPoint.yMm)}`).join(' ')}" fill="#5f4929" stroke="none"/>`),
          ...annotationMarkup,
          `</g>`,
        );
      }
    });
    parts.push('</g>');
  }

  if (verticalDiagnostics.length > 0) {
    parts.push('<g id="vertical-connection-diagnostics" data-role="vertical-connection-diagnostics" role="alert">');
    verticalDiagnostics.forEach(({ connection, diagnostic }) => {
      const x = sx(diagnostic.point.xMm / 1_000);
      const y = sy(diagnostic.point.yMm / 1_000);
      const radius = 13;
      parts.push(
        `<g data-role="vertical-circulation-diagnostic" data-diagnostic-id="${esc(diagnostic.id)}" data-vertical-connection-id="${esc(connection.id)}" data-vertical-kind="${connection.kind}" data-issue-codes="${esc(diagnostic.issueCodes.join(' '))}">`,
        `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff4f1" stroke="#b42318" stroke-width="2"/>`,
        `<line x1="${x - radius * 0.58}" y1="${y - radius * 0.58}" x2="${x + radius * 0.58}" y2="${y + radius * 0.58}" stroke="#b42318" stroke-width="2"/>`,
        `<line x1="${x + radius * 0.58}" y1="${y - radius * 0.58}" x2="${x - radius * 0.58}" y2="${y + radius * 0.58}" stroke="#b42318" stroke-width="2"/>`,
        `<text x="${x}" y="${y + radius + 17}" text-anchor="middle" font-size="12" font-weight="bold" fill="#8a1c13">${connection.kind === 'elevator' ? 'EV' : '階段'} 計画無効</text>`,
        `</g>`,
      );
    });
    parts.push('</g>');
  }

  // 建築壁。実厚は淡色ポシェ＋輪郭で示し、ゾーン・什器より支配的にならない線階層にする。
  if (showWalls && walls.length > 0) {
    parts.push('<g id="walls" stroke-linecap="square" stroke-linejoin="miter">');
    const { trims: wallTrims } = resolveWallJoints(walls);
    walls.forEach((wall) => {
      const style = phaseStyle(wall.phase);
      const split = splitWallAtOpenings(wall, openings.filter((opening) => opening.hostWallId === wall.id), { endTrim: wallTrims.get(wall.id) });
      split?.solids.forEach((solid) => {
        const bodyPoints = orientedSegmentRect(solid.centerline.start, solid.centerline.end, Math.max(0.04, wall.thickness))
          .map((point) => `${sx(point.x)},${sy(point.y)}`)
          .join(' ');
        parts.push(
          `<polygon data-wall-id="${esc(wall.id)}" data-wall-segment="${solid.index}" data-phase="${wall.phase}" points="${bodyPoints}" fill="${style.fill}" fill-opacity="0.94" stroke="${style.stroke}" stroke-width="1.65"${style.dash ? ` stroke-dasharray="${style.dash}"` : ''}><title>${esc(wall.name)} · ${style.label} · t=${Math.round(wall.thickness * 1000)}mm</title></polygon>`,
          `<line data-role="wall-centerline" x1="${sx(solid.centerline.start.x)}" y1="${sy(solid.centerline.start.y)}" x2="${sx(solid.centerline.end.x)}" y2="${sy(solid.centerline.end.y)}" stroke="${style.stroke}" stroke-opacity="0.42" stroke-width="0.85"${wall.phase === 'new' ? ' stroke-dasharray="5 4"' : style.dash ? ` stroke-dasharray="${style.dash}"` : ''}/>`,
        );
      });
    });
    parts.push('</g>');
  }

  // 壁は上で実区間へ分割済み。ここでは用途別の建具記号だけを印刷線幅で重ねる。
  if (showOpenings && openingEntries.length > 0) {
    parts.push('<g id="openings" fill="none" stroke="#244a43" stroke-linecap="square" stroke-linejoin="round">');
    openingEntries.forEach(({ opening, geometry, mark, tag, exteriorPlan }) => {
      const { wall, placement, semantics } = geometry;
      const { start, end } = placement;
      const { normal, tangent } = placement.frame;
      const exteriorPrefix = exteriorPlan?.role === 'receiving' ? 'service' : 'storefront';
      const startPx = { x: sx(start.x), y: sy(start.y) };
      const endPx = { x: sx(end.x), y: sy(end.y) };
      const symbolWidth = Math.max(1.8, Math.min(2.8, scale * 0.025));
      parts.push(
        `<g data-opening-id="${esc(opening.id)}" data-opening-kind="${opening.kind}" data-opening-mark="${mark}" data-operation="${semantics.operation}" data-opening-variant="${semantics.variant}" data-handing="${semantics.handing}" data-opens-toward="${semantics.opensToward}" data-leaf-count="${semantics.leafCount}"${exteriorPlan ? ` data-role="derived-${exteriorPrefix}-opening" data-exterior-zone-id="${esc(exteriorPlan.zoneId)}"` : ''}>`,
        `<title>${mark} · ${esc(openingScheduleName(opening, mark))} · ${opening.width.toFixed(2)}m</title>`,
        ...(!exteriorPlan ? [`<line data-role="opening-gap" x1="${startPx.x}" y1="${startPx.y}" x2="${endPx.x}" y2="${endPx.y}" stroke="none"/>`] : []),
        ...geometry.jambCenterlines.map((jamb, index) => `<line data-role="${exteriorPlan ? `${exteriorPrefix}-opening-frame` : 'opening-jamb'}" data-jamb-index="${index}" x1="${sx(jamb.start.x)}" y1="${sy(jamb.start.y)}" x2="${sx(jamb.end.x)}" y2="${sy(jamb.end.y)}" stroke-width="${symbolWidth}"/>`),
      );

      if (semantics.variant === 'window') {
        geometry.glazingLines.forEach((line, index) => {
          parts.push(`<line data-role="window-glazing" data-glazing-index="${index}" x1="${sx(line.start.x)}" y1="${sy(line.start.y)}" x2="${sx(line.end.x)}" y2="${sy(line.end.y)}" stroke="#337d91" stroke-width="${index === 1 ? 1.8 : 1.2}"/>`);
        });
      } else if (semantics.variant === 'passage') {
        const centerX = (startPx.x + endPx.x) / 2;
        const centerY = (startPx.y + endPx.y) / 2;
        const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x) * 180 / Math.PI;
        const midpoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
        const inferredTagSide = tag.side || Math.sign((tag.center.x - midpoint.x) * normal.x + (tag.center.y - midpoint.y) * normal.y) || 1;
        const labelWidthPx = MIN_PRINT_TEXT * 2.8 + 6;
        const labelHeightPx = MIN_PRINT_TEXT * 1.35 + 6;
        const tagRectsPx = openingEntries.map((entry): Rect => ({
          x: sx(entry.tag.rect.x),
          y: sy(entry.tag.rect.y),
          width: entry.tag.rect.width * scale,
          depth: entry.tag.rect.depth * scale,
        }));
        const planCalloutBoundsPx: Rect = {
          x: sx(planCalloutBounds.x),
          y: sy(planCalloutBounds.y),
          width: planCalloutBounds.width * scale,
          depth: planCalloutBounds.depth * scale,
        };
        const localLabelCenters = [-inferredTagSide, inferredTagSide].flatMap((side) => (
          [17, 27, 37, 50, 64].flatMap((normalDistance) => (
            [0, -28, 28, -52, 52, -60, 60, -76, 76, -100, 100].map((tangentShift) => {
              const labelX = centerX + normal.x * normalDistance * side + tangent.x * tangentShift;
              const labelY = centerY + normal.y * normalDistance * side + tangent.y * tangentShift;
              return { x: labelX, y: labelY };
            })
          ))
        ));
        const labelCandidates = [...localLabelCenters, ...perimeterCenters(planCalloutBoundsPx, labelWidthPx, labelHeightPx, 48)]
          .map((center) => {
            const rect = centeredRect(center, labelWidthPx, labelHeightPx);
            const clearance = Math.min(...tagRectsPx.map((tagRect) => rectDistance(rect, tagRect)));
            return {
              labelX: center.x,
              labelY: center.y,
              rect,
              clearance,
              score: Math.hypot(center.x - centerX, center.y - centerY),
            };
          })
          .filter((candidate) => rectInsideRect(candidate.rect, planCalloutBoundsPx));
        const labelPlacement = labelCandidates
          .filter((candidate) => candidate.clearance >= 8 - 1e-6)
          .sort((first, second) => first.score - second.score)[0]
          ?? labelCandidates.sort((first, second) => second.clearance - first.clearance)[0];
        passageLabelRects.push({
          x: (labelPlacement.rect.x - originX) / scale,
          y: (labelPlacement.rect.y - originY) / scale,
          width: labelPlacement.rect.width / scale,
          depth: labelPlacement.rect.depth / scale,
        });
        parts.push(
          `<text data-role="passage-label" data-passage-tag="${mark}" data-collision-tags="${tagRectsPx.length}" data-tag-clearance="${labelPlacement.clearance.toFixed(2)}" data-label-x="${labelPlacement.rect.x.toFixed(2)}" data-label-y="${labelPlacement.rect.y.toFixed(2)}" data-label-width="${labelPlacement.rect.width.toFixed(2)}" data-label-height="${labelPlacement.rect.depth.toFixed(2)}" x="${labelPlacement.labelX}" y="${labelPlacement.labelY}" text-anchor="middle" dominant-baseline="central" transform="rotate(${angle} ${labelPlacement.labelX} ${labelPlacement.labelY})" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#315b53" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">OPEN</text>`,
        );
      } else if (semantics.variant === 'sliding') {
        geometry.slidingTracks.forEach((track, index) => {
          parts.push(`<line data-role="${exteriorPlan ? `${exteriorPrefix}-sliding-track` : 'sliding-track'}" data-track-index="${index}" x1="${sx(track.start.x)}" y1="${sy(track.start.y)}" x2="${sx(track.end.x)}" y2="${sy(track.end.y)}" stroke-width="${Math.max(1.1, symbolWidth * 0.62)}" stroke-opacity="0.62"/>`);
        });
        geometry.slidingPanels.forEach((panel, index) => {
          const points = panel.outline.map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
          parts.push(`<polygon data-role="${exteriorPlan ? `${exteriorPrefix}-sliding-panel` : 'sliding-panel'}" data-panel-index="${index}" points="${points}" fill="${exteriorPlan ? '#d9eeeb' : '#fcfbf7'}" stroke="#244a43" stroke-width="${symbolWidth}"/>`);
        });
        geometry.slidingMotionArrows.forEach((arrow, index) => {
          parts.push(`<line data-role="${exteriorPlan ? `${exteriorPrefix}-sliding-motion` : 'sliding-motion'}" data-motion-index="${index}" x1="${sx(arrow.start.x)}" y1="${sy(arrow.start.y)}" x2="${sx(arrow.end.x)}" y2="${sy(arrow.end.y)}" stroke-width="${Math.max(1.1, symbolWidth * 0.64)}"/>`);
        });
      } else if (semantics.variant === 'single' || semantics.variant === 'double') {
        geometry.leafBodies.forEach((leaf, index) => {
          const points = leaf.outline.map((point) => `${sx(point.x)},${sy(point.y)}`).join(' ');
          parts.push(`<polygon data-role="door-leaf" data-leaf-index="${index}" points="${points}" fill="#fcfbf7" stroke="#244a43" stroke-width="${symbolWidth}"/>`);
        });
        geometry.swingArcs.forEach((arc, index) => {
          const sweep = arc.sweepRadians > 0 ? 1 : 0;
          const radiusPx = arc.radiusM * scale;
          parts.push(
            `<path data-role="door-swing" data-swing-index="${index}" data-sweep-radians="${arc.sweepRadians.toFixed(6)}" d="M ${sx(arc.start.x)} ${sy(arc.start.y)} A ${radiusPx} ${radiusPx} 0 0 ${sweep} ${sx(arc.end.x)} ${sy(arc.end.y)}" stroke-width="${Math.max(1.4, symbolWidth * 0.78)}"/>`,
            `<circle data-role="door-hinge" data-hinge-index="${index}" cx="${sx(arc.center.x)}" cy="${sy(arc.center.y)}" r="2.2" fill="#244a43" stroke="none"/>`,
          );
        });
      }
      parts.push('</g>');
    });
    parts.push('</g>');
  }

  // 外周区画。storefrontがある場合は全面polygonで開口を再閉鎖せず、実solid区間だけを描く。
  if (footprintResolution.ok && exteriorOpeningPlans.length > 0) {
    parts.push('<g data-role="storefront-shell-outline" fill="none" stroke="#2d3936" stroke-width="3">');
    exteriorShellSegments.forEach((segment, index) => {
      parts.push(`<line data-role="${segment.role}" data-shell-segment-index="${index}" data-boundary-edge-id="${esc(segment.boundaryEdgeId)}" data-footprint-set-id="${esc(segment.footprintSetId)}" data-footprint-region-id="${esc(segment.regionId)}" data-footprint-ring-id="${esc(segment.ringId)}" data-footprint-ring-role="${segment.ringRole}" data-footprint-ring-edge-index="${segment.ringEdgeIndex}" x1="${sx(segment.start.x)}" y1="${sy(segment.start.y)}" x2="${sx(segment.end.x)}" y2="${sy(segment.end.y)}"/>`);
    });
    exteriorOpeningPlans.forEach((plan) => parts.push(
      `<line data-role="${plan.role === 'entrance' ? 'storefront-opening-gap' : 'service-opening-gap'}" data-exterior-opening-mark="${plan.mark}" data-exterior-zone-id="${esc(plan.zoneId)}"${plan.gap.boundaryEdgeId ? ` data-boundary-edge-id="${esc(plan.gap.boundaryEdgeId)}"` : ''}${plan.gap.ringId ? ` data-footprint-ring-id="${esc(plan.gap.ringId)}"` : ''}${plan.gap.ringRole ? ` data-footprint-ring-role="${plan.gap.ringRole}"` : ''} x1="${sx(plan.gap.start.x)}" y1="${sy(plan.gap.start.y)}" x2="${sx(plan.gap.end.x)}" y2="${sy(plan.gap.end.y)}" stroke="none"/>`,
    ));
    parts.push('</g>');
  } else if (footprintResolution.ok) {
    parts.push(`<path data-role="footprint-shell-outline" d="${shellPath}" fill="none" fill-rule="evenodd" stroke="#2d3936" stroke-width="3" stroke-linejoin="round"/>`);
  }

  const renderedCanopyBounds: Rect[] = [];
  const exteriorRailLabelBlockers: Rect[] = [];
  if (showAnnotations && facadePlan) {
    const elevation = facadePlan.primaryFacadeElevation;
    const edge = facadePlan.primaryFacadeEdge;
    const edgeLength = Math.max(0.001, edge.length);
    const tangent = { x: (edge.end.x - edge.start.x) / edgeLength, y: (edge.end.y - edge.start.y) / edgeLength };
    const pointAt = (station: number) => ({ x: edge.start.x + tangent.x * station, y: edge.start.y + tangent.y * station });
    const awningProjection = primaryFacadeCanopyProjection;
    const signage = elevation.signBand.enabled ? elevation.signBand.signage : null;
    const renderedSignText = signage?.text.trim() || '';
    const materialSchedule = renderedSignText
      ? `MATERIAL ${facadePlan.materials.preset} · GLASS ${facadePlan.materials.glassType} · SIGN ${renderedSignText} · ${facadePlan.settings.signIllumination} · H${signage!.requestedLetterHeightMm}mm`
      : `MATERIAL ${facadePlan.materials.preset} · GLASS ${facadePlan.materials.glassType} · SIGN NONE`;
    const courtyardElevationCount = facadePlan.facadeElevations.filter((item) => item.ringRole === 'courtyard').length;
    parts.push(`<g id="facade-design-plan" data-role="facade-design-plan" data-facade-design-id="${esc(facadePlan.id)}" data-facade-revision="${esc(facadePlan.revisionKey)}" data-facade-assembly-id="${esc(facadeAssembly?.id ?? '')}" data-facade-storey-role="${facadePlan.storeyRole}" data-facade-canopy-count="${facadeCanopyTops.length}" data-facade-edge-id="${esc(edge.id)}" data-facade-footprint-set-id="${esc(edge.footprintSetId)}" data-facade-boundary-count="${facadePlan.facadeElevations.length}" data-facade-courtyard-boundary-count="${courtyardElevationCount}" data-facade-material-preset="${esc(facadePlan.materials.preset)}" data-facade-glass-type="${esc(facadePlan.materials.glassType)}" data-facade-material-schedule-id="${esc(facadePlan.materials.id)}" data-facade-material-profile-ids="${esc(facadePlan.materials.profileIds.join(','))}" data-facade-sign-enabled="${renderedSignText ? 'true' : 'false'}" data-facade-sign-text="${esc(renderedSignText)}" data-facade-sign-illumination="${esc(facadePlan.settings.signIllumination)}" data-facade-sign-overflow="${signage?.overflowWarning ? 'true' : 'false'}" fill="none" stroke-linejoin="round">`);
    parts.push(`<metadata data-role="facade-material-signage-schedule">${esc(materialSchedule)}</metadata>`);
    facadePlan.facadeElevations.forEach((boundaryElevation) => {
      const boundaryEdge = facadePlan.edges.find((candidate) => candidate.id === boundaryElevation.edgeId);
      if (!boundaryEdge) return;
      parts.push(`<line data-role="facade-envelope-edge" data-facade-elevation-id="${esc(boundaryElevation.id)}" data-facade-edge-id="${esc(boundaryEdge.id)}" data-footprint-region-id="${esc(boundaryEdge.regionId)}" data-footprint-ring-id="${esc(boundaryEdge.ringId)}" data-footprint-ring-role="${esc(boundaryEdge.ringRole)}" x1="${sx(boundaryEdge.start.x)}" y1="${sy(boundaryEdge.start.y)}" x2="${sx(boundaryEdge.end.x)}" y2="${sy(boundaryEdge.end.y)}" stroke="${safeColor(facadePlan.settings.frameColor)}" stroke-width="1.15"${boundaryEdge.ringRole === 'courtyard' ? ' stroke-dasharray="3 2"' : ''}/>`);
    });
    facadeCanopyTops.forEach((canopy) => {
      const canopyElevation = facadePlan.facadeElevations.find((candidate) => candidate.id === canopy.elevationId);
      const canopyEdge = canopyElevation
        ? facadePlan.edges.find((candidate) => candidate.id === canopyElevation.edgeId)
        : undefined;
      if (!canopyEdge) return;
      const canopyEdgeLength = Math.max(0.001, canopyEdge.length);
      const canopyTangent = {
        x: (canopyEdge.end.x - canopyEdge.start.x) / canopyEdgeLength,
        y: (canopyEdge.end.y - canopyEdge.start.y) / canopyEdgeLength,
      };
      const canopyPointAt = (station: number) => ({
        x: canopyEdge.start.x + canopyTangent.x * station,
        y: canopyEdge.start.y + canopyTangent.y * station,
      });
      const start = canopyPointAt(canopy.rect.xMm / 1_000);
      const end = canopyPointAt((canopy.rect.xMm + canopy.rect.widthMm) / 1_000);
      const canopyProjection = (canopy.projectionMm ?? 0) / 1_000;
      const outlinePoints = [
        start,
        end,
        { x: end.x + canopyEdge.outwardNormal.x * canopyProjection, y: end.y + canopyEdge.outwardNormal.y * canopyProjection },
        { x: start.x + canopyEdge.outwardNormal.x * canopyProjection, y: start.y + canopyEdge.outwardNormal.y * canopyProjection },
      ].map((point) => ({ x: sx(point.x), y: sy(point.y) }));
      renderedCanopyBounds.push(polygonBounds(outlinePoints));
      const outline = outlinePoints.map(point => `${point.x},${point.y}`).join(' ');
      parts.push(`<polygon data-role="${canopy.sourceOpeningId ? 'facade-entrance-canopy-footprint' : 'facade-awning-footprint'}" data-facade-canopy-kind="${canopy.sourceOpeningId ? 'entrance' : 'awning'}" data-facade-element-id="${esc(canopy.id)}" data-facade-elevation-id="${esc(canopy.elevationId)}"${canopy.sourceOpeningId ? ` data-source-opening-id="${esc(canopy.sourceOpeningId)}"` : ''} data-projection-mm="${canopy.projectionMm}" points="${outline}" fill="${safeColor(facadePlan.settings.accentColor)}" fill-opacity="0.15" stroke="${safeColor(facadePlan.settings.accentColor)}" stroke-width="1.4" stroke-dasharray="6 4"/>`);
    });
    parts.push(`<line data-role="facade-primary-edge" x1="${sx(edge.start.x)}" y1="${sy(edge.start.y)}" x2="${sx(edge.end.x)}" y2="${sy(edge.end.y)}" stroke="${safeColor(facadePlan.settings.accentColor)}" stroke-width="4"/>`);
    elevation.bays.slice(1).forEach((bay) => {
      const point = pointAt(bay.startStation);
      // Bottom-facade bay axes stop before the overall dimension rail.  Letting
      // them follow a deep canopy made the axes indistinguishable from dimension
      // extension lines and allowed them to cross the dimension value.
      const outside = facadeUsesBottomRail
        ? Math.min(
            Math.max(0.24, awningProjection),
            Math.max(0.08, (OVERALL_DIMENSION_LINE_OFFSET_PX - 8) / scale),
          )
        : Math.max(0.24, awningProjection);
      parts.push(`<line data-role="facade-bay-axis" data-facade-bay-id="${esc(bay.id)}" x1="${sx(point.x - edge.outwardNormal.x * 0.12)}" y1="${sy(point.y - edge.outwardNormal.y * 0.12)}" x2="${sx(point.x + edge.outwardNormal.x * outside)}" y2="${sy(point.y + edge.outwardNormal.y * outside)}" stroke="#6e5940" stroke-width="1.1"${facadeUsesBottomRail && rectangularOverall ? ' stroke-dasharray="2 2"' : ''}/>`);
    });
    const labelPoint = pointAt(edge.length / 2);
    const labelPointPx = { x: sx(labelPoint.x), y: sy(labelPoint.y) };
    const baseLabelOffsetPx = awningProjection * scale + FACADE_CANOPY_LABEL_CLEARANCE_PX;
    const minimumDimensionClearOffsetPx = edge.outwardNormal.y > 0.5
      ? Math.max(0, (
          footprintBounds.y * scale + originY
          + footprintBounds.depth * scale
          + OVERALL_DIMENSION_TEXT_OFFSET_PX
          + EXTERIOR_ANNOTATION_ROW_GAP_PX
          - labelPointPx.y
        ) / edge.outwardNormal.y)
      : edge.outwardNormal.x < -0.5
        ? Math.max(0, (
            labelPointPx.x
            - (sx(footprintBounds.x) - 44 - EXTERIOR_ANNOTATION_ROW_GAP_PX)
          ) / -edge.outwardNormal.x)
        : 0;
    const labelOffsetPx = facadeUsesBottomRail
      ? bottomFacadeLabelOffsetPx
      : Math.max(baseLabelOffsetPx, minimumDimensionClearOffsetPx);
    const scheduleOffsetPx = labelOffsetPx + EXTERIOR_ANNOTATION_ROW_GAP_PX;
    const labelScreen = {
      x: labelPointPx.x + edge.outwardNormal.x * labelOffsetPx,
      y: labelPointPx.y + edge.outwardNormal.y * labelOffsetPx,
    };
    const scheduleScreen = {
      x: labelPointPx.x + edge.outwardNormal.x * scheduleOffsetPx,
      y: labelPointPx.y + edge.outwardNormal.y * scheduleOffsetPx,
    };
    let facadeTextAngle = Math.atan2(edge.end.y - edge.start.y, edge.end.x - edge.start.x) * 180 / Math.PI;
    if (facadeTextAngle > 90) facadeTextAngle -= 180;
    if (facadeTextAngle < -90) facadeTextAngle += 180;
    const labelRotation = Math.abs(facadeTextAngle) > 0.1
      ? ` transform="rotate(${facadeTextAngle.toFixed(3)} ${labelScreen.x} ${labelScreen.y})"`
      : '';
    const scheduleRotation = Math.abs(facadeTextAngle) > 0.1
      ? ` transform="rotate(${facadeTextAngle.toFixed(3)} ${scheduleScreen.x} ${scheduleScreen.y})"`
      : '';
    const facadeRail = facadeUsesBottomRail ? 'bottom-exterior' : 'edge-exterior';
    // Printed row footprints are consulted only after the original complete
    // label/leader layout has been frozen. Never add them to global blockers.
    if (facadeUsesBottomRail) {
      const reservePrintedRow = (text: string, baseline: Point, fontSize: number, angle = 0) => {
        // Conservative glyph width + outline/white-space margin. The vertical
        // baseline allowance encloses ascenders and descenders of the printed row.
        const halfWidth = (estimateScheduleTextWidth(text, fontSize) + 4) / 2;
        const radians = angle * Math.PI / 180;
        const corners = [
          { x: -halfWidth, y: -fontSize - 2 }, { x: halfWidth, y: -fontSize - 2 },
          { x: halfWidth, y: fontSize / 2 + 2 }, { x: -halfWidth, y: fontSize / 2 + 2 },
        ].map(({x,y})=>({
          x: (baseline.x + x * Math.cos(radians) - y * Math.sin(radians) - originX) / scale,
          y: (baseline.y + x * Math.sin(radians) + y * Math.cos(radians) - originY) / scale,
        }));
        exteriorRailLabelBlockers.push(polygonBounds(corners));
      };
      reservePrintedRow(`FACADE ${elevation.bays.length} BAY · GL ${Math.round(elevation.glazing.targetGlazingRatio * 100)}% · ${Math.round(elevation.width * 1_000)}mm`, labelScreen, MIN_PRINT_TEXT, facadeTextAngle);
      reservePrintedRow(materialSchedule, scheduleScreen, MIN_PRINT_TEXT, facadeTextAngle);
      reservePrintedRow('▼ 道路・入口側', {
        x: sx(footprintBounds.x + footprintBounds.width / 2),
        y: sy(footprintBounds.y + footprintBounds.depth) + streetLabelOffsetPx,
      }, 14);
    }

    parts.push(`<text data-role="facade-design-label" data-annotation-rail="${facadeRail}" data-annotation-outward-offset-px="${labelOffsetPx.toFixed(2)}" x="${labelScreen.x}" y="${labelScreen.y}"${labelRotation} text-anchor="middle" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#5b452d" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">FACADE ${elevation.bays.length} BAY · GL ${Math.round(elevation.glazing.targetGlazingRatio * 100)}% · ${Math.round(elevation.width * 1_000)}mm</text>`);
    parts.push(`<text data-role="facade-material-signage-schedule" data-annotation-rail="${facadeRail}" data-annotation-outward-offset-px="${scheduleOffsetPx.toFixed(2)}" x="${scheduleScreen.x}" y="${scheduleScreen.y}"${scheduleRotation} text-anchor="middle" font-size="${MIN_PRINT_TEXT}" fill="#5b452d" stroke="#fffef9" stroke-width="3" paint-order="stroke fill">${esc(materialSchedule)}</text>`);
    parts.push('</g>');
  }

  const ceilingAnnotations = showCeilings && showAnnotations
    ? ceilings.flatMap((ceiling, index) => {
        const bounds = polygonBounds(ceilingPolygon(ceiling));
        const mark = `C${String(index + 1).padStart(2, '0')}`;
        const level = `FL${ceiling.elevation >= 0 ? '+' : ''}${ceiling.elevation.toFixed(2)}m`;
        const fullLabel = `${mark} 天井 ${ceiling.name} · ${level}`;
        const availableWidthPx = bounds.width * scale - 14;
        const requiredWidth = (text: string) => estimateScheduleTextWidth(text, MIN_PRINT_TEXT) + 18;
        const widthPx = Math.min(availableWidthPx, Math.max(156, fullLabel.length * MIN_PRINT_TEXT * 0.58 + 18, requiredWidth(fullLabel)));
        const heightPx = 30;
        if (widthPx < 110 || bounds.depth * scale < heightPx + 10) return [];
        // Never render ink outside the collision/knockout rectangle. The
        // numbered ceiling schedule retains the name, FL and thickness; a
        // constrained plan callout keeps the same mark and FL when possible.
        const compactLabel = `${mark} 天井 · ${level}`;
        const fitsFull = requiredWidth(fullLabel) <= widthPx;
        const fitsCompact = requiredWidth(compactLabel) <= widthPx;
        const label = fitsFull ? fullLabel : fitsCompact ? compactLabel : mark;
        const labelMode = fitsFull ? 'full' : fitsCompact ? 'reference-level' : 'reference-mark';
        const width = widthPx / scale;
        const depth = heightPx / scale;
        const x = Math.min(bounds.x + bounds.width - width - 0.12, bounds.x + 0.12);
        const y = bounds.y + 0.14;
        return [{ ceiling, label, fullLabel, labelMode, rect: { x, y, width, depth } }];
      })
    : [];

  // ゾーン注記は什器より後段に描き、什器・障害物との衝突が最小の位置へ退避する。
  const openingBlockers = showOpenings
    ? planOpenings.map((opening) => openingAnnotationBounds(opening, draftingWalls)).filter((bounds): bounds is Rect => bounds !== null)
    : [];
  const labelBlockers = [
    ...(showFixtures ? fixtures.map(fixtureBounds) : []),
    ...(showObstacles ? obstacles.map(({ x, y, width, depth: obstacleDepth }) => ({ x, y, width, depth: obstacleDepth })) : []),
    ...(showWalls ? walls.map((wall) => polygonBounds(orientedSegmentRect(wall.start, wall.end, Math.max(0.04, wall.thickness)))) : []),
    ...openingBlockers,
    ...verticalConnectionBlockers,
    ...accessibilityClearanceBlockers,
    ...setbackAnnotationBlockers,
    ...voidLayouts.map((layout) => layout.bounds),
    ...planDimensionBlockers,
    ...(showOpenings && showAnnotations ? openingEntries.map((entry) => entry.tag.rect) : []),
    ...(showOpenings && showAnnotations ? passageLabelRects : []),
    ...ceilingAnnotations.map((annotation) => ({
      x: annotation.rect.x - 0.16,
      y: annotation.rect.y - 0.16,
      width: annotation.rect.width + 0.32,
      depth: annotation.rect.depth + 0.32,
    })),
  ];
  const placedLabelRects: Rect[] = [];
  const zoneLabelLayouts: Array<{
    zone: Zone;
    index: number;
    bounds: Rect;
    fontSize: number;
    subFontSize: number;
    sublabel: string;
    showSublabel: boolean;
    referenceLabel: string;
    placement: ZoneLabelPlacement;
  }> = [];
  if (showSpaces && showAnnotations) zones.forEach((zone, index) => {
    const widthPx = zone.width * scale;
    const depthPx = zone.depth * scale;
    if (widthPx < 58 || depthPx < 38) return;
    const fontSize = Math.min(20, Math.max(MIN_PRINT_TEXT, Math.min(widthPx, depthPx) * 0.15));
    const subFontSize = Math.max(MIN_PRINT_TEXT, fontSize * 0.78);
    const sublabel = `${formatArea(zoneArea(zone))} / ${formatZoneDimensions(zone.width,zone.depth)}`;
    const bounds = polygonBounds(zonePolygon(zone));
    const touchesOpening = openingBlockers.some((opening) => !(
      opening.x + opening.width <= bounds.x
      || opening.x >= bounds.x + bounds.width
      || opening.y + opening.depth <= bounds.y
      || opening.y >= bounds.y + bounds.depth
    ));
    const showSublabel = depthPx >= 54 && !touchesOpening;
    const labelText = `${index + 1}. ${zone.name}`;
    // The Latin-width heuristic clipped wide Japanese glyphs outside the
    // knockout, bypassing the collision policy. Never shrink the older card:
    // give full-width text and its outline a conservative local allocation.
    const labelTextWidth = Math.max(labelText.length * fontSize * 0.64,
      estimateScheduleTextWidth(labelText, fontSize),
      showSublabel ? Math.max(sublabel.length * subFontSize * 0.52, estimateScheduleTextWidth(sublabel, subFontSize)) : 0);
    const labelWidthPx = labelTextWidth + 18;
    const labelHeightPx = showSublabel ? fontSize + subFontSize + 18 : fontSize * 1.4 + 8;
    const referenceLabel = `${index + 1}. ${zone.name || zoneKindLabel(zone.kind)}`;
    const referenceWidthPx = Math.max(44, referenceLabel.length * MIN_PRINT_TEXT * 0.6 + 18,
      estimateScheduleTextWidth(referenceLabel, MIN_PRINT_TEXT) + 18);
    const referenceHeightPx = 30;
    const placement = placeZoneLabel(
      zone,
      [...labelBlockers, ...placedLabelRects],
      labelWidthPx / scale,
      labelHeightPx / scale,
      planCalloutBounds,
      referenceWidthPx / scale,
      referenceHeightPx / scale,
      8 / scale,
    );
    placedLabelRects.push(placement.rect);
    zoneLabelLayouts.push({
      zone,
      index,
      bounds,
      fontSize,
      subFontSize,
      sublabel,
      showSublabel,
      referenceLabel,
      placement,
    });
  });

  // All opaque annotations must be known before a leader is routed. This
  // prevents a later-drawn opening tag or zone card from erasing the route.
  const opaqueBaseCallouts: Rect[] = [
    ...(showOpenings && showAnnotations ? openingEntries.map((entry) => entry.tag.rect) : []),
    ...passageLabelRects,
    ...ceilingAnnotations.map((annotation) => annotation.rect),
  ];
  const leaderGeometryBlockers: Rect[] = [
    ...(showFixtures ? fixtures.map(fixtureBounds) : []),
    ...(showObstacles ? obstacles.map(({ x, y, width, depth: obstacleDepth }) => ({ x, y, width, depth: obstacleDepth })) : []),
    ...(showWalls ? walls.map((wall) => polygonBounds(orientedSegmentRect(wall.start, wall.end, Math.max(0.04, wall.thickness)))) : []),
    ...openingBlockers,
    ...verticalConnectionBlockers,
    ...accessibilityClearanceBlockers,
    ...setbackAnnotationBlockers,
    ...voidLayouts.map((layout) => layout.bounds),
    ...planDimensionBlockers,
  ];
  type ZoneLayout = (typeof zoneLabelLayouts)[number];
  const chooseZoneLeader = (layout: ZoneLayout, additionalBlockers: Rect[] = [], strictAnchor=false) => {
    const { zone, bounds, placement } = layout;
    if (placement.mode === 'internal') return null;
      const leaderBlockers = [
        ...opaqueBaseCallouts,
        ...zoneLabelLayouts.filter((candidate) => candidate !== layout).map((candidate) => candidate.placement.rect),
        ...leaderGeometryBlockers,
        ...additionalBlockers,
      ];
      const anchorProbeSize = Math.max(0.02, Math.min(8 / scale, bounds.width * 0.18, bounds.depth * 0.18));
      const anchorCandidates = placement.mode === 'reference'
        ? [
            placement.anchor,
            ...findVisibleZoneAnchors(
              zone,
              leaderBlockers.map((blocker) => expandRect(blocker, 2 / scale)),
              anchorProbeSize,
            ),
          ].filter((anchor, anchorIndex, anchors) => anchors.findIndex((candidate) => (
            Math.hypot(candidate.x - anchor.x, candidate.y - anchor.y) < 1e-6
          )) === anchorIndex).slice(0, 16)
        : (() => {
            const inset = Math.max(0.07, anchorProbeSize / 2 + 0.01);
            const safeAnchor = {
              x: Math.min(bounds.x + bounds.width - inset, Math.max(bounds.x + inset, placement.anchor.x)),
              y: Math.min(bounds.y + bounds.depth - inset, Math.max(bounds.y + inset, placement.anchor.y)),
            };
            return pointInPolygon(safeAnchor, zonePolygon(zone))
              ? [safeAnchor]
              : findVisibleZoneAnchors(zone, leaderBlockers, anchorProbeSize).slice(0, 16);
          })();
      const labelRadius = placement.mode === 'reference'
        ? placement.rect.depth / 2
        : Math.min(5 / scale, placement.rect.width / 2, placement.rect.depth / 2);
      const preferredAnchor = findZoneLabelCenter(zone, [], anchorProbeSize, anchorProbeSize);
      const routeChoices = anchorCandidates.filter(anchor=>!strictAnchor||rectInsidePolygon(centeredRect(anchor,6/scale,6/scale),zonePolygon(zone),.002)).map((leaderAnchor) => {
        const labelEdge = placement.mode === 'reference'
          ? closestPointOnRoundedRect(leaderAnchor, placement.rect, labelRadius)
          : {
              x: Math.min(placement.rect.x + placement.rect.width, Math.max(placement.rect.x, leaderAnchor.x)),
              y: Math.min(placement.rect.y + placement.rect.depth, Math.max(placement.rect.y, leaderAnchor.y)),
            };
        // 8pxは6px knockoutの両側に印刷上の白地を残し、標準尺度でも隣接札と接しない。
        const leaderRoute = routeLeader(leaderAnchor, labelEdge, leaderBlockers, planCalloutBounds, 8 / scale);
        const routeLength = leaderRouteLength(leaderRoute.points);
        const routeClearance = leaderRouteClearance(leaderRoute.points, leaderBlockers);
        const bends = Math.max(0, leaderRoute.points.length - 2);
        const score = routeLength
          + bends * (12 / scale)
          + Math.hypot(leaderAnchor.x - preferredAnchor.x, leaderAnchor.y - preferredAnchor.y) * 0.08
          - Math.min(routeClearance, 14 / scale) * 0.1;
        return { leaderAnchor, labelEdge, leaderRoute, routeLength, routeClearance, bends, score };
      });
      const routeChoice = (routeChoices.some((candidate) => candidate.leaderRoute.clear)
        ? routeChoices.filter((candidate) => candidate.leaderRoute.clear)
        : routeChoices).sort((first, second) => first.score - second.score)[0];
      return routeChoice?{ ...routeChoice, labelRadius }:null;
  };
  // Freeze the original leader points AND scores before any targeted repair.
  // A repaired chip cannot invalidate or reroute a previously valid chip.
  const frozenZoneRoutes = new Map(zoneLabelLayouts.map(layout => [layout, chooseZoneLeader(layout)]));
  const railRepair = new Map<ZoneLayout, 'relocated'|'unresolved'>();
  const sweptLeader = (points: Point[], pixels: number): Rect[] => points.slice(1).map((point,index) => {
    const start=points[index]!,pad=pixels/scale;
    // Conservative AABB per segment includes the complete knockout stroke and
    // endpoint dot. A diagonal may reject a possible repair; never admit one
    // that crosses a frozen leader.
    return { x:Math.min(start.x,point.x)-pad, y:Math.min(start.y,point.y)-pad,
      width:Math.abs(start.x-point.x)+pad*2, depth:Math.abs(start.y-point.y)+pad*2 };
  });
  const otherOpeningLeaderRects = showOpenings && showAnnotations ? openingEntries.flatMap(({tag,leaderAnchor})=>{
    if(tag.mode!=='reference' && Math.abs(tag.shift)<=.001)return [];
    return sweptLeader([leaderAnchor,{x:Math.min(tag.rect.x+tag.rect.width,Math.max(tag.rect.x,leaderAnchor.x)),y:Math.min(tag.rect.y+tag.rect.depth,Math.max(tag.rect.y,leaderAnchor.y))}],4);
  }) : [];
  // Positive overlap is evaluated against the printed-row footprint, not a
  // general proximity/gutter warning. Keep unchanged even crowded placements
  // outside the scope of this one bottom rail.
  if(exteriorRailLabelBlockers.length) for(const layout of zoneLabelLayouts){
    const original=layout.placement;
    if(!exteriorRailLabelBlockers.some(row=>rectOverlapArea(original.rect,row)>1e-9))continue;
    railRepair.set(layout,'unresolved');
    if(original.mode==='internal')continue; // never alter the label semantic.
    const otherLabels=zoneLabelLayouts.filter(other=>other!==layout).map(other=>other.placement.rect);
    const otherLeaders=zoneLabelLayouts.filter(other=>other!==layout).flatMap(other=>{
      const route=frozenZoneRoutes.get(other);
      return route?sweptLeader(route.leaderRoute.points,4):[];
    });
    const railAndFrozen=[...exteriorRailLabelBlockers,...otherLeaders,...otherOpeningLeaderRects];
    const obstacles=[...labelBlockers,...otherLabels,...railAndFrozen];
    const originalAnchor=original.anchor;
    const {bounds}=layout;
    const center={x:bounds.x+bounds.width/2,y:bounds.y+bounds.depth/2};
    // Same chip dimensions, same label content/mode; bounded 180px search
    // around the zone. Never use the legacy forced perimeter fallback.
    const radius=Math.min(6,180/scale),step=Math.max(.10,8/scale);
    const steps=Math.ceil(radius/step);
    const candidates: Point[]=[];
    for(let y=-steps;y<=steps;y++)for(let x=-steps;x<=steps;x++){
      if(Math.hypot(x*step,y*step)>radius)continue;
      candidates.push({x:center.x+x*step,y:center.y+y*step});
    }
    const clearCandidates=candidates.map(center=>({center,rect:centeredRect(center,original.rect.width,original.rect.depth)}))
      .filter(candidate=>rectInsideRect(candidate.rect,planCalloutBounds))
      .filter(candidate=>obstacles.every(blocker=>rectOverlapArea(expandRect(candidate.rect,2/scale),blocker)<1e-9))
      .sort((a,b)=>Math.hypot(a.center.x-center.x,a.center.y-center.y)-Math.hypot(b.center.x-center.x,b.center.y-center.y));
    // Nearest-only search wastes slots below a solid exterior rail. Sample
    // the best local candidates in each angular sector, still bounded at 60.
    const bySector=Array.from({length:8},(_,sector)=>clearCandidates.filter(c=>{
      const angle=Math.atan2(c.center.y-center.y,c.center.x-center.x)+Math.PI;
      return Math.min(7,Math.floor(angle/(Math.PI/4)))===sector;
    }).slice(0,6));
    const routeCandidates=[...new Set([...clearCandidates.slice(0,12),...bySector.flat()])];
    // A reference/callout leader must really connect a visible anchor inside
    // its zone. Keep all other original leader routes completely immutable.
    let best:{placement:ZoneLabelPlacement,route:NonNullable<ReturnType<typeof chooseZoneLeader>>,score:number}|null=null;
    for(const candidate of routeCandidates){
      const anchor={x:Math.min(bounds.x+bounds.width,Math.max(bounds.x,candidate.center.x)),y:Math.min(bounds.y+bounds.depth,Math.max(bounds.y,candidate.center.y))};
      const placement:ZoneLabelPlacement={...candidate,mode:original.mode,anchor:pointInPolygon(anchor,zonePolygon(layout.zone))?anchor:originalAnchor};
      const trial={...layout,placement};
      // chooseZoneLeader's other-label filtering depends on layout identity;
      // substitute only this slot while evaluating, then immediately restore.
      const slot=zoneLabelLayouts.indexOf(layout);
      let route:ReturnType<typeof chooseZoneLeader>;
      zoneLabelLayouts[slot]=trial;
      try{route=chooseZoneLeader(trial,railAndFrozen,true);}finally{zoneLabelLayouts[slot]=layout;}
      if(!route||!route.leaderRoute.clear||route.routeClearance+1e-9<8/scale)continue;
      if(!rectInsidePolygon(centeredRect(route.leaderAnchor,6/scale,6/scale),zonePolygon(layout.zone),.002))continue;
      if(route.leaderRoute.points.some(point=>!pointInsideRect(point,planCalloutBounds)))continue;
      const score=route.score+Math.hypot(candidate.center.x-center.x,candidate.center.y-center.y)*.05;
      if(!best||score<best.score)best={placement,route,score};
    }
    if(best){layout.placement=best.placement;frozenZoneRoutes.set(layout,best.route);railRepair.set(layout,'relocated');}
    // No valid candidate: retain exact original chip and path. No silent
    // label omission, and no illegal fallback on a populated corner.
  }
  let rightmostZoneLeaderPx = -Infinity;
  zoneLabelLayouts.forEach((layout) => {
    const {
      zone,
      index,
      fontSize,
      subFontSize,
      sublabel,
      showSublabel,
      referenceLabel,
      placement,
    } = layout;
    const cx = sx(placement.center.x);
    const cy = sy(placement.center.y);
    const renderedLabelWidthPx = placement.rect.width * scale;
    const renderedLabelHeightPx = placement.rect.depth * scale;
    const rectX = sx(placement.rect.x);
    const rectY = sy(placement.rect.y);
    if (placement.mode !== 'internal') {
      const routeChoice=frozenZoneRoutes.get(layout)!;
      const {labelRadius}=routeChoice;
      const { leaderAnchor, labelEdge, leaderRoute, routeLength, routeClearance, bends } = routeChoice;
      rightmostZoneLeaderPx = Math.max(rightmostZoneLeaderPx,...leaderRoute.points.map(point=>sx(point.x)));
      const anchorX = sx(leaderAnchor.x);
      const anchorY = sy(leaderAnchor.y);
      const leaderPath = leaderRoute.points.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'} ${sx(point.x)} ${sy(point.y)}`).join(' ');
      parts.push(
        `<path data-role="zone-leader-knockout" d="${leaderPath}" fill="none" stroke="#fffef9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path data-role="zone-leader" data-zone-leader="${index + 1}" data-route-mode="${leaderRoute.mode}" data-route-clear="${leaderRoute.clear}" data-route-length="${(routeLength * scale).toFixed(2)}" data-route-bends="${bends}" data-route-clearance="${(routeClearance * scale).toFixed(2)}" data-anchor-world-x="${leaderAnchor.x.toFixed(4)}" data-anchor-world-y="${leaderAnchor.y.toFixed(4)}" data-anchor-screen-x="${anchorX.toFixed(2)}" data-anchor-screen-y="${anchorY.toFixed(2)}" data-end-screen-x="${sx(labelEdge.x).toFixed(2)}" data-end-screen-y="${sy(labelEdge.y).toFixed(2)}" data-label-radius="${(labelRadius * scale).toFixed(2)}" d="${leaderPath}" fill="none" stroke="#52675f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<circle cx="${anchorX}" cy="${anchorY}" r="2.6" fill="#52675f" stroke="#fffef9" stroke-width="1.2"/>`,
      );
    }
    const referenceMode = placement.mode === 'reference';
    parts.push(
      `<g data-zone-label="${index + 1}" data-label-mode="${placement.mode}" data-label-x="${placement.rect.x.toFixed(4)}" data-label-y="${placement.rect.y.toFixed(4)}" data-label-width="${placement.rect.width.toFixed(4)}" data-label-depth="${placement.rect.depth.toFixed(4)}" data-label-screen-x="${rectX.toFixed(2)}" data-label-screen-y="${rectY.toFixed(2)}" data-label-screen-width="${renderedLabelWidthPx.toFixed(2)}" data-label-screen-height="${renderedLabelHeightPx.toFixed(2)}"${railRepair.has(layout)?` data-facade-rail-repair="${railRepair.get(layout)}"`:''}>`,
      `<rect data-role="zone-label-knockout" x="${rectX}" y="${rectY}" width="${renderedLabelWidthPx}" height="${renderedLabelHeightPx}" rx="${referenceMode ? renderedLabelHeightPx / 2 : 5}" fill="#fffef9" fill-opacity="0.97" stroke="${placement.mode === 'internal' ? '#ffffff' : '#75877f'}" stroke-opacity="${placement.mode === 'internal' ? '0.78' : '0.92'}" stroke-width="${placement.mode === 'internal' ? '0.8' : '1.2'}"/>`,
      ...(referenceMode
        ? [`<text x="${cx}" y="${cy + 1}" text-anchor="middle" dominant-baseline="central" font-size="${MIN_PRINT_TEXT}" fill="#26332d" font-weight="bold">${esc(referenceLabel)}</text>`]
        : [
            `<text x="${cx}" y="${cy - (showSublabel ? fontSize * 0.28 : -fontSize * 0.34)}" text-anchor="middle" font-size="${fontSize}" fill="#26332d" font-weight="bold" paint-order="stroke fill" stroke="#fffef9" stroke-width="3" stroke-linejoin="round">${index + 1}. ${esc(zone.name)}</text>`,
            ...(showSublabel ? [`<text x="${cx}" y="${cy + fontSize * 0.9}" text-anchor="middle" font-size="${subFontSize}" fill="#3f4c45" paint-order="stroke fill" stroke="#fffef9" stroke-width="2.5">${sublabel}</text>`] : []),
          ]),
      `</g>`,
    );
  });

  if (ceilingAnnotations.length > 0) {
    parts.push('<g id="ceiling-annotations">');
    ceilingAnnotations.forEach(({ ceiling, label, fullLabel, labelMode, rect }) => {
      parts.push(
        `<g data-role="ceiling-callout" data-ceiling-annotation="${esc(ceiling.id)}" data-callout-screen-x="${sx(rect.x).toFixed(2)}" data-callout-screen-y="${sy(rect.y).toFixed(2)}" data-callout-screen-width="${(rect.width * scale).toFixed(2)}" data-callout-screen-height="${(rect.depth * scale).toFixed(2)}" data-ceiling-label-mode="${labelMode}" data-source-text="${esc(fullLabel)}">`,
        `<title>${esc(fullLabel)}</title>`,
        `<rect x="${sx(rect.x)}" y="${sy(rect.y)}" width="${rect.width * scale}" height="${rect.depth * scale}" rx="4" fill="#f4f8fa" fill-opacity="0.96" stroke="#526f80" stroke-width="1.2" stroke-dasharray="8 4 2 4"/>`,
        `<text x="${sx(rect.x) + 9}" y="${sy(rect.y) + rect.depth * scale / 2}" dominant-baseline="central" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#405f70">${esc(label)}</text>`,
        `</g>`,
      );
    });
    parts.push('</g>');
  }

  // 建具タグはゾーンleaderより後段へ置き、交差時もタグ文字とknockoutを最前面で保護する。
  if (showOpenings && showAnnotations && openingEntries.length > 0) {
    parts.push('<g id="opening-tag-leaders" fill="none">');
    openingEntries.forEach(({ mark, tag, leaderAnchor }) => {
      if (tag.mode !== 'reference' && Math.abs(tag.shift) <= 0.001) return;
      const anchorX = sx(leaderAnchor.x);
      const anchorY = sy(leaderAnchor.y);
      const edgeX = Math.min(sx(tag.rect.x + tag.rect.width), Math.max(sx(tag.rect.x), anchorX));
      const edgeY = Math.min(sy(tag.rect.y + tag.rect.depth), Math.max(sy(tag.rect.y), anchorY));
      parts.push(
        `<path data-role="opening-tag-leader-knockout" d="M ${anchorX} ${anchorY} L ${edgeX} ${edgeY}" stroke="#fffef9" stroke-width="5" stroke-linecap="round"/>`,
        `<path data-role="opening-tag-leader" data-opening-tag-leader="${mark}" d="M ${anchorX} ${anchorY} L ${edgeX} ${edgeY}" stroke="#5c746b" stroke-width="1.25" stroke-linecap="round"/>`,
      );
    });
    parts.push('</g>', '<g id="opening-tags">');
    openingEntries.forEach(({ mark, tagLabel, renderedTagLabel, tagWidthPx, tagHeightPx, angle, tag }) => {
      const tagX = sx(tag.center.x);
      const tagY = sy(tag.center.y);
      parts.push(
        `<g data-role="opening-tag" data-opening-tag="${mark}" data-tag-mode="${tag.mode}" data-tag-x="${tag.rect.x.toFixed(4)}" data-tag-y="${tag.rect.y.toFixed(4)}" data-tag-width="${tag.rect.width.toFixed(4)}" data-tag-depth="${tag.rect.depth.toFixed(4)}" data-tag-screen-x="${sx(tag.rect.x).toFixed(2)}" data-tag-screen-y="${sy(tag.rect.y).toFixed(2)}" data-tag-screen-width="${(tag.rect.width * scale).toFixed(2)}" data-tag-screen-height="${(tag.rect.depth * scale).toFixed(2)}" data-tag-detail="${esc(tagLabel)}" transform="translate(${tagX} ${tagY}) rotate(${angle})">`,
        `<title>${esc(tagLabel)}</title>`,
        `<rect x="${-tagWidthPx / 2}" y="${-tagHeightPx / 2}" width="${tagWidthPx}" height="${tagHeightPx}" rx="4" fill="#fffef9" fill-opacity="0.98" stroke="#5c746b" stroke-width="1"/>`,
        `<text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#29473f">${renderedTagLabel}</text>`,
        `</g>`,
      );
    });
    parts.push('</g>');
  }

  // 寸法線
  const footprintLeft = sx(footprintBounds.x);
  const footprintRight = sx(footprintBounds.x + footprintBounds.width);
  const footprintTop = sy(footprintBounds.y);
  const footprintBottom = sy(footprintBounds.y + footprintBounds.depth);
  const dimY = footprintBottom + OVERALL_DIMENSION_LINE_OFFSET_PX;
  const dimX = footprintLeft - 30;
  const footprintWidthMm = Math.round(footprintBounds.width * 1_000);
  const footprintDepthMm = Math.round(footprintBounds.depth * 1_000);
  // Keep the dimension geometry and text baseline unchanged. A projected
  // canopy may intersect the text lane: mask only the tiny annotation area.
  const frontageLabelWidth = estimateScheduleTextWidth(`外形幅 ${footprintWidthMm}`,16) + 8;
  const frontageLabelKnockout:Rect={x:(footprintLeft+footprintRight-frontageLabelWidth)/2,y:footprintBottom+OVERALL_DIMENSION_TEXT_OFFSET_PX-18,width:frontageLabelWidth,depth:23};
  const needsFrontageKnockout=facadeUsesBottomRail&&footprintRight-footprintLeft>=frontageLabelWidth+16
    &&renderedCanopyBounds.some(r=>rectOverlapArea(r,frontageLabelKnockout)>0);

  parts.push(
    `<g data-role="overall-dimensions" data-dimension-unit="mm" stroke="#57636a" stroke-width="1.2" fill="none">`,
    `<line data-role="frontage-dimension-line" x1="${footprintLeft}" y1="${dimY}" x2="${footprintRight}" y2="${dimY}"/>`,
    ...[footprintLeft,footprintRight].flatMap(x=>rectangularOverall?[
      `<line data-role="frontage-dimension-witness" x1="${x}" y1="${footprintBottom+4}" x2="${x}" y2="${dimY+6}" stroke-width="0.8"/>`,
      `<line data-role="frontage-dimension-tick" x1="${x-4}" y1="${dimY+4}" x2="${x+4}" y2="${dimY-4}" stroke-width="1.4"/>`,
    ]:[`<line x1="${x}" y1="${dimY-6}" x2="${x}" y2="${dimY+6}"/>`]),
    `<line data-role="depth-dimension-line" x1="${dimX}" y1="${footprintTop}" x2="${dimX}" y2="${footprintBottom}"/>`,
    ...[footprintTop,footprintBottom].flatMap(y=>rectangularOverall?[
      `<line data-role="depth-dimension-witness" x1="${footprintLeft-4}" y1="${y}" x2="${dimX-6}" y2="${y}" stroke-width="0.8"/>`,
      `<line data-role="depth-dimension-tick" x1="${dimX-4}" y1="${y+4}" x2="${dimX+4}" y2="${y-4}" stroke-width="1.4"/>`,
    ]:[`<line x1="${dimX-6}" y1="${y}" x2="${dimX+6}" y2="${y}"/>`]),
    `</g>`,
    ...(needsFrontageKnockout?[ `<rect data-role="frontage-dimension-knockout" data-render-purpose="annotation-only" x="${frontageLabelKnockout.x}" y="${frontageLabelKnockout.y}" width="${frontageLabelKnockout.width}" height="${frontageLabelKnockout.depth}" fill="#fcfbf7" stroke="none"/>` ]:[]),
    `<text data-role="frontage-dimension" data-dimension-unit="mm" data-dimension-value-mm="${footprintWidthMm}" x="${(footprintLeft + footprintRight) / 2}" y="${footprintBottom + OVERALL_DIMENSION_TEXT_OFFSET_PX}" text-anchor="middle" font-size="16" fill="#3a444a">外形幅 ${footprintWidthMm}</text>`,
    `<text data-role="depth-dimension" data-dimension-unit="mm" data-dimension-value-mm="${footprintDepthMm}" x="${dimX - 14}" y="${(footprintTop + footprintBottom) / 2}" text-anchor="middle" font-size="16" fill="#3a444a" transform="rotate(-90 ${dimX - 14} ${(footprintTop + footprintBottom) / 2})">外形奥行 ${footprintDepthMm}</text>`,
    `<text data-role="street-label" data-annotation-rail="bottom-exterior" data-annotation-outward-offset-px="${streetLabelOffsetPx.toFixed(2)}" x="${(footprintLeft + footprintRight) / 2}" y="${footprintBottom + streetLabelOffsetPx}" text-anchor="middle" font-size="14" fill="#66747a">▼ 道路・入口側</text>`,
  );

  // 寸法線と誤認しない、交互塗りの独立した縮尺バー。
  const scaleBarMeters = frontage >= 5 ? 5 : frontage >= 1 ? 1 : 0.5;
  const scaleBarX = originX + planW - scaleBarMeters * scale;
  // Bottom-facade annotation has its own rail. Keep scale ticks above all plan callouts.
  const scaleBarY = facadeUsesBottomRail ? plotTop - 36 : Math.max(42, originY - 28);
  const scaleSegments = scaleBarMeters >= 5 ? 5 : 2;
  const scaleSegmentWidth = scaleBarMeters * scale / scaleSegments;
  parts.push(
    `<g data-role="scale-bar" data-annotation-rail="${facadeUsesBottomRail ? 'top-sheet-margin' : 'legacy'}" aria-label="縮尺バー ${scaleBarMeters}メートル">`,
    `<text data-role="scale-bar-title" x="${scaleBarX}" y="${scaleBarY - 9}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#354249">縮尺バー</text>`,
    ...Array.from({ length: scaleSegments }, (_, index) => `<rect data-role="scale-bar-segment" data-segment-index="${index}" x="${scaleBarX + index * scaleSegmentWidth}" y="${scaleBarY}" width="${scaleSegmentWidth}" height="9" fill="${index % 2 === 0 ? '#26342f' : '#ffffff'}" stroke="#26342f" stroke-width="1.2"/>`),
    `<text data-role="scale-bar-start-label" x="${scaleBarX}" y="${scaleBarY + 25}" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" fill="#354249">0</text>`,
    `<text data-role="scale-bar-end-label" x="${scaleBarX + scaleBarMeters * scale}" y="${scaleBarY + 25}" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" fill="#354249">${scaleBarMeters}m</text>`,
    // One-metre marks only in the dedicated sheet margin with enough print
    // separation. The full physical bar and its alternating fills are unchanged.
    ...(facadeUsesBottomRail && scaleBarMeters === 5 && scaleSegmentWidth >= 30
      ? [1, 2, 3, 4].map(meter => `<text data-role="scale-bar-intermediate-label" data-meter-mark="${meter}" x="${scaleBarX + meter * scale}" y="${scaleBarY + 25}" text-anchor="middle" font-size="${MIN_PRINT_TEXT}" fill="#354249">${meter}</text>`) : []),
    `</g>`,
  );

  // Diagnostic observation only, before the original dense schedule branch.
  // All preceding primary plan geometry/marks and later HOLD are untouched.
  if(denseObserve&&sidePanelLayout){
    const wallLength=(phase:ProjectPhase)=>walls.filter(wall=>wall.phase===phase).reduce((total,wall)=>total+Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y),0);
    denseObserve({
     projectId:project.id,levelId:resolvedLevelId,revision:document.updatedAt,drawingNumber,drawingIdentity,
     paperMm:[SHEET_WIDTH_MM,SHEET_HEIGHT_MM],viewBox:[VIEW_W,VIEW_H],scale:{...drawingScale},
     plan:{originX,originY,width:planW,height:planH,areaWidth:planAreaW},
     panel:{x:MARGIN+planAreaW+PANEL_GAP,y:plotTop,width:scheduleW,height:drawH,columns:scheduleColumns,rowsPerColumn:scheduleRowsPerColumn,detailReserve:detailScheduleReserve},
     footprintOk:footprintResolution.ok,layersAllVisible:showSpaces&&showFixtures&&showObstacles&&showWalls&&showOpenings&&showCeilings&&showAnnotations,
     verticalCount:verticalConnections.length,ceilingCount:ceilings.length,verticalDiagnosticCount:verticalDiagnostics.length,
     wallPhaseLengthM:{new:wallLength('new'),existing:wallLength('existing'),demolish:wallLength('demolish')},
     zoneRows:zones.map((z,i)=>({sourceId:z.id,rowNumber:i+1,name:z.name,kind:z.kind,widthM:z.width,depthM:z.depth,areaM2:zoneArea(z)})),
     openingRows:openingEntries.map(({opening:o,geometry:g,mark,exteriorPlan:d})=>({
      sourceId:o.id,hostWallId:o.hostWallId,mark,origin:d?'derived':'registered',name:o.name,kind:o.kind,
      widthM:o.width,heightM:o.height,offsetM:o.offset,sillM:o.sillHeight,placedWidthM:g.placement.placedWidthM,placedCenterOffsetM:g.placement.centerOffsetM,wallLengthM:g.placement.frame.lengthM,
      operation:g.semantics.operation,variant:g.semantics.variant,handing:g.semantics.handing,opensToward:g.semantics.opensToward,leafCount:g.semantics.leafCount,
      derivedZoneId:d?.zoneId??null,derivedBoundaryEdgeId:d?.gap.boundaryEdgeId??null,derivedRole:d?.role??null,
     })),
     allPlanOpeningIds:planOpenings.map(o=>o.id),fixtureIds:fixtures.map(f=>f.id),wallIds:walls.map(w=>w.id),obstacleIds:obstacles.map(o=>o.id),
     commonPrefix:parts.join('\n'),commonPrefixPartCount:parts.length,
    });
  }

  if (sidePanelLayout) {
    const panelX = MARGIN + planAreaW + PANEL_GAP;
    const panelY = plotTop;
    const panelH = drawH;
    const columnWidth = scheduleW / scheduleColumns;
    const scheduleScaleLead=`尺度 ${drawingScale.label}${drawingScale.mode==='jis'?'（A3 100%）':'（縮尺バー参照）'} · 入口側を下`;
    const scheduleScaleLevel=activeLevel?`対象階 ${activeLevel.name}`:'既定階';
    const scheduleScaleZone=scheduleColumns>1?`${scheduleColumns}列継続`:'全ゾーン';
    const scheduleScaleFull=`${scheduleScaleLead} · ${scheduleScaleLevel} · ${scheduleScaleZone}`;
    // Keep the original legal one-line footer byte-for-byte. If it exceeds
    // this schedule's safe width, use the existing 24-unit vertical footer
    // lane on two lines; no change to plan scale, symbols or phase legend.
    const scheduleScaleSafeWidth=scheduleW-40;
    const scheduleScaleWrap=estimateScheduleTextWidth(scheduleScaleFull,MIN_PRINT_TEXT)>scheduleScaleSafeWidth;
    let scheduleScaleSecond=`${scheduleScaleLevel} · ${scheduleScaleZone}`;
    if(estimateScheduleTextWidth(scheduleScaleSecond,MIN_PRINT_TEXT)>scheduleScaleSafeWidth){
      const glyphs=Array.from(scheduleScaleLevel);
      while(glyphs.length&&estimateScheduleTextWidth(`${glyphs.join('')}… · ${scheduleScaleZone}`,MIN_PRINT_TEXT)>scheduleScaleSafeWidth)glyphs.pop();
      scheduleScaleSecond=`${glyphs.join('')}… · ${scheduleScaleZone}`;
    }
    parts.push(
      `<g id="zone-schedule" data-schedule-columns="${scheduleColumns}">`,
      `<rect x="${panelX}" y="${panelY}" width="${scheduleW}" height="${panelH}" rx="8" fill="#ffffff" stroke="#aeb7b4" stroke-width="1.2"/>`,
      `<text x="${panelX + scheduleW - 16}" y="${panelY + 31}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#74817c">${zones.length} ZONES</text>`,
    );

    const baseZoneRows = Math.min(zones.length, scheduleRowsPerColumn);
    // Allocate additional row height only from conservative spare paper. Keep
    // the existing architectural reserve plus headroom for wrapped annotations;
    // if exhausted, the existing unresolved status stays visible to QA.
    const extraRowBudget = Math.max(0, panelH - 116 - detailScheduleReserve - (hasDetailSchedule ? 80 : 0) - baseZoneRows * 38);
    // Opt-in fallback for otherwise unresolved two-column schedules with no spare
    // height: repack the rows within the existing zone block, keeping the detail
    // schedule boundary, actual scale, type size and labels intact.
    type RepackedRow = { nameLines: string[]; dimensionLines?: string[]; areaLine: 'name'|'dimension'|'separate'; extra: number };
    const repackWidth = columnWidth - 53;
    const repackRows = zones.map((zone, zoneIndex): RepackedRow | null => {
      const nameText = `${zoneIndex + 1}. ${zone.name}`;
      const areaText = formatArea(zoneArea(zone));
      const dimensionText = `${zoneKindLabel(zone.kind)} · ${formatZoneDimensions(zone.width,zone.depth)}`;
      const w = (text: string) => estimateScheduleTextWidth(text, MIN_PRINT_TEXT);
      if (w(nameText) + w(areaText) + 8 <= repackWidth) return { nameLines: [nameText],areaLine:'name',extra:0 };
      if (w(nameText)+4 <= repackWidth && w(dimensionText)+w(areaText)+8 <= repackWidth)
        return { nameLines:[nameText],areaLine:'dimension',extra:0 };
      if (w(dimensionText)+4>repackWidth || w(areaText)+4>repackWidth) return null;
      const nameLines: string[]=[];let line='';
      for(const glyph of Array.from(nameText)){
        if(w(glyph)+4>repackWidth)return null;
        if(line && w(line+glyph)+4>repackWidth){nameLines.push(line);line='';}
        line+=glyph;
      }
      if(line)nameLines.push(line);
      if(nameLines.join('')!==nameText || nameLines.length>4)return null;
      const areaLine=w(dimensionText)+w(areaText)+8<=repackWidth?'dimension':'separate';
      return {nameLines,areaLine,extra:(nameLines.length-1+(areaLine==='separate'?1:0))*17};
    });
    const repackCandidatesFor = (rows: (RepackedRow | null)[]) => scheduleColumns===2 && extraRowBudget===0 && rows.every(row=>row!==null)
      && rows.some(row=>row!.extra>0)
      ? Array.from({length:zones.length-1},(_,i)=>i+1).filter(split=>{
          const heights=[rows.slice(0,split),rows.slice(split)].map(column=>column.reduce((n,row)=>n+38+row!.extra,0));
          return heights.every(height=>height<=baseZoneRows*38);
        }).sort((a,b)=>Math.abs(a-scheduleRowsPerColumn)-Math.abs(b-scheduleRowsPerColumn)||a-b)
      : [];
    const repackCandidates = repackCandidatesFor(repackRows);
    // Otherwise impossible 2-column / no-spare architectural schedule:
    // wrap the category and dimensions too, preserving all source text.
    const denseRepackRequired=hasDetailSchedule && scheduleColumns===2 && extraRowBudget===0
      && repackCandidates.length===0 && repackRows.some(row=>row===null);
    const denseRepackRows=denseRepackRequired?zones.map((zone,zoneIndex):RepackedRow|null=>{
      const w=(value:string)=>estimateScheduleTextWidth(value,MIN_PRINT_TEXT);
      const nameText=`${zoneIndex+1}. ${zone.name}`;
      const areaText=formatArea(zoneArea(zone));
      const category=zoneKindLabel(zone.kind);
      const extent=`· ${formatZoneDimensions(zone.width,zone.depth)}`;
      const previous=repackRows[zoneIndex];
      if(previous && w(`${category} ${extent}`)+4<=repackWidth)return previous;
      const nameLines=wrapScheduleText(nameText,Math.max(1,repackWidth-4),MIN_PRINT_TEXT).map(line=>line.text);
      const dimensionLines=[category,extent];
      if(nameLines.length>4 || nameLines.join('').replace(/\s+/gu,'')!==nameText.replace(/\s+/gu,'')
        || [...nameLines,...dimensionLines].some(line=>w(line)+4>repackWidth) || w(areaText)+4>repackWidth)return null;
      const areaLine=w(extent)+w(areaText)+8<=repackWidth?'dimension':'separate';
      return {nameLines,dimensionLines,areaLine,extra:(nameLines.length-1+dimensionLines.length-1+(areaLine==='separate'?1:0))*17};
    }):[];
    const denseRepackedSplit=denseRepackRequired?repackCandidatesFor(denseRepackRows)[0]:undefined;
    if(denseRepackRequired && denseRepackedSplit===undefined)
      throw new Error('製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）');
    const repackedSplit=repackCandidates[0]??denseRepackedSplit;
    const activeRepackRows=denseRepackedSplit===undefined?repackRows:denseRepackRows;
    let maximumColumnExtra = 0;
    Array.from({ length: scheduleColumns }, (_, columnIndex) => {
      const columnX = panelX + columnIndex * columnWidth;
      let columnExtra = 0;
      parts.push(
        `<g data-schedule-column="${columnIndex + 1}">`,
        ...(columnIndex > 0 ? [`<line x1="${columnX}" y1="${panelY + 14}" x2="${columnX}" y2="${panelY + panelH - 54}" stroke="#d4dad7"/>`] : []),
        `<text x="${columnX + 16}" y="${panelY + 32}" font-size="18" font-weight="bold" fill="#24312d">${columnIndex === 0 ? 'ゾーン表' : `ゾーン表（続き ${columnIndex + 1}）`}</text>`,
        `<line x1="${columnX + 14}" y1="${panelY + 48}" x2="${columnX + columnWidth - 14}" y2="${panelY + 48}" stroke="#d4dad7"/>`,
      );
      const rowStart = repackedSplit===undefined ? columnIndex*scheduleRowsPerColumn : columnIndex===0?0:repackedSplit;
      const rowEnd = repackedSplit===undefined ? (columnIndex+1)*scheduleRowsPerColumn : columnIndex===0?repackedSplit:zones.length;
      zones
        .slice(rowStart,rowEnd)
        .forEach((zone, rowIndex) => {
          const zoneIndex = rowStart + rowIndex;
          const rowY = panelY + 72 + rowIndex * 38 + columnExtra;
          const prefix = `${zoneIndex + 1}. `;
          const nameText = `${prefix}${zone.name}`;
          const areaText = formatArea(zoneArea(zone));
          const dimensionText = `${zoneKindLabel(zone.kind)} · ${formatZoneDimensions(zone.width,zone.depth)}`;
          const usableWidth = columnWidth - 53;
          const nameWidth = estimateScheduleTextWidth(nameText, MIN_PRINT_TEXT);
          const areaWidth = estimateScheduleTextWidth(areaText, MIN_PRINT_TEXT);
          const dimensionWidth = estimateScheduleTextWidth(dimensionText, MIN_PRINT_TEXT);
          // Keep the same two-line row height and physical drawing layout. A
          // moderately long name can use the full first line while area moves
          // to the right of dimensions on the second, only when both fit.
          const firstLineFits = nameWidth + areaWidth + 8 <= usableWidth;
          const secondLineFits = nameWidth + 4 <= usableWidth && dimensionWidth + areaWidth + 8 <= usableWidth;
          const areaBelow = !firstLineFits && secondLineFits;
          const prefixWidth = estimateScheduleTextWidth(prefix, MIN_PRINT_TEXT);
          const candidateLines = !firstLineFits && !secondLineFits && dimensionWidth + areaWidth + 8 <= usableWidth
            ? wrapScheduleText(zone.name, Math.max(1, usableWidth - prefixWidth - 4), MIN_PRINT_TEXT)
            : [];
          const extraHeight = Math.max(0, candidateLines.length - 1) * 17;
          const wrap = candidateLines.length > 1 && candidateLines.every((line, index) => line.estimatedWidth + (index === 0 ? prefixWidth : 0) + 4 <= usableWidth)
            && columnExtra + extraHeight <= extraRowBudget;
          const repacked = repackedSplit===undefined ? undefined : activeRepackRows[zoneIndex]!;
          const nameLines = repacked ? repacked.nameLines : wrap ? candidateLines.map((line, index) => (index === 0 ? prefix : '') + line.text) : [nameText];
          const allocatedExtra = repacked ? repacked.extra : wrap ? extraHeight : 0;
          const areaLayout = repacked ? 'repacked-'+repacked.areaLine : firstLineFits ? 'name-line' : areaBelow ? 'dimension-line' : wrap ? 'wrapped-name' : 'unresolved-width';
          const dimensionY = rowY + 16 + (repacked ? (nameLines.length-1)*17 : allocatedExtra);
          const dimensionLines=repacked?.dimensionLines;
          const lastDimensionY=dimensionY+((dimensionLines?.length??1)-1)*17;
          const areaY = repacked ? repacked.areaLine==='name'?rowY:repacked.areaLine==='dimension'?lastDimensionY:lastDimensionY+17 : areaBelow||wrap?dimensionY:rowY;
          parts.push(
            `<g data-schedule-zone="${zoneIndex + 1}" data-area-layout="${areaLayout}"${wrap || repacked ? ` data-source-name="${esc(zone.name)}" data-name-line-count="${nameLines.length}" data-extra-height="${allocatedExtra}"` : ''}${dimensionLines?` data-source-dimensions="${esc(dimensionText)}" data-dimension-line-count="${dimensionLines.length}"`: ''}>`,
            `<rect data-print-zone-kind="${esc(zone.kind)}" data-print-zone-swatch="schedule" x="${columnX + 13}" y="${rowY - 16}" width="22" height="20" rx="2" fill="${safeColor(zone.color)}" stroke="#59645f" stroke-width="1"/>`,
            `<text data-role="zone-schedule-name" x="${columnX + 39}" y="${rowY}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#26332d">${wrap || (repacked && nameLines.length>1) ? nameLines.map((line, index) => `<tspan data-role="zone-schedule-name-line"${repacked?' xml:space="preserve"':''} x="${columnX + 39}" y="${rowY + index * 17}">${esc(line)}</tspan>`).join('') : esc(nameText)}</text>`,
            `<text data-role="zone-schedule-area" x="${columnX + columnWidth - 14}" y="${areaY}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#53615b">${areaText}</text>`,
            `<text data-role="zone-schedule-dimensions" x="${columnX + 39}" y="${dimensionY}" font-size="${MIN_PRINT_TEXT}" fill="#6e7b75">${dimensionLines ? dimensionLines.map((line,index)=>`<tspan data-role="zone-schedule-dimension-line" xml:space="preserve" x="${columnX+39}" y="${dimensionY+index*17}">${esc(line)}</tspan>`).join('') : dimensionText}</text>`,
            `</g>`,
          );
          columnExtra += allocatedExtra;
      });
      if(repackedSplit===undefined)maximumColumnExtra = Math.max(maximumColumnExtra, columnExtra);
      parts.push('</g>');
    });
    const detailY = panelY + 72 + baseZoneRows * 38 + maximumColumnExtra + 16;
    if(denseRepackedSplit!==undefined && detailY>=panelY+panelH-90)
      throw new Error('製図表の収容不可：建具・垂直動線・天井表の続き図面が必要です（出力保留）');
    if (hasDetailSchedule && detailY < panelY + panelH - 90) {
      const wallLength = (phase: ProjectPhase) => walls
        .filter((wall) => wall.phase === phase)
        .reduce((total, wall) => total + Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y), 0);
      const detailBottom = panelY + panelH - 76;
      const detailHeight = detailBottom - detailY;
      const detailInnerWidth = scheduleW - 60;
      const maxTableColumns = Math.max(1, Math.floor(detailInnerWidth / 280));
      const verticalScheduleEntries = verticalConnections.map(({ connection }, index) => {
        const mark = verticalConnectionMark(connection, index);
        const kindLabel = connection.kind === 'elevator' ? 'EV' : '階段';
        const specificationStatus = (connection.kind === 'stair' ? connection.stairSpecification : connection.elevatorSpecification)
          ? 'registered'
          : 'missing';
        return {
          connection,
          mark,
          specificationStatus,
          text: `${mark} ${kindLabel} ${connection.name} ${verticalOuterDimensionLabel(connection)} ${verticalConstructionSummary(connection)}`,
        };
      });
      const resolveVerticalScheduleLayout = (columns: number, rowStep: number) => {
        const rowsPerColumn = Math.ceil(Math.max(1, verticalScheduleEntries.length) / columns);
        const columnWidth = detailInnerWidth / columns;
        const wrapWidth = Math.max(1, columnWidth - VERTICAL_SCHEDULE_COLUMN_GAP);
        const columnAdvances = Array.from({ length: columns }, () => 0);
        const entries = verticalScheduleEntries.map((entry, index) => {
          const column = Math.floor(index / rowsPerColumn);
          const lines = wrapScheduleText(entry.text, wrapWidth, VERTICAL_SCHEDULE_FONT_SIZE);
          const offsetY = columnAdvances[column];
          const advance = rowStep + (lines.length - 1) * VERTICAL_SCHEDULE_LINE_HEIGHT;
          columnAdvances[column] += advance;
          return {
            ...entry,
            column,
            offsetY,
            lines,
            wrapWidth,
            safeRight: panelX + 30 + (column + 1) * columnWidth - VERTICAL_SCHEDULE_COLUMN_GAP,
          };
        });
        return {
          rowsPerColumn,
          columnWidth,
          entries,
          advance: Math.max(rowStep, ...columnAdvances),
        };
      };
      const openingScheduleEntries = openingEntries.map(({ opening, mark, exteriorPlan }) => {
        const sill = opening.kind === 'window' ? ` / SL${Math.round(opening.sillHeight * 1000)}` : '';
        const operation = exteriorPlan?.role === 'entrance' ? '自動引戸'
          : exteriorPlan?.role === 'receiving' ? '搬入口サービス引戸' : openingOperationLabel(opening);
        return { mark, text: `${mark} ${openingScheduleName(opening, mark)} ${Math.round(opening.width * 1000)}×${Math.round(opening.height * 1000)} @${Math.round(opening.offset * 1000)}${sill} ${operation}` };
      });
      const resolveCompactScheduleLayout = (scheduleEntries: { mark: string; text: string }[], columns: number, rowStep: number) => {
        const rowsPerColumn = Math.ceil(Math.max(1, scheduleEntries.length) / columns);
        const columnWidth = detailInnerWidth / columns;
        const wrapWidth = Math.max(1, columnWidth - 12);
        const advances = Array.from({ length: columns }, () => 0);
        const entries = scheduleEntries.map((entry, index) => {
          const column = Math.floor(index / rowsPerColumn);
          const offsetY = advances[column];
          const lines = wrapScheduleText(entry.text, wrapWidth, MIN_PRINT_TEXT);
          advances[column] += rowStep + (lines.length - 1) * 17;
          return { ...entry, column, offsetY, lines, wrapWidth };
        });
        return { columnWidth, entries, advance: Math.max(rowStep, ...advances) };
      };
      const ceilingScheduleEntries = ceilings.map((ceiling, index) => {
        const mark = `C${String(index + 1).padStart(2, '0')}`;
        const elevation = `${ceiling.elevation >= 0 ? '+' : ''}${ceiling.elevation.toFixed(2)}`;
        return { mark, text: `${mark} ${ceiling.name} FL${elevation}m t=${Math.round(ceiling.thickness * 1000)}mm` };
      });
      let tableConfig: { openingColumns: number; verticalColumns: number; ceilingColumns: number; rowStep: number } | null = null;
      for (let rowStep = 21; rowStep >= 15 && !tableConfig; rowStep -= 1) {
        const headerToRowsGap = rowStep <= 15 ? 23 : 25;
        for (let totalColumns = 3; totalColumns <= maxTableColumns * 3 && !tableConfig; totalColumns += 1) {
          for (let openingColumns = 1; openingColumns <= maxTableColumns && !tableConfig; openingColumns += 1) {
            for (let verticalColumns = 1; verticalColumns <= maxTableColumns && !tableConfig; verticalColumns += 1) {
              const ceilingColumns = totalColumns - openingColumns - verticalColumns;
              if (ceilingColumns < 1 || ceilingColumns > maxTableColumns) continue;
              const openingAdvance = resolveCompactScheduleLayout(openingScheduleEntries, openingColumns, rowStep).advance;
              const ceilingAdvance = resolveCompactScheduleLayout(ceilingScheduleEntries, ceilingColumns, rowStep).advance;
              const verticalAdvance = resolveVerticalScheduleLayout(verticalColumns, rowStep).advance;
              // Three headers and their separators place the final baseline at
              // detailY + the three header-to-row gaps + the logical rows plus
              // the variable-height, width-wrapped vertical schedule block.
              // Keep a 12 px baseline-to-border clearance for print descenders.
              const fixedHeightWithDescenders = 188 - (25 - headerToRowsGap) * 3;
              if (fixedHeightWithDescenders + openingAdvance + ceilingAdvance - rowStep + verticalAdvance <= detailHeight) {
                tableConfig = { openingColumns, verticalColumns, ceilingColumns, rowStep };
                break;
              }
            }
          }
        }
      }
      // No full vertical table exists in the dense zero-connection case.
      // Keep its explicit absence status, two full-text opening columns,
      // and all ceiling text within the same original detail boundary.
      let compactEmptyVertical=false;
      if(!tableConfig && denseRepackedSplit!==undefined){
        if(verticalScheduleEntries.length===0 && detailInnerWidth>=416){
          const openingColumns=2,verticalColumns=1,ceilingColumns=1,rowStep=15;
          const openingLayout=resolveCompactScheduleLayout(openingScheduleEntries,openingColumns,rowStep);
          const ceilingLayout=resolveCompactScheduleLayout(ceilingScheduleEntries,ceilingColumns,rowStep);
          const candidateOpeningRowsY=detailY+57+23;
          const candidateCeilingHeaderY=candidateOpeningRowsY+openingLayout.advance+22;
          const finalCeilingBaseline=candidateCeilingHeaderY+23+Math.max(0,...ceilingLayout.entries.map(entry=>entry.offsetY+(entry.lines.length-1)*17));
          const headerGap=detailInnerWidth-12-estimateScheduleTextWidth('天井表　MARK / 名称 / レベル / 厚さ',MIN_PRINT_TEXT)
            -estimateScheduleTextWidth('垂直動線なし',MIN_PRINT_TEXT);
          if(headerGap>=8 && finalCeilingBaseline+12<=detailBottom
            && [...openingLayout.entries,...ceilingLayout.entries].every(entry=>entry.lines.every(line=>line.estimatedWidth<=entry.wrapWidth+1e-6))){
            tableConfig={openingColumns,verticalColumns,ceilingColumns,rowStep};
            compactEmptyVertical=true;
          }
        }
        if(!tableConfig)throw new Error('製図表の収容不可：建具・垂直動線・天井表の続き図面が必要です（出力保留）');
      }
      const resolvedTableConfig = tableConfig ?? {
        openingColumns: maxTableColumns,
        verticalColumns: maxTableColumns,
        ceilingColumns: maxTableColumns,
        rowStep: 15,
      };
      const openingScheduleLayout = resolveCompactScheduleLayout(openingScheduleEntries, resolvedTableConfig.openingColumns, resolvedTableConfig.rowStep);
      const ceilingScheduleLayout = resolveCompactScheduleLayout(ceilingScheduleEntries, resolvedTableConfig.ceilingColumns, resolvedTableConfig.rowStep);
      const verticalScheduleLayout = resolveVerticalScheduleLayout(
        resolvedTableConfig.verticalColumns,
        resolvedTableConfig.rowStep,
      );
      const headerToRowsGap = resolvedTableConfig.rowStep <= 15 ? 23 : 25;
      const openingHeaderY = detailY + 57;
      const openingRowsY = openingHeaderY + headerToRowsGap;
      const verticalHeaderY = openingRowsY + openingScheduleLayout.advance + 22;
      const verticalRowsY = compactEmptyVertical ? verticalHeaderY : verticalHeaderY + headerToRowsGap;
      const ceilingHeaderY = compactEmptyVertical ? verticalHeaderY : verticalRowsY + verticalScheduleLayout.advance + 22;
      const ceilingRowsY = ceilingHeaderY + headerToRowsGap;
      if (observe) observe({
        projectId:project.id,levelId:activeLevelId,revision:document.updatedAt,
        allPlans:planOpenings.length,geometryEntries:openingEntries.length,
        rowStep:resolvedTableConfig.rowStep,openingColumns:resolvedTableConfig.openingColumns,
        headerY:openingHeaderY,separatorY:verticalHeaderY-14,
        rows:openingScheduleLayout.entries.map(({mark,text,column,offsetY,lines,wrapWidth},index)=>{
          // Layout retains source order. Consumer verifies exact bijection again.
          const entry=openingEntries[index]!,o=entry.opening,derived=entry.exteriorPlan;
          const sem=entry.geometry.semantics;
          const x=panelX+30+column*openingScheduleLayout.columnWidth,y=openingRowsY+offsetY;
          return {
            openingId:o.id,hostWallId:o.hostWallId,mark,origin:derived?'derived':'registered',
            derivedZoneId:derived?.zoneId??null,derivedBoundaryEdgeId:derived?.gap.boundaryEdgeId??null,derivedRole:derived?.role??null,
            kind:o.kind,widthM:o.width,heightM:o.height,offsetM:o.offset,sillM:o.sillHeight,
            placedWidthM:entry.geometry.placement.placedWidthM,placedCenterOffsetM:entry.geometry.placement.centerOffsetM,wallLengthM:entry.geometry.placement.frame.lengthM,
            operation:sem.operation,variant:sem.variant,handing:sem.handing,opensToward:sem.opensToward,leafCount:sem.leafCount,
            sourceText:text,x,y,safeRight:x+wrapWidth,rowBottom:y+(lines.length-1)*17+5,
            visibleLines:lines.map(l=>({text:l.text,estimatedWidth:l.estimatedWidth}))
          };
        }),
      });
      parts.push(
        `<g id="architectural-schedules" data-detail-top="${detailY}" data-detail-bottom="${detailBottom}" data-row-step="${resolvedTableConfig.rowStep}" data-opening-columns="${resolvedTableConfig.openingColumns}" data-vertical-columns="${resolvedTableConfig.verticalColumns}" data-ceiling-columns="${resolvedTableConfig.ceilingColumns}"${compactEmptyVertical?' data-compact-empty-vertical="true"':''}>`,
        `<rect x="${panelX + 16}" y="${detailY}" width="${scheduleW - 32}" height="${detailHeight}" rx="6" fill="#f8faf9" stroke="#cbd4d0"/>`,
        `<text x="${panelX + 30}" y="${detailY + 25}" font-size="16" font-weight="bold" fill="#34413c">建築・設備表</text>`,
        `<text x="${panelX + scheduleW - 30}" y="${detailY + 25}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#65726c">壁 新${wallLength('new').toFixed(1)}m / 既${wallLength('existing').toFixed(1)}m / 撤${wallLength('demolish').toFixed(1)}m</text>`,
        `<line x1="${panelX + 28}" y1="${detailY + 36}" x2="${panelX + scheduleW - 28}" y2="${detailY + 36}" stroke="#d4dad7"/>`,
        `<g id="opening-schedule">`,
        `<text x="${panelX + 30}" y="${openingHeaderY}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#29473f">建具表　MARK / 名称・種別 / W×H / 壁端位置 / 仕様</text>`,
        ...(openingScheduleLayout.entries.length > 0
          ? openingScheduleLayout.entries.map(({ mark, text, column, offsetY, lines, wrapWidth }) => {
              const rowX = panelX + 30 + column * openingScheduleLayout.columnWidth;
              const rowY = openingRowsY + offsetY;
              const rendered = lines.map((line, index) => {
                const content = index === 0 && line.text.startsWith(mark)
                  ? `<tspan font-weight="bold" fill="#29473f">${esc(mark)}</tspan>${esc(line.text.slice(mark.length))}`
                  : esc(line.text);
                return `<tspan data-role="opening-schedule-line" data-line-text="${esc(line.text)}" data-estimated-width="${line.estimatedWidth.toFixed(2)}" x="${rowX}" y="${rowY + index * 17}">${content}</tspan>`;
              }).join('');
              return `<text data-opening-schedule-row="${mark}" data-source-text="${esc(text)}" data-line-count="${lines.length}" data-safe-right="${rowX + wrapWidth}" data-row-bottom="${rowY + (lines.length - 1) * 17 + 5}" x="${rowX}" y="${rowY}" font-size="${MIN_PRINT_TEXT}" fill="#4c5c55">${rendered}</text>`;
            })
          : [`<text x="${panelX + 30}" y="${openingRowsY}" font-size="${MIN_PRINT_TEXT}" fill="#78847f">建具なし</text>`]),
        `</g>`,
        `<line x1="${panelX + 28}" y1="${verticalHeaderY - 14}" x2="${panelX + scheduleW - 28}" y2="${verticalHeaderY - 14}" stroke="#d4dad7"/>`,
        `<g id="vertical-connection-schedule" aria-label="垂直動線表">`,
        ...(compactEmptyVertical?[]:[`<text x="${panelX + 30}" y="${verticalHeaderY}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#315b53">垂直動線表 MARK/種別・名称/外形W×D/施工仕様</text>`]),
        ...(verticalScheduleLayout.entries.length > 0
          ? verticalScheduleLayout.entries.map(({ mark, specificationStatus, text, column, offsetY, lines, wrapWidth, safeRight }) => {
              const rowX = panelX + 30 + column * verticalScheduleLayout.columnWidth;
              const rowY = verticalRowsY + offsetY;
              const rowBottom = rowY + (lines.length - 1) * VERTICAL_SCHEDULE_LINE_HEIGHT + VERTICAL_SCHEDULE_FONT_SIZE * 0.35;
              const renderedLines = lines.map((line, lineIndex) => {
                const lineY = rowY + lineIndex * VERTICAL_SCHEDULE_LINE_HEIGHT;
                const prefix = lineIndex > 0 ? '　' : '';
                const firstLineContent = lineIndex === 0 && line.text.startsWith(mark)
                  ? `<tspan font-weight="bold" fill="#315b53">${esc(mark)}</tspan>${esc(line.text.slice(mark.length))}`
                  : esc(line.text);
                return `<tspan data-role="vertical-schedule-line" data-line-index="${lineIndex + 1}" data-line-text="${esc(line.text)}" data-estimated-width="${line.estimatedWidth.toFixed(2)}" x="${rowX}" y="${lineY}">${prefix}${firstLineContent}</tspan>`;
              }).join('');
              return `<text data-vertical-schedule-row="${mark}" data-specification-status="${specificationStatus}" data-source-text="${esc(text)}" data-line-count="${lines.length}" data-wrap-width="${wrapWidth.toFixed(2)}" data-safe-right="${safeRight.toFixed(2)}" data-row-bottom="${rowBottom.toFixed(2)}" aria-label="${esc(text)}" x="${rowX}" y="${rowY}" font-size="${VERTICAL_SCHEDULE_FONT_SIZE}" fill="#486158">${renderedLines}</text>`;
            })
          : [compactEmptyVertical
            ? `<text data-role="vertical-schedule-empty-status" x="${panelX + scheduleW - 42}" y="${verticalRowsY}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#78847f">垂直動線なし</text>`
            : `<text x="${panelX + 30}" y="${verticalRowsY}" font-size="${MIN_PRINT_TEXT}" fill="#78847f">垂直動線なし</text>`]),
        `</g>`,
        ...(compactEmptyVertical?[]:[`<line x1="${panelX + 28}" y1="${ceilingHeaderY - 14}" x2="${panelX + scheduleW - 28}" y2="${ceilingHeaderY - 14}" stroke="#d4dad7"/>`]),
        `<g id="ceiling-schedule">`,
        `<text x="${panelX + 30}" y="${ceilingHeaderY}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#405f70">天井表　MARK / 名称 / レベル / 厚さ</text>`,
        ...(ceilingScheduleLayout.entries.length > 0
          ? ceilingScheduleLayout.entries.map(({ mark, text, column, offsetY, lines, wrapWidth }) => {
              const rowX = panelX + 30 + column * ceilingScheduleLayout.columnWidth;
              const rowY = ceilingRowsY + offsetY;
              const rendered = lines.map((line, index) => {
                const content = index === 0 && line.text.startsWith(mark)
                  ? `<tspan font-weight="bold" fill="#405f70">${esc(mark)}</tspan>${esc(line.text.slice(mark.length))}`
                  : esc(line.text);
                return `<tspan data-role="ceiling-schedule-line" data-line-text="${esc(line.text)}" data-estimated-width="${line.estimatedWidth.toFixed(2)}" x="${rowX}" y="${rowY + index * 17}">${content}</tspan>`;
              }).join('');
              return `<text data-ceiling-schedule-row="${mark}" data-source-text="${esc(text)}" data-line-count="${lines.length}" data-safe-right="${rowX + wrapWidth}" data-row-bottom="${rowY + (lines.length - 1) * 17 + 5}" x="${rowX}" y="${rowY}" font-size="${MIN_PRINT_TEXT}" fill="#506875">${rendered}</text>`;
            })
          : [`<text x="${panelX + 30}" y="${ceilingRowsY}" font-size="${MIN_PRINT_TEXT}" fill="#78847f">天井なし</text>`]),
        `</g>`,
        `</g>`,
      );
    }
    parts.push(
      `<line x1="${panelX + 16}" y1="${panelY + panelH - 64}" x2="${panelX + scheduleW - 16}" y2="${panelY + panelH - 64}" stroke="#d4dad7"/>`,
      `<g data-role="phase-legend" font-size="${MIN_PRINT_TEXT}" fill="#59655f" stroke-width="2">`,
      `<rect x="${panelX + 20}" y="${panelY + panelH - 51}" width="28" height="11" fill="#dfe6e1" stroke="#31433d"/><text x="${panelX + 55}" y="${panelY + panelH - 38}" stroke="none">新設</text>`,
      `<rect x="${panelX + 112}" y="${panelY + panelH - 51}" width="28" height="11" fill="#e8ebe8" stroke="#697570" stroke-dasharray="10 5 2 5"/><text x="${panelX + 147}" y="${panelY + panelH - 38}" stroke="none">${hasLevelFootprintOverride ? esc(baseFootprintReferenceLabel) : '既存'}</text>`,
      `<rect x="${panelX + (hasLevelFootprintOverride ? 242 : 204)}" y="${panelY + panelH - 51}" width="28" height="11" fill="#f5ddda" stroke="#b34943" stroke-dasharray="14 8"/><text x="${panelX + (hasLevelFootprintOverride ? 277 : 239)}" y="${panelY + panelH - 38}" stroke="none">撤去</text>`,
      ...(retiredBaseFootprintRegions.length > 0 ? [
        `<g data-role="retired-footprint-legend"><rect x="${panelX + 326}" y="${panelY + panelH - 51}" width="28" height="11" fill="url(#plan-retired-footprint-hatch)" stroke="#758680"/><text x="${panelX + 361}" y="${panelY + panelH - 38}" stroke="none">下階屋根</text></g>`,
      ] : []),
      `</g>`,
      scheduleScaleWrap?`<text data-role="zone-schedule-scale-footer" data-source-text="${esc(scheduleScaleFull)}" data-safe-right="${panelX+scheduleW-20}" data-line-count="2" x="${panelX+20}" y="${panelY+panelH-24}" font-size="${MIN_PRINT_TEXT}" fill="#697670"><tspan x="${panelX+20}" y="${panelY+panelH-24}">${esc(scheduleScaleLead)}</tspan><tspan x="${panelX+20}" y="${panelY+panelH-8}">${esc(scheduleScaleSecond)}</tspan></text>`:
      `<text x="${panelX + 20}" y="${panelY + panelH - 14}" font-size="${MIN_PRINT_TEXT}" fill="#697670">尺度 ${drawingScale.label}${drawingScale.mode === 'jis' ? '（A3 100%）' : '（縮尺バー参照）'} · 入口側を下 · ${activeLevel ? `対象階 ${esc(activeLevel.name)}` : '既定階'} · ${scheduleColumns > 1 ? `${scheduleColumns}列継続` : '全ゾーン'}</text>`,
      `</g>`,
    );
  }

  // Optional registered-size schedule only in verified spare sheet margin. Do not move plan/annotations.
  const registered = fixtures.filter(f=>f.phase!=='demolish'&&(Boolean(f.assetPresetId)||f.kind==='chair'||fixtureMounts.get(f.id)!.mode==='surface'||fixtureMounts.get(f.id)!.mode==='wall'));
  let listedRegisteredCount=0;
  if (showFixtures && showAnnotations && !sidePanelLayout && facadeUsesBottomRail && !hasLevelFootprintOverride && footprintRegions.length===1 && footprintRegions[0]!.holes.length===0) {
    const occupiedWorld = [
      ...fixtures.map(fixtureBounds),
      ...zones.map(z=>polygonBounds(zonePolygon(z))),
      ...zoneLabelLayouts.map(z=>z.placement.rect),
      ...accessibilityClearanceBlockers,
      ...obstacles.map(o=>({x:o.x,y:o.y,width:o.width,depth:o.depth})),
      ...walls.map(w=>polygonBounds(orientedSegmentRect(w.start,w.end,Math.max(.04,w.thickness)))),
    ];
    const occupiedRight=Math.max(footprintRight,rightmostZoneLeaderPx,...occupiedWorld.map(r=>sx(r.x+r.width)));
    const panelX=Math.ceil(occupiedRight+18), panelW=VIEW_W-MARGIN-panelX;
    const panelY=plotTop+40, maxPanelBottom=plotBottom-12;
    if(registered.length && panelW>=240){
      const priority=(f:Fixture)=> f.kind==='chair'||isTableOnlyFixture(f)||fixtureMounts.get(f.id)!.mode==='surface'||fixtureMounts.get(f.id)!.mode==='wall'?0:1;
      const candidates=[...registered].sort((a,b)=>priority(a)-priority(b)||a.id.localeCompare(b.id));
      // Quantity groups describe the entered dimensions and mounting identity, not a
      // manufacturer certification or a particular rendered asset revision.
      const groups=new Map<string,Fixture[]>();
      for(const f of candidates){
        const customType=f.assetPresetId||f.kind==='chair'?null:f.fixtureTypeId??null;
        const mount=fixtureMounts.get(f.id)!;
        const key=JSON.stringify([f.kind,f.assetPresetId??null,customType,f.manufacturer??null,f.model??null,(!f.manufacturer||!f.model)?f.name:null,f.width,f.depth,f.height??null,mount.mode,mount.hostId,mount.hostSide,mount.validWallHost,mount.referenceBaseMm,f.supportFixtureId??null,f.phase??'new']);
        const group=groups.get(key);if(group)group.push(f);else groups.set(key,[f]);
      }
      const rows:string[]=[];let visibleCount=0;
      let y=panelY+44;
      for(const members of groups.values()){
        const f=members[0]!;
        const mount=fixtureMounts.get(f.id)!;
        const name=[f.manufacturer,f.model].filter(Boolean).join(' ')||f.name||f.assetPresetId||f.kind;
        const ssu1=ssu1DrawingReference(f,mount);
        const dims=`W${fixtureAuthoredMm(f.width)} × D${agvDrawingReference(f)?(agvDrawingReference(f)?.depthMm??Math.round(f.depth*1000)):fixtureAuthoredMm(f.depth)} × H${ssu1?(ssu1.heightMm??'未設定'):f.height!==undefined&&Number.isFinite(f.height)?fixtureAuthoredMm(f.height):'未設定'}${members.length>1?` · ${members.length}点`:''}${f.phase==='existing'?' · 既存':''}`;
        const baseSupport=mount.mode==='wall'?mount.wallText:mount.mode==='surface'?mount.surfaceText:'';
        const mehx=mehxReferences.get(f.id);
        const daikin=daikinReferences.get(f.id);
        const bsm126r=bsm126rDrawingReference(f);
        const frbc=frbcDrawingReference(f);
        const fos=fosDrawingReference(f);
        const vedbo=vedboDrawingReference(f);
        const tre3s=tre3sDrawingReference(f);
        const bw126=bw126DrawingReference(f);
        const cutaway=checkoutCutawayDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const nkb120=nkb120DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const vtb20=vtb20DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mpr3=mpr3DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mrs060=mrs060DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mihl10=mihl10DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mbk4=mbk4DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mrycl06=mrycl06DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const hr120bt=hr120btDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const treNb=treWtNbDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const kzBoard=kzBoardDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const sar350=sar350tvcDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const bs096=bs096DrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const smalltop=checkoutSmalltopDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const mgf18k=mgf18kDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const as25c=as25cDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const checkoutProofer=checkoutProoferDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const bwWidth=bwWidthDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const refrigeration=strictRefrigerationDrawingReference(f,document.fixtureTypes,document.levels.map(l=>l.id),document.assets);
        const ft90=ft90DrawingReference(f);
        const h80=h80DrawingReference(f);
        const okamura6h=okamura6hDrawingReference(f);
        const epd=epdDrawingReference(f);
        const kz=kzDoubleDrawingReference(f);
        const zapA25706=zapA25706DrawingReference(f);
        const byfpMount=ceilingPanelMounts.get(f.id);
        const agv=agvDrawingReference(f);
        const ssc=ssc05msdDrawingReference(f,document.fixtures,mount);
        const cimbali=cimbaliM26DrawingReference(f,document.fixtures,mount);
        const kallax=kallaxDrawingReference(f);
        const wagon=wireWagonDrawingReference(f);
        const jcmc=jcmc310DrawingReference(f);
        const basketStand=basketStandDrawingReference(f);
        const bkw=bkw62kDrawingReference(f);
        const mod2=mod2DrawingReference(f,document.fixtures,mount);
        const cl513=cl513DrawingReference(f);
        const gk=gk2509s3DrawingReference(f);
        const mih=mih02cDrawingReference(f,document.fixtures,mount);
        const jt=jtsb116lhDrawingReference(f);
        const yh=yh650DrawingReference(f);
        const support=cutaway?[baseSupport,checkoutCutawayReferenceNote(cutaway)].filter(Boolean).join(' / '):nkb120?[baseSupport,nkb120ReferenceNote(nkb120)].filter(Boolean).join(' / '):vtb20?[baseSupport,vtb20ReferenceNote(vtb20)].filter(Boolean).join(' / '):mpr3?[baseSupport,mpr3ReferenceNote(mpr3)].filter(Boolean).join(' / '):mrs060?[baseSupport,mrs060ReferenceNote(mrs060)].filter(Boolean).join(' / '):mihl10?[baseSupport,mihl10ReferenceNote(mihl10)].filter(Boolean).join(' / '):mbk4?[baseSupport,mbk4ReferenceNote(mbk4)].filter(Boolean).join(' / '):mrycl06?[baseSupport,mrycl06ReferenceNote(mrycl06)].filter(Boolean).join(' / '):hr120bt?[baseSupport,hr120btReferenceNote(hr120bt)].filter(Boolean).join(' / '):treNb?[baseSupport,treWtNbReferenceNote(treNb)].filter(Boolean).join(' / '):kzBoard?[baseSupport,kzBoardReferenceNote(kzBoard)].filter(Boolean).join(' / '):sar350?[baseSupport,sar350tvcReferenceNote(sar350)].filter(Boolean).join(' / '):bs096?[baseSupport,bs096ReferenceNote(bs096)].filter(Boolean).join(' / '):smalltop?[baseSupport,checkoutSmalltopReferenceNote(smalltop)].filter(Boolean).join(' / '):mgf18k?[baseSupport,mgf18kReferenceNote(mgf18k)].filter(Boolean).join(' / '):as25c?[baseSupport,as25cReferenceNote(as25c)].filter(Boolean).join(' / '):checkoutProofer?[baseSupport,checkoutProoferReferenceNote(checkoutProofer)].filter(Boolean).join(' / '):bwWidth?[baseSupport,bwWidthReferenceNote(bwWidth)].filter(Boolean).join(' / '):refrigeration?[baseSupport,refrigerationReferenceNote(refrigeration)].filter(Boolean).join(' / '):yh?[baseSupport,yh.valid&&mount.validWallHost?YH650_NOTE:YH650_REVIEW_NOTE].filter(Boolean).join(' / '):jt?[baseSupport,jt.valid&&mount.validWallHost?JTSB116LH_NOTE:JTSB116LH_REVIEW_NOTE].filter(Boolean).join(' / '):mih?[baseSupport,mih.valid?MIH02C_NOTE:MIH02C_REVIEW_NOTE].filter(Boolean).join(' / ')+mih02cTopNote(mih.topMm):gk?[baseSupport,gk.valid&&mount.validWallHost?GK2509S3_NOTE:GK2509S3_REVIEW_NOTE].filter(Boolean).join(' / '):cl513?[baseSupport,cl513.valid?CL513_CLOSED_NOTE:CL513_REVIEW_NOTE].filter(Boolean).join(' / '):mod2?[baseSupport,mod2.valid?MOD2_CLOSED_NOTE:MOD2_REVIEW_NOTE].filter(Boolean).join(' / ')+mod2TopNote(mod2.topMm):bkw?[baseSupport,bkw.valid&&mount.validWallHost?BKW62K_OPEN_NOTE:BKW62K_REVIEW_NOTE].filter(Boolean).join(' / '):basketStand?[baseSupport,basketStand.valid?BASKET_STAND_CLOSED_NOTE:BASKET_STAND_REVIEW_NOTE].filter(Boolean).join(' / '):jcmc?[baseSupport,jcmc.valid?JCMC310_CLOSED_NOTE:JCMC310_REVIEW_NOTE].filter(Boolean).join(' / '):wagon?[baseSupport,wagon.valid?WIRE_WAGON_CLOSED_NOTE:WIRE_WAGON_REVIEW_NOTE].filter(Boolean).join(' / '):kallax?[baseSupport,kallax.valid?KALLAX_CLOSED_NOTE:KALLAX_REVIEW_NOTE].filter(Boolean).join(' / '):cimbali?[baseSupport,cimbali.valid?CIMBALI_M26_CLOSED_NOTE:CIMBALI_M26_REVIEW_NOTE].filter(Boolean).join(' / ')+cimbaliM26TopNote(cimbali.topMm):ssc?[baseSupport,ssc.valid?SSC05MSD_CLOSED_NOTE:SSC05MSD_REVIEW_NOTE].filter(Boolean).join(' / ')+ssc05msdTopNote(ssc.topMm):agv?[baseSupport,agv.valid?AGV_CLOSED_NOTE:AGV_REVIEW_NOTE].filter(Boolean).join(' / '):kz?[baseSupport,kz.valid?KZ_DOUBLE_NOTE:KZ_DOUBLE_REVIEW].filter(Boolean).join(' / '):zapA25706?[baseSupport,zapA25706.valid?ZAP_A25706_CLOSED_NOTE:ZAP_A25706_REVIEW_NOTE].filter(Boolean).join(' / '):byfpMount?.byfp?(byfpMount.valid?'天井幾何確認 / FL下端'+byfpMount.baseMm+'mm / 上端'+byfpMount.topMm+'mm・露出8資料':'天井面要確認・露出8資料 / FL未確認'):epd?[baseSupport,epd.valid?EPD_CLOSED_NOTE:EPD_REVIEW_NOTE].filter(Boolean).join(' / '):okamura6h?[baseSupport,okamura6h.valid?OKAMURA6H_CLOSED_NOTE:OKAMURA6H_REVIEW_NOTE].filter(Boolean).join(' / '):h80?[baseSupport,h80.valid?H80_CLOSED_NOTE:H80_REVIEW_NOTE].filter(Boolean).join(' / '):ft90?[baseSupport,ft90.valid?FT90_CLOSED_NOTE:FT90_REVIEW_NOTE].filter(Boolean).join(' / '):bw126?[baseSupport,bw126.valid?BW126_CLOSED_NOTE:BW126_REVIEW_NOTE].filter(Boolean).join(' / '):tre3s?[baseSupport,tre3s.valid?TRE3S_CLOSED_NOTE:TRE3S_REVIEW_NOTE].filter(Boolean).join(' / '):vedbo?[baseSupport,vedbo.valid?VEDBO_CLOSED_NOTE:VEDBO_REVIEW_NOTE].filter(Boolean).join(' / '):fos?[baseSupport,fos.valid?FOS_CLOSED_NOTE:FOS_REVIEW_NOTE].filter(Boolean).join(' / '):frbc?[baseSupport,frbc.valid?FRBC_CLOSED_NOTE:FRBC_REVIEW_NOTE].filter(Boolean).join(' / '):bsm126r?[baseSupport,bsm126r.valid?BSM126R_CLOSED_NOTE:BSM126R_REVIEW_NOTE].filter(Boolean).join(' / '):ssu1?[baseSupport,ssu1.valid?SSU1_CLOSED_NOTE:SSU1_REVIEW_NOTE].filter(Boolean).join(' / ')+ssu1TopNote(ssu1.topMm):daikin?[baseSupport,daikin.valid?DAIKIN_CLOSED_NOTE:DAIKIN_REVIEW_NOTE].filter(Boolean).join(' / '):mehx?[baseSupport,mehx.valid?MEHX_CLOSED_WARNING:MEHX_REVIEW_WARNING].filter(Boolean).join(' / '):billyReferences.get(f.id)?[baseSupport,BILLY_ANCHOR_WARNING].filter(Boolean).join(' / '):baseSupport;
        const lines=[...wrapScheduleText(name,panelW-24,MIN_PRINT_TEXT),...wrapScheduleText(dims,panelW-24,MIN_PRINT_TEXT),...(support?wrapScheduleText(support,panelW-24,MIN_PRINT_TEXT):[])];
        const rowH=lines.length*18+10;
        if(y+rowH>maxPanelBottom-8)break;
        rows.push(`<g data-role="registered-fixture-row" data-fixture-id="${esc(f.id)}" data-fixture-ids="${esc(JSON.stringify(members.map(m=>m.id)))}" data-quantity="${members.length}" data-phase="${f.phase??'new'}" data-fixture-name="${esc(name)}" data-fixture-placement="${mount.mode}">${lines.map((line,i)=>`<text x="${panelX+12}" y="${y+i*18}" font-size="${MIN_PRINT_TEXT}"${i===0?' font-weight="bold"':''} fill="#414c53">${esc(line.text)}</text>`).join('')}</g>`);
        visibleCount+=members.length;y+=rowH;
      }
      listedRegisteredCount=visibleCount;
      if(rows.length)parts.push(`<g data-role="registered-fixture-schedule" data-visible-count="${visibleCount}" data-total-count="${registered.length}" data-visible-group-count="${rows.length}" data-total-group-count="${groups.size}"><rect data-role="registered-fixture-schedule-background" x="${panelX}" y="${panelY}" width="${panelW}" height="${y-panelY+6}" rx="6" fill="#ffffff" stroke="#aeb7b4"/><text x="${panelX+12}" y="${panelY+22}" font-size="${MIN_PRINT_TEXT}" font-weight="bold" fill="#26332d">登録寸法 ${visibleCount}/${registered.length}点${visibleCount===registered.length?`・${rows.length}組`: ''}（mm）</text>${rows.join('')}</g>`);
    }
  }

  // タイトルブロック
  const tbY = titleTop + 10;
  const totalArea = shellArea(project, activeLevelId);
  const countLine=`主通路: ${project.aisleWidth.toFixed(1)}m　ゾーン: ${zones.length}　什器: ${fixtures.length}　壁: ${walls.length}　開口: ${planOpenings.length}　天井: ${ceilings.length}`;
  const csvNote=fixtures.some(f=>fixtureMounts.get(f.id)!.mode==='wall')?'　壁付: 破線投影・什器CSV':listedRegisteredCount<registered.length?'　登録寸法: 什器CSV':'';
  const panelNote=showFixtures&&fixtures.some(f=>f.phase!=='demolish'&&ceilingPanelMounts.has(f.id))?fixtures.some(f=>f.phase!=='demolish'&&ceilingPanelMounts.get(f.id)?.light)?'　天井投影:破線・!要確認':'　天井パネル:破線・!要確認':'';
  const billyWarning=fixtures.some(f=>f.phase!=='demolish'&&!!billyReferences.get(f.id))?'　'+BILLY_ANCHOR_WARNING:'';
  // Mandatory warning must survive optional schedule/margin clipping.
  const h80Warning=fixtures.some(f=>f.phase!=='demolish'&&!!h80DrawingReference(f))?'　'+H80_ANCHOR_WARNING:'';
  const kallaxWarning=fixtures.some(f=>f.phase!=='demolish'&&!!kallaxDrawingReference(f))?'　'+KALLAX_ANCHOR_WARNING:'';
  const bkwWarning=fixtures.some(f=>f.phase!=='demolish'&&!!bkw62kDrawingReference(f))?'　'+BKW62K_ANCHOR_WARNING:'';
  const anchorWarning=billyWarning+h80Warning+kallaxWarning+bkwWarning;
  const anchorOnly=bkwWarning?([billyWarning?'BILLY':'',h80Warning?'H80-5':'',kallaxWarning?'KALLAX':''].filter(Boolean).join(' / ')+(billyWarning||h80Warning||kallaxWarning?' / ':''))+BKW62K_ANCHOR_WARNING:kallaxWarning?[billyWarning?'BILLY':'',h80Warning?'METOD H80-5':'','KALLAX'].filter(Boolean).join(' / ')+': 壁固定必須・未確認':billyWarning&&h80Warning?'BILLY / METOD H80-5: 壁固定必須・未確認':h80Warning?H80_ANCHOR_WARNING:BILLY_ANCHOR_WARNING;
  const titleCountLine=(anchorWarning?[countLine+csvNote+panelNote+anchorWarning,countLine+anchorWarning,anchorOnly]:[countLine+csvNote+panelNote,countLine+panelNote,countLine+csvNote,countLine]).find(text=>estimateScheduleTextWidth(text,15)+estimateScheduleTextWidth('初期検討用図面（施工・申請用途不可）',MIN_PRINT_TEXT)+24 < VIEW_W-2*MARGIN-40)??(anchorWarning?anchorOnly:countLine);
  // Reserve the right-hand drawing contract and the lower project metadata.
  // Normal short names retain their original 24 px title. Long names wrap
  // within the left title cell instead of covering the drawing number/scale.
  const titleNameWidth = VIEW_W - 2 * MARGIN - 40 - 440;
  const titleNameX = MARGIN + 20;
  const titleNameLayout = (() => {
    if (estimateScheduleTextWidth(project.name, 24) <= titleNameWidth) {
      return { fontSize: 24, firstY: tbY + 34, step: 0, lines: [project.name], truncated: false };
    }
    const medium = wrapScheduleText(project.name, titleNameWidth, 18);
    if (medium.length <= 2) {
      let lines = medium.map(line => line.text);
      // Continuous Japanese titles otherwise fill the first line and leave an
      // orphan tail. Prefer an actual Japanese word boundary closest to equal
      // visual widths; never change other scripts, mixed titles, or overflow.
      if (lines.length === 2 && /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〆]+$/u.test(project.name)
        && typeof Intl.Segmenter === 'function') {
        let bestDifference = Math.abs(estimateScheduleTextWidth(lines[0], 18) - estimateScheduleTextWidth(lines[1], 18));
        for (const { index } of new Intl.Segmenter('ja', { granularity: 'word' }).segment(project.name)) {
          if (index <= 0) continue;
          const left = project.name.slice(0, index), right = project.name.slice(index);
          if (!right) continue;
          const leftWidth = estimateScheduleTextWidth(left, 18), rightWidth = estimateScheduleTextWidth(right, 18);
          const difference = Math.abs(leftWidth - rightWidth);
          if (leftWidth <= titleNameWidth && rightWidth <= titleNameWidth && difference < bestDifference) {
            bestDifference = difference;
            lines = [left, right];
          }
        }
      }
      return { fontSize: 18, firstY: tbY + 21, step: 21, lines, truncated: false };
    }
    const small = wrapScheduleText(project.name, titleNameWidth, MIN_PRINT_TEXT);
    const truncated = small.length > 3;
    const lines = small.slice(0, 3).map(line => line.text);
    if (truncated) {
      const last = Array.from(lines[2]);
      while (last.length && estimateScheduleTextWidth(last.join('') + '…', MIN_PRINT_TEXT) > titleNameWidth) last.pop();
      lines[2] = last.join('') + '…';
    }
    return { fontSize: MIN_PRINT_TEXT, firstY: tbY + 15, step: 15, lines, truncated };
  })();

  parts.push(
    `<rect data-role="title-block" x="${MARGIN}" y="${tbY}" width="${VIEW_W - MARGIN * 2}" height="${VIEW_H - tbY - 10}" fill="#ffffff" stroke="#39434a" stroke-width="1.6"/>`,
    titleNameLayout.fontSize === 24 ? `<text x="${MARGIN + 20}" y="${tbY + 34}" font-size="24" font-weight="bold" fill="#1e262b">${esc(project.name)}</text>` : `<text data-role="title-project-name" data-source-text="${esc(project.name)}" data-line-count="${titleNameLayout.lines.length}" data-truncated="${String(titleNameLayout.truncated)}" data-safe-right="${titleNameX + titleNameWidth}" x="${titleNameX}" y="${titleNameLayout.firstY}" font-size="${titleNameLayout.fontSize}" font-weight="bold" fill="#1e262b">${titleNameLayout.lines.map((line, index) => `<tspan data-role="title-project-name-line" x="${titleNameX}" y="${titleNameLayout.firstY + index * titleNameLayout.step}" data-estimated-width="${estimateScheduleTextWidth(line, titleNameLayout.fontSize).toFixed(2)}">${esc(line)}</tspan>`).join('')}</text>`,
    `<text x="${MARGIN + 20}" y="${tbY + 62}" font-size="15" fill="#414c53">${activeLevel ? `対象階: ${esc(activeLevel.name)}（FL ${activeLevel.elevation >= 0 ? '+' : ''}${activeLevel.elevation.toFixed(2)}m）　` : ''}業態: ${storeTypeLabel(project.storeType)}　計画範囲: ${project.frontage.toFixed(1)}m × ${project.depth.toFixed(1)}m（正味 ${formatArea(totalArea)}）</text>`,
    `<text${billyWarning?' data-role="title-billy-anchoring-warning"':h80Warning?' data-role="title-h80-anchoring-warning"':kallaxWarning?' data-role="title-kallax-anchoring-warning"':bkwWarning?' data-role="title-bkw62k-anchoring-warning"':''}${bkwWarning?' data-bkw62k-wall-fixing-required="true" data-bkw62k-reinforcement-required="true"':''}${kallaxWarning?' data-kallax-wall-anchoring-required="true"':''}${h80Warning?' data-h80-wall-anchoring-required="true"':''} x="${MARGIN + 20}" y="${tbY + 86}" font-size="15" fill="${anchorWarning?'#8a4a00':'#414c53'}">${esc(titleCountLine)}</text>`,
    `<text data-role="title-block-drawing-contract" x="${VIEW_W - MARGIN - 20}" y="${tbY + 34}" text-anchor="end" font-size="14" fill="#4f5d57"><tspan data-role="drawing-title">図名 平面図</tspan><tspan> · </tspan><tspan data-role="drawing-number">図番 ${drawingNumber}</tspan><tspan> · </tspan><tspan data-role="drawing-scale">尺度 ${drawingScale.label}</tspan><tspan> · </tspan><tspan data-role="drawing-unit">単位 mm</tspan></text>`,
    `<text x="${VIEW_W - MARGIN - 20}" y="${tbY + 57}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#67727a">floorplan · schema v${document.version} · ${documentTimestamp(document.updatedAt)}</text>`,
    `<text x="${VIEW_W - MARGIN - 20}" y="${tbY + 86}" text-anchor="end" font-size="${MIN_PRINT_TEXT}" fill="#7d878d">初期検討用図面（施工・申請用途不可）</text>`,
  );

  // 凡例
  const kinds = Array.from(new Set(zones.map((zone) => zone.kind)));
  parts.push(`<g font-size="${MIN_PRINT_TEXT}" fill="#414c53">`);
  const legendKinds=kinds.slice(0,10);
  const legendStart=MARGIN+14, legendEnd=VIEW_W-MARGIN-12;
  const minimumCells=legendKinds.map(kind=>23+estimateScheduleTextWidth(zoneKindLabel(kind),MIN_PRINT_TEXT)+8);
  const preferredCells=minimumCells.map(w=>Math.max(118,w));
  const cellWidths=preferredCells.reduce((a,b)=>a+b,0)<=legendEnd-legendStart?preferredCells:minimumCells;
  let legendX=legendStart;
  legendKinds.forEach((kind,index)=>{
    const zone=zones.find(z=>z.kind===kind);
    const label=zoneKindLabel(kind);
    parts.push(
      `<rect data-print-zone-kind="${esc(kind)}" data-print-zone-swatch="footer" x="${legendX}" y="${tbY+93}" width="18" height="18" fill="${safeColor(zone?.color??'#ccc')}" fill-opacity="0.7" stroke="#4c5a52"/>`,
      `<text x="${legendX+23}" y="${tbY+107}">${esc(label)}</text>`,
    );
    legendX+=cellWidths[index]!;
  });
  parts.push('</g>', '</svg>');
  return parts.join('\n');
}

export const PLAN_SVG_SIZE = { width: VIEW_W, height: VIEW_H };
/** Root drawing font stack; the export Worker pre-warms exactly these faces. */
export const PLAN_SVG_FONT_FAMILY = "'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif";
export const PLAN_SVG_PHYSICAL_SIZE = { widthMm: SHEET_WIDTH_MM, heightMm: SHEET_HEIGHT_MM };
