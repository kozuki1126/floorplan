import {checkoutCutawayDrawingReference,checkoutCutawayReferenceNote,checkoutCutawayReferenceMetadata} from './checkoutCutawayDrawingReference';
import { fixtureAuthoredMm, hasFractionalAuthoredMm } from './fixtureAuthoredDimensions';
import {fixtureCsvPositionMetres,fixtureCsvProjectedMm} from './fixtureCsvPrecisionReference';
import {sourceAabbMetadataEnabled,sourceAabbDxfMetadataV2,sourceAabbXdataFieldFits,assertSvgDxfPrecisionOnly} from './fixtureProjectionMetadataV2';
import { DRAFT_JP_FONT_BASE64 } from './floorplanDraftJpFont';
import {splitWallElevationVectors} from './wallElevationVectors';
import { buildWallElevationSvg } from './wallElevationSvg';
import { equipmentNativeCellText,equipmentScheduleEntries,paginateEquipmentTable } from './equipmentSchedule';
import { fixtureDrawingMount } from './fixtureDrawingMount';
import {cimbaliM26DrawingReference,CIMBALI_M26_CLOSED_NOTE,CIMBALI_M26_REVIEW_NOTE,cimbaliM26TopNote} from './cimbaliM26DrawingReference';
import {ssc05msdDrawingReference,SSC05MSD_CLOSED_NOTE,SSC05MSD_REVIEW_NOTE,ssc05msdTopNote} from './ssc05msdDrawingReference';
import {agvDrawingReference,AGV_CLOSED_NOTE,AGV_REVIEW_NOTE} from './agvDrawingReference';
import {kzDoubleDrawingReference,KZ_DOUBLE_NOTE,KZ_DOUBLE_REVIEW} from './kzDoubleDrawingReference';
import {zapA25706DrawingReference,ZAP_A25706_CLOSED_NOTE,ZAP_A25706_REVIEW_NOTE} from './zapA25706DrawingReference';
import {epdDrawingReference,EPD_CLOSED_NOTE,EPD_REVIEW_NOTE} from './epdDrawingReference';
import {okamura6hDrawingReference,OKAMURA6H_CLOSED_NOTE,OKAMURA6H_REVIEW_NOTE} from './okamura6hDrawingReference';
import {mih02cDrawingReference,MIH02C_NOTE,MIH02C_REVIEW_NOTE,mih02cTopNote} from './mih02cDrawingReference';
import { fixtureSpecificationAuditCsvBlob } from './fixtureSpecificationAudit';
import {yh650DrawingReference,YH650_NOTE,YH650_REVIEW_NOTE} from './yh650DrawingReference';
import {jtsb116lhDrawingReference,JTSB116LH_NOTE,JTSB116LH_REVIEW_NOTE} from './jtsb116lhDrawingReference';
import {gk2509s3DrawingReference,GK2509S3_NOTE,GK2509S3_REVIEW_NOTE} from './gk2509s3DrawingReference';
import {cl513DrawingReference,CL513_CLOSED_NOTE,CL513_REVIEW_NOTE} from './cl513DrawingReference';
import {mod2DrawingReference,MOD2_CLOSED_NOTE,MOD2_REVIEW_NOTE,mod2TopNote} from './mod2DrawingReference';
import {bkw62kDrawingReference,BKW62K_OPEN_NOTE,BKW62K_REVIEW_NOTE} from './bkw62kDrawingReference';
import {basketStandDrawingReference,BASKET_STAND_CLOSED_NOTE,BASKET_STAND_REVIEW_NOTE} from './basketStandDrawingReference';
import {jcmc310DrawingReference,JCMC310_CLOSED_NOTE,JCMC310_REVIEW_NOTE} from './jcmc310DrawingReference';
import {wireWagonDrawingReference,WIRE_WAGON_CLOSED_NOTE,WIRE_WAGON_REVIEW_NOTE} from './wireWagonDrawingReference';
import {kallaxDrawingReference,KALLAX_CLOSED_NOTE,KALLAX_REVIEW_NOTE} from './kallaxDrawingReference';
import {h80DrawingReference,H80_CLOSED_NOTE,H80_REVIEW_NOTE} from './h80DrawingReference';
import {as25cDrawingReference,as25cReferenceNote,as25cReferenceMetadata} from './as25cDrawingReference';
import {nkb120DrawingReference,nkb120ReferenceNote,nkb120ReferenceMetadata} from './nkb120DrawingReference';
import {vtb20DrawingReference,vtb20ReferenceNote,vtb20ReferenceMetadata} from './vtb20DrawingReference';
import {mpr3DrawingReference,mpr3ReferenceNote,mpr3ReferenceMetadata} from './mpr3DrawingReference';
import {mrs060DrawingReference,mrs060ReferenceNote,mrs060ReferenceMetadata} from './mrs060DrawingReference';
import {mihl10DrawingReference,mihl10ReferenceNote,mihl10ReferenceMetadata} from './mihl10DrawingReference';
import {mbk4DrawingReference,mbk4ReferenceNote,mbk4ReferenceMetadata} from './mbk4DrawingReference';
import {mrycl06DrawingReference,mrycl06ReferenceNote,mrycl06ReferenceMetadata} from './mrycl06DrawingReference';
import {hr120btDrawingReference,hr120btReferenceNote,hr120btReferenceMetadata} from './hr120btDrawingReference';
import {treWtNbDrawingReference,treWtNbReferenceNote,treWtNbReferenceMetadata} from './treWtNbDrawingReference';
import {kzBoardDrawingReference,kzBoardReferenceNote,kzBoardReferenceMetadata} from './kzBoardDrawingReference';
import {sar350tvcDrawingReference,sar350tvcReferenceNote,sar350tvcReferenceMetadata} from './sar350tvcDrawingReference';
import {bs096DrawingReference,bs096ReferenceNote,bs096ReferenceMetadata} from './bs096DrawingReference';
import {checkoutSmalltopDrawingReference,checkoutSmalltopReferenceNote,checkoutSmalltopReferenceMetadata} from './checkoutSmalltopDrawingReference';
import {mgf18kDrawingReference,mgf18kReferenceNote,mgf18kReferenceMetadata} from './mgf18kDrawingReference';
import {checkoutProoferDrawingReference,checkoutProoferReferenceNote,checkoutProoferReferenceMetadata} from './checkoutProoferDrawingReference';
import {bwWidthDrawingReference,bwWidthReferenceNote,bwWidthReferenceMetadata} from './bwWidthVariantDrawingReference';
import {strictRefrigerationDrawingReference,refrigerationReferenceNote,refrigerationReferenceMetadata} from './strictRefrigerationDrawingReference';
import {ft90DrawingReference,FT90_CLOSED_NOTE,FT90_REVIEW_NOTE} from './ft90DrawingReference';
import {bw126DrawingReference,BW126_CLOSED_NOTE,BW126_REVIEW_NOTE} from './bw126DrawingReference';
import {tre3sDrawingReference,TRE3S_CLOSED_NOTE,TRE3S_REVIEW_NOTE} from './tre3sDrawingReference';
import {vedboDrawingReference,VEDBO_CLOSED_NOTE,VEDBO_REVIEW_NOTE} from './vedboDrawingReference';
import {fosDrawingReference,FOS_CLOSED_NOTE,FOS_REVIEW_NOTE} from './fosDrawingReference';
import {frbcDrawingReference,FRBC_CLOSED_NOTE,FRBC_REVIEW_NOTE} from './frbcDrawingReference';
import {bsm126rDrawingReference,BSM126R_CLOSED_NOTE,BSM126R_REVIEW_NOTE} from './bsm126rDrawingReference';
import {ssu1DrawingReference,SSU1_CLOSED_NOTE,SSU1_REVIEW_NOTE,ssu1TopNote} from './ssu1DrawingReference';
import {daikinDrawingReference,DAIKIN_CLOSED_NOTE,DAIKIN_REVIEW_NOTE} from './daikinDrawingReference';
import {mehxDrawingReference,MEHX_CLOSED_WARNING,MEHX_REVIEW_WARNING} from './mehxDrawingReference';
import { billyDrawingReference } from './billyDrawingReference';
import { qt30hDrawingReference } from './qt30hDrawingReference';
import { mgtxDrawingReference } from './mgtxDrawingReference';
import { sarOpenGlassDrawingReference } from './sarOpenGlassDrawingReference';
import { rftDeckDrawingReference } from './rftDeckDrawingReference';
import { fixtureCeilingDrawingReference } from './fixtureCeilingDrawingReference';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { storeTypeLabel, zoneKindLabel } from '../data/templates';
import { fixtureKindLabel } from '../data/fixtures';
import { obstacleKindLabel } from '../data/obstacles';
import type { AssetModel, FloorplanDocument, Opening, Point, StoreProject, ValidationResult, VerticalConnection, Wall } from '../types';
import { getAssetBlob } from './assetStore';
import { sniffImageMime, validateAssetSize, validateGlbStructure } from './assetValidation';
import { findZoneLabelCenter, fixtureBounds, fixturePolygon, polygonBounds, rectInsidePolygon, rectsOverlap, resolveProjectFootprintRegions2D, shellArea, zoneArea, zonePolygon, type Rect } from './geometry';
import { buildOpeningPlanGeometry } from './openingGeometry2D';
import { deriveExteriorOpeningPlans2D } from './storefrontPlan2D';
import { PLAN_SVG_PHYSICAL_SIZE, PLAN_SVG_SIZE, type PlanSvgOptions } from './planSvg';
import { buildDrawingPdfAsync, buildPlanSvgAsync, type OwnA3TimeoutCapture } from './planSvgAsync';
import {canonicalDocumentJson,RawShapeRecorder,A3_RECOVERY_CAPTURE_MAX,type CapturedCanonical} from './a3RecoveryCanonicalSource';
import type {RecoveryRasterInput} from './a3RecoveryRasterCore';
import { validateDesignScope } from './validate';
import { deriveVerticalConnectionDesign } from './verticalCirculationDesign';
import { resolveVerticalPlanDiagnosticMm, resolveVerticalPlanGeometryMm, type VerticalPlanGeometryMm, type VerticalPlanPolygonMm } from './verticalPlanGeometry2D';
import { deriveFacadeDesign, facadeStoreyRoleForLevel } from './facadeDesign';
import { deriveFacadeAssembly, facadeOpeningIntervalsFromPlans } from './facadeAssembly';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const FALLBACK_EXPORT_INSTANT = '2000-01-01T00:00:00.000Z';

function exportDate(value: string | Date): Date {
  const parsed = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : new Date(FALLBACK_EXPORT_INSTANT);
}

function exportTimestamp(value: string): string {
  const date = exportDate(value);
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${jst.getUTCFullYear()}/${pad(jst.getUTCMonth() + 1)}/${pad(jst.getUTCDate())} ${pad(jst.getUTCHours())}:${pad(jst.getUTCMinutes())}:${pad(jst.getUTCSeconds())} JST`;
}

function pdfCreationDate(value: string): string {
  const source = exportDate(value);
  // jsPDF accepts PDF dates from 1970 through 2037. Keep malformed/out-of-range
  // metadata deterministic instead of falling back to the wall clock.
  const date = source.getUTCFullYear() >= 1970 && source.getUTCFullYear() <= 2037
    ? source
    : exportDate(FALLBACK_EXPORT_INSTANT);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `D:${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}+00'00'`;
}

function zipEntryDate(value: string): Date {
  const source = exportDate(value);
  const year = Math.min(2107, Math.max(1980, source.getUTCFullYear()));
  // JSZip writes DOS fields from local Date parts. Constructing a local date from
  // UTC components produces identical archive fields in every host timezone.
  return new Date(
    year,
    source.getUTCMonth(),
    source.getUTCDate(),
    source.getUTCHours(),
    source.getUTCMinutes(),
    source.getUTCSeconds(),
    0,
  );
}

export function fileStem(project: StoreProject, instant: string | Date = new Date()): string {
  const name = project.name.trim().replace(/[\\/:*?"<>|\s]+/g, '_') || 'floorplan';
  return `${name}_${exportDate(instant).toISOString().slice(0, 10)}`;
}

function safePathSegment(value: string, fallback: string): string {
  return value.trim().replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^\.+|\.+$/g, '') || fallback;
}

function buildingFootprintArea(document: Pick<FloorplanDocument, 'project' | 'levels'>): number {
  if (document.levels.length === 0) return shellArea(document.project);
  return document.levels.reduce((total, level) => total + shellArea(document.project, level.id), 0);
}

// ---------- JSON ----------

function deterministicHexId(document: FloorplanDocument, discriminator = 'document', capture?: (data:CapturedCanonical)=>void): string {
  const shape=capture?new RawShapeRecorder():undefined;
  const canonical=canonicalDocumentJson(document,shape);
  if(capture&&shape)try{const ownShapeText=shape.finish();if(ownShapeText&&canonical.length*3<=A3_RECOVERY_CAPTURE_MAX)capture({canonicalText:canonical,ownShapeText});}catch{/* optional sidecar cannot alter ordinary output */}
  const source = `${canonical}\n${discriminator}`;
  const hashes = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35];
  for (let index = 0; index < source.length; index += 1) {
    const code = source.charCodeAt(index);
    hashes.forEach((hash, hashIndex) => {
      hashes[hashIndex] = Math.imul(hash ^ (code + hashIndex * 0x101), 0x01000193) >>> 0;
    });
  }
  return hashes.map((hash) => hash.toString(16).padStart(8, '0')).join('');
}

export type PdfArtifactProfile = 'a3-gray-zoning-preview' | 'a3-vector-dimensions-preview' | 'a3-jis-plan' | 'a3-fit-reference' | 'a4-level-report' | 'a4-building-report' | 'a4-building-equipment-schedule' | 'a3-wall-elevation-raster-preview' | 'a3-wall-elevation-hybrid-preview';

export interface PdfArtifactLineage {
  projectId: string;
  levelId: string;
  levelName: string;
  drawingProfile: PdfArtifactProfile;
  drawingNumber: string;
  revision: string;
  stableIdentity: string;
  fileId: string;
  title: string;
  subject: string;
  keywords: string;
}

export interface PdfLineageWriter {
  setFileId(value: string): unknown;
  setProperties(properties: { title: string; subject: string; keywords: string; creator: string }): unknown;
}

/** Stable scope contract shared by the actual jsPDF writers and ZIP regression tests. */
export function pdfArtifactLineage(
  document: FloorplanDocument,
  drawingProfile: PdfArtifactProfile,
  requestedLevelId?: string,
  capture?: (data:CapturedCanonical)=>void,
): PdfArtifactLineage {
  const buildingScope = drawingProfile === 'a4-building-report' || drawingProfile === 'a4-building-equipment-schedule';
  const level = buildingScope
    ? undefined
    : document.levels.find((candidate) => candidate.id === requestedLevelId)
      ?? document.levels[0];
  const levelId = buildingScope ? 'building' : level?.id ?? requestedLevelId ?? 'default';
  const levelName = buildingScope ? 'all-levels' : level?.name ?? levelId;
  const levelIndex = level ? document.levels.findIndex((candidate) => candidate.id === level.id) : -1;
  const drawingNumber = buildingScope ? 'FP-ALL' : `FP-${String(Math.max(0, levelIndex) + 1).padStart(2, '0')}`;
  const stableIdentity = `floorplan:${document.project.id}:level:${levelId}:profile:${drawingProfile}`;
  const fileId = deterministicHexId(document, stableIdentity, capture);
  const title = `${document.project.name} — ${drawingProfile} — project:${document.project.id} — level:${levelId}`;
  const purpose = drawingProfile === 'a3-jis-plan'
    ? 'JIS-aligned architectural concept drawing; not a certified construction document'
    : drawingProfile === 'a3-fit-reference'
      ? 'Not-to-scale reference plan drawing'
      : drawingProfile === 'a3-vector-dimensions-preview' ? 'Derived A3 concept drawing; checked overall dimension and scale paths and supported measurement labels are native; other content raster, not certified'
      : drawingProfile === 'a3-gray-zoning-preview' ? 'Derived A3 grayscale zoning concept drawing; independent usage symbols, raster output, not a certified construction document'
      : drawingProfile==='a3-wall-elevation-hybrid-preview' ? 'Authored wall elevations with native dimension/frame/scale paths; other content raster; not certified'
      : drawingProfile==='a3-wall-elevation-raster-preview' ? 'Authored wall elevations, scale-preserving A3 raster preview; not a certified construction document'
      : drawingProfile==='a4-building-equipment-schedule' ? 'Whole-building equipment schedule; entered dimensions and reference mounting geometry; not a certified construction document'
      : buildingScope ? 'Whole-building coordinated report' : 'Level plan report';
  const subject = `${purpose}; profile=${drawingProfile}; projectId=${document.project.id}; levelId=${levelId}; drawingNumber=${drawingNumber}; revision=${document.updatedAt}`;
  return {
    projectId: document.project.id,
    levelId,
    levelName,
    drawingProfile,
    drawingNumber,
    revision: document.updatedAt,
    stableIdentity,
    fileId,
    title,
    subject,
    keywords: stableIdentity,
  };
}

export function applyPdfArtifactLineage(
  writer: PdfLineageWriter,
  document: FloorplanDocument,
  drawingProfile: PdfArtifactProfile,
  requestedLevelId?: string,
): PdfArtifactLineage {
  const lineage = pdfArtifactLineage(document, drawingProfile, requestedLevelId);
  writer.setFileId(lineage.fileId);
  writer.setProperties({
    title: lineage.title,
    subject: lineage.subject,
    keywords: lineage.keywords,
    creator: 'floorplan v3.0',
  });
  return lineage;
}

export function jsonBlob(document: FloorplanDocument): Blob {
  return new Blob([canonicalDocumentJson(document)], { type: 'application/json' });
}

// ---------- SVG ----------

export async function svgBlob(document: FloorplanDocument, options: PlanSvgOptions = {}): Promise<Blob> {
  const resolvedOptions = await resolvePlanSvgOptions(document, options);
  return new Blob([await buildPlanSvgAsync(document, resolvedOptions)], { type: 'image/svg+xml' });
}

// ---------- PNG ----------

export async function pngBlob(
  document: FloorplanDocument,
  scale = 1.4,
  options: PlanSvgOptions = {},
): Promise<Blob> {
  assertSvgDxfPrecisionOnly(options);
  const canvas = await renderPlanCanvas(document, scale, options);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encode failed'))), 'image/png');
  });
}

async function renderPlanCanvas(
  floorplan: FloorplanDocument,
  scale: number,
  options: PlanSvgOptions = {},
): Promise<HTMLCanvasElement> {
  assertSvgDxfPrecisionOnly(options);
  const resolvedOptions = await resolvePlanSvgOptions(floorplan, options);
  const svg = await buildPlanSvgAsync(floorplan, resolvedOptions);
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('SVG rasterize failed'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(PLAN_SVG_SIZE.width * scale);
    canvas.height = Math.round(PLAN_SVG_SIZE.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function resolvePlanSvgOptions(
  floorplan: FloorplanDocument,
  options: PlanSvgOptions,
  loadAssetBlob: (key: string) => Promise<Blob | null> = getAssetBlob,
): Promise<PlanSvgOptions> {
  const underlayDataUrls: Record<string, string> = { ...options.underlayDataUrls };
  if (floorplan.viewSettings.layers.underlays !== false) {
    const levelId = options.levelId ?? floorplan.levels[0]?.id;
    const visibleAssetIds = new Set(
      floorplan.underlays
        .filter((underlay) => underlay.visible && (!levelId || underlay.levelId === levelId))
        .map((underlay) => underlay.assetModelId),
    );
    await Promise.all(floorplan.assets.filter((asset) => visibleAssetIds.has(asset.id) && asset.mimeType.startsWith('image/')).map(async (asset) => {
      if (underlayDataUrls[asset.id]) return;
      try {
        const blob = await loadValidatedUnderlayBlob(asset, loadAssetBlob);
        if (blob) underlayDataUrls[asset.id] = await blobToDataUrl(blob, asset.mimeType);
      } catch {
        // 下図Blobが欠損・破損・metadata不一致でも、主要図面の書き出しは継続する。
      }
    }));
  }
  return { ...options, underlayDataUrls };
}

async function loadValidatedUnderlayBlob(
  asset: AssetModel,
  loadAssetBlob: (key: string) => Promise<Blob | null>,
): Promise<Blob | null> {
  if (!asset.storageKey.trim() || !Number.isSafeInteger(asset.byteLength) || asset.byteLength <= 0) return null;
  const blob = await loadAssetBlob(asset.storageKey);
  if (!blob) return null;
  validateAssetSize(blob.size, 'underlay');
  if (blob.size !== asset.byteLength) return null;
  const detectedMime = await sniffImageMime(blob);
  return detectedMime === asset.mimeType ? blob : null;
}

async function blobToDataUrl(blob: Blob, fallbackMimeType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${blob.type || fallbackMimeType};base64,${btoa(binary)}`;
}

async function loadImageFromBlob(blob: Blob, errorMessage: string): Promise<HTMLImageElement> {
  const image = new Image();
  const url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(errorMessage));
      image.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}

// ---------- CSV ----------

const BOM = '\uFEFF';

type LevelExportOptions = Pick<PlanSvgOptions, 'levelId'>;

function fixedExportNumber(value: number, decimals: number, label: string): string {
  if (!Number.isFinite(value)) throw new Error(`${label}が有限数ではないため出力できません`);
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(decimals);
}

function roundedExportInteger(value: number, label: string): string {
  if (!Number.isFinite(value)) throw new Error(`${label}が有限数ではないため出力できません`);
  return String(Math.round(value));
}

function authoredFixtureMm(metres:number,label:string):string {
  const value=fixtureAuthoredMm(metres);
  if(!Number.isFinite(value))throw new Error(`${label}が有限数ではないため出力できません`);
  return String(value);
}

export function zonesCsvBlob(document: FloorplanDocument, options: LevelExportOptions = {}): Blob {
  const { project } = document;
  const zones = options.levelId ? document.zones.filter((zone) => zone.levelId === options.levelId) : document.zones;
  const levelNames = new Map(document.levels.map((level) => [level.id, level.name]));
  const total = options.levelId ? shellArea(project, options.levelId) : buildingFootprintArea(document);
  const rows = [
    ['番号', 'ゾーンID', '階ID', '階名', '名称', '用途', 'X(m)', 'Y(m)', '間口(m)', '奥行(m)', '面積(㎡)', '構成比(%)', '必須', '備考'],
    ...zones.map((zone, index) => [
      String(index + 1),
      zone.id,
      zone.levelId,
      levelNames.get(zone.levelId) ?? zone.levelId,
      zone.name,
      zoneKindLabel(zone.kind),
      fixedExportNumber(zone.x, 3, `ゾーン ${zone.id} のX`),
      fixedExportNumber(zone.y, 3, `ゾーン ${zone.id} のY`),
      fixedExportNumber(zone.width, 3, `ゾーン ${zone.id} の間口`),
      fixedExportNumber(zone.depth, 3, `ゾーン ${zone.id} の奥行`),
      fixedExportNumber(zoneArea(zone), 3, `ゾーン ${zone.id} の面積`),
      fixedExportNumber((zoneArea(zone) / total) * 100, 1, `ゾーン ${zone.id} の構成比`),
      zone.required ? '必須' : '',
      zone.notes,
    ]),
  ];
  return csvBlob(rows);
}

export function fixturesCsvBlob(document: FloorplanDocument, options: LevelExportOptions = {}): Blob {
  const fixtures = options.levelId ? document.fixtures.filter((fixture) => fixture.levelId === options.levelId) : document.fixtures;
  const levelNames = new Map(document.levels.map((level) => [level.id, level.name]));
  const rows = [
    ['番号', '什器ID', '階ID', '階名', '名称', '種別', 'メーカー', '型番', 'X(m)', 'Y(m)', '幅(mm)', '奥行(mm)', '高さ(mm)', '回転(度)', '寸法ソース', '設置方式', '支持什器ID', '壁ID', '壁名', '壁側', 'FL下端参考(mm)', '壁付ホスト状態', '載置支持状態', 'XY位置基準', '平面投影Xmin(mm)', '平面投影Ymin(mm)', '平面投影X幅(mm)', '平面投影Y幅(mm)'],
    ...fixtures.map((fixture, index) => {
      const level=document.levels.find(l=>l.id===fixture.levelId);
      const mount=fixtureDrawingMount(fixture,document.fixtures,document.walls,document.ceilings,level?.height??document.project.ceilingHeight,document.openings);
      const ceiling=fixtureCeilingDrawingReference(fixture,level?.height??NaN,document.ceilings);
      // Existing CSV schema and legacy ceiling rows are unchanged. New XFX
      // only gains an independently gated geometric FL; invalid is empty.
      const referenceBaseMm=ceiling?.light||ceiling?.byfp?ceiling.baseMm:mount.referenceBaseMm;
      const projected=fixtureBounds(fixture);
      const ssu1=ssu1DrawingReference(fixture,mount),agv=agvDrawingReference(fixture),ssc=ssc05msdDrawingReference(fixture,document.fixtures,mount),cimbali=cimbaliM26DrawingReference(fixture,document.fixtures,mount),mod2=mod2DrawingReference(fixture,document.fixtures,mount);
      return [
      String(index + 1),
      fixture.id,
      fixture.levelId,
      levelNames.get(fixture.levelId) ?? fixture.levelId,
      fixture.name,
      fixtureKindLabel(fixture.kind),
      fixture.manufacturer ?? '',
      fixture.model ?? '',
      fixtureCsvPositionMetres(fixture.x, `什器 ${fixture.id} のX`),
      fixtureCsvPositionMetres(fixture.y, `什器 ${fixture.id} のY`),
      authoredFixtureMm(fixture.width, `什器 ${fixture.id} の幅`),
      agv?.depthMm!==null&&agv?.depthMm!==undefined?String(agv.depthMm):agv?roundedExportInteger(fixture.depth * 1000, `什器 ${fixture.id} の奥行`):authoredFixtureMm(fixture.depth, `什器 ${fixture.id} の奥行`),
      ssu1&&ssu1.heightMm!==null?String(ssu1.heightMm):ssu1?roundedExportInteger((fixture.height ?? 0) * 1000, `什器 ${fixture.id} の高さ`):authoredFixtureMm(fixture.height??0, `什器 ${fixture.id} の高さ`),
      fixedExportNumber(fixture.rotation, 3, `什器 ${fixture.id} の回転`).replace(/\.000$/, ''),
      fixture.sourceUrl ?? '',
      mount.mode,
      mount.mode==='surface'?(fixture.supportFixtureId??''):'',
      mount.hostId,mount.hostName,mount.hostSide===null?'':mount.hostSide===1?'左側(+1)':'右側(-1)',
      referenceBaseMm===null?'':String(referenceBaseMm),
      mount.mode==='wall'?(mount.validWallHost?'幾何検証済・参考高さ':'要確認'):'',
      mount.mode==='surface'?(mount.surfaceStatus==='grounded'?'幾何検証済・参考高さ':mount.surfaceStatus==='missing'?'支持未設定・要確認':'支持不成立・要確認'):'',
      '回転前基準矩形左上（X右・Y下、登録幅・奥行は局所軸）'+(mgtxDrawingReference(fixture)?' / 公称参考・前面突出・全占有未確認':'')+(ceiling?.byfp?' / BYFP56D室内露出8mm資料・隠蔽未モデル / '+(ceiling.valid?'天井幾何確認・施工未確認':'天井面未確認'):'')+(yh650DrawingReference(fixture)?' / '+(yh650DrawingReference(fixture)?.valid&&mount.validWallHost?YH650_NOTE:YH650_REVIEW_NOTE):'')+(jtsb116lhDrawingReference(fixture)?' / '+(jtsb116lhDrawingReference(fixture)?.valid&&mount.validWallHost?JTSB116LH_NOTE:JTSB116LH_REVIEW_NOTE):'')+(gk2509s3DrawingReference(fixture)?' / '+(gk2509s3DrawingReference(fixture)?.valid&&mount.validWallHost?GK2509S3_NOTE:GK2509S3_REVIEW_NOTE):'')+(cl513DrawingReference(fixture)?' / '+(cl513DrawingReference(fixture)?.valid?CL513_CLOSED_NOTE:CL513_REVIEW_NOTE):'')+(mih02cDrawingReference(fixture,document.fixtures,mount)?' / '+(mih02cDrawingReference(fixture,document.fixtures,mount)?.valid?MIH02C_NOTE:MIH02C_REVIEW_NOTE)+mih02cTopNote(mih02cDrawingReference(fixture,document.fixtures,mount)?.topMm??null):'')+(mod2?' / '+(mod2.valid?MOD2_CLOSED_NOTE:MOD2_REVIEW_NOTE)+mod2TopNote(mod2.topMm):'')+(cimbali?' / '+(cimbali.valid?CIMBALI_M26_CLOSED_NOTE:CIMBALI_M26_REVIEW_NOTE)+cimbaliM26TopNote(cimbali.topMm):'')+(ssc?' / '+(ssc.valid?SSC05MSD_CLOSED_NOTE:SSC05MSD_REVIEW_NOTE)+ssc05msdTopNote(ssc.topMm):'')+(agvDrawingReference(fixture)?' / '+(agvDrawingReference(fixture)?.valid?AGV_CLOSED_NOTE:AGV_REVIEW_NOTE):'')+(kzDoubleDrawingReference(fixture)?' / '+(kzDoubleDrawingReference(fixture)?.valid?KZ_DOUBLE_NOTE:KZ_DOUBLE_REVIEW):'')+(zapA25706DrawingReference(fixture)?' / '+(zapA25706DrawingReference(fixture)?.valid?ZAP_A25706_CLOSED_NOTE:ZAP_A25706_REVIEW_NOTE):'')+(epdDrawingReference(fixture)?' / '+(epdDrawingReference(fixture)?.valid?EPD_CLOSED_NOTE:EPD_REVIEW_NOTE):'')+(okamura6hDrawingReference(fixture)?' / '+(okamura6hDrawingReference(fixture)?.valid?OKAMURA6H_CLOSED_NOTE:OKAMURA6H_REVIEW_NOTE):'')+(bkw62kDrawingReference(fixture)?' / '+(bkw62kDrawingReference(fixture)?.valid&&mount.validWallHost?BKW62K_OPEN_NOTE:BKW62K_REVIEW_NOTE):'')+(basketStandDrawingReference(fixture)?' / '+(basketStandDrawingReference(fixture)?.valid?BASKET_STAND_CLOSED_NOTE:BASKET_STAND_REVIEW_NOTE):'')+(jcmc310DrawingReference(fixture)?' / '+(jcmc310DrawingReference(fixture)?.valid?JCMC310_CLOSED_NOTE:JCMC310_REVIEW_NOTE):'')+(wireWagonDrawingReference(fixture)?' / '+(wireWagonDrawingReference(fixture)?.valid?WIRE_WAGON_CLOSED_NOTE:WIRE_WAGON_REVIEW_NOTE):'')+(kallaxDrawingReference(fixture)?' / '+(kallaxDrawingReference(fixture)?.valid?KALLAX_CLOSED_NOTE:KALLAX_REVIEW_NOTE):'')+(h80DrawingReference(fixture)?' / '+(h80DrawingReference(fixture)?.valid?H80_CLOSED_NOTE:H80_REVIEW_NOTE):'')+(mbk4DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mbk4ReferenceNote(mbk4DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(mihl10DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mihl10ReferenceNote(mihl10DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(mrs060DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mrs060ReferenceNote(mrs060DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(mpr3DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mpr3ReferenceNote(mpr3DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+vtb20ReferenceNote(vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+checkoutCutawayReferenceNote(checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+nkb120ReferenceNote(nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(mrycl06DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mrycl06ReferenceNote(mrycl06DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(hr120btDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+hr120btReferenceNote(hr120btDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(treWtNbDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+treWtNbReferenceNote(treWtNbDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(kzBoardDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+kzBoardReferenceNote(kzBoardDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(sar350tvcDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+sar350tvcReferenceNote(sar350tvcDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(bs096DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+bs096ReferenceNote(bs096DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(checkoutSmalltopDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+checkoutSmalltopReferenceNote(checkoutSmalltopDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(mgf18kDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+mgf18kReferenceNote(mgf18kDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(as25cDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+as25cReferenceNote(as25cDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(checkoutProoferDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+checkoutProoferReferenceNote(checkoutProoferDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(bwWidthDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+bwWidthReferenceNote(bwWidthDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(strictRefrigerationDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?' / '+refrigerationReferenceNote(strictRefrigerationDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)):'')+(ft90DrawingReference(fixture)?' / '+(ft90DrawingReference(fixture)?.valid?FT90_CLOSED_NOTE:FT90_REVIEW_NOTE):'')+(bw126DrawingReference(fixture)?' / '+(bw126DrawingReference(fixture)?.valid?BW126_CLOSED_NOTE:BW126_REVIEW_NOTE):'')+(tre3sDrawingReference(fixture)?' / '+(tre3sDrawingReference(fixture)?.valid?TRE3S_CLOSED_NOTE:TRE3S_REVIEW_NOTE):'')+(vedboDrawingReference(fixture)?' / '+(vedboDrawingReference(fixture)?.valid?VEDBO_CLOSED_NOTE:VEDBO_REVIEW_NOTE):'')+(fosDrawingReference(fixture)?' / '+(fosDrawingReference(fixture)?.valid?FOS_CLOSED_NOTE:FOS_REVIEW_NOTE):'')+(frbcDrawingReference(fixture)?' / '+(frbcDrawingReference(fixture)?.valid?FRBC_CLOSED_NOTE:FRBC_REVIEW_NOTE):'')+(bsm126rDrawingReference(fixture)?' / '+(bsm126rDrawingReference(fixture)?.valid?BSM126R_CLOSED_NOTE:BSM126R_REVIEW_NOTE):'')+(ssu1?' / '+(ssu1.valid?SSU1_CLOSED_NOTE:SSU1_REVIEW_NOTE)+ssu1TopNote(ssu1.topMm):'')+(daikinDrawingReference(fixture)?' / '+(daikinDrawingReference(fixture)?.valid?DAIKIN_CLOSED_NOTE:DAIKIN_REVIEW_NOTE):'')+(mehxDrawingReference(fixture)?' / '+(mehxDrawingReference(fixture)?.valid?MEHX_CLOSED_WARNING:MEHX_REVIEW_WARNING):'')+(billyDrawingReference(fixture)?' / BILLY壁固定必須・固定未確認':''),
      fixtureCsvProjectedMm(projected.x*1000,`什器 ${fixture.id} の投影Xmin`),
      fixtureCsvProjectedMm(projected.y*1000,`什器 ${fixture.id} の投影Ymin`),
      fixtureCsvProjectedMm(projected.width*1000,`什器 ${fixture.id} の投影X幅`),
      fixtureCsvProjectedMm(projected.depth*1000,`什器 ${fixture.id} の投影Y幅`),
    ];}),
  ];
  return csvBlob(rows);
}

function csvBlob(rows: string[][]): Blob {
  const text = rows
    .map((row) => row.map((cell) => {
      const safe = /^\s*[=+\-@]/.test(cell) ? `'${cell}` : cell;
      return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    }).join(','))
    .join('\r\n');
  return new Blob([BOM + text], { type: 'text/csv;charset=utf-8' });
}

// ---------- DXF (AutoCAD R12 ASCII) ----------

interface DxfWallFrame {
  start: Point;
  length: number;
  ux: number;
  uy: number;
  nx: number;
  ny: number;
}

interface DxfInterval {
  start: number;
  end: number;
}

function dxfWallFrame(wall: Wall): DxfWallFrame | null {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.001) return null;
  const ux = dx / length;
  const uy = dy / length;
  return { start: wall.start, length, ux, uy, nx: -uy, ny: ux };
}

function dxfFramePoint(frame: DxfWallFrame, distance: number, normalOffset = 0): Point {
  return {
    x: frame.start.x + frame.ux * distance + frame.nx * normalOffset,
    y: frame.start.y + frame.uy * distance + frame.ny * normalOffset,
  };
}

function dxfOpeningCuts(wall: Wall, openings: Opening[]): DxfInterval[] {
  const frame = dxfWallFrame(wall);
  if (!frame) return [];
  const cuts = openings
    .filter((opening) => opening.hostWallId === wall.id)
    .map((opening) => {
      const width = Math.min(Math.max(0.01, opening.width), frame.length);
      const offset = Math.min(frame.length - width / 2, Math.max(width / 2, opening.offset));
      return { start: Math.max(0, offset - width / 2), end: Math.min(frame.length, offset + width / 2) };
    })
    .filter((interval) => interval.end - interval.start > 0.0001)
    .sort((a, b) => a.start - b.start);
  const merged: DxfInterval[] = [];
  cuts.forEach((cut) => {
    const previous = merged.at(-1);
    if (previous && cut.start <= previous.end + 0.0001) previous.end = Math.max(previous.end, cut.end);
    else merged.push({ ...cut });
  });
  return merged;
}

function dxfSolidIntervals(length: number, cuts: DxfInterval[]): DxfInterval[] {
  const solids: DxfInterval[] = [];
  let cursor = 0;
  cuts.forEach((cut) => {
    if (cut.start > cursor + 0.0001) solids.push({ start: cursor, end: cut.start });
    cursor = Math.max(cursor, cut.end);
  });
  if (cursor < length - 0.0001) solids.push({ start: cursor, end: length });
  return solids;
}

function dxfAsciiText(value: string, fallback: string): string {
  const normalized = value.normalize('NFKD').replace(/[\r\n\t]/g, ' ');
  const ascii = normalized
    .replace(/[^\x20-\x7e]+/g, '_')
    .replace(/[^A-Za-z0-9 _.,:;+\-\/@()#]/g, '_')
    .replace(/_+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  const result = /[A-Za-z0-9]/.test(ascii) ? ascii : fallback;
  return result.slice(0, 160);
}

function utf8Hex(value: string): string {
  return [...new TextEncoder().encode(value)]
    .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
    .join('');
}

/**
 * R12 comments are intentionally capped at 160 ASCII characters by dxfAsciiText. Long or Unicode
 * footprint IDs therefore use deterministic UTF-8 hex chunks keyed by a short boundary reference;
 * consumers can reconstruct every identifier without relying on drawing order or truncated labels.
 */
function dxfLosslessBoundaryLineageComments(
  reference: string,
  fields: Readonly<Record<string, string | number>>,
): string[] {
  const comments: string[] = [];
  Object.entries(fields).forEach(([field, rawValue]) => {
    const encoded = utf8Hex(String(rawValue));
    const parts = encoded.match(/.{1,48}/g) ?? [''];
    parts.forEach((part, index) => {
      comments.push(dxfAsciiText(
        `FACADE_BOUNDARY_LINEAGE_V2 REF ${reference} FIELD ${field} ENCODING UTF8HEX PART ${index + 1}/${parts.length} VALUE ${part}`,
        'FACADE_BOUNDARY_LINEAGE_V2',
      ));
    });
  });
  return comments;
}

function dxfLosslessDrawingLineageComments(fields: Readonly<Record<string, string>>): string[] {
  const comments: string[] = [];
  Object.entries(fields).forEach(([field, rawValue]) => {
    const encoded = utf8Hex(rawValue);
    const parts = encoded.match(/.{1,48}/g) ?? [''];
    parts.forEach((part, index) => {
      comments.push(dxfAsciiText(
        `DRAWING_LINEAGE_V1 FIELD ${field} ENCODING UTF8HEX PART ${index + 1}/${parts.length} VALUE ${part}`,
        'DRAWING_LINEAGE_V1',
      ));
    });
  });
  return comments;
}

interface DxfVerticalConnectionPlan {
  connection: VerticalConnection;
  geometry: VerticalPlanGeometryMm;
}

function dxfVerticalConnectionPlan(
  connection: VerticalConnection,
  activeLevelId: string | undefined,
  levels: FloorplanDocument['levels'],
): DxfVerticalConnectionPlan | null {
  const designResult = deriveVerticalConnectionDesign(connection, levels);
  const geometry = resolveVerticalPlanGeometryMm(connection, designResult, activeLevelId, levels);
  return geometry ? { connection, geometry } : null;
}

export function dxfBlob(floorplan: FloorplanDocument, options: Pick<PlanSvgOptions, 'levelId'|'fixtureProjectionMetadata'> = {}): Blob {
  const sourceAabbV2=sourceAabbMetadataEnabled(options.fixtureProjectionMetadata);
  const { project } = floorplan;
  const levelId = options.levelId ?? floorplan.levels[0]?.id;
  const zones = floorplan.zones.filter((zone) => !levelId || zone.levelId === levelId);
  const fixtures = floorplan.fixtures.filter((fixture) => !levelId || fixture.levelId === levelId);
  const obstacles = floorplan.obstacles.filter((obstacle) => !levelId || obstacle.levelId === levelId);
  const walls = floorplan.walls.filter((wall) => !levelId || wall.levelId === levelId);
  const wallIds = new Set(walls.map((wall) => wall.id));
  const openings = floorplan.openings.filter((opening) => wallIds.has(opening.hostWallId));
  const ceilings = floorplan.ceilings.filter((ceiling) => !levelId || ceiling.levelId === levelId);
  const verticalConnections = floorplan.verticalConnections
    .map((connection) => dxfVerticalConnectionPlan(connection, levelId, floorplan.levels))
    .filter((plan): plan is DxfVerticalConnectionPlan => plan !== null);
  const verticalDiagnostics = floorplan.verticalConnections.flatMap((connection) => {
    const designResult = deriveVerticalConnectionDesign(connection, floorplan.levels);
    const diagnostic = resolveVerticalPlanDiagnosticMm(connection, designResult, levelId, floorplan.levels);
    return diagnostic ? [{ connection, diagnostic }] : [];
  });
  const level = floorplan.levels.find((candidate) => candidate.id === levelId) ?? floorplan.levels[0];
  const exteriorOpeningPlans = deriveExteriorOpeningPlans2D({
    project,
    zones,
    walls,
    openings,
    levelId,
  });
  const lines: string[] = [];
  const push = (...values: (string | number)[]) => values.forEach((value) => lines.push(String(value)));

  push(
    0, 'SECTION', 2, 'HEADER',
    9, '$ACADVER', 1, 'AC1009',
    9, '$LUNITS', 70, 2,
    9, '$LUPREC', 70, 3,
    0, 'ENDSEC',
  );
  push(999, 'ASCII fallback labels are used for non-ASCII names in AutoCAD R12 output.');
  push(999, 'DRAWING_PROFILE JIS_ALIGNED_ARCHITECTURAL_CONCEPT NOT_CERTIFIED');
  push(999, 'MODEL_SPACE UNITS METRE SCALE 1_TO_1 COORDINATE_PRECISION 0.001M DISPLAY_DIMENSIONS MM');
  if(fixtures.some(f=>agvDrawingReference(f)))push(999,'AGV-G390X ROLE ONLY: FIXTURE COORDINATE PRECISION 0.000001M; OTHER GEOMETRY DEFAULT 0.001M; REGISTERED D MM EXACT; PROJECTION SUMMARY MM ROUNDED');
  push(999, 'R12 COORDINATES 1_UNIT=1_METRE; SET IMPORT SOURCE UNITS TO METRES AND VERIFY INSERT SCALE; AUTO SCALING NOT GUARANTEED');
  push(999, dxfAsciiText(
    `PROJECT_ID ${project.id} LEVEL_ID ${levelId ?? 'default'} PROFILE dxf-r12-model-1-to-1`,
    `PROJECT_ID_UNAVAILABLE LEVEL_ID_${levelId ?? 'default'} PROFILE dxf-r12-model-1-to-1`,
  ));
  dxfLosslessDrawingLineageComments({
    PROJECT_ID: project.id,
    LEVEL_ID: levelId ?? 'default',
    DRAWING_PROFILE: 'dxf-r12-model-1-to-1',
    REVISION: floorplan.updatedAt,
  }).forEach((comment) => push(999, comment));
  push(0, 'SECTION', 2, 'TABLES');
  push(0, 'TABLE', 2, 'LTYPE', 70, 3);
  push(0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0);
  push(0, 'LTYPE', 2, 'DASHED', 70, 0, 3, 'Dashed projection or demolition', 72, 65, 73, 2, 40, 0.3, 49, 0.18, 74, 0, 49, -0.12, 74, 0);
  push(0, 'LTYPE', 2, 'CENTER', 70, 0, 3, 'Center dash dot', 72, 65, 73, 4, 40, 0.45, 49, 0.25, 74, 0, 49, -0.08, 74, 0, 49, 0.04, 74, 0, 49, -0.08, 74, 0);
  push(0, 'ENDTAB');
  // ACI midtones keep editable model layers distinguishable on both dark
  // and light CAD canvases; ACI 7 adapts in common CAD viewers. Keep red
  // reserved for diagnostics/demolition/unverified equipment. Plot styles
  // remain a downstream CAD choice (not a JIS color or lineweight claim).
  const layers: Array<[string, number, string]> = [
    ['SHELL', 7, 'CONTINUOUS'], ['SHELL_VOID', 8, 'CONTINUOUS'], ['ZONE', 95, 'CONTINUOUS'], ['FIXTURE', 153, 'CONTINUOUS'],
    ['FIXTURE_WALL_PROJECTION', 135, 'DASHED'], ['FIXTURE_WALL_UNVERIFIED', 1, 'DASHED'],
    ['FIXTURE_SURFACE', 213, 'CONTINUOUS'], ['FIXTURE_SURFACE_UNVERIFIED', 1, 'DASHED'],
    ['FIXTURE_CEILING_PROJECTION', 8, 'DASHED'],
    ['OBSTACLE', 1, 'CONTINUOUS'], ['CEILING', 8, 'DASHED'], ['WALL_EXISTING', 8, 'CENTER'],
    ['WALL_NEW', 7, 'CONTINUOUS'], ['WALL_DEMOLISH', 1, 'DASHED'], ['WALL_CENTER', 8, 'CENTER'],
    ['OPENING_DOOR', 95, 'CONTINUOUS'], ['OPENING_WINDOW', 135, 'CONTINUOUS'], ['OPENING_PASSAGE', 213, 'CONTINUOUS'],
    ['VERTICAL_STAIR', 95, 'CONTINUOUS'], ['VERTICAL_ELEVATOR', 135, 'CONTINUOUS'], ['VERTICAL_CLEARANCE', 213, 'DASHED'], ['VERTICAL_ANNOTATION', 42, 'CONTINUOUS'],
    ['FACADE', 42, 'CONTINUOUS'], ['FACADE_BAY', 8, 'CENTER'], ['FACADE_AWNING', 213, 'DASHED'],
    ['DIAGNOSTIC', 1, 'CONTINUOUS'],
    ['DIMENSION', 42, 'CONTINUOUS'],
    ['TEXT', 7, 'CONTINUOUS'],
  ];
  push(0, 'TABLE', 2, 'APPID', 70, 1, 0, 'APPID', 2, 'FLOORPLAN', 70, 0, 0, 'ENDTAB');
  push(0, 'TABLE', 2, 'LAYER', 70, layers.length);
  layers.forEach(([name, color, lineType]) => push(0, 'LAYER', 2, name, 70, 0, 62, color, 6, lineType));
  push(0, 'ENDTAB', 0, 'ENDSEC');
  push(0, 'SECTION', 2, 'ENTITIES');

  // DXFはY上向きのため、図面座標(Y下向き)を反転する。
  const fy = (y: number) => project.depth - y;
  // R12 header variables do not carry insertion units. Keep the model-space
  // contract and selected source identities in registered entity XDATA so a
  // normal R12 save can retain them even when group 999 comments are discarded.
  const unitContract:Record<string,string>={MODEL_UNIT:'M',METRES_PER_UNIT:'1',PRECISION_MM:'1',PROFILE:'dxf-r12-model-1-to-1'};
  const xdata=(fields:Readonly<Record<string,string>>)=>{
    push(1001,'FLOORPLAN',1000,'SCHEMA=1');
    let budget=0;
    for(const [field,value] of Object.entries(fields)){
      const encoded=utf8Hex(value);
      // Bounded entity XDATA; long arbitrary names remain in raw 999 / JSON.
      if(!sourceAabbXdataFieldFits(field,encoded.length,budget)){push(1000,`${field}=OMITTED_TOO_LONG`);continue;}
      budget+=encoded.length;
      if(/^[A-Z0-9_.-]+$/.test(value)&&value.length<=64){push(1000,`${field}=${value}`);continue;}
      const parts=encoded.match(/.{1,96}/g)??[''];
      parts.forEach((part,i)=>push(1000,`${field} UTF8HEX ${i+1}/${parts.length} ${part}`));
    }
  };
  // Track the actual exported drawing's upper envelope in CAD coordinates,
  // including exterior dimension/annotation lanes and displaced footprints.
  let highestDrawingY = -Infinity;
  let lowestDrawingY = Infinity;
  let primaryFacadeSchedule:{rows:string[];left:number;width:number}|undefined;
  let rightmostDrawingX = -Infinity;
  const textEnvelopes:{right:number;bottom:number;top:number}[]=[];
  const recordUpperY = (cadY:number) => {
    if(Number.isFinite(cadY))highestDrawingY=Math.max(highestDrawingY,cadY);
  };
  const line = (layer: string, start: Point, end: Point, metadata?:Readonly<Record<string,string>>,precision=3) => {
    if(Number.isFinite(start.x)&&Number.isFinite(end.x))rightmostDrawingX=Math.max(rightmostDrawingX,start.x,end.x);
    const sy=Number(fy(start.y).toFixed(precision)),ey=Number(fy(end.y).toFixed(precision));
    if(Number.isFinite(sy)&&Number.isFinite(ey))lowestDrawingY=Math.min(lowestDrawingY,sy,ey);
    recordUpperY(Number(fy(start.y).toFixed(precision)));
    recordUpperY(Number(fy(end.y).toFixed(precision)));
    push(0, 'LINE', 8, layer, 10, start.x.toFixed(precision), 20, fy(start.y).toFixed(precision), 30, 0, 11, end.x.toFixed(precision), 21, fy(end.y).toFixed(precision), 31, 0);
    if(metadata)xdata(metadata);
  };
  const rect = (layer: string, x: number, y: number, width: number, depth: number) => {
    polyline(layer, [
      { x, y }, { x: x + width, y }, { x: x + width, y: y + depth }, { x, y: y + depth },
    ]);
  };
  function polyline(layer: string, points: Point[], closed = true, metadata?:Readonly<Record<string,string>>,precision=3): void {
    const segmentCount = closed ? points.length : Math.max(0, points.length - 1);
    for (let index = 0; index < segmentCount; index += 1) line(layer, points[index], points[(index + 1) % points.length],index===0?metadata:undefined,precision);
  }
  const text = (layer: string, x: number, y: number, height: number, value: string, fallback: string, alignment?:{center:true;rotation:0|90},metadata?:Readonly<Record<string,string>>) => {
    const label=dxfAsciiText(value,fallback);
    const horizontalReach=alignment?.rotation===90?height*1.5:label.length*height*1.5*(alignment?.center ? .5 : 1);
    // The standard ASCII font's cap height is DXF group 40; reserve 1.5x
    // for ascent, or a conservative half advance for rotated centered text.
    // This keeps the independently placed title above even short dimensions.
    const baseline=Number(fy(y).toFixed(3));
    const ascent=1.5*Number(height.toFixed(3))*(alignment?.rotation===90?Math.max(1,label.length/2):1);
    recordUpperY(baseline+ascent);
    if([x,horizontalReach,baseline,ascent].every(Number.isFinite))textEnvelopes.push({right:x+horizontalReach,bottom:baseline-(alignment?.rotation===90?ascent:height*.5),top:baseline+ascent});
    push(0, 'TEXT', 8, layer, 10, x.toFixed(3), 20, fy(y).toFixed(3), 30, 0, 40, height.toFixed(3), 1, label);
    // R12 baseline-centered TEXT: authoritative second alignment point.
    // Keep the first point equal, too, for lightweight readers.
    if(alignment)push(50,alignment.rotation,72,1,11,x.toFixed(3),21,fy(y).toFixed(3),31,0,73,0);
    if(metadata)xdata(metadata);
  };

  const footprintResolution = resolveProjectFootprintRegions2D(project, levelId);
  const footprintRegions = footprintResolution.ok ? footprintResolution.regions : [];
  if (!footprintResolution.ok) {
    const issueCodes = footprintResolution.issues.map((issue) => issue.code).join(',');
    text(
      'DIAGNOSTIC',
      Number.isFinite(project.frontage) ? project.frontage / 2 : 0,
      Number.isFinite(project.depth) ? project.depth / 2 : 0,
      0.24,
      `FOOTPRINT_REJECTED FAIL_CLOSED ${issueCodes}`,
      'FOOTPRINT_REJECTED FAIL_CLOSED',
    );
  }
  verticalDiagnostics.forEach(({ connection, diagnostic }) => {
    const point = { x: diagnostic.point.xMm / 1_000, y: diagnostic.point.yMm / 1_000 };
    const radius = 0.16;
    line('DIAGNOSTIC', { x: point.x - radius, y: point.y - radius }, { x: point.x + radius, y: point.y + radius });
    line('DIAGNOSTIC', { x: point.x + radius, y: point.y - radius }, { x: point.x - radius, y: point.y + radius });
    text(
      'DIAGNOSTIC',
      point.x + radius + 0.08,
      point.y,
      0.16,
      `VERTICAL_REJECTED FAIL_CLOSED ID ${connection.id} ${diagnostic.issueCodes.join(',')}`,
      `VERTICAL_REJECTED FAIL_CLOSED ID ${connection.id}`,
    );
  });
  footprintRegions.forEach((region) => {
    polyline('SHELL',region.outer,true,{...unitContract,ROLE:'SHELL',REGION_ID:region.id,LEVEL_ID:levelId??'default'});
    region.holes.forEach((hole) => polyline('SHELL_VOID', hole));
  });
  const shellOuterPoints = footprintRegions.flatMap((region) => region.outer);
  if (shellOuterPoints.length >= 3) {
    const minX = Math.min(...shellOuterPoints.map((point) => point.x));
    const maxX = Math.max(...shellOuterPoints.map((point) => point.x));
    const minY = Math.min(...shellOuterPoints.map((point) => point.y));
    const maxY = Math.max(...shellOuterPoints.map((point) => point.y));
    const offset = Math.max(0.55, Math.min(maxX - minX, maxY - minY) * 0.045);
    const tick = Math.max(0.08, offset * 0.18);
    const horizontalY = minY - offset;
    const verticalX = minX - offset;
    line('DIMENSION', { x: minX, y: minY }, { x: minX, y: horizontalY - tick });
    line('DIMENSION', { x: maxX, y: minY }, { x: maxX, y: horizontalY - tick });
    line('DIMENSION', { x: minX, y: horizontalY }, { x: maxX, y: horizontalY });
    line('DIMENSION', { x: minX - tick, y: horizontalY + tick }, { x: minX + tick, y: horizontalY - tick });
    line('DIMENSION', { x: maxX - tick, y: horizontalY + tick }, { x: maxX + tick, y: horizontalY - tick });
    const widthLabel=`WIDTH ${Math.round((maxX - minX) * 1_000)} MM`;
    // If a short dimension's text reaches its end ticks, keep the baseline
    // outside the entire tick lane rather than shifting the measured line.
    const widthGap=widthLabel.length*.15+tick>=(maxX-minX)/2?Math.max(.12,tick+.12):.12;
    text('DIMENSION', (minX + maxX) / 2, horizontalY - widthGap, 0.2, widthLabel, 'WIDTH',{center:true,rotation:0});
    line('DIMENSION', { x: minX, y: minY }, { x: verticalX - tick, y: minY });
    line('DIMENSION', { x: minX, y: maxY }, { x: verticalX - tick, y: maxY });
    line('DIMENSION', { x: verticalX, y: minY }, { x: verticalX, y: maxY });
    line('DIMENSION', { x: verticalX - tick, y: minY - tick }, { x: verticalX + tick, y: minY + tick });
    line('DIMENSION', { x: verticalX - tick, y: maxY - tick }, { x: verticalX + tick, y: maxY + tick });
    // Bottom-to-top reading direction; the whole line of text stays left
    // of the dimension and its outer ticks, not inside the plan footprint.
    text('DIMENSION', verticalX - Math.max(.22,tick+.12), (minY + maxY) / 2, 0.2, `DEPTH ${Math.round((maxY - minY) * 1_000)} MM`, 'DEPTH',{center:true,rotation:90});
  }
  if (level) {
    const facadeResult = deriveFacadeDesign({
      project,
      level,
      walls,
      openings,
      storeyRole: facadeStoreyRoleForLevel(floorplan.levels, level.id),
    });
    if (facadeResult.ok) {
      const design = facadeResult.design;
      const assembly = deriveFacadeAssembly({
        design,
        storeyRole: design.storeyRole,
        actualOpeningIntervals: facadeOpeningIntervalsFromPlans(design, exteriorOpeningPlans),
      });
      const canopyTops = assembly.elements.filter((element) => (
        element.layer === 'canopy' && element.kind === 'canopy-top' && (element.projectionMm ?? 0) > 0
      ));
      const elevation = design.primaryFacadeElevation;
      const edge = design.primaryFacadeEdge;
      const edgeLength = Math.max(0.001, edge.length);
      const tangent = { x: (edge.end.x - edge.start.x) / edgeLength, y: (edge.end.y - edge.start.y) / edgeLength };
      const pointAt = (station: number): Point => ({ x: edge.start.x + tangent.x * station, y: edge.start.y + tangent.y * station });
      // The DXF envelope is a coordinate-bearing export, not only a primary-frontage
      // annotation. Emit every authoritative outer/courtyard edge and retain its
      // integer-mm lineage in R12 comments so downstream parity audits never have
      // to infer an edge from the legacy shell or from drawing order.
      design.facadeElevations.forEach((boundaryElevation, boundaryIndex) => {
        const boundaryEdge = design.edges.find((candidate) => candidate.id === boundaryElevation.edgeId);
        if (!boundaryEdge) return;
        const boundaryReference = `F${String(boundaryIndex).padStart(4, '0')}`;
        line('FACADE',boundaryEdge.start,boundaryEdge.end,{ROLE:'FACADE',REF:boundaryReference,EDGE_ID:boundaryEdge.id,ELEVATION_ID:boundaryElevation.id});
        push(999, dxfAsciiText(
          `FACADE_BOUNDARY ELEV ${boundaryElevation.id} EDGE ${boundaryEdge.id}`,
          'FACADE_BOUNDARY',
        ));
        push(999, dxfAsciiText(
          `FACADE_BOUNDARY_LINEAGE EDGE ${boundaryEdge.id} SET ${boundaryEdge.footprintSetId} REGION ${boundaryEdge.regionId} RING ${boundaryEdge.ringId} ROLE ${boundaryEdge.ringRole.toUpperCase()} INDEX ${boundaryEdge.edgeIndex}`,
          'FACADE_BOUNDARY_LINEAGE',
        ));
        push(999, dxfAsciiText(
          `FACADE_BOUNDARY_MM EDGE ${boundaryEdge.id} START ${boundaryEdge.start.xMm},${boundaryEdge.start.yMm} END ${boundaryEdge.end.xMm},${boundaryEdge.end.yMm} LENGTH ${boundaryEdge.lengthMm}`,
          'FACADE_BOUNDARY_MM',
        ));
        dxfLosslessBoundaryLineageComments(boundaryReference, {
          ELEVATION: boundaryElevation.id,
          EDGE: boundaryEdge.id,
          SET: boundaryEdge.footprintSetId,
          REGION: boundaryEdge.regionId,
          RING: boundaryEdge.ringId,
          ROLE: boundaryEdge.ringRole.toUpperCase(),
          INDEX: boundaryEdge.edgeIndex,
        }).forEach((comment) => push(999, comment));
        push(999, dxfAsciiText(
          `FACADE_BOUNDARY_MM_V2 REF ${boundaryReference} START ${boundaryEdge.start.xMm},${boundaryEdge.start.yMm} END ${boundaryEdge.end.xMm},${boundaryEdge.end.yMm} LENGTH ${boundaryEdge.lengthMm}`,
          'FACADE_BOUNDARY_MM_V2',
        ));
      });
      const primaryCanopyProjection = canopyTops
        .filter((element) => element.elevationId === elevation.id)
        .reduce((maximum, element) => Math.max(maximum, (element.projectionMm ?? 0) / 1_000), 0);
      elevation.bays.slice(1).forEach((bay) => {
        const point = pointAt(bay.startStation);
        line('FACADE_BAY',
          { x: point.x - edge.outwardNormal.x * 0.12, y: point.y - edge.outwardNormal.y * 0.12 },
          { x: point.x + edge.outwardNormal.x * Math.max(0.35, primaryCanopyProjection), y: point.y + edge.outwardNormal.y * Math.max(0.35, primaryCanopyProjection) });
      });
      canopyTops.forEach((canopy) => {
        const canopyElevation = design.facadeElevations.find((candidate) => candidate.id === canopy.elevationId);
        const canopyEdge = canopyElevation
          ? design.edges.find((candidate) => candidate.id === canopyElevation.edgeId)
          : undefined;
        if (!canopyEdge) return;
        const canopyEdgeLength = Math.max(0.001, canopyEdge.length);
        const canopyTangent = {
          x: (canopyEdge.end.x - canopyEdge.start.x) / canopyEdgeLength,
          y: (canopyEdge.end.y - canopyEdge.start.y) / canopyEdgeLength,
        };
        const canopyPointAt = (station: number): Point => ({
          x: canopyEdge.start.x + canopyTangent.x * station,
          y: canopyEdge.start.y + canopyTangent.y * station,
        });
        const start = canopyPointAt(canopy.rect.xMm / 1_000);
        const end = canopyPointAt((canopy.rect.xMm + canopy.rect.widthMm) / 1_000);
        const projection = (canopy.projectionMm ?? 0) / 1_000;
        polyline('FACADE_AWNING', [
          start,
          end,
          { x: end.x + canopyEdge.outwardNormal.x * projection, y: end.y + canopyEdge.outwardNormal.y * projection },
          { x: start.x + canopyEdge.outwardNormal.x * projection, y: start.y + canopyEdge.outwardNormal.y * projection },
        ]);
      });
      // The earlier two machine-ID strings could expand the CAD extents by
      // tens of metres. The primary facade specification remains complete
      // as keyed, lossless ASCII comments; visible data uses a compact
      // coordinate-bearing schedule on its own clear exterior rail.
      const signage = elevation.signBand.enabled ? elevation.signBand.signage : null;
      const renderedSignText = signage?.text.trim() || '';
      const edgeIndex=design.facadeElevations.findIndex(candidate=>candidate.edgeId===edge.id);
      const edgeRef=edgeIndex>=0?`F${String(edgeIndex).padStart(4,'0')}`:'UNRESOLVED';
      const primaryFields:Record<string,string>={
        DESIGN_ID:design.id,REVISION:design.revisionKey,ASSEMBLY:assembly.id,
        STOREY_ROLE:design.storeyRole,EDGE_ID:edge.id,EDGE_REF:edgeRef,
        BAYS:String(elevation.bays.length),GL_PERCENT:String(Math.round(elevation.glazing.targetGlazingRatio*100)),
        CANOPIES:String(canopyTops.length),MATERIAL:design.materials.preset,GLASS:design.materials.glassType,
        SIGN_TEXT:renderedSignText,SIGN_LIGHT:renderedSignText?design.settings.signIllumination:'',
        SIGN_HEIGHT_MM:renderedSignText?String(signage!.requestedLetterHeightMm):'',
        SIGN_FIT_PERMILLE:renderedSignText?String(signage!.fitPermille):'',
      };
      for(const [field,value] of Object.entries(primaryFields)){
        const chunks=utf8Hex(value).match(/.{1,88}/g)??[''];
        chunks.forEach((part,i)=>push(999,`FACADE_PRIMARY_V1 FIELD ${field} PART ${i+1}/${chunks.length} UTF8HEX ${part}`));
      }
      // A short compatibility comment retains the former identifier prefix.
      push(999,dxfAsciiText(`FACADE_ID ${design.id} REV ${design.revisionKey} ASSEMBLY ${assembly.id} EDGE ${edge.id}`,`FACADE_ID ${design.id}`));
      const facadeBounds=polygonBounds(shellOuterPoints);
      const signAscii=dxfAsciiText(renderedSignText,'SEE METADATA');
      const rows=[
        `PRIMARY FACADE / EDGE ${edgeRef} / ${design.storeyRole}`,
        `BAYS ${elevation.bays.length} / GL ${primaryFields.GL_PERCENT}PCT / CANOPIES ${canopyTops.length}`,
        `MATERIAL ${design.materials.preset} / GLASS ${design.materials.glassType}`,
        renderedSignText?`SIGN ${signAscii} / LIGHT-${design.settings.signIllumination}`:'SIGN NONE',
        ...(renderedSignText?[`H${signage!.requestedLetterHeightMm}MM / FIT${signage!.fitPermille}PERMILLE`]:[]),
        `EDGE START (M) X${edge.start.x.toFixed(3)} Y${fy(edge.start.y).toFixed(3)}`,
        `EDGE END (M) X${edge.end.x.toFixed(3)} Y${fy(edge.end.y).toFixed(3)}`,
      ];
      primaryFacadeSchedule={rows,left:facadeBounds.x,width:facadeBounds.width};
    }
  }

  zones.forEach((zone,index)=>polyline('ZONE',zonePolygon(zone),true,{ROLE:'ZONE',KEY:`ZONE_${index+1}`,ZONE_ID:zone.id,NAME:zone.name,LEVEL_ID:zone.levelId}));
  // Keep the authored XY outline exactly as before; non-floor equipment is a
  // separate projection layer rather than masquerading as occupied floor area.
  // A host or support is a geometry check only, not installation approval.
  fixtures.forEach((fixture) => {
    const mount=fixtureDrawingMount(fixture,fixtures,walls,ceilings,level?.height??project.ceilingHeight,openings);
    const authoredLevel=floorplan.levels.find(l=>l.id===fixture.levelId),ceiling=fixtureCeilingDrawingReference(fixture,authoredLevel?.height??NaN,ceilings);
    const light=ceiling?.light?ceiling:null,byfp=ceiling?.byfp?ceiling:null;
    const layer=light||byfp?'FIXTURE_CEILING_PROJECTION':mount.mode==='wall'?(mount.validWallHost?'FIXTURE_WALL_PROJECTION':'FIXTURE_WALL_UNVERIFIED')
      :mount.mode==='surface'?(mount.surfaceStatus==='grounded'?'FIXTURE_SURFACE':'FIXTURE_SURFACE_UNVERIFIED')
      :mount.mode==='ceiling'?'FIXTURE_CEILING_PROJECTION':'FIXTURE';
    const projected=fixtureBounds(fixture);
    const rftDeck=rftDeckDrawingReference(fixture);
    const sar=sarOpenGlassDrawingReference(fixture);
    const mgtx=mgtxDrawingReference(fixture);
    const qt30h=qt30hDrawingReference(fixture);
    const agv=agvDrawingReference(fixture),ssc=ssc05msdDrawingReference(fixture,floorplan.fixtures,mount),cimbali=cimbaliM26DrawingReference(fixture,floorplan.fixtures,mount),mod2=mod2DrawingReference(fixture,floorplan.fixtures,mount);
    const kz=kzDoubleDrawingReference(fixture);
    const zapA25706=zapA25706DrawingReference(fixture);
    const epd=epdDrawingReference(fixture);
    const okamura6h=okamura6hDrawingReference(fixture);
    const mih=mih02cDrawingReference(fixture,floorplan.fixtures,mount);
    const yh=yh650DrawingReference(fixture);
    const jt=jtsb116lhDrawingReference(fixture);
    const gk=gk2509s3DrawingReference(fixture);
    const cl513=cl513DrawingReference(fixture);
    const bkw=bkw62kDrawingReference(fixture);
    const basketStand=basketStandDrawingReference(fixture);
    const jcmc=jcmc310DrawingReference(fixture);
    const wagon=wireWagonDrawingReference(fixture);
    const kallax=kallaxDrawingReference(fixture);
    const h80=h80DrawingReference(fixture);
    const cutaway=checkoutCutawayDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const nkb120=nkb120DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const vtb20=vtb20DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mpr3=mpr3DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mrs060=mrs060DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mihl10=mihl10DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mbk4=mbk4DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mrycl06=mrycl06DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const hr120bt=hr120btDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const treNb=treWtNbDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const kzBoard=kzBoardDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const sar350=sar350tvcDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const bs096=bs096DrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const smalltop=checkoutSmalltopDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const mgf18k=mgf18kDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const as25c=as25cDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const checkoutProofer=checkoutProoferDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const bwWidth=bwWidthDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const refrigeration=strictRefrigerationDrawingReference(fixture,floorplan.fixtureTypes,floorplan.levels.map(l=>l.id),floorplan.assets);
    const ft90=ft90DrawingReference(fixture);
    const bw126=bw126DrawingReference(fixture);
    const tre3s=tre3sDrawingReference(fixture);
    const vedbo=vedboDrawingReference(fixture);
    const fos=fosDrawingReference(fixture);
    const frbc=frbcDrawingReference(fixture);
    const bsm126r=bsm126rDrawingReference(fixture);
    const ssu1=ssu1DrawingReference(fixture,mount);
    const daikin=daikinDrawingReference(fixture);
    const mehx=mehxDrawingReference(fixture);
    const billy=billyDrawingReference(fixture);
    // Preserve the existing 1 µm fixture-dimension/AGV contract and the
    // historical integer-authored position/dimension 3dp profile, including
    // rotated fixtures. Only an explicitly fractional authored XY anchor
    // requires 0.1 mm vertices; 1 mm rounding can expand translated outlines.
    const projectedPolygon=fixturePolygon(fixture);
    const fractionalAnchor=[fixture.x,fixture.y].some(v=>Number.isFinite(v)&&Math.abs(v*1000-Math.round(v*1000))>1e-7);
    const fixturePrecision=agv||hasFractionalAuthoredMm(fixture.width)||hasFractionalAuthoredMm(fixture.depth)?6:fractionalAnchor?4:3;
    polyline(layer,projectedPolygon,true,{ROLE:'FIXTURE',FIXTURE_ID:fixture.id,NAME:fixture.name,LEVEL_ID:fixture.levelId,PLACEMENT:mount.mode,HOST_ID:fixture.hostWallId??'',SUPPORT_ID:fixture.supportFixtureId??'',XY_ANCHOR:'UNROTATED_TOP_LEFT',PLAN_AXES:'X_RIGHT_Y_DOWN',REG_W_MM:String(fixtureAuthoredMm(fixture.width)),REG_D_MM:String(agv?(agv.depthMm??Math.round(fixture.depth*1000)):fixtureAuthoredMm(fixture.depth)),...(!ssu1&&fixture.height!==undefined&&hasFractionalAuthoredMm(fixture.height)?{REG_H_MM:String(fixtureAuthoredMm(fixture.height))}:{}),PLAN_X_MIN_MM:String(Math.round(projected.x*1000)),PLAN_Y_MIN_MM:String(Math.round(projected.y*1000)),PLAN_X_WIDTH_MM:String(Math.round(projected.width*1000)),PLAN_Y_WIDTH_MM:String(Math.round(projected.depth*1000)),...(cl513?{CL513_REFERENCE_STATUS:cl513.valid?'VALID':'NEEDS_REVIEW',CL513_ACTUAL_FIXING:'UNVERIFIED',CL513_TOP_SUPPORT:'NONE',...(cl513.valid?{CL513_CLOSED_DOOR:'YES',CL513_INTERIOR_MODELED:'NO',CL513_OPEN_DOOR_MODELED:'NO',CL513_LOUVERS_DECORATIVE:'YES',CL513_AIRFLOW_VERIFIED:'NO'}:{})}:{}),...(mih?{MIH02C_REFERENCE_STATUS:mih.valid?'VALID':'NEEDS_REVIEW',MIH02C_OPERATION_STATUS:'UNVERIFIED',MIH02C_TOP_SUPPORT:'NONE',MIH02C_FL_TOP_MM:mih.topMm===null?'UNKNOWN':String(mih.topMm),...(mih.valid?{MIH02C_CATALOG_H_MM:'120',MIH02C_FIXED_H_MM:'135',MIH02C_REAR_LIP_H_MM:'15',MIH02C_PLATE_W_MM:'275',MIH02C_PLATE_D_MM:'300'}:{})}:{}),...(mod2?{MOD2_REFERENCE_STATUS:mod2.valid?'VALID':'NEEDS_REVIEW',MOD2_OPERATION_STATUS:'UNVERIFIED',MOD2_TOP_SUPPORT:'NONE',MOD2_FL_TOP_MM:mod2.topMm===null?'UNKNOWN':String(mod2.topMm),...(mod2.valid?{MOD2_HOPPER_DIA_MM:'190',MOD2_HOPPER_H_MM:'200',MOD2_RECEIVER_FL_REFERENCE_MM:'175',MOD2_EMPTY_HOPPER:'YES'}:{})}:{}),...(cimbali?{CIMBALI_REFERENCE_STATUS:cimbali.valid?'VALID':'NEEDS_REVIEW',CIMBALI_ACTUAL_OCCUPIED_EXTENT:'UNVERIFIED',CIMBALI_TOP_SUPPORT:'UNVERIFIED',CIMBALI_FL_TOP_MM:cimbali.topMm===null?'UNKNOWN':String(cimbali.topMm),...(cimbali.valid?{CIMBALI_FIXED_W_MM:'604',CIMBALI_FIXED_D_MM:'600',CIMBALI_FIXED_H_MM:'558',CIMBALI_NOMINAL_D_MM:'547'}:{})}:{}),...(ssc?{SSC_REFERENCE_STATUS:ssc.valid?'VALID':'NEEDS_REVIEW',SSC_ACTUAL_OCCUPIED_EXTENT:'UNVERIFIED',SSC_TOP_SUPPORT:'UNVERIFIED',SSC_FL_TOP_MM:ssc.topMm===null?'UNKNOWN':String(ssc.topMm),...(ssc.valid?{SSC_FIXED_W_MM:'740',SSC_FIXED_D_MM:'625',SSC_FIXED_H_MM:'715',SSC_BODY_W_MM:'680',SSC_BODY_D_MM:'560',SSC_BODY_H_MM:'685'}:{})}:{}),...(agv?{AGV_REFERENCE_STATUS:agv.valid?'VALID':'NEEDS_REVIEW',AGV_COORD_PRECISION_M:'0.000001',AGV_REG_D_PRECISION_MM:'0.000001',AGV_TOP_SUPPORT:'UNVERIFIED',...(agv.valid?{AGV_BODY_D_MM:'460',AGV_CLOSED_D_MM:'474.5',AGV_HANDLE_PROJECTION_MM:'14.5',AGV_INTERIOR_D_MM:'418.5'}:{})}:{}),...(kz?{KZ_DOUBLE_REFERENCE_STATUS:kz.valid?'VALID':'NEEDS_REVIEW',KZ_DOUBLE_TOP_SUPPORT:'UNVERIFIED',...(kz.valid?{KZ_DOUBLE_STAGE_D_MM:'400',KZ_DOUBLE_STAGE_COUNT:'2',KZ_DOUBLE_GRID_SOURCE_PITCH_MM:'50'}:{})}:{}),...(zapA25706?{ZAP_A25706_REFERENCE_STATUS:zapA25706.valid?'VALID':'NEEDS_REVIEW',ZAP_A25706_TOP_SUPPORT:'UNVERIFIED',...(zapA25706.valid?{ZAP_A25706_STANDALONE_W_MM:'925',ZAP_A25706_STANDALONE_D_MM:'515',ZAP_A25706_CATALOGUE_W_MM:'900',ZAP_A25706_CATALOGUE_D_MM:'450',ZAP_A25706_BASE_FL_MM:'110',ZAP_A25706_UPPER_SHELVES:'EXCLUDED'}:{})}:{}),...(epd?{EPD_REFERENCE_STATUS:epd.valid?'VALID':'NEEDS_REVIEW',EPD_TOP_SUPPORT:'UNVERIFIED',...(epd.valid?{EPD_DISPLAY_INNER_H_MM:'272',EPD_DISPLAY_INNER_W_D:'UNVERIFIED',EPD_CLOSED_REFERENCE:'STATIC',EPD_LIGHT_STATE:'OFF_REFERENCE'}:{})}:{}),...(okamura6h?{OKAMURA6H_REFERENCE_STATUS:okamura6h.valid?'VALID':'NEEDS_REVIEW',OKAMURA6H_TOP_SUPPORT:'UNVERIFIED',...(okamura6h.valid?{OKAMURA6H_STANDALONE_W_MM:'1240',OKAMURA6H_CATALOGUE_NOMINAL_W_MM:'1200',OKAMURA6H_LINKED_W_REFERENCE_MM:'1200',OKAMURA6H_SHELF_COUNT:'5',OKAMURA6H_SHELF_POSITIONS:'APPROXIMATE'}:{})}:{}),...(yh?{YH650_REFERENCE_STATUS:yh.valid&&mount.validWallHost?'VALID':'NEEDS_REVIEW',YH650_ACTUAL_FIXING:'UNVERIFIED',YH650_PAPER_FIT:'UNVERIFIED',...(yh.valid?{YH650_SHELF_THICKNESS_MM:'15',YH650_LOCAL_SHELF_BOTTOM_MM:'82',YH650_LOCAL_SHELF_TOP_MM:'97',YH650_SOURCE_SHELF_TOP_FL_MM:'700',YH650_SOURCE_HEIGHT_APPLIED:'NO'}:{})}:{}),...(jt?{JTSB116LH_REFERENCE_STATUS:jt.valid&&mount.validWallHost?'VALID':'NEEDS_REVIEW',JTSB116LH_ACTUAL_FIXING:'UNVERIFIED',JTSB116LH_HAND_CLEARANCE:'UNVERIFIED',...(jt.valid?{JTSB116LH_BODY_D_MM:'219',JTSB116LH_FIXED_D_MM:'221',JTSB116LH_REAR_REFERENCE_MM:'2'}:{})}:{}),...(gk?{GK2509S3_REFERENCE_STATUS:gk.valid&&mount.validWallHost?'VALID':'NEEDS_REVIEW',GK2509S3_ACTUAL_FIXING:'UNVERIFIED',GK2509S3_AIRFLOW_VERIFIED:'NO',...(gk.valid?{GK2509S3_BODY_D_MM:'190',GK2509S3_PROJECTED_D_MM:'215',GK2509S3_REAR_PLATE_REF_MM:'25'}:{})}:{}),...(bkw?{BKW62K_REFERENCE_STATUS:bkw.valid&&mount.validWallHost?'VALID':'NEEDS_REVIEW',BKW62K_WALL_FIXING:'REQUIRED',BKW62K_REINFORCEMENT:'REQUIRED',BKW62K_ACTUAL_MOUNTING:'UNVERIFIED',BKW62K_ACTUAL_SEAT_FL:'UNVERIFIED',...(bkw.valid?{BKW62K_OPEN_D_MM:'280',BKW62K_CLOSED_D_SOURCE_MM:'98',BKW62K_SEAT_FL_SOURCE_MM:'450'}:{})}:{}),...(basketStand?{BASKET_STAND_REFERENCE_STATUS:basketStand.valid?'VALID':'NEEDS_REVIEW',BASKET_STAND_TOP_SUPPORT:'NONE',BASKET_STAND_LOAD_STATUS:'UNVERIFIED',...(basketStand.valid?{BASKET_STAND_QUANTITY:'3',BASKET_STAND_BASKET_W_MM:'290',BASKET_STAND_BASKET_D_MM:'330',BASKET_STAND_BASKET_H_MM:'200',BASKET_STAND_ELEVATION_STATUS:'APPROXIMATE',BASKET_STAND_MESH_DRAWING:'SCHEMATIC'}:{})}:{}),...(jcmc?{JCMC_REFERENCE_STATUS:jcmc.valid?'VALID':'NEEDS_REVIEW',JCMC_ACTUAL_OCCUPIED_EXTENT:'UNVERIFIED',JCMC_TOP_SUPPORT:'NONE',...(jcmc.valid?{JCMC_CLOSED_W_MM:'1104',JCMC_CLOSED_D_MM:'743',JCMC_CLOSED_H_MM:'852',JCMC_BODY_W_MM:'1100',JCMC_BODY_D_MM:'690',JCMC_BODY_H_MM:'716'}:{})}:{}),...(wagon?{WIRE_WAGON_REFERENCE_STATUS:wagon.valid?'VALID':'NEEDS_REVIEW',WIRE_WAGON_ADJUSTMENT_STATUS:'UNVERIFIED',WIRE_WAGON_TOP_SUPPORT:'NONE',...(wagon.valid?{WIRE_WAGON_MAX_DEPTH_MM:'710',WIRE_WAGON_SHELF_FL_REFERENCE_MM:'150',WIRE_WAGON_SHELF_FL_STATUS:'APPROXIMATE',WIRE_WAGON_MESH_DRAWING:'SCHEMATIC'}:{})}:{}),...(kallax?{KALLAX_WALL_ANCHORING:'REQUIRED',KALLAX_ANCHORING_STATUS:'UNVERIFIED',KALLAX_REFERENCE_STATUS:kallax.valid?'VALID':'NEEDS_REVIEW'}:{}),...(h80?{H80_WALL_ANCHORING:'REQUIRED',H80_ANCHORING_STATUS:'UNVERIFIED',H80_RAIL_INCLUDED:'NO',H80_RAIL_INCLUSIVE_D_REFERENCE_MM:'415',H80_REFERENCE_STATUS:h80.valid?'VALID':'NEEDS_REVIEW'}:{}),...checkoutCutawayReferenceMetadata(cutaway),...nkb120ReferenceMetadata(nkb120),...vtb20ReferenceMetadata(vtb20),...mpr3ReferenceMetadata(mpr3),...mrs060ReferenceMetadata(mrs060),...mihl10ReferenceMetadata(mihl10),...mbk4ReferenceMetadata(mbk4),...mrycl06ReferenceMetadata(mrycl06),...hr120btReferenceMetadata(hr120bt),...treWtNbReferenceMetadata(treNb),...kzBoardReferenceMetadata(kzBoard),...sar350tvcReferenceMetadata(sar350),...bs096ReferenceMetadata(bs096),...checkoutSmalltopReferenceMetadata(smalltop),...mgf18kReferenceMetadata(mgf18k),...as25cReferenceMetadata(as25c),...checkoutProoferReferenceMetadata(checkoutProofer),...bwWidthReferenceMetadata(bwWidth),...refrigerationReferenceMetadata(refrigeration),...(ft90?{FT90_REFERENCE_STATUS:ft90.valid?'VALID':'NEEDS_REVIEW',FT90_TOP_SUPPORT:'UNVERIFIED',...(ft90.valid?{FT90_BODY_D_MM:'600',FT90_HANDLE_PROJECTION_MM:'26',FT90_CLOSED_D_MM:'626',FT90_OPEN_D_REFERENCE_MM:'1143',FT90_OPEN_CLEARANCE:'UNVERIFIED'}:{})}:{}),...(bw126?{BW126_REFERENCE_STATUS:bw126.valid?'VALID':'NEEDS_REVIEW',BW126_TOP_SUPPORT:'UNVERIFIED',...(bw126.valid?{BW126_WORKTOP_H_MM:'800',BW126_BACKGUARD_H_MM:'150',BW126_BACKGUARD_D_MM:'60',BW126_FULL_REFERENCE_H_MM:'950',BW126_NOMINAL_DECK_D_MM:'540',BW126_MODEL_FLAT_D_MM:'530'}:{})}:{}),...(tre3s?{TRE3S_REFERENCE_STATUS:tre3s.valid?'VALID':'NEEDS_REVIEW',TRE3S_TOP_SUPPORT:'NONE',...(tre3s.valid?{TRE3S_WORKTOP_H_MM:'850',TRE3S_BACKGUARD_H_MM:'150',TRE3S_BACKGUARD_D_MM:'60',TRE3S_FULL_REFERENCE_H_MM:'1000',TRE3S_BOWL_DEPTH_MM:'280',TRE3S_BOWL_PLAN:'APPROXIMATE',TRE3S_SLAT_W_MM:'250',TRE3S_SLAT_COUNT:'2'}:{})}:{}),...(vedbo?{VEDBO_REFERENCE_STATUS:vedbo.valid?'VALID':'NEEDS_REVIEW',VEDBO_TOP_SUPPORT:'NONE',VEDBO_TABLE_ONLY:'YES',VEDBO_EXPLICIT_SEATS:'0'}:{}),...(fos?{FOS_REFERENCE_STATUS:fos.valid?'VALID':'NEEDS_REVIEW',FOS_TOP_SUPPORT:'NONE',...(fos.valid?{FOS_SINGLE_SIDE:'YES',FOS_UPPER_SHELVES:'2',FOS_BASE_W_MM:'880',FOS_BASE_D_MM:'410',FOS_UPPER_W_MM:'875',FOS_UPPER_D_MM:'360',FOS_SHELF_HEIGHTS:'ILLUSTRATIVE'}:{})}:{}),...(frbc?{FRBC_REFERENCE_STATUS:frbc.valid?'VALID':'NEEDS_REVIEW',FRBC_TOP_SUPPORT:'NONE',...(frbc.valid?{FRBC_STAGE_COUNT_SOURCE:'12',FRBC_INTERNAL_TRAYS_MODELED:'NO',FRBC_OPENING_MODELED:'NO'}:{})}:{}),...(bsm126r?{BSM126R_REFERENCE_STATUS:bsm126r.valid?'VALID':'NEEDS_REVIEW',BSM126R_TOP_SUPPORT:'NONE',...(bsm126r.valid?{BSM126R_WORKTOP_H_MM:'800',BSM126R_BACKGUARD_H_MM:'150',BSM126R_BACKGUARD_D_MM:'60',BSM126R_FULL_REFERENCE_H_MM:'950'}:{})}:{}),...(ssu1?{SSU1_REFERENCE_STATUS:ssu1.valid?'VALID':'NEEDS_REVIEW',...(ssu1.heightMm===null?{}:{REG_H_MM:String(ssu1.heightMm)}),...(ssu1.valid?{SSU1_FIXED_TILT_DEG:'20',SSU1_BASE_W_MM:'150',SSU1_BASE_D_MM:'200'}:{}),SSU1_FL_TOP_MM:ssu1.topMm===null?'UNKNOWN':String(ssu1.topMm)}:{}),...(daikin?{DAIKIN_CLOSED_REFERENCE_STATUS:daikin.valid?'VALID':'NEEDS_REVIEW',DAIKIN_ACTUAL_FIXING_STATUS:'UNVERIFIED',...(daikin.valid?{DAIKIN_CLOSED_BODY_D_MM:'233',DAIKIN_INSTALLED_REFERENCE_D_MM:'235',DAIKIN_OPEN_REFERENCE_D_MM:'414'}:{})}:{}),...(mehx?{MEHX_REFERENCE_STATUS:mehx.valid?'VALID':'NEEDS_REVIEW',MEHX_TOP_SUPPORT:'NONE',...(mehx.valid?{MEHX_NOMINAL_BODY_D_MM:'600',MEHX_CLOSED_REFERENCE_D_MM:'632',MEHX_CLOSED_HANDLE_MM:'32'}:{})}:{}),...(billy?{BILLY_WALL_ANCHORING:'REQUIRED',BILLY_ANCHORING_STATUS:'UNVERIFIED',BILLY_REFERENCE_STATUS:billy.valid?'VALID':'NEEDS_REVIEW'}:{}),...(qt30h?(qt30h.valid?{QT30H_REFERENCE_STATUS:'VALID',QT30H_FIXED_TILT_DEG:'18'}:{QT30H_REFERENCE_STATUS:'NEEDS_REVIEW'}):{}),...(mgtx?{DIMENSION_SCOPE:mgtx.scope,ACTUAL_FRONT_PROJECTION_STATUS:'UNVERIFIED',MGTX_NOMINAL_STATUS:mgtx.valid?'VALID':'NEEDS_REVIEW',...(mgtx.valid?{MGTX_WORK_HEIGHT_MM:'800',MGTX_BACKGUARD_HEIGHT_MM:'200',MGTX_TOP_SUPPORT:'NONE'}:{})}:{}),...(sar?(sar.valid?{SAR_OPEN_TOP_REFERENCE:'VALID',SAR_TOP_SUPPORT:'NONE',SAR_NOMINAL_INNER_W_MM:'1090',SAR_NOMINAL_INNER_D_MM:'697',SAR_TRAY_FLOOR_LOCAL_REFERENCE_MM:'484'}:{SAR_OPEN_TOP_REFERENCE:'NEEDS_REVIEW'}):{}),...(rftDeck?(rftDeck.valid?{RFT_DECK_STATUS:'VALID',RFT_DECK_W_MM:'1200',RFT_DECK_D_MM:'450',RFT_DECK_TOP_MM:'800',RFT_DECK_REAR_OFFSET_MM:'13',RFT_EXCLUDED_HANDLE_MM:'26'}:{RFT_DECK_STATUS:'NEEDS_REVIEW'}):{}),...(byfp?{PROJECTION_PURPOSE:'CEILING_PANEL',CEILING_HOST_STATUS:byfp.valid?'VALID':'NEEDS_REVIEW',FL_BASE_MM:byfp.baseMm===null?'UNKNOWN':String(byfp.baseMm),BYFP_VISIBLE_LIP_MM:'8',BYFP_CONCEALED_MODELED:'NO',BYFP_FL_TOP_MM:byfp.topMm===null?'UNKNOWN':String(byfp.topMm)}:light?{PROJECTION_PURPOSE:'CEILING_LIGHT',CEILING_HOST_STATUS:light.valid?'VALID':'NEEDS_REVIEW',FL_BASE_MM:light.baseMm===null?'UNKNOWN':String(light.baseMm)}:mount.mode==='surface'?{SUPPORT_STATUS:mount.surfaceStatus??'UNKNOWN',FL_BASE_MM:mount.referenceBaseMm===null?'UNKNOWN':String(mount.referenceBaseMm)}:{}),...(sourceAabbV2?sourceAabbDxfMetadataV2(projected,fixturePrecision):{})},fixturePrecision);
    if(byfp){
      const base=byfp.baseMm===null?'UNKNOWN':String(byfp.baseMm),status=byfp.valid?'VALID':'NEEDS_REVIEW';
      push(999,dxfAsciiText(`FIXTURE_MOUNT ID ${fixture.id} LAYER ${layer} CEILING_HOST ${status} FL_BASE_MM ${base} GEOMETRY_ONLY VISIBLE_LIP8`,`FIXTURE_MOUNT LAYER ${layer} CEILING_HOST ${status} FL_BASE_MM ${base} GEOMETRY_ONLY VISIBLE_LIP8`));
    }else if(light){
      const base=light.baseMm===null?'UNKNOWN':String(light.baseMm),status=light.valid?'VALID':'NEEDS_REVIEW';
      push(999,dxfAsciiText(`FIXTURE_MOUNT ID ${fixture.id} LAYER ${layer} CEILING_HOST ${status} FL_BASE_MM ${base} GEOMETRY_ONLY`,`FIXTURE_MOUNT LAYER ${layer} CEILING_HOST ${status} FL_BASE_MM ${base} GEOMETRY_ONLY`));
    }else if(mount.mode==='wall'){
      const base=mount.referenceBaseMm===null?'UNKNOWN':String(mount.referenceBaseMm);
      push(999,dxfAsciiText(`FIXTURE_MOUNT ID ${fixture.id} LAYER ${layer} HOST ${mount.hostId||'UNKNOWN'} SIDE ${mount.hostSide??'UNKNOWN'} FL_BASE_MM ${base} GEOMETRY_ONLY`,`FIXTURE_MOUNT LAYER ${layer} FL_BASE_MM ${base} GEOMETRY_ONLY`));
    }else if(mount.mode==='surface'){
      const base=mount.referenceBaseMm===null?'UNKNOWN':String(mount.referenceBaseMm);
      push(999,dxfAsciiText(`FIXTURE_MOUNT ID ${fixture.id} LAYER ${layer} SUPPORT ${mount.supportId||'UNKNOWN'} FL_BASE_MM ${base} GEOMETRY_ONLY`,`FIXTURE_MOUNT LAYER ${layer} FL_BASE_MM ${base} GEOMETRY_ONLY`));
    }
  });
  obstacles.forEach((obstacle) => {
    rect('OBSTACLE', obstacle.x, obstacle.y, obstacle.width, obstacle.depth);
    line('OBSTACLE', { x: obstacle.x, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.depth });
  });
  ceilings.forEach((ceiling, index) => {
    const points = ceiling.polygon && ceiling.polygon.length >= 3
      ? ceiling.polygon.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }))
      : [
          { x: ceiling.x, y: ceiling.y },
          { x: ceiling.x + ceiling.width, y: ceiling.y },
          { x: ceiling.x + ceiling.width, y: ceiling.y + ceiling.depth },
          { x: ceiling.x, y: ceiling.y + ceiling.depth },
        ];
    polyline('CEILING', points);
    text('TEXT', ceiling.x + 0.12, ceiling.y + 0.28, 0.2, `CEILING_${index + 1} ${ceiling.name} FL+${ceiling.elevation.toFixed(2)}m`, `CEILING_${index + 1} FL+${ceiling.elevation.toFixed(2)}m`);
  });
  walls.forEach((wall) => {
    const phaseLayer = wall.phase === 'demolish' ? 'WALL_DEMOLISH' : wall.phase === 'existing' ? 'WALL_EXISTING' : 'WALL_NEW';
    drawDxfWall(wall, openings, phaseLayer, line);
  });
  openings.forEach((opening) => drawDxfOpening(opening, walls, line, polyline));
  const verticalAnnotationRank = new Map(
    [...verticalConnections]
      .sort((first, second) => first.connection.id.localeCompare(second.connection.id))
      .map((entry, rank) => [entry.connection.id, rank] as const),
  );
  const drawVerticalAnnotation = (
    connection: VerticalConnection,
    point: Point,
    width: number,
    depth: number,
    label: string,
  ) => {
    const rank = verticalAnnotationRank.get(connection.id) ?? 0;
    const side = rank % 4;
    const ring = Math.floor(rank / 4);
    const gap = 0.36 + ring * 0.5;
    const boxWidth = Math.min(7.2, Math.max(3.2, label.length * 0.105));
    const boxDepth = 0.42;
    const halfWidth = width / 2;
    const halfDepth = depth / 2;
    const center = side === 0
      ? { x: point.x, y: point.y - halfDepth - gap - boxDepth / 2 }
      : side === 1
        ? { x: point.x + halfWidth + gap + boxWidth / 2, y: point.y }
        : side === 2
          ? { x: point.x, y: point.y + halfDepth + gap + boxDepth / 2 }
          : { x: point.x - halfWidth - gap - boxWidth / 2, y: point.y };
    const bounds = { x: center.x - boxWidth / 2, y: center.y - boxDepth / 2, width: boxWidth, depth: boxDepth };
    const leaderStart = side === 0
      ? { x: point.x, y: point.y - halfDepth }
      : side === 1
        ? { x: point.x + halfWidth, y: point.y }
        : side === 2
          ? { x: point.x, y: point.y + halfDepth }
          : { x: point.x - halfWidth, y: point.y };
    const leaderEnd = side === 0
      ? { x: point.x, y: bounds.y + bounds.depth }
      : side === 1
        ? { x: bounds.x, y: point.y }
        : side === 2
          ? { x: point.x, y: bounds.y }
          : { x: bounds.x + bounds.width, y: point.y };
    const leaderElbow = side === 0 || side === 2
      ? { x: leaderStart.x, y: leaderEnd.y }
      : { x: leaderEnd.x, y: leaderStart.y };
    line('VERTICAL_ANNOTATION', leaderStart, leaderElbow);
    line('VERTICAL_ANNOTATION', leaderElbow, leaderEnd);
    rect('VERTICAL_ANNOTATION', bounds.x, bounds.y, bounds.width, bounds.depth);
    text('VERTICAL_ANNOTATION', bounds.x + 0.1, bounds.y + 0.28, 0.16, label, `VERTICAL ID ${connection.id}`);
  };
  verticalConnections.forEach(({ connection, geometry }) => {
    const point = { x: geometry.point.xMm / 1_000, y: geometry.point.yMm / 1_000 };
    const width = geometry.envelope.widthMm / 1_000;
    const depth = geometry.envelope.depthMm / 1_000;
    const directionLabel = geometry.travelLabel;
    const metresPoint = (metricPoint: { xMm: number; yMm: number }): Point => ({ x: metricPoint.xMm / 1_000, y: metricPoint.yMm / 1_000 });
    const drawMetricPolygon = (layer: string, metricPolygon: Readonly<VerticalPlanPolygonMm>) => {
      polyline(layer, metricPolygon.polygon.map(metresPoint));
    };

    if (geometry.kind === 'stair') {
      drawMetricPolygon('VERTICAL_STAIR', geometry.envelope);
      if (geometry.intermediateLanding) drawMetricPolygon('VERTICAL_STAIR', geometry.intermediateLanding);
      geometry.flights.forEach((flight) => {
        drawMetricPolygon('VERTICAL_STAIR', flight.footprint);
        flight.treads.forEach((tread) => line('VERTICAL_STAIR', metresPoint(tread.start), metresPoint(tread.end)));
      });
      for (let pathIndex = 1; pathIndex < geometry.direction.path.length; pathIndex += 1) {
        line('VERTICAL_STAIR', metresPoint(geometry.direction.path[pathIndex - 1]), metresPoint(geometry.direction.path[pathIndex]));
      }
      geometry.direction.arrowheads.forEach((head) => {
        const end = metresPoint(head.polygon[0]);
        line('VERTICAL_STAIR', end, metresPoint(head.polygon[1]));
        line('VERTICAL_STAIR', end, metresPoint(head.polygon[2]));
      });
      const flightSummary = geometry.flights
        .map((flight) => `F${flight.index + 1}:N${flight.treadCount}:T${flight.treadMm}:RUN${flight.runMm}`)
        .join(' ');
      drawVerticalAnnotation(
        connection,
        point,
        geometry.envelope.widthMm / 1_000,
        geometry.envelope.depthMm / 1_000,
        `VERTICAL STAIR ID ${connection.id} ${directionLabel} SEG ${geometry.segmentId} W${geometry.envelope.widthMm} D${geometry.envelope.depthMm} R${geometry.totalRiserCount} ${flightSummary} LAND${geometry.landingDepthMm}`,
      );
      return;
    }

    if (geometry.stopKind === 'pass-through') {
      drawMetricPolygon('VERTICAL_ELEVATOR', geometry.envelope);
      line('VERTICAL_ELEVATOR', metresPoint(geometry.envelope.polygon[0]), metresPoint(geometry.envelope.polygon[2]));
      line('VERTICAL_ELEVATOR', metresPoint(geometry.envelope.polygon[1]), metresPoint(geometry.envelope.polygon[3]));
      drawVerticalAnnotation(
        connection,
        point,
        width,
        depth,
        `VERTICAL ELEVATOR SHAFT ID ${connection.id} PASS-THROUGH LEVEL ${geometry.levelId} ${directionLabel} W${geometry.envelope.widthMm} D${geometry.envelope.depthMm}`,
      );
      return;
    }

    drawMetricPolygon('VERTICAL_ELEVATOR', geometry.envelope);
    drawMetricPolygon('VERTICAL_ELEVATOR', geometry.car);
    line('VERTICAL_ELEVATOR', metresPoint(geometry.car.polygon[0]), metresPoint(geometry.car.polygon[2]));
    line('VERTICAL_ELEVATOR', metresPoint(geometry.car.polygon[1]), metresPoint(geometry.car.polygon[3]));
    geometry.doorLeaves.forEach((leaf) => line('VERTICAL_ELEVATOR', metresPoint(leaf.start), metresPoint(leaf.end)));
    drawMetricPolygon('VERTICAL_CLEARANCE', geometry.lobby);
    const carWidth = geometry.car.widthMm / 1_000;
    const carDepth = geometry.car.depthMm / 1_000;
    const doorClearWidth = geometry.doorClearWidthMm / 1_000;
    const frontClearDepth = geometry.lobby.depthMm / 1_000;
    drawVerticalAnnotation(
      connection,
      point,
      width,
      depth,
      `VERTICAL ELEVATOR ID ${connection.id} STOP ${geometry.stopId ?? geometry.levelId} ${directionLabel} W${Math.round(width * 1_000)} D${Math.round(depth * 1_000)} CAR${Math.round(carWidth * 1_000)}x${Math.round(carDepth * 1_000)} DOOR${Math.round(doorClearWidth * 1_000)}x${geometry.doorClearHeightMm} SILL${geometry.sillDepthMm}/GAP${geometry.sillGapMm} PIT${geometry.pitDepthMm} OVR${geometry.overrunHeightMm} CLEAR${Math.round(frontClearDepth * 1_000)}${connection.accessible ? ' ACCESSIBLE' : ''}`,
    );
  });
  // Bounded zone annotation: center fit ASCII text (one or two lines)
  // inside the exact zone polygon, clear of equipment, walls and prior labels.
  // Never decrease cap height below 0.18m. If no fit, preserve zone key/name/
  // area in a separately readable schedule with its model-space bounds.
  const zoneBlockers:Rect[]=[...fixtures.map(fixtureBounds),...obstacles.map(o=>({x:o.x,y:o.y,width:o.width,depth:o.depth})),...walls.map(w=>{
    const b=polygonBounds([w.start,w.end]);return {x:b.x-w.thickness/2,y:b.y-w.thickness/2,width:b.width+w.thickness,depth:b.depth+w.thickness};
  })];
  const deferredZones:{key:string;label:string;bounds:Rect}[]=[];
  const conservativeTextWidth=(value:string,h:number)=>Array.from(value).reduce((n,c)=>n+h*(/[WwMm@#]/.test(c)?1.5:/[ ilI.,:;|]/.test(c) ? .7 : 1.15),0);
  for(const [index,zone] of zones.entries()){
    const key=`ZONE_${index+1}`,area=`${zoneArea(zone).toFixed(1)}m2`;
    const asciiName=dxfAsciiText(zone.name,'').slice(0,Math.max(0,158-key.length-area.length));
    const label=dxfAsciiText(`${key} ${asciiName} ${area}`,`${key} ${area}`);
    // R12 visible text is ASCII; retain exact Unicode name and authored ID
    // in bounded comments keyed by the same on-plan/schedule identifier.
    for(const [field,value] of [['ID',zone.id],['NAME',zone.name]] as const){
      const chunks=utf8Hex(value).match(/.{1,96}/g)??[''];
      chunks.forEach((part,i)=>push(999,`ZONE_META_V1 KEY ${key} FIELD ${field} PART ${i+1}/${chunks.length} UTF8HEX ${part}`));
    }
    const polygon=zonePolygon(zone),bounds=polygonBounds(polygon);
    const place=(rows:string[],h:number)=>{
      const width=Math.max(...rows.map(row=>conservativeTextWidth(row,h)))+.16;
      const rowGap=h*1.9,depth=h*2+.16+(rows.length-1)*rowGap;
      if(width>bounds.width||depth>bounds.depth)return false;
      const nearby=zoneBlockers.filter(blocker=>rectsOverlap(bounds,blocker));
      const preferred=findZoneLabelCenter(zone,nearby,width,depth);
      const rectAt=(point:Point):Rect=>({x:point.x-width/2,y:point.y-depth/2,width,depth});
      const fits=(point:Point)=>{const rect=rectAt(point);return rectInsidePolygon(rect,polygon,0)&&!nearby.some(blocker=>rectsOverlap(rect,blocker));};
      let center:Point|undefined=preferred;
      if(!fits(preferred)){
        // The five-fraction heuristic can miss a narrow clear band between
        // equipment. Probe only the physically possible center domain.
        const candidates:Point[]=[];
        for(let iy=0;iy<=12;iy++)for(let ix=0;ix<=12;ix++)candidates.push({
          x:bounds.x+width/2+(bounds.width-width)*ix/12,
          y:bounds.y+depth/2+(bounds.depth-depth)*iy/12,
        });
        candidates.sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y));
        center=candidates.find(fits);
      }
      if(!center)return false;
      const selected=center;
      rows.forEach((row,i)=>text('TEXT',selected.x,selected.y+(i-(rows.length-1)/2)*rowGap+h*.5,h,row,row,{center:true,rotation:0}));
      zoneBlockers.push(rectAt(selected));return true;
    };
    let placed=false;
    for(const h of [.24,.21,.18]){
      if(place([label],h)||place([key,label.slice(key.length).trim()],h)){placed=true;break;}
    }
    if(!placed){
      // Keep a visible key in the tiny zone when it fits; the external
      // schedule is also coordinate-bearing when even that key cannot fit.
      place([key],.18);
      deferredZones.push({key,label,bounds});
    }
  }
  if(deferredZones.length){
    const railY=Number.isFinite(highestDrawingY)?fy(highestDrawingY)+.3:0;
    // Only text occupying this schedule's vertical band can constrain its
    // horizontal position; long facade text on the opposite rail cannot
    // push the schedule needlessly far away.
    const railTop=fy(railY)+.36,railBottom=fy(railY+deferredZones.length*1.10)-.09;
    const occupiedRight=textEnvelopes.filter(t=>t.top>=railBottom&&t.bottom<=railTop).map(t=>t.right);
    const railX=Math.max(Number.isFinite(rightmostDrawingX)?rightmostDrawingX:project.frontage,...occupiedRight)+.6;
    text('TEXT',railX,railY,.24,'ZONE SCHEDULE - MODEL SPACE METRES','ZONE SCHEDULE');
    deferredZones.forEach(({key,label,bounds},index)=>{
      const coords=`X${bounds.x.toFixed(3)}..${(bounds.x+bounds.width).toFixed(3)} Y${fy(bounds.y+bounds.depth).toFixed(3)}..${fy(bounds.y).toFixed(3)}`;
      text('TEXT',railX,railY+(index*2+1)*.55,.18,label,label);
      text('TEXT',railX,railY+(index*2+2)*.55,.18,`${key} BOUNDS ${coords}`,coords);
    });
  }

  if(primaryFacadeSchedule){
    const schedule=primaryFacadeSchedule;
    // Compute the complete lower envelope, after all physical lines and
    // other text including zone annotations. Only this schedule moves.
    const bottom=Math.min(Number.isFinite(lowestDrawingY)?lowestDrawingY:0,...textEnvelopes.map(t=>t.bottom));
    const maxChars=Math.max(18,Math.min(64,Math.floor(Math.max(5,schedule.width)/(.18*1.5))));
    const rows:string[]=[];
    for(const source of schedule.rows){
      const value=dxfAsciiText(source,'SEE METADATA');
      let current='';
      for(const token of value.split(' ')){
        if(token.length>maxChars){
          if(current){rows.push(current);current='';}
          for(let i=0;i<token.length;i+=maxChars)rows.push(token.slice(i,i+maxChars));
        }else if(current&&current.length+1+token.length>maxChars){rows.push(current);current=token;}
        else current=current?current+' '+token:token;
      }
      if(current)rows.push(current);
    }
    rows.forEach((row,index)=>text('FACADE',schedule.left,fy(bottom-.50-index*.39),.18,row,row));
  }

  // Place the title on a separate exterior top rail after recording all
  // emitted lines and text. The 0.45m baseline gap includes descender room.
  const titleCadY=Number.isFinite(highestDrawingY)?Math.ceil((highestDrawingY+.45)*1000)/1000:fy(-.6);
  const titleX=shellOuterPoints.length?Math.min(...shellOuterPoints.map(p=>p.x)):0;
  text('TEXT', titleX, fy(titleCadY), 0.4, `PROJECT ${project.name} / LEVEL ${level?.name ?? 'DEFAULT'} / ${project.frontage}x${project.depth}m`, `PROJECT / LEVEL_${levelId ?? 'DEFAULT'} / ${project.frontage}x${project.depth}m`,undefined,{...unitContract,ROLE:'DRAWING_TITLE',PROJECT_ID:project.id,LEVEL_ID:levelId??'default',REVISION:floorplan.updatedAt});
  if(fixtures.some(f=>f.phase!=='demolish'&&billyDrawingReference(f))){
    text('TEXT',titleX,fy(titleCadY+.65),.22,'BILLY: WALL ANCHORING REQUIRED BY MAKER / ACTUAL FIXING UNVERIFIED','BILLY WALL ANCHORING REQUIRED - UNVERIFIED',undefined,{ROLE:'BILLY_ANCHORING_WARNING',BILLY_WALL_ANCHORING:'REQUIRED',BILLY_ANCHORING_STATUS:'UNVERIFIED'});
  }

  if(fixtures.some(f=>f.phase!=='demolish'&&h80DrawingReference(f))){
    const billyPresent=fixtures.some(f=>f.phase!=='demolish'&&billyDrawingReference(f));
    text('TEXT',titleX,fy(titleCadY+(billyPresent?1.30:.65)),.22,'METOD H80-5: WALL FIXING REQUIRED / ACTUAL FIXING UNVERIFIED','METOD H80-5 WALL FIXING REQUIRED - UNVERIFIED',undefined,{ROLE:'H80_ANCHORING_WARNING',H80_WALL_ANCHORING:'REQUIRED',H80_ANCHORING_STATUS:'UNVERIFIED'});
  }

  if(fixtures.some(f=>f.phase!=='demolish'&&kallaxDrawingReference(f))){
    const n=Number(fixtures.some(f=>f.phase!=='demolish'&&billyDrawingReference(f)))+Number(fixtures.some(f=>f.phase!=='demolish'&&h80DrawingReference(f)));
    text('TEXT',titleX,fy(titleCadY+.65*(n+1)),.22,'KALLAX: WALL FIXING REQUIRED / ACTUAL FIXING UNVERIFIED','KALLAX WALL FIXING REQUIRED - UNVERIFIED',undefined,{ROLE:'KALLAX_ANCHORING_WARNING',KALLAX_WALL_ANCHORING:'REQUIRED',KALLAX_ANCHORING_STATUS:'UNVERIFIED'});
  }
  if(fixtures.some(f=>f.phase!=='demolish'&&bkw62kDrawingReference(f))){
    const n=Number(fixtures.some(f=>f.phase!=='demolish'&&billyDrawingReference(f)))+Number(fixtures.some(f=>f.phase!=='demolish'&&h80DrawingReference(f)))+Number(fixtures.some(f=>f.phase!=='demolish'&&kallaxDrawingReference(f)));
    text('TEXT',titleX,fy(titleCadY+.65*(n+1)),.22,'BK-W62K: WALL FIXING AND REINFORCEMENT REQUIRED / UNVERIFIED','BK-W62K WALL FIXING REINFORCEMENT REQUIRED - UNVERIFIED',undefined,{ROLE:'BKW62K_ANCHORING_WARNING',BKW62K_WALL_FIXING:'REQUIRED',BKW62K_REINFORCEMENT:'REQUIRED',BKW62K_ACTUAL_MOUNTING:'UNVERIFIED'});
  }
  push(0, 'ENDSEC', 0, 'EOF');
  return new Blob([lines.join('\r\n')], { type: 'application/dxf;charset=us-ascii' });
}

function drawDxfWall(
  wall: Wall,
  openings: Opening[],
  phaseLayer: string,
  line: (layer: string, start: Point, end: Point) => void,
): void {
  const frame = dxfWallFrame(wall);
  if (!frame) return;
  const cuts = dxfOpeningCuts(wall, openings);
  const solids = dxfSolidIntervals(frame.length, cuts);
  const halfThickness = Math.max(0.01, wall.thickness) / 2;
  solids.forEach((solid) => {
    line(phaseLayer, dxfFramePoint(frame, solid.start, -halfThickness), dxfFramePoint(frame, solid.end, -halfThickness));
    line(phaseLayer, dxfFramePoint(frame, solid.start, halfThickness), dxfFramePoint(frame, solid.end, halfThickness));
    line('WALL_CENTER', dxfFramePoint(frame, solid.start), dxfFramePoint(frame, solid.end));
  });
  if (solids.some((solid) => solid.start <= 0.0001)) {
    line(phaseLayer, dxfFramePoint(frame, 0, -halfThickness), dxfFramePoint(frame, 0, halfThickness));
  }
  if (solids.some((solid) => solid.end >= frame.length - 0.0001)) {
    line(phaseLayer, dxfFramePoint(frame, frame.length, -halfThickness), dxfFramePoint(frame, frame.length, halfThickness));
  }
}

function drawDxfOpening(
  opening: Opening,
  walls: Wall[],
  line: (layer: string, start: Point, end: Point) => void,
  polyline: (layer: string, points: Point[], closed?: boolean) => void,
): void {
  const wall = walls.find((candidate) => candidate.id === opening.hostWallId);
  if (!wall) return;
  const geometry = buildOpeningPlanGeometry(wall, opening);
  if (!geometry) return;
  const layer = opening.kind === 'door' ? 'OPENING_DOOR' : opening.kind === 'window' ? 'OPENING_WINDOW' : 'OPENING_PASSAGE';
  geometry.jambCenterlines.forEach((jamb) => line(layer, jamb.start, jamb.end));

  if (geometry.semantics.variant === 'window') {
    geometry.glazingLines.forEach((glazing) => line(layer, glazing.start, glazing.end));
    return;
  }
  if (geometry.semantics.variant === 'passage') return;

  if (geometry.semantics.variant === 'sliding') {
    geometry.slidingTracks.forEach((track) => line(layer, track.start, track.end));
    geometry.slidingPanels.forEach((panel) => line(layer, panel.centerline.start, panel.centerline.end));
    geometry.slidingMotionArrows.forEach((arrow) => line(layer, arrow.start, arrow.end));
    return;
  }

  // Use the same authoritative opening geometry as Editor2D, SVG and ThreePreview.
  // This preserves explicit opensToward independently of the operation label, and
  // keeps double-leaf handing/arc geometry identical across every drawing consumer.
  geometry.leafBodies.forEach((leaf) => line(layer, leaf.centerline.start, leaf.centerline.end));
  geometry.swingArcs.forEach((arc) => polyline(layer, arc.points, false));
}

// ---------- PDF (日本語はCanvas描画で画像化) ----------

/** Direct ordinary A3 UI call only; no other normal/ZIP/preview caller supplies this. */
export interface A3RecoveryOrdinaryCapture extends OwnA3TimeoutCapture {
 captureSource:(input:RecoveryRasterInput,canonical:CapturedCanonical)=>void;
}
/** A3・100%印刷時にSVGの標準尺度を保つ設計図単票。A4帳票PDFと用途を分離する。 */
export async function drawingPdfBlob(
  floorplan: FloorplanDocument,
  options: PlanSvgOptions = {},
  recoveryCapture?: A3RecoveryOrdinaryCapture,
): Promise<Blob> {
  assertSvgDxfPrecisionOnly(options);
  const drawingOptions: PlanSvgOptions = {
    ...options,
    drawingScaleMode: options.drawingScaleMode ?? 'jis',
  };
  if (typeof window !== 'undefined') {
    let captured:CapturedCanonical|undefined;
    const allowCapture=drawingOptions.drawingScaleMode==='jis'?recoveryCapture:undefined;
    const lineage = pdfArtifactLineage(
      floorplan,
      drawingOptions.drawingScaleMode === 'fit' ? 'a3-fit-reference' : 'a3-jis-plan',
      drawingOptions.levelId,
      allowCapture ? value=>{captured=value;} : undefined,
    );
    const creationDate=pdfCreationDate(floorplan.updatedAt);
    const metadata={
      fileId: lineage.fileId,
      title: lineage.title,
      subject: lineage.subject,
      keywords: lineage.keywords,
      creator: 'floorplan v3.0',
    };
    let observer:OwnA3TimeoutCapture|undefined;
    if(allowCapture&&captured)try{allowCapture.captureSource({document:floorplan,options:drawingOptions,creationDate,metadata},captured);observer=allowCapture;}catch{/* preserve ordinary source/result */}
    return observer
      ? buildDrawingPdfAsync(floorplan,drawingOptions,creationDate,metadata,false,false,observer)
      : buildDrawingPdfAsync(floorplan,drawingOptions,creationDate,metadata);
  }
  const pdf = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'landscape', compress: true });
  applyPdfArtifactLineage(
    pdf,
    floorplan,
    drawingOptions.drawingScaleMode === 'fit' ? 'a3-fit-reference' : 'a3-jis-plan',
    drawingOptions.levelId,
  );
  pdf.setCreationDate(pdfCreationDate(floorplan.updatedAt));
  // 2.4x = 約203 dpi。0.13 mm級の細線を1 pixel以上で保持し、JPEGアーティファクトを避ける。
  const canvas = await renderPlanCanvas(floorplan, 2.4, drawingOptions);
  pdf.addImage(
    canvas.toDataURL('image/png'),
    'PNG',
    0,
    0,
    PLAN_SVG_PHYSICAL_SIZE.widthMm,
    PLAN_SVG_PHYSICAL_SIZE.heightMm,
  );
  return pdf.output('blob');
}

/** Separate derived PDF: checked overall dimension and scale paths and supported labels
 * are native PDF objects. Other text, geometry and underlays remain raster.
 */
export async function drawingPdfVectorPreviewBlob(floorplan: FloorplanDocument, options: PlanSvgOptions = {}):Promise<Blob>{
  assertSvgDxfPrecisionOnly(options);
  const drawingOptions:PlanSvgOptions={...options,drawingScaleMode:'jis'};
  const lineage=pdfArtifactLineage(floorplan,'a3-vector-dimensions-preview',drawingOptions.levelId);
  return buildDrawingPdfAsync(floorplan,drawingOptions,pdfCreationDate(floorplan.updatedAt),{
    fileId:lineage.fileId,title:lineage.title,subject:lineage.subject,keywords:lineage.keywords,creator:'floorplan v3.0',
  },true);
}

/** Independent grayscale zoning sheet; use the standard A3 scale, never official drawing lineage. */
export async function drawingPdfGrayPreviewBlob(floorplan: FloorplanDocument, options: PlanSvgOptions = {}):Promise<Blob>{
  assertSvgDxfPrecisionOnly(options);
  const drawingOptions=await resolvePlanSvgOptions(floorplan,{...options,drawingScaleMode:'jis'});
  const lineage=pdfArtifactLineage(floorplan,'a3-gray-zoning-preview',drawingOptions.levelId);
  return buildDrawingPdfAsync(floorplan,drawingOptions,pdfCreationDate(floorplan.updatedAt),{
    fileId:lineage.fileId,title:lineage.title,subject:lineage.subject,keywords:lineage.keywords,creator:'floorplan v3.0',
  },false,true);
}

/** Separate whole-building list: all physical records with paging, not drawing scale. */
export async function equipmentSchedulePdfBlob(floorplan:FloorplanDocument):Promise<Blob>{
  if(typeof document==='undefined')throw new Error('Equipment schedule requires a browser canvas');
  const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
  applyPdfArtifactLineage(pdf,floorplan,'a4-building-equipment-schedule');
  pdf.setCreationDate(pdfCreationDate(floorplan.updatedAt));
  const width=1240,height=1754,canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas 2D context unavailable');
  const font=(size:number,bold=false)=>{ctx.font=`${bold?'700 ':''}${size}px 'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif`;};
  const entries=equipmentScheduleEntries(floorplan);
  const entryById=new Map(entries.map(entry=>[entry.fixtureId,entry]));
  // Preserve the existing raster layout for arbitrary names and wrapped
  // fields; only complete metrology, bounded ASCII IDs and allowed maker/model rows become PDF text.
  let numericTextReady=false;
  try{
    pdf.addFileToVFS('FloorplanDraftJP.ttf',DRAFT_JP_FONT_BASE64);
    pdf.addFont('FloorplanDraftJP.ttf','FloorplanDraftJP','normal');
    numericTextReady=Boolean(pdf.getFontList()['FloorplanDraftJP']?.includes('normal'));
  }catch{numericTextReady=false;}
  const sx=210/width,sy=297/height,fontPt=24*sy*72/25.4;
  font(24,true);
  const pages=paginateEquipmentTable(entries,s=>ctx.measureText(s).width,1120,42,32);
  for(const [pageIndex,page] of pages.entries()){
    if(pageIndex)pdf.addPage('a4','portrait');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#17332d';ctx.fillRect(0,0,width,112);
    ctx.fillStyle='#fff';font(42,true);ctx.fillText('全館什器台帳',60,74);
    font(22);ctx.textAlign='right';ctx.fillText(`${pageIndex+1} / ${pages.length} ページ`,1180,74);ctx.textAlign='left';
    ctx.fillStyle='#26332d';font(28,true);ctx.fillText(floorplan.project.name,60,152,1120);
    font(22);ctx.fillText(`全${entries.length}件（撤去を含む）／ 登録寸法 mm・座標1mm丸め・縮尺なし`,60,188);
    if(pageIndex&&page[0]&&pages[pageIndex-1]?.at(-1)?.fixtureId===page[0].fixtureId){font(18);ctx.fillText(`前ページから継続: ${page[0].fixtureId}`,60,216,1120);}
    if(!page.length){font(24);ctx.fillText('登録什器なし',60,260);}
    const nativeCells:{text:string;x:number;y:number}[]=[];
    for(const [lineIndex,row] of page.entries()){
      const y=252+lineIndex*32;
      if(row.cells.some(cell=>cell.bold)){ctx.fillStyle='#e8efec';ctx.fillRect(56,y-26,1128,31);}
      for(const cell of row.cells){
        const x=cell.column==='right'?636:60;
        const entry=entryById.get(row.fixtureId);
        const mountReview=cell.sourceIndex===5&&entry?.mountNeedsReview===true;
        if(mountReview){
          const cellWidth=cell.column==='full'?1120:544;
          ctx.fillStyle='#fff0cf';ctx.fillRect(x-4,y-25,cellWidth+8,30);
          ctx.fillStyle='#ac6d17';ctx.fillRect(x-7,y-25,3,30);
        }
        const candidate=numericTextReady?equipmentNativeCellText(entry,cell):null;
        if(candidate){
          pdf.setFont('FloorplanDraftJP','normal');pdf.setFontSize(fontPt);
          const cellWidth=cell.column==='full'?1120:544;
          if(pdf.getTextWidth(candidate)<=(cellWidth-6)*sx){nativeCells.push({text:candidate,x:x*sx,y:y*sy});continue;}
        }
        font(24,cell.bold);ctx.fillStyle=mountReview?'#76450b':'#26332d';ctx.fillText(cell.text,x,y);
      }
    }
    ctx.strokeStyle='#b6c1bc';ctx.beginPath();ctx.moveTo(60,1615);ctx.lineTo(1180,1615);ctx.stroke();
    ctx.fillStyle='#5b6963';font(18);
    ctx.fillText('登録 W・D は什器局所軸。X/Y（右/下）は回転前基準矩形左上。平面投影範囲は什器表 CSV。',60,1638,1120);
    ctx.fillText('登録値・参考取付高さの記録。施工・申請やメーカー仕様の証明ではありません。',60,1662,1120);
    ctx.fillText(exportTimestamp(floorplan.updatedAt),60,1690,1120);
    if(entries.some(entry=>entry.mountNeedsReview)){
      ctx.fillStyle='#76450b';ctx.fillText('黄の取付欄＝壁・支持・FL下端の要確認（施工可否の判定ではありません）',60,1718,1120);
    }
    pdf.addImage(canvas.toDataURL('image/jpeg',0.96),'JPEG',0,0,210,297);
    if(nativeCells.length){
      pdf.setFont('FloorplanDraftJP','normal');pdf.setFontSize(fontPt);pdf.setTextColor(38,51,45);
      for(const cell of nativeCells)pdf.text(cell.text,cell.x,cell.y,{align:'left',baseline:'alphabetic'});
    }
  }
  return pdf.output('blob');
}

export async function pdfBlob(
  floorplan: FloorplanDocument,
  validation: ValidationResult,
  threePng: Blob | null = null,
  options: PlanSvgOptions = {},
): Promise<Blob> {
  assertSvgDxfPrecisionOnly(options);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  applyPdfArtifactLineage(
    pdf,
    floorplan,
    options.levelId ? 'a4-level-report' : 'a4-building-report',
    options.levelId,
  );
  pdf.setCreationDate(pdfCreationDate(floorplan.updatedAt));

  if (options.levelId) {
    const canvas = await levelReportCanvas(floorplan, validation, threePng, options);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
    return pdf.output('blob');
  }

  // levelId未指定は「先頭階」ではなく全館帳票。表紙＋全階図で図・件数・検証範囲を一致させる。
  const buildingValidation = validateDesignScope(floorplan).result;
  const cover = buildingReportCanvas(floorplan, buildingValidation);
  pdf.addImage(cover.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  for (const level of floorplan.levels) {
    pdf.addPage('a4', 'portrait');
    const levelOptions = await resolvePlanSvgOptions(floorplan, { ...options, levelId: level.id });
    const levelValidation = validateDesignScope(floorplan, level.id).result;
    // 全館ZIPの3D画像は現在の画面視点であり階スコープを特定できないため、階別ページへ誤添付しない。
    // `views/3d-preview.png` として独立収録し、直接の現在階PDFだけが3Dを併記する。
    const canvas = await levelReportCanvas(floorplan, levelValidation, null, levelOptions);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
  }
  return pdf.output('blob');
}

function buildingReportCanvas(floorplan: FloorplanDocument, validation: ValidationResult): HTMLCanvasElement {
  const { project } = floorplan;
  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const font = (size: number, bold = false) => {
    ctx.font = `${bold ? '700 ' : ''}${size}px 'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif`;
  };
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#17332d';
  ctx.fillRect(0, 0, width, 130);
  ctx.fillStyle = '#ffffff';
  font(44, true);
  ctx.fillText('全館統合レポート', 60, 82);
  font(22);
  ctx.fillText(`floorplan v3.0  /  ${exportTimestamp(floorplan.updatedAt)}`, 750, 82);

  ctx.fillStyle = '#1e262b';
  font(34, true);
  ctx.fillText(project.name, 60, 200);
  font(22);
  ctx.fillStyle = '#414c53';
  const buildingArea = buildingFootprintArea(floorplan);
  ctx.fillText(`業態: ${storeTypeLabel(project.storeType)}　階数: ${floorplan.levels.length}　階別外形の正味合計: ${buildingArea.toFixed(1)}㎡`, 60, 246);
  ctx.fillText(`全館要素　ゾーン ${floorplan.zones.length} / 什器 ${floorplan.fixtures.length} / 壁 ${floorplan.walls.length} / 開口 ${floorplan.openings.length} / 天井 ${floorplan.ceilings.length} / 障害物 ${floorplan.obstacles.length}`, 60, 282);

  const tableX = 60;
  const tableY = 342;
  const rowHeight = 42;
  const columns = [0, 230, 355, 470, 585, 700, 815, 930, 1080];
  ctx.fillStyle = '#e8efec';
  ctx.fillRect(tableX, tableY, 1120, rowHeight);
  ctx.strokeStyle = '#aebbb6';
  ctx.strokeRect(tableX, tableY, 1120, rowHeight);
  font(18, true);
  ctx.fillStyle = '#26332d';
  ['階', 'FL', '階高', 'ゾーン', '什器', '壁', '開口', '天井'].forEach((label, index) => ctx.fillText(label, tableX + columns[index] + 12, tableY + 28));
  const shownLevels = floorplan.levels.slice(0, 16);
  shownLevels.forEach((level, index) => {
    const y = tableY + rowHeight * (index + 1);
    const levelWalls = floorplan.walls.filter((wall) => wall.levelId === level.id);
    const wallIds = new Set(levelWalls.map((wall) => wall.id));
    const values = [
      level.name,
      `${level.elevation >= 0 ? '+' : ''}${level.elevation.toFixed(2)}m`,
      `${level.height.toFixed(2)}m`,
      String(floorplan.zones.filter((zone) => zone.levelId === level.id).length),
      String(floorplan.fixtures.filter((fixture) => fixture.levelId === level.id).length),
      String(levelWalls.length),
      String(floorplan.openings.filter((opening) => wallIds.has(opening.hostWallId)).length),
      String(floorplan.ceilings.filter((ceiling) => ceiling.levelId === level.id).length),
    ];
    ctx.fillStyle = index % 2 === 0 ? '#fbfcfb' : '#f4f7f5';
    ctx.fillRect(tableX, y, 1120, rowHeight);
    ctx.strokeStyle = '#d7dfdb';
    ctx.strokeRect(tableX, y, 1120, rowHeight);
    font(18, index === 0);
    ctx.fillStyle = '#36453f';
    values.forEach((value, valueIndex) => ctx.fillText(value, tableX + columns[valueIndex] + 12, y + 28));
  });
  let cursorY = tableY + rowHeight * (shownLevels.length + 1) + 30;
  if (floorplan.levels.length > shownLevels.length) {
    font(18);
    ctx.fillStyle = '#65736d';
    ctx.fillText(`ほか ${floorplan.levels.length - shownLevels.length} 階（JSON・CSVと後続階別ページに収録）`, tableX, cursorY);
    cursorY += 42;
  }
  font(27, true);
  ctx.fillStyle = '#1e262b';
  ctx.fillText(`全館自動検証　${validation.score}/100`, tableX, cursorY + 20);
  cursorY += 62;
  font(19);
  const levelNames = new Map(floorplan.levels.map((level) => [level.id, level.name]));
  const availableRows = Math.max(1, Math.floor((height - 100 - cursorY) / 32));
  const shownIssues = validation.issues.slice(0, availableRows);
  const marks = { error: ['●', '#c0392b'], warn: ['▲', '#b9770e'], info: ['・', '#5d6d7e'] } as const;
  if (shownIssues.length === 0) {
    ctx.fillStyle = '#2e7d32';
    ctx.fillText('指摘事項はありません。', tableX, cursorY);
  }
  shownIssues.forEach((issue) => {
    const [mark, color] = marks[issue.severity];
    const levelPrefix = issue.levelId ? `[${levelNames.get(issue.levelId) ?? issue.levelId}] ` : '';
    ctx.fillStyle = color;
    ctx.fillText(mark, tableX, cursorY);
    ctx.fillStyle = '#333d43';
    ctx.fillText(`${levelPrefix}${issue.message}`.slice(0, 72), tableX + 35, cursorY);
    cursorY += 32;
  });
  if (validation.issues.length > shownIssues.length) {
    ctx.fillStyle = '#5d6d7e';
    ctx.fillText(`ほか ${validation.issues.length - shownIssues.length} 件（階別ページで確認）`, tableX, Math.min(height - 92, cursorY));
  }
  font(17);
  ctx.fillStyle = '#98a1a7';
  ctx.fillText('本レポートは全館集計の表紙です。後続ページに各階の図面・階別検証を収録します。', 60, height - 50);
  return canvas;
}

async function levelReportCanvas(
  floorplan: FloorplanDocument,
  validation: ValidationResult,
  threePng: Blob | null = null,
  options: PlanSvgOptions = {},
): Promise<HTMLCanvasElement> {
  const { project } = floorplan;
  const levelId = options.levelId ?? floorplan.levels[0]?.id;
  const zones = floorplan.zones.filter((zone) => !levelId || zone.levelId === levelId);
  const fixtures = floorplan.fixtures.filter((fixture) => !levelId || fixture.levelId === levelId);
  const obstacles = floorplan.obstacles.filter((obstacle) => !levelId || obstacle.levelId === levelId);
  const walls = floorplan.walls.filter((wall) => !levelId || wall.levelId === levelId);
  const openings = floorplan.openings.filter((opening) => walls.some((wall) => wall.id === opening.hostWallId));
  const ceilings = floorplan.ceilings.filter((ceiling) => !levelId || ceiling.levelId === levelId);
  const level = floorplan.levels.find((candidate) => candidate.id === levelId) ?? floorplan.levels[0];
  const width = 1240;
  const height = 1754; // A4 150dpi相当
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const font = (size: number, bold = false) => {
    ctx.font = `${bold ? '700 ' : ''}${size}px 'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif`;
  };

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#17332d';
  ctx.fillRect(0, 0, width, 130);
  ctx.fillStyle = '#ffffff';
  font(44, true);
  ctx.fillText('店舗レイアウト計画レポート', 60, 82);
  font(22);
  ctx.fillText(`floorplan v3.0  /  ${exportTimestamp(floorplan.updatedAt)}`, 750, 82);

  ctx.fillStyle = '#1e262b';
  font(34, true);
  ctx.fillText(project.name, 60, 200);
  font(22);
  ctx.fillStyle = '#414c53';
  const totalArea = shellArea(project, levelId);
  const infoLines = [
    `${level ? `対象階: ${level.name}（FL ${level.elevation >= 0 ? '+' : ''}${level.elevation.toFixed(2)}m）　　` : ''}業態: ${storeTypeLabel(project.storeType)}　　区画: ${project.frontage.toFixed(1)}m × ${project.depth.toFixed(1)}m（${totalArea.toFixed(1)}㎡）`,
    `想定来店: ${project.expectedCustomers.toLocaleString('ja-JP')}人/日　　スタッフ: ${project.staffCount}人　　主通路目標: ${project.aisleWidth.toFixed(1)}m`,
    `ゾーン: ${zones.length}　什器: ${fixtures.length}　壁: ${walls.length}　開口: ${openings.length}　天井: ${ceilings.length}　障害物: ${obstacles.length}　検証: ${validation.score}/100`,
  ];
  infoLines.forEach((line, index) => ctx.fillText(line, 60, 245 + index * 36));

  // 平面図・3Dビュー
  // A4帳票内の参考図は任意に拡縮されるためNTS。尺度値はA3設計図PDFだけに表示する。
  const planCanvas = await renderPlanCanvas(floorplan, 1.2, { ...options, drawingScaleMode: 'fit' });
  const threeImage = threePng ? await loadImageFromBlob(threePng, '3D preview load failed') : null;
  const visualY = 380;
  const visualGap = 24;
  const planW = threeImage ? (width - 120 - visualGap) / 2 : width - 120;
  const planH = planW * (PLAN_SVG_SIZE.height / PLAN_SVG_SIZE.width);
  const visualH = threeImage ? planH : planH;
  ctx.fillStyle = '#1e262b';
  font(20, true);
  ctx.fillText('平面図', 60, visualY - 14);
  drawImageContain(ctx, planCanvas, planCanvas.width, planCanvas.height, 60, visualY, planW, visualH);
  ctx.strokeStyle = '#c8ccc6';
  ctx.strokeRect(60, visualY, planW, visualH);

  if (threeImage) {
    const threeX = 60 + planW + visualGap;
    ctx.fillStyle = '#1e262b';
    font(20, true);
    ctx.fillText('3Dビュー', threeX, visualY - 14);
    ctx.fillStyle = '#f6f4ee';
    ctx.fillRect(threeX, visualY, planW, visualH);
    drawImageContain(ctx, threeImage, threeImage.naturalWidth, threeImage.naturalHeight, threeX, visualY, planW, visualH);
    ctx.strokeStyle = '#c8ccc6';
    ctx.strokeRect(threeX, visualY, planW, visualH);
  }

  // 検証結果
  let cursorY = visualY + visualH + 60;
  font(26, true);
  ctx.fillStyle = '#1e262b';
  ctx.fillText('自動検証の主要指摘', 60, cursorY);
  cursorY += 40;
  font(20);
  const marks = { error: ['●', '#c0392b'], warn: ['▲', '#b9770e'], info: ['・', '#5d6d7e'] } as const;
  const shown = validation.issues.slice(0, 10);
  if (shown.length === 0) {
    ctx.fillStyle = '#2e7d32';
    ctx.fillText('指摘事項はありません。', 60, cursorY);
    cursorY += 32;
  }
  shown.forEach((issue) => {
    const [mark, color] = marks[issue.severity];
    ctx.fillStyle = color;
    ctx.fillText(mark, 60, cursorY);
    ctx.fillStyle = '#333d43';
    ctx.fillText(issue.message.slice(0, 60), 95, cursorY);
    cursorY += 32;
  });
  if (validation.issues.length > shown.length) {
    ctx.fillStyle = '#5d6d7e';
    ctx.fillText(`ほか ${validation.issues.length - shown.length} 件`, 60, cursorY);
  }

  font(17);
  ctx.fillStyle = '#98a1a7';
  ctx.fillText('本レポートは初期検討用です。施工・確認申請・消防・保健所等への適合は有資格者の確認を受けてください。', 60, height - 50);

  return canvas;
}

// ---------- Markdown ----------

export function summaryMarkdown(
  document: FloorplanDocument,
  validation: ValidationResult,
): string {
  const { project, zones, fixtures, obstacles, levels } = document;
  const total = buildingFootprintArea(document);
  const levelNames = new Map(levels.map((level) => [level.id, level.name]));
  const lines = [
    `# ${project.name} — 店舗レイアウト計画`,
    '',
    `- 生成: ${exportTimestamp(document.updatedAt)} / floorplan v3.0`,
    `- 業態: ${storeTypeLabel(project.storeType)}`,
    `- 全館: ${levels.length}階 / 階別外形の正味合計 ${total.toFixed(1)}㎡（計画範囲 ${project.frontage}m × ${project.depth}m）`,
    `- 想定来店: ${project.expectedCustomers}人/日 / スタッフ${project.staffCount}人 / 主通路目標${project.aisleWidth}m`,
    project.notes ? `- 条件メモ: ${project.notes}` : '',
    '',
    '## ゾーニング',
    '',
    '| # | 階 | 名称 | 用途 | 寸法 | 面積 | 全館構成比 |',
    '|---|----|------|------|------|------|------------|',
    ...zones.map(
      (zone, index) =>
        `| ${index + 1} | ${levelNames.get(zone.levelId) ?? zone.levelId} | ${zone.name} | ${zoneKindLabel(zone.kind)} | ${zone.width.toFixed(1)}×${zone.depth.toFixed(1)}m | ${zoneArea(zone).toFixed(1)}㎡ | ${((zoneArea(zone) / total) * 100).toFixed(1)}% |`,
    ),
    '',
    `## 什器（${fixtures.length}点）`,
    '',
    ...Object.entries(
      fixtures.reduce<Record<string, number>>((acc, fixture) => {
        const label = fixtureKindLabel(fixture.kind);
        acc[label] = (acc[label] ?? 0) + 1;
        return acc;
      }, {}),
    ).map(([label, count]) => `- ${label}: ${count}点`),
    '',
    ...(fixtures.some((fixture) => fixture.manufacturer || fixture.model)
      ? [
          '### メーカー寸法プリセット',
          '',
          ...fixtures
            .filter((fixture) => fixture.manufacturer || fixture.model)
            .slice(0, 20)
            .map(
              (fixture) =>
                `- ${fixture.name}: ${fixture.manufacturer ?? ''} ${fixture.model ?? ''} / ${fixtureAuthoredMm(fixture.width)}×${agvDrawingReference(fixture)?(agvDrawingReference(fixture)?.depthMm??Math.round(fixture.depth * 1000)):fixtureAuthoredMm(fixture.depth)}×${ssu1DrawingReference(fixture)?(ssu1DrawingReference(fixture)?.heightMm??Math.round((fixture.height ?? 0) * 1000)):fixtureAuthoredMm(fixture.height??0)}mm${checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?'（'+checkoutCutawayReferenceNote(checkoutCutawayDrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))+'）':''}${nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?'（'+nkb120ReferenceNote(nkb120DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))+'）':''}${vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets)?'（'+vtb20ReferenceNote(vtb20DrawingReference(fixture,document.fixtureTypes,document.levels.map(l=>l.id),document.assets))+'）':''}${(ssc05msdDrawingReference(fixture,document.fixtures)||cimbaliM26DrawingReference(fixture,document.fixtures))?'（図面固定参考・現占有未確認）':''}${kallaxDrawingReference(fixture)?'（壁固定必須・未確認）':''}${wireWagonDrawingReference(fixture)?'（最深棚参考・調整／荷重／走行未確認）':''}${jcmc310DrawingReference(fixture)?'（閉時参考・現占有／開蓋未確認）':''}${basketStandDrawingReference(fixture)?'（3段カゴ・段位置／網目／荷重未確認）':''}${bkw62kDrawingReference(fixture)?'（壁固定・補強必須・未確認／座面FL450資料のみ）':''}${mod2DrawingReference(fixture,document.fixtures)?'（空ホッパー・作動／荷重未確認）':''}${cl513DrawingReference(fixture)?'（閉時・内部／開閉／固定未確認）':''}${gk2509s3DrawingReference(fixture)?'（水平壁付参考・固定／気流未確認）':''}${jtsb116lhDrawingReference(fixture)?'（本体219＋後2固定参考・手の適合／固定未確認）':''}${yh650DrawingReference(fixture)?'（空壁付参考・棚厚15・紙適合／荷重／固定未確認）':''}${mih02cDrawingReference(fixture,document.fixtures)?'（公称H120＋後端15固定参考・作動／荷重未確認）':''}`,
            ),
          '',
        ]
      : []),
    ...(obstacles.length > 0
      ? [
          `## 障害物・使用不可領域（${obstacles.length}点）`,
          '',
          ...obstacles.map((obstacle) => `- ${obstacle.name}（${obstacleKindLabel(obstacle.kind)}）: ${obstacle.width.toFixed(1)}×${obstacle.depth.toFixed(1)}m @ (${obstacle.x.toFixed(1)}, ${obstacle.y.toFixed(1)})`),
          '',
        ]
      : []),
    `## 自動検証（スコア ${validation.score}/100）`,
    '',
    ...(validation.issues.length === 0
      ? ['指摘事項はありません。']
      : validation.issues.map((issue) => `- [${issue.severity.toUpperCase()}] ${issue.message}`)),
    '',
    '---',
    '',
    '本資料は初期検討用であり、施工・申請・法規適合用の最終成果物ではありません。',
    '',
  ];
  return lines.filter((line) => line !== null).join('\n');
}

// ---------- ZIP ----------

export interface ZipBlobOptions {
  loadAssetBlob?: (key: string) => Promise<Blob | null>;
  renderPng?: (document: FloorplanDocument, options: PlanSvgOptions) => Promise<Blob>;
  renderDrawingPdf?: (document: FloorplanDocument, options: PlanSvgOptions) => Promise<Blob>;
  renderPdf?: (
    document: FloorplanDocument,
    validation: ValidationResult,
    threePng: Blob | null,
    options: PlanSvgOptions,
  ) => Promise<Blob>;
}

async function zipBlobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

export async function zipBlob(
  document: FloorplanDocument,
  _validation: ValidationResult,
  glb: Blob | null,
  threePng: Blob | null = null,
  options: ZipBlobOptions = {},
): Promise<Blob> {
  assertSvgDxfPrecisionOnly(options);
  const { project } = document;
  const zip = new JSZip();
  const stem = fileStem(project, document.updatedAt);
  const root = zip.folder(stem);
  if (!root) throw new Error('ZIP folder create failed');

  const loadAssetBlob = options.loadAssetBlob ?? getAssetBlob;
  const renderPng = options.renderPng ?? ((floorplan: FloorplanDocument, planOptions: PlanSvgOptions) => pngBlob(floorplan, 1.4, planOptions));
  const renderDrawingPdf = options.renderDrawingPdf ?? ((floorplan: FloorplanDocument, planOptions: PlanSvgOptions) => drawingPdfBlob(floorplan, planOptions));
  const renderPdf = options.renderPdf ?? ((floorplan: FloorplanDocument, result: ValidationResult, preview: Blob | null, planOptions: PlanSvgOptions) => pdfBlob(floorplan, result, preview, planOptions));
  const includesThreePreview = Boolean(threePng && threePng.size > 0);
  let validatedGlb: Blob | null = null;
  if (glb && glb.size > 0) {
    try {
      validateGlbStructure(await glb.arrayBuffer());
      validatedGlb = glb;
    } catch {
      // 壊れた3D成果物を「収録済み」とせず、2D/JSON成果物は継続する。
    }
  }
  const includesGlb = validatedGlb !== null;
  // ZIPは複数階を含むため、呼び出し元UIの表示スコープに依存させない。
  // 各階図はその階だけ、プロジェクト概要は全館を同じ境界APIで再検証する。
  const buildingValidation = validateDesignScope(document).result;
  const resolvedOptions = await resolvePlanSvgOptions(document, {}, loadAssetBlob);
  const drawings = root.folder('drawings');
  const levelsFolder = drawings?.folder('levels');
  for (const [index, level] of document.levels.entries()) {
    const levelFolder = levelsFolder?.folder(`${String(index + 1).padStart(2, '0')}_${safePathSegment(level.name, level.id)}`);
    const levelOptions = await resolvePlanSvgOptions(document, { levelId: level.id }, loadAssetBlob);
    levelFolder?.file('plan.svg', await buildPlanSvgAsync(document, levelOptions));
    levelFolder?.file('plan.png', await zipBlobBytes(await renderPng(document, levelOptions)));
    levelFolder?.file('plan.dxf', await zipBlobBytes(dxfBlob(document, levelOptions)));
    levelFolder?.file('plan-a3.pdf', await zipBlobBytes(await renderDrawingPdf(document, levelOptions)));
    const levelValidation = validateDesignScope(document, level.id).result;
    levelFolder?.file('plan.pdf', await zipBlobBytes(await renderPdf(document, levelValidation, null, levelOptions)));
  }

  if (includesThreePreview && threePng) {
    root.folder('views')?.file('3d-preview.png', await zipBlobBytes(threePng));
  }

  const projectFolder = root.folder('project');
  projectFolder?.file('floorplan.json', await zipBlobBytes(jsonBlob(document)));
  projectFolder?.file('zones.csv', await zipBlobBytes(zonesCsvBlob(document)));
  projectFolder?.file('fixtures.csv', await zipBlobBytes(fixturesCsvBlob(document)));
  projectFolder?.file('fixture-specification-audit.csv', await zipBlobBytes(fixtureSpecificationAuditCsvBlob(document)));
  projectFolder?.file('summary.md', summaryMarkdown(document, buildingValidation));
  projectFolder?.file('report.pdf', await zipBlobBytes(await renderPdf(document, buildingValidation, threePng, resolvedOptions)));

  const underlayAssetIds = new Set(document.underlays.map((underlay) => underlay.assetModelId));
  const assetFolder = root.folder('assets')?.folder('underlays');
  for (const asset of document.assets.filter((candidate) => underlayAssetIds.has(candidate.id) && candidate.mimeType.startsWith('image/'))) {
    try {
      const blob = await loadValidatedUnderlayBlob(asset, loadAssetBlob);
      if (blob) {
        const extension = asset.mimeType === 'image/jpeg' ? '.jpg' : asset.mimeType === 'image/svg+xml' ? '.svg' : '.png';
        const rawName = safePathSegment(asset.name, `underlay${extension}`);
        const filename = /\.[a-z0-9]+$/i.test(rawName) ? rawName : `${rawName}${extension}`;
        assetFolder?.file(`${safePathSegment(asset.id, 'asset')}_${filename}`, await zipBlobBytes(blob));
      }
    } catch {
      // 欠損アセットはREADME相当の主要成果物を壊さない。
    }
  }

  if (validatedGlb) {
    root.folder('models')?.file('scene.glb', await zipBlobBytes(validatedGlb));
  }

  root.file(
    'README.txt',
    [
      `${project.name} — floorplan v3.0 出力一式`,
      `生成: ${exportTimestamp(document.updatedAt)}`,
      '',
      'drawings/levels/  全階の階別平面図 (A3 SVG / PNG / DXF R12 / A3設計図PDF / A4検証レポートPDF)',
      includesThreePreview
        ? 'views/3d-preview.png  3Dビュー画像 (PNG)'
        : '3Dビュー画像: 未収録（3D初期化/生成失敗でも2D出力は継続）',
      'project/   floorplan.json・全階CSV・概要MD・全館表紙＋全階ページの統合レポートPDF',
      'assets/underlays/  参照中の下図画像アセット（存在する場合）',
      includesGlb
        ? 'models/scene.glb  3Dモデル (glTF Binary, 単位m)'
        : '3Dモデル: 未収録（3D初期化/生成失敗でも2D出力は継続）',
      '',
      '全出力は初期検討用で、施工・申請・法規適合用の最終成果物ではありません。',
    ].join('\r\n'),
  );

  const archiveDate = zipEntryDate(document.updatedAt);
  Object.values(zip.files).forEach((entry) => { entry.date = archiveDate; });
  const archive = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
    platform: 'UNIX',
  });
  const archiveBuffer = new ArrayBuffer(archive.byteLength);
  new Uint8Array(archiveBuffer).set(archive);
  return new Blob([archiveBuffer], { type: 'application/zip' });
}

export async function wallElevationZipBlob(floorplan:FloorplanDocument,levelId:string):Promise<Blob>{
  const walls=floorplan.walls.filter(w=>w.levelId===levelId);
  if(!walls.length)throw new Error('現在階に登録壁がありません');
  const zip=new JSZip();
  const detailRows:string[][]=[['壁ID','階ID','壁側','記録種別','全明細']];
  const date=new Date(floorplan.updatedAt);const timestamp=Number.isFinite(date.getTime())?date:new Date('2000-01-01T00:00:00Z');
  for(const [index,wall] of walls.entries())for(const side of [1,-1] as const){
    const name=`wall-${String(index+1).padStart(2,'0')}-${side===1?'positive':'negative'}.svg`;
    zip.file(name,buildWallElevationSvg(floorplan,wall.id,side,record=>detailRows.push([record.wallId,record.levelId,record.side===1?'＋法線':'−法線',record.kind==='detail'?'登録明細':'要確認',record.text])),{date:timestamp});
  }
  zip.file('wall-elevation-details.csv',await csvBlob(detailRows).arrayBuffer(),{date:timestamp});
  return zip.generateAsync({type:'blob'});
}

export function wallElevationPdfPages(floorplan:FloorplanDocument,levelId:string){
  const walls=floorplan.walls.filter(w=>w.levelId===levelId);
  if(!walls.length)throw new Error('現在階に登録壁がありません');
  return walls.flatMap(w=>[1,-1].map(side=>({wallId:w.id,side:side as 1|-1,svg:buildWallElevationSvg(floorplan,w.id,side as 1|-1).replace('概念展開図・施工/申請不可・JIS適合未認証','概念展開図・ラスタPDF・施工/申請不可・JIS適合未認証')})));
}
/** Standalone raster A3; all wall/side pages use their own authored SVG scale. */
export async function wallElevationPdfBlob(floorplan:FloorplanDocument,levelId:string,hybrid=false):Promise<Blob>{
  if(typeof document==='undefined')throw new Error('壁展開図PDFにはブラウザが必要です');
  const pdf=new jsPDF({unit:'mm',format:'a3',orientation:'landscape',compress:true});
  let japaneseReady=false;
  if(hybrid){
    try{
      pdf.addFileToVFS('FloorplanDraftJP.ttf',DRAFT_JP_FONT_BASE64);
      pdf.addFont('FloorplanDraftJP.ttf','FloorplanDraftJP','normal');
      japaneseReady=Boolean(pdf.getFontList()['FloorplanDraftJP']?.includes('normal'));
    }catch{/* Japanese stays in the original raster SVG. */}
  }
  const pages=wallElevationPdfPages(floorplan,levelId).map(page=>{
    if(!hybrid)return {...page,split:null};
    const svg=page.svg.replace('概念展開図・ラスタPDF・施工/申請不可・JIS適合未認証','概念展開図・一部ベクター・他ラスタ・施工/申請不可・JIS未認証');
    const split=splitWallElevationVectors(svg,japaneseReady);
    if(!split)throw new Error(`壁 ${page.wallId} はベクター試作条件外です。通常PDFをご利用ください。`);
    return {...page,svg:split.rasterSvg,split};
  });

  applyPdfArtifactLineage(pdf,floorplan,hybrid?'a3-wall-elevation-hybrid-preview':'a3-wall-elevation-raster-preview',levelId);
  pdf.setCreationDate(pdfCreationDate(floorplan.updatedAt));
  const canvas=document.createElement('canvas');canvas.width=4200;canvas.height=2970;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas unavailable');
  for(const [i,page] of pages.entries()){
    const url=URL.createObjectURL(new Blob([page.svg],{type:'image/svg+xml'}));
    try{
      const img=new Image();
      await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error(`壁展開図描画失敗 ${page.wallId}`));img.src=url;});
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      if(i)pdf.addPage('a3','landscape');
      pdf.addImage(canvas.toDataURL('image/jpeg',0.98),'JPEG',0,0,420,297);
      if(page.split){
        const drawRect=(r:NonNullable<typeof page.split>['rects'][number])=>{
          if(r.stroke==='mount-outline')pdf.setDrawColor(51,68,85);else pdf.setDrawColor(34,34,34);
          pdf.setLineDashPattern(r.dash??[],0);pdf.setLineWidth(r.width);
          if(r.paint==='FD'){if(r.fill==='white')pdf.setFillColor(255,255,255);else pdf.setFillColor(34,34,34);}
          pdf.rect(r.x,r.y,r.w,r.h,r.paint);
        };
        page.split.rects.filter(r=>r.beforeLines).forEach(drawRect);
        for(const l of page.split.lines){
          if(l.stroke==='fl-datum')pdf.setDrawColor(119,119,119);else pdf.setDrawColor(34,34,34);
          pdf.setLineDashPattern(l.dash??[],0);pdf.setLineWidth(l.width);pdf.line(l.x1,l.y1,l.x2,l.y2);
        }
        page.split.rects.filter(r=>!r.beforeLines).forEach(drawRect);
        pdf.setLineDashPattern([],0);
        for(const label of page.split.labels){
          pdf.setFont(label.font==='draft-jp'?'FloorplanDraftJP':'helvetica','normal');pdf.setTextColor(0,0,0);pdf.setFontSize(label.fontSizePt);
          // jsPDF's centered rotated text shifts X before rotation. Center along
          // the actual vertical baseline explicitly instead.
          if(label.angle===90&&label.align==='center'){
            const advance=pdf.getTextWidth(label.text);
            pdf.text(label.text,label.x,label.y+advance/2,{align:'left',angle:90,baseline:'alphabetic'});
          }else pdf.text(label.text,label.x,label.y,{align:label.align,angle:label.angle,baseline:'alphabetic'});
        }
      }
    }finally{URL.revokeObjectURL(url);}
  }
  return pdf.output('blob');
}
