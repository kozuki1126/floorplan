import type { Point } from '../types';

export type ZoneShapePreset2D = 'rect' | 'l' | 'notch-right' | 'notch-left' | 'u' | 'trapezoid';

/**
 * Deterministic, dimension-relative seed geometry for the zone inspector.
 * The polygon remains local to the zone and inside its width/depth bounds so resizing and the
 * legacy v3 serializer and the free-vertex editor stay lossless.
 */
export function createZoneShapePreset2D(
  width: number,
  depth: number,
  shape: ZoneShapePreset2D,
): Point[] | undefined {
  const w = Math.max(0.4, finite(width, 0.4));
  const d = Math.max(0.4, finite(depth, 0.4));
  if (shape === 'rect') return undefined;

  const cutW = Math.max(0.2, Math.min(w * 0.42, w - 0.2));
  const cutD = Math.max(0.2, Math.min(d * 0.42, d - 0.2));
  if (shape === 'l') return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: d - cutD },
    { x: w - cutW, y: d - cutD },
    { x: w - cutW, y: d },
    { x: 0, y: d },
  ];
  if (shape === 'notch-right') return [
    { x: 0, y: 0 },
    { x: w - cutW, y: 0 },
    { x: w - cutW, y: cutD },
    { x: w, y: cutD },
    { x: w, y: d },
    { x: 0, y: d },
  ];
  if (shape === 'notch-left') return [
    { x: cutW, y: 0 },
    { x: w, y: 0 },
    { x: w, y: d },
    { x: 0, y: d },
    { x: 0, y: cutD },
    { x: cutW, y: cutD },
  ];
  if (shape === 'u') {
    const leg = Math.max(0.2, Math.min(w * 0.28, (w - 0.2) / 2));
    const bridgeDepth = Math.max(0.2, Math.min(d * 0.42, d - 0.2));
    return [
      { x: 0, y: 0 },
      { x: w, y: 0 },
      { x: w, y: d },
      { x: w - leg, y: d },
      { x: w - leg, y: bridgeDepth },
      { x: leg, y: bridgeDepth },
      { x: leg, y: d },
      { x: 0, y: d },
    ];
  }

  const inset = Math.max(0.2, Math.min(w * 0.18, (w - 0.4) / 2));
  return [
    { x: inset, y: 0 },
    { x: w - inset, y: 0 },
    { x: w, y: d },
    { x: 0, y: d },
  ];
}

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}
