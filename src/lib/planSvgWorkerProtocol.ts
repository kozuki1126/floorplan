import type { FloorplanDocument } from '../types';
import type { PlanSvgOptions } from './planSvg';

export interface PlanSvgWorkerRequest {
  id: number;
  kind: 'svg';
  document: FloorplanDocument;
  options: PlanSvgOptions;
}

export interface DrawingPdfWorkerRequest {
  id: number;
  kind: 'a3-pdf';
  document: FloorplanDocument;
  options: PlanSvgOptions;
  creationDate: string;
  vectorDimensionsPreview?: boolean;
  grayZoningPreview?: boolean;
  metadata: {
    fileId: string;
    title: string;
    subject: string;
    keywords: string;
    creator: string;
  };
}

/** Initialises Worker font/glyph caches off-thread before the first A3 raster. */
export interface PlanExportWarmupRequest {
  id: number;
  kind: 'warmup';
}

export type PlanExportWorkerRequest = PlanSvgWorkerRequest | DrawingPdfWorkerRequest | PlanExportWarmupRequest;

export interface PlanSvgWorkerSuccess {
  id: number;
  kind: 'svg';
  ok: true;
  svg: string;
  buildDurationMs: number;
}

export interface DrawingPdfWorkerSuccess {
  id: number;
  kind: 'a3-pdf';
  ok: true;
  buffer: ArrayBuffer;
  buildDurationMs: number;
  rasterDurationMs: number;
  /** Diagnostic split of rasterDurationMs. */
  rasterPhasesMs?: { draw: number; rasterise: number; rgb: number; deflate: number };
  pdfDurationMs: number;
  /** Explicit exact-repeat cache diagnostic. Zero raster/PDF time means actual reuse only when state is hit. */
  repeatCache?: { state:'hit'|'miss'|'ineligible'; retainedBytes:number; preparationMs:number };
}

export interface PlanExportWarmupSuccess {
  id: number;
  kind: 'warmup';
  ok: true;
  durationMs: number;
}

export interface PlanSvgWorkerFailure {
  id: number;
  kind: 'svg' | 'a3-pdf' | 'warmup';
  ok: false;
  message: string;
}

export type PlanExportWorkerResponse = PlanSvgWorkerSuccess | DrawingPdfWorkerSuccess | PlanExportWarmupSuccess | PlanSvgWorkerFailure;
