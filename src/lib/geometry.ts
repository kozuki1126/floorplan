import type { Fixture, Point, StoreProject, Zone } from '../types';
import {
  footprintSetAreaV4,
  normalizeProjectFootprintV4,
  resolveFootprintSetV4,
  type FootprintValidationIssueV4,
} from './projectFootprintV4';

export interface Rect {
  x: number;
  y: number;
  width: number;
  depth: number;
}

export interface AdaptiveGridSteps {
  minorStep: number;
  majorStep: number;
  estimatedLineCount: number;
}

/**
 * 2D/3D描画が共有する、対象階で解決済みの建物外形。
 * outerとholesを分けたまま返すため、中庭や複数棟を旧single-ringへ黙って潰さない。
 */
export interface ProjectFootprintRegion2D {
  id: string;
  outer: Point[];
  holes: Point[][];
}

export type ProjectFootprintRegionsResult2D =
  | { ok: true; source: 'legacy-shell' | 'v4'; regions: ProjectFootprintRegion2D[] }
  | { ok: false; source: 'v4'; issues: FootprintValidationIssueV4[] };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function snapValue(value: number, step: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return value;
  return Math.round(value / step) * step;
}

export function roundM(value: number): number {
  return Math.round(value * 100) / 100;
}

export function rectArea(rect: Rect): number {
  return rect.width * rect.depth;
}

export function shellPolygon(project: StoreProject): Point[] {
  return project.shellPolygon && project.shellPolygon.length >= 3
    ? project.shellPolygon
    : [
        { x: 0, y: 0 },
        { x: project.frontage, y: 0 },
        { x: project.frontage, y: project.depth },
        { x: 0, y: project.depth },
      ];
}

/**
 * Resolves only validated authoritative v4 geometry. A present but malformed v4 model is never
 * replaced by the legacy shellPolygon; callers can expose the returned diagnostic while rendering
 * zero authoritative shell geometry.
 */
export function resolveProjectFootprintRegions2D(
  project: StoreProject,
  levelId?: string,
): ProjectFootprintRegionsResult2D {
  if (!project.footprint) {
    return {
      ok: true,
      source: 'legacy-shell',
      regions: [{ id: 'legacy-shell', outer: shellPolygon(project), holes: [] }],
    };
  }
  const normalized = normalizeProjectFootprintV4(project);
  if (!normalized.ok) return { ok: false, source: 'v4', issues: normalized.issues };
  const resolved = levelId
    ? resolveFootprintSetV4(normalized.model, levelId)
    : normalized.model.base;
  return {
    ok: true,
    source: 'v4',
    regions: resolved.regions.map((region) => ({
      id: region.id,
      outer: region.outer.points.map((point) => ({ ...point })),
      holes: region.holes.map((hole) => hole.points.map((point) => ({ ...point }))),
    })),
  };
}

export function projectFootprintRegions(project: StoreProject, levelId?: string): ProjectFootprintRegion2D[] {
  const resolved = resolveProjectFootprintRegions2D(project, levelId);
  return resolved.ok ? resolved.regions : [];
}

/** single-ring専用の旧処理へ安全に渡せる場合だけ対象階の外周を返す。 */
export function legacyCompatibleProjectShell(project: StoreProject, levelId?: string): Point[] | null {
  const regions = projectFootprintRegions(project, levelId);
  if (regions.length !== 1 || regions[0].holes.length !== 0) return null;
  return regions[0].outer.map((point) => ({ ...point }));
}

export function projectFootprintBoundaryRings(project: StoreProject, levelId?: string): Point[][] {
  return projectFootprintRegions(project, levelId)
    .flatMap((region) => [region.outer, ...region.holes])
    .map((ring) => ring.map((point) => ({ ...point })));
}

/** outer内かつ全hole外にある点だけを建物内として扱う。 */
export function pointInProjectFootprint(
  point: Point,
  project: StoreProject,
  levelId?: string,
  tolerance = 0.001,
): boolean {
  return projectFootprintRegions(project, levelId).some((region) => (
    pointInPolygon(point, region.outer, tolerance)
    && region.holes.every((hole) => !pointInPolygon(point, hole, tolerance))
  ));
}

/** 候補polygonが1つのregion内に収まり、中庭・吹抜け面積へ侵入しないことを検査する。 */
export function polygonInsideProjectFootprint(
  polygon: Point[],
  project: StoreProject,
  levelId?: string,
  tolerance = 0.01,
): boolean {
  if (polygon.length < 3) return false;
  const permittedOverlapArea = Math.max(1e-9, tolerance * tolerance);
  return projectFootprintRegions(project, levelId).some((region) => (
    polygonInsidePolygon(polygon, region.outer, tolerance)
    && region.holes.every((hole) => polygonIntersectionArea(polygon, hole) <= permittedOverlapArea)
  ));
}

export function rectInsideProjectFootprint(
  rect: Rect,
  project: StoreProject,
  levelId?: string,
  tolerance = 0.01,
): boolean {
  const insetX = Math.min(Math.max(0, tolerance), Math.max(0, rect.width) / 2);
  const insetY = Math.min(Math.max(0, tolerance), Math.max(0, rect.depth) / 2);
  return polygonInsideProjectFootprint([
    { x: rect.x + insetX, y: rect.y + insetY },
    { x: rect.x + rect.width - insetX, y: rect.y + insetY },
    { x: rect.x + rect.width - insetX, y: rect.y + rect.depth - insetY },
    { x: rect.x + insetX, y: rect.y + rect.depth - insetY },
  ], project, levelId, tolerance);
}

export function shellArea(project: StoreProject, levelId?: string): number {
  if (!project.footprint) return polygonArea(shellPolygon(project));
  const resolved = levelId
    ? resolveFootprintSetV4(project.footprint, levelId)
    : project.footprint.base;
  return footprintSetAreaV4(resolved);
}

export function zonePolygon(zone: Zone): Point[] {
  const local = zone.polygon && zone.polygon.length >= 3
    ? zone.polygon
    : [
        { x: 0, y: 0 },
        { x: zone.width, y: 0 },
        { x: zone.width, y: zone.depth },
        { x: 0, y: zone.depth },
      ];
  return local.map((point) => ({ x: zone.x + point.x, y: zone.y + point.y }));
}

export function polygonArea(points: Point[]): number {
  if (points.length < 3) return 0;
  const doubled = points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0);
  return Math.abs(doubled) / 2;
}

export function zoneArea(zone: Zone): number {
  return polygonArea(zonePolygon(zone));
}

export function polygonCentroid(points: Point[]): Point {
  if (points.length < 3) return { x: 0, y: 0 };
  let twiceArea = 0;
  let cx = 0;
  let cy = 0;
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    const cross = point.x * next.y - next.x * point.y;
    twiceArea += cross;
    cx += (point.x + next.x) * cross;
    cy += (point.y + next.y) * cross;
  });
  if (Math.abs(twiceArea) < 0.000001) {
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    };
  }
  return { x: cx / (3 * twiceArea), y: cy / (3 * twiceArea) };
}

export function zoneCentroid(zone: Zone): Point {
  return polygonCentroid(zonePolygon(zone));
}

export function pointInPolygon(point: Point, polygon: Point[], tolerance = 0.001): boolean {
  for (let index = 0; index < polygon.length; index += 1) {
    const a = polygon[index];
    const b = polygon[(index + 1) % polygon.length];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length <= tolerance) continue;
    const distance = Math.abs((b.x - a.x) * (a.y - point.y) - (a.x - point.x) * (b.y - a.y)) / length;
    const within =
      point.x >= Math.min(a.x, b.x) - tolerance &&
      point.x <= Math.max(a.x, b.x) + tolerance &&
      point.y >= Math.min(a.y, b.y) - tolerance &&
      point.y <= Math.max(a.y, b.y) + tolerance;
    if (distance <= tolerance && within) return true;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const intersects = a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

export function rectInsidePolygon(rect: Rect, polygon: Point[], tolerance = 0.011): boolean {
  const insetX = Math.min(Math.max(0, tolerance), Math.max(0, rect.width) / 2);
  const insetY = Math.min(Math.max(0, tolerance), Math.max(0, rect.depth) / 2);
  return polygonInsidePolygon([
    { x: rect.x + insetX, y: rect.y + insetY },
    { x: rect.x + rect.width - insetX, y: rect.y + insetY },
    { x: rect.x + rect.width - insetX, y: rect.y + rect.depth - insetY },
    { x: rect.x + insetX, y: rect.y + rect.depth - insetY },
  ], polygon, tolerance);
}

export function polygonBounds(points: Point[]): Rect {
  if (points.length === 0) return { x: 0, y: 0, width: 0, depth: 0 };
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, width: Math.max(...xs) - minX, depth: Math.max(...ys) - minY };
}

export function zoneBounds(zone: Zone): Rect {
  return polygonBounds(zonePolygon(zone));
}

/** ラベル矩形がゾーン内に収まり、什器等との重なりが最小になる候補点を返す。 */
export function findZoneLabelCenter(zone: Zone, blockers: Rect[], labelWidth: number, labelDepth: number): Point {
  const polygon = zonePolygon(zone);
  const bounds = polygonBounds(polygon);
  const centroid = polygonCentroid(polygon);
  const fractions = [0.5, 0.2, 0.8, 0.35, 0.65];
  const candidates: Point[] = [centroid];
  fractions.forEach((fy) => fractions.forEach((fx) => candidates.push({ x: bounds.x + bounds.width * fx, y: bounds.y + bounds.depth * fy })));
  let best = centroid;
  let bestScore = Number.POSITIVE_INFINITY;
  candidates.forEach((candidate) => {
    if (!pointInPolygon(candidate, polygon, 0.001)) return;
    const labelRect = {
      x: candidate.x - labelWidth / 2,
      y: candidate.y - labelDepth / 2,
      width: labelWidth,
      depth: labelDepth,
    };
    const outsidePenalty = rectInsidePolygon(labelRect, polygon, 0.002) ? 0 : 10_000;
    const collisionPenalty = blockers.reduce((sum, blocker) => sum + overlapArea(labelRect, blocker), 0) * 1_000;
    const centerPenalty = Math.hypot(candidate.x - centroid.x, candidate.y - centroid.y) * 0.01;
    const score = outsidePenalty + collisionPenalty + centerPenalty;
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  });
  return best;
}

/** 画面上の最小間隔と線数予算を同時に満たす、1-2-2.5-5系列のグリッド間隔。 */
export function selectAdaptiveGridSteps(frontage: number, depth: number, scale: number, maxLines = 800): AdaptiveGridSteps {
  const safeFrontage = Math.max(0, Number.isFinite(frontage) ? frontage : 0);
  const safeDepth = Math.max(0, Number.isFinite(depth) ? depth : 0);
  const safeScale = Math.max(0.001, Number.isFinite(scale) ? scale : 1);
  const safeBudget = Math.max(20, Math.floor(Number.isFinite(maxLines) ? maxLines : 800));
  const requiredStep = Math.max(10 / safeScale, (safeFrontage + safeDepth) / Math.max(1, safeBudget - 2));
  const minorStep = niceGridStep(requiredStep);
  const majorStep = minorStep * 5;
  const estimatedLineCount = Math.floor(safeFrontage / minorStep) + Math.floor(safeDepth / minorStep) + 2;
  return { minorStep, majorStep, estimatedLineCount };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.depth && b.y < a.y + a.depth;
}

export function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const d = Math.min(a.y + a.depth, b.y + b.depth) - Math.max(a.y, b.y);
  return w > 0 && d > 0 ? w * d : 0;
}

export function rectContains(outer: Rect, inner: Rect, tolerance = 0.011): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.depth <= outer.y + outer.depth + tolerance
  );
}

export function pointInRect(px: number, py: number, rect: Rect): boolean {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.depth;
}

/** 多角形と軸平行矩形の接触・交差判定。回転形状の範囲選択でAABBの誤選択を避ける。 */
export function polygonIntersectsRect(polygon: Point[], rect: Rect, tolerance = 0.0001): boolean {
  if (polygon.length < 3) return false;
  const expanded = {
    x: rect.x - tolerance,
    y: rect.y - tolerance,
    width: rect.width + tolerance * 2,
    depth: rect.depth + tolerance * 2,
  };
  if (polygon.some((point) => pointInRect(point.x, point.y, expanded))) return true;
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.depth },
    { x: rect.x, y: rect.y + rect.depth },
  ];
  if (corners.some((point) => pointInPolygon(point, polygon, tolerance))) return true;
  return polygon.some((start, index) => {
    const end = polygon[(index + 1) % polygon.length];
    return corners.some((corner, cornerIndex) => segmentIntersectionParameters(start, end, corner, corners[(cornerIndex + 1) % corners.length]).length > 0);
  });
}

/** 線分を中心線とする一定幅の矩形。斜め壁・開口の選択形状に用いる。 */
export function orientedSegmentRect(start: Point, end: Point, width: number): Point[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const half = Math.max(0.0001, width) / 2;
  if (length <= 1e-9) {
    return [
      { x: start.x - half, y: start.y - half },
      { x: start.x + half, y: start.y - half },
      { x: start.x + half, y: start.y + half },
      { x: start.x - half, y: start.y + half },
    ];
  }
  const nx = -dy / length * half;
  const ny = dx / length * half;
  return [
    { x: start.x + nx, y: start.y + ny },
    { x: end.x + nx, y: end.y + ny },
    { x: end.x - nx, y: end.y - ny },
    { x: start.x - nx, y: start.y - ny },
  ];
}

/** 回転を考慮した什器の軸平行外接矩形。 */
export function fixtureBounds(fixture: Fixture): Rect {
  const radians = (fixture.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const width = fixture.width * cos + fixture.depth * sin;
  const depth = fixture.width * sin + fixture.depth * cos;
  const cx = fixture.x + fixture.width / 2;
  const cy = fixture.y + fixture.depth / 2;
  return { x: cx - width / 2, y: cy - depth / 2, width, depth };
}

/** 什器の実形状（回転済み4隅）。AABBではなく干渉判定に用いる。 */
export function fixturePolygon(fixture: Fixture): Point[] {
  const cx = fixture.x + fixture.width / 2;
  const cy = fixture.y + fixture.depth / 2;
  const angle = (fixture.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    { x: -fixture.width / 2, y: -fixture.depth / 2 },
    { x: fixture.width / 2, y: -fixture.depth / 2 },
    { x: fixture.width / 2, y: fixture.depth / 2 },
    { x: -fixture.width / 2, y: fixture.depth / 2 },
  ].map((point) => ({ x: cx + point.x * cos - point.y * sin, y: cy + point.x * sin + point.y * cos }));
}

export function orientedFixtureFront(fixture: Fixture, clearance: number): Point[] {
  const cx = fixture.x + fixture.width / 2;
  const cy = fixture.y + fixture.depth / 2;
  const angle = (fixture.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const local = [
    { x: -fixture.width / 2, y: -fixture.depth / 2 - clearance },
    { x: fixture.width / 2, y: -fixture.depth / 2 - clearance },
    { x: fixture.width / 2, y: -fixture.depth / 2 },
    { x: -fixture.width / 2, y: -fixture.depth / 2 },
  ];
  return local.map((point) => ({ x: cx + point.x * cos - point.y * sin, y: cy + point.x * sin + point.y * cos }));
}

/** 凸多角形同士の厳密なSAT交差判定。境界接触は干渉としない。 */
export function convexPolygonsOverlap(a: Point[], b: Point[], tolerance = 0.0001): boolean {
  const axes = [...polygonAxes(a), ...polygonAxes(b)];
  return axes.every((axis) => {
    const pa = projectPolygon(a, axis);
    const pb = projectPolygon(b, axis);
    return Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min) > tolerance;
  });
}

export function polygonDistance(a: Point[], b: Point[]): number {
  if (convexPolygonsOverlap(a, b, -0.0001)) return 0;
  let min = Number.POSITIVE_INFINITY;
  a.forEach((point) => { min = Math.min(min, pointToPolygonEdges(point, b)); });
  b.forEach((point) => { min = Math.min(min, pointToPolygonEdges(point, a)); });
  return min;
}

export function pointToPolygonDistance(point: Point, polygon: Point[]): number {
  if (polygon.length < 2) return Number.POSITIVE_INFINITY;
  return pointInPolygon(point, polygon, 0.0001) ? 0 : pointToPolygonEdges(point, polygon);
}

/** Distance to the polygon boundary regardless of whether the point is inside. */
export function pointToPolygonBoundaryDistance(point: Point, polygon: Point[]): number {
  return polygon.length < 2 ? Number.POSITIVE_INFINITY : pointToPolygonEdges(point, polygon);
}

export function polygonInsidePolygon(inner: Point[], outer: Point[], tolerance = 0.01): boolean {
  if (inner.length < 3 || outer.length < 3) return false;
  if (!inner.every((point) => pointInPolygon(point, outer, tolerance))) return false;
  return inner.every((start, index) => segmentInsidePolygon(start, inner[(index + 1) % inner.length], outer, tolerance));
}

/** Sutherland-Hodgman 法による凸多角形同士の交差面積。回転什器の載置率判定に用いる。 */
export function convexPolygonIntersectionArea(subject: Point[], clip: Point[]): number {
  if (subject.length < 3 || clip.length < 3) return 0;
  const clipSign = signedPolygonArea(clip) >= 0 ? 1 : -1;
  let output = subject.map((point) => ({ ...point }));
  for (let index = 0; index < clip.length && output.length > 0; index += 1) {
    const edgeStart = clip[index];
    const edgeEnd = clip[(index + 1) % clip.length];
    const input = output;
    output = [];
    let previous = input[input.length - 1];
    let previousInside = halfPlaneContains(previous, edgeStart, edgeEnd, clipSign);
    input.forEach((current) => {
      const currentInside = halfPlaneContains(current, edgeStart, edgeEnd, clipSign);
      if (currentInside !== previousInside) output.push(lineIntersection(previous, current, edgeStart, edgeEnd));
      if (currentInside) output.push(current);
      previous = current;
      previousInside = currentInside;
    });
  }
  return polygonArea(output);
}

/**
 * 単純多角形同士の実交差面積。凹形状を耳切りで三角形分割し、各凸交差を合算する。
 * AABBが重なるだけの相補形状や境界接触を面積として誤計上しない。
 */
export function polygonIntersectionArea(a: Point[], b: Point[]): number {
  const aTriangles = triangulateSimplePolygon(a);
  const bTriangles = triangulateSimplePolygon(b);
  if (aTriangles.length === 0 || bTriangles.length === 0) return 0;
  return aTriangles.reduce((sum, first) => (
    sum + bTriangles.reduce((inner, second) => inner + convexPolygonIntersectionArea(first, second), 0)
  ), 0);
}

function triangulateSimplePolygon(points: Point[]): Point[][] {
  const cleaned = removeRedundantPolygonPoints(points);
  if (cleaned.length < 3 || Math.abs(signedPolygonArea(cleaned)) <= 1e-9) return [];
  const vertices = signedPolygonArea(cleaned) > 0 ? cleaned : [...cleaned].reverse();
  const indices = vertices.map((_, index) => index);
  const triangles: Point[][] = [];
  let guard = vertices.length * vertices.length;
  while (indices.length > 3 && guard > 0) {
    guard -= 1;
    let clipped = false;
    for (let cursor = 0; cursor < indices.length; cursor += 1) {
      const previous = indices[(cursor - 1 + indices.length) % indices.length];
      const current = indices[cursor];
      const next = indices[(cursor + 1) % indices.length];
      const a = vertices[previous];
      const b = vertices[current];
      const c = vertices[next];
      if (cross(b.x - a.x, b.y - a.y, c.x - b.x, c.y - b.y) <= 1e-10) continue;
      const containsVertex = indices.some((candidate) => (
        candidate !== previous && candidate !== current && candidate !== next
        && pointInTriangle(vertices[candidate], a, b, c)
      ));
      if (containsVertex) continue;
      triangles.push([a, b, c]);
      indices.splice(cursor, 1);
      clipped = true;
      break;
    }
    if (!clipped) return [];
  }
  if (indices.length === 3) triangles.push(indices.map((index) => vertices[index]));
  return triangles;
}

function removeRedundantPolygonPoints(points: Point[]): Point[] {
  const unique = points.filter((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    return Math.hypot(point.x - previous.x, point.y - previous.y) > 1e-9;
  }).map((point) => ({ ...point }));
  let changed = true;
  while (changed && unique.length > 3) {
    changed = false;
    for (let index = 0; index < unique.length; index += 1) {
      const previous = unique[(index - 1 + unique.length) % unique.length];
      const current = unique[index];
      const next = unique[(index + 1) % unique.length];
      if (Math.abs(cross(current.x - previous.x, current.y - previous.y, next.x - current.x, next.y - current.y)) <= 1e-10) {
        unique.splice(index, 1);
        changed = true;
        break;
      }
    }
  }
  return unique;
}

function pointInTriangle(point: Point, a: Point, b: Point, c: Point): boolean {
  const ab = cross(b.x - a.x, b.y - a.y, point.x - a.x, point.y - a.y);
  const bc = cross(c.x - b.x, c.y - b.y, point.x - b.x, point.y - b.y);
  const ca = cross(a.x - c.x, a.y - c.y, point.x - c.x, point.y - c.y);
  return ab >= -1e-10 && bc >= -1e-10 && ca >= -1e-10;
}

function polygonAxes(points: Point[]): Point[] {
  return points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    const length = Math.hypot(dx, dy) || 1;
    return { x: -dy / length, y: dx / length };
  });
}

function projectPolygon(points: Point[], axis: Point): { min: number; max: number } {
  const values = points.map((point) => point.x * axis.x + point.y * axis.y);
  return { min: Math.min(...values), max: Math.max(...values) };
}

function pointToPolygonEdges(point: Point, polygon: Point[]): number {
  return polygon.reduce((min, start, index) => Math.min(min, pointToSegmentDistance(point, start, polygon[(index + 1) % polygon.length])), Number.POSITIVE_INFINITY);
}

function pointToSegmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq <= 1e-12) return Math.hypot(point.x - start.x, point.y - start.y);
  const t = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq, 0, 1);
  return Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t));
}

function segmentInsidePolygon(start: Point, end: Point, polygon: Point[], tolerance: number): boolean {
  const parameters = [0, 1];
  polygon.forEach((edgeStart, index) => {
    parameters.push(...segmentIntersectionParameters(start, end, edgeStart, polygon[(index + 1) % polygon.length]));
  });
  const sorted = parameters
    .filter((value) => value >= -1e-9 && value <= 1 + 1e-9)
    .map((value) => clamp(value, 0, 1))
    .sort((a, b) => a - b)
    .filter((value, index, values) => index === 0 || Math.abs(value - values[index - 1]) > 1e-7);
  return sorted.slice(0, -1).every((value, index) => {
    const next = sorted[index + 1];
    const t = (value + next) / 2;
    return pointInPolygon({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }, polygon, tolerance);
  });
}

function segmentIntersectionParameters(a: Point, b: Point, c: Point, d: Point): number[] {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const denominator = cross(rx, ry, sx, sy);
  const qpx = c.x - a.x;
  const qpy = c.y - a.y;
  if (Math.abs(denominator) > 1e-10) {
    const t = cross(qpx, qpy, sx, sy) / denominator;
    const u = cross(qpx, qpy, rx, ry) / denominator;
    return t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? [t] : [];
  }
  if (Math.abs(cross(qpx, qpy, rx, ry)) > 1e-10) return [];
  const lengthSq = rx * rx + ry * ry;
  if (lengthSq <= 1e-12) return [];
  return [((c.x - a.x) * rx + (c.y - a.y) * ry) / lengthSq, ((d.x - a.x) * rx + (d.y - a.y) * ry) / lengthSq]
    .filter((value) => value >= -1e-9 && value <= 1 + 1e-9);
}

function signedPolygonArea(points: Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function halfPlaneContains(point: Point, start: Point, end: Point, sign: number): boolean {
  return cross(end.x - start.x, end.y - start.y, point.x - start.x, point.y - start.y) * sign >= -1e-9;
}

function lineIntersection(a: Point, b: Point, c: Point, d: Point): Point {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const denominator = cross(rx, ry, sx, sy);
  if (Math.abs(denominator) <= 1e-12) return { ...b };
  const t = cross(c.x - a.x, c.y - a.y, sx, sy) / denominator;
  return { x: a.x + rx * t, y: a.y + ry * t };
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function niceGridStep(minimum: number): number {
  if (!Number.isFinite(minimum) || minimum <= 0) return 1;
  const exponent = Math.floor(Math.log10(minimum));
  const magnitude = 10 ** exponent;
  const normalized = minimum / magnitude;
  const factor = [1, 2, 2.5, 5, 10].find((candidate) => candidate >= normalized - 1e-9) ?? 10;
  return factor * magnitude;
}

export function formatArea(sqm: number): string {
  return `${sqm.toFixed(sqm >= 100 ? 0 : 1)}㎡`;
}

// Number#toLocaleString with options builds a new Intl.NumberFormat on every call, which showed
// up as a top drag-time hotspot in the 2D editor; the formatters are created once.
const METERS_FORMAT = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 2 });
const ONE_DECIMAL_FORMAT = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 1 });
const INTEGER_FORMAT = new Intl.NumberFormat('ja-JP');

export function formatMeters(m: number): string {
  return `${METERS_FORMAT.format(Math.round(m * 100) / 100)}m`;
}

export function formatYen(yen: number): string {
  if (yen >= 100000000) return `${ONE_DECIMAL_FORMAT.format(yen / 100000000)}億円`;
  if (yen >= 10000) return `${INTEGER_FORMAT.format(Math.round(yen / 10000))}万円`;
  return `${INTEGER_FORMAT.format(yen)}円`;
}
