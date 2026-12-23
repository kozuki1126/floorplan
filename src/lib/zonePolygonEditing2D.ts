import type { Point, StoreProject, Zone } from '../types';
import { clamp, zonePolygon } from './geometry';

const MM_PRECISION = 1000;

function roundMillimetres(value: number): number {
  return Math.round(value * MM_PRECISION) / MM_PRECISION;
}

/** Returns the editable zone ring in global plan coordinates. */
export function zoneGlobalPolygon2D(zone: Zone): Point[] {
  return zonePolygon(zone).map((point) => ({ x: point.x, y: point.y }));
}

/**
 * Re-bases a global polygon to the Zone local-polygon contract while keeping the
 * zone's bounding rectangle exact. Consumers can apply the returned patch directly.
 */
export function zonePatchFromGlobalPolygon2D(points: Point[]): Pick<Zone, 'x' | 'y' | 'width' | 'depth' | 'polygon'> | null {
  const finite = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (finite.length < 3 || finite.length !== points.length) return null;
  const minX = Math.min(...finite.map((point) => point.x));
  const minY = Math.min(...finite.map((point) => point.y));
  const maxX = Math.max(...finite.map((point) => point.x));
  const maxY = Math.max(...finite.map((point) => point.y));
  const width = roundMillimetres(maxX - minX);
  const depth = roundMillimetres(maxY - minY);
  if (width < 0.001 || depth < 0.001) return null;
  const x = roundMillimetres(minX);
  const y = roundMillimetres(minY);
  return {
    x,
    y,
    width,
    depth,
    polygon: finite.map((point) => ({
      x: roundMillimetres(point.x - x),
      y: roundMillimetres(point.y - y),
    })),
  };
}

/** Moves one global vertex, clamped to the project drawing extents. */
export function moveZonePolygonVertex2D(
  points: Point[],
  vertexIndex: number,
  target: Point,
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): Point[] {
  if (vertexIndex < 0 || vertexIndex >= points.length) return points.map((point) => ({ ...point }));
  return points.map((point, index) => index === vertexIndex ? {
    x: roundMillimetres(clamp(target.x, 0, Math.max(0, project.frontage))),
    y: roundMillimetres(clamp(target.y, 0, Math.max(0, project.depth))),
  } : { ...point });
}

/** Inserts a new editable vertex at the midpoint of an edge. */
export function insertZonePolygonVertex2D(points: Point[], edgeIndex: number): { points: Point[]; vertexIndex: number } | null {
  if (points.length < 3 || edgeIndex < 0 || edgeIndex >= points.length) return null;
  const nextIndex = (edgeIndex + 1) % points.length;
  const start = points[edgeIndex];
  const end = points[nextIndex];
  const midpoint = {
    x: roundMillimetres((start.x + end.x) / 2),
    y: roundMillimetres((start.y + end.y) / 2),
  };
  if (nextIndex === 0) return { points: [...points.map((point) => ({ ...point })), midpoint], vertexIndex: points.length };
  const inserted = points.map((point) => ({ ...point }));
  inserted.splice(nextIndex, 0, midpoint);
  return { points: inserted, vertexIndex: nextIndex };
}

/** Removes one vertex while retaining the minimum valid simple-ring cardinality. */
export function removeZonePolygonVertex2D(points: Point[], vertexIndex: number): Point[] | null {
  if (points.length <= 3 || vertexIndex < 0 || vertexIndex >= points.length) return null;
  return points.filter((_, index) => index !== vertexIndex).map((point) => ({ ...point }));
}

