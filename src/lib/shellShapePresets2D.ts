import type { Point } from '../types';

export type ShellShapePreset2D = 'rect' | 'l' | 'notch-right' | 'notch-left' | 'u' | 'trapezoid';

/** Deterministic straight-edged building footprints that stay inside the project extents. */
export function createShellShapePreset2D(frontage: number, depth: number, shape: ShellShapePreset2D): Point[] | undefined {
  const w = Math.max(3, finite(frontage, 3));
  const d = Math.max(3, finite(depth, 3));
  if (shape === 'rect') return undefined;
  const cutW = Math.max(0.8, Math.min(w * 0.32, w - 1.2));
  const cutD = Math.max(0.8, Math.min(d * 0.32, d - 1.2));
  if (shape === 'l') return [
    { x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: d - cutD },
    { x: w - cutW, y: d - cutD }, { x: w - cutW, y: d }, { x: 0, y: d },
  ];
  if (shape === 'notch-right') return [
    { x: 0, y: 0 }, { x: w - cutW, y: 0 }, { x: w - cutW, y: cutD },
    { x: w, y: cutD }, { x: w, y: d }, { x: 0, y: d },
  ];
  if (shape === 'notch-left') return [
    { x: cutW, y: 0 }, { x: w, y: 0 }, { x: w, y: d },
    { x: 0, y: d }, { x: 0, y: cutD }, { x: cutW, y: cutD },
  ];
  if (shape === 'u') {
    const leg = Math.max(0.8, Math.min(w * 0.28, (w - 1.2) / 2));
    const bridgeDepth = Math.max(0.8, Math.min(d * 0.42, d - 1.2));
    return [
      { x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: d },
      { x: w - leg, y: d }, { x: w - leg, y: bridgeDepth },
      { x: leg, y: bridgeDepth }, { x: leg, y: d }, { x: 0, y: d },
    ];
  }
  const inset = Math.max(0.6, Math.min(w * 0.16, (w - 1.2) / 2));
  return [{ x: inset, y: 0 }, { x: w - inset, y: 0 }, { x: w, y: d }, { x: 0, y: d }];
}

/** Identifies an untouched preset so the sidebar can show the true active shape. */
export function matchShellShapePreset2D(frontage: number, depth: number, polygon?: readonly Point[]): ShellShapePreset2D | 'freeform' {
  if (!polygon) return 'rect';
  const candidates: ShellShapePreset2D[] = ['l', 'notch-right', 'notch-left', 'u', 'trapezoid'];
  return candidates.find((shape) => {
    const candidate = createShellShapePreset2D(frontage, depth, shape);
    return candidate?.length === polygon.length && candidate.every((point, index) => (
      Math.abs(point.x - polygon[index].x) <= 0.001 && Math.abs(point.y - polygon[index].y) <= 0.001
    ));
  }) ?? 'freeform';
}

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}
