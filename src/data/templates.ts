import type { Point, StoreProject, StoreType, Zone, ZoneKind } from '../types';
import { uid } from '../types';
import { pointInPolygon, polygonArea, polygonBounds, polygonInsidePolygon, polygonIntersectionArea, shellPolygon } from '../lib/geometry';
import { DEFAULT_FACADE_SPECIFICATION } from '../lib/facadeSettings';

export interface ZoneKindMeta {
  label: string;
  color: string;
  /** 間仕切りで囲う区画（3D表現・検証に使用） */
  enclosed: boolean;
}

export const ZONE_KINDS: Record<ZoneKind, ZoneKindMeta> = {
  entrance: { label: '出入口', color: '#7fb7a8', enclosed: false },
  sales: { label: '売場', color: '#e9c46a', enclosed: false },
  display: { label: 'ディスプレイ', color: '#f1d9a0', enclosed: false },
  dining: { label: '客席', color: '#e7a977', enclosed: false },
  kitchen: { label: '厨房', color: '#c76f5c', enclosed: true },
  checkout: { label: 'レジ', color: '#8fa9d8', enclosed: false },
  service: { label: 'サービスカウンター', color: '#9db8d2', enclosed: false },
  circulation: { label: '共用・垂直動線', color: '#c5d4d9', enclosed: true },
  fitting: { label: '試着室', color: '#b79ccb', enclosed: true },
  storage: { label: 'バックヤード', color: '#a8a29a', enclosed: true },
  staff: { label: 'スタッフルーム', color: '#b5b8ac', enclosed: true },
  office: { label: '事務室', color: '#c0b7a6', enclosed: true },
  restroom: { label: 'トイレ', color: '#93c1bd', enclosed: true },
  receiving: { label: '搬入', color: '#9aa5a1', enclosed: true },
  produce: { label: '青果', color: '#a3c76f', enclosed: false },
  deli: { label: '惣菜', color: '#e2a25c', enclosed: false },
  dairy: { label: '日配・チルド', color: '#a9cede', enclosed: false },
  frozen: { label: '冷凍', color: '#8db7d9', enclosed: false },
  queue: { label: 'レジ待ち', color: '#d5d8cf', enclosed: false },
  custom: { label: 'その他', color: '#cfc4ae', enclosed: false },
};

export function zoneKindLabel(kind: ZoneKind): string {
  return ZONE_KINDS[kind]?.label ?? kind;
}

/** 正規化座標(0..1)でのテンプレートゾーン。y=0が背面、y=1が道路・入口側。 */
interface TemplateZone {
  name?: string;
  kind: ZoneKind;
  x: number;
  y: number;
  w: number;
  d: number;
  required?: boolean;
  notes?: string;
}

export interface StoreTemplate {
  label: string;
  description: string;
  defaults: Pick<
    StoreProject,
    'frontage' | 'depth' | 'ceilingHeight' | 'expectedCustomers' | 'staffCount' | 'budgetYen' | 'aisleWidth'
  >;
  /** 検証: 必須ゾーン種別 */
  requiredKinds: ZoneKind[];
  /** 検証: 顧客用途（売場・客席等）面積の目安比率 [min, max] */
  customerAreaRatio: [number, number];
  zones: TemplateZone[];
}

export const STORE_TEMPLATES: Record<StoreType, StoreTemplate> = {
  restaurant: {
    label: '飲食店',
    description: '客席・厨房・レジ動線を軸にした基本構成',
    defaults: { frontage: 9, depth: 14, ceilingHeight: 2.7, expectedCustomers: 120, staffCount: 6, budgetYen: 18000000, aisleWidth: 1.2 },
    requiredKinds: ['entrance', 'dining', 'kitchen', 'restroom'],
    customerAreaRatio: [0.45, 0.7],
    zones: [
      { kind: 'kitchen', x: 0.0, y: 0.0, w: 0.46, d: 0.32, required: true, notes: '給排水・ダクト経路を確認' },
      { kind: 'storage', x: 0.46, y: 0.0, w: 0.28, d: 0.2, required: true },
      { kind: 'restroom', x: 0.74, y: 0.0, w: 0.26, d: 0.2, required: true },
      { kind: 'staff', x: 0.46, y: 0.2, w: 0.28, d: 0.12 },
      { kind: 'service', name: 'デシャップ', x: 0.0, y: 0.32, w: 0.46, d: 0.1, notes: '厨房と客席の受け渡し' },
      { kind: 'dining', x: 0.06, y: 0.44, w: 0.88, d: 0.42, required: true },
      { kind: 'checkout', x: 0.72, y: 0.88, w: 0.22, d: 0.1 },
      { kind: 'entrance', x: 0.36, y: 0.89, w: 0.24, d: 0.11, required: true },
    ],
  },
  cafe: {
    label: 'カフェ',
    description: 'カウンター提供とくつろぎ客席のバランス構成',
    defaults: { frontage: 8, depth: 11, ceilingHeight: 2.6, expectedCustomers: 150, staffCount: 4, budgetYen: 12000000, aisleWidth: 1.1 },
    requiredKinds: ['entrance', 'dining', 'kitchen', 'checkout'],
    customerAreaRatio: [0.45, 0.72],
    zones: [
      { kind: 'kitchen', x: 0.0, y: 0.0, w: 0.4, d: 0.28, required: true },
      { kind: 'storage', x: 0.4, y: 0.0, w: 0.3, d: 0.18 },
      { kind: 'restroom', x: 0.7, y: 0.0, w: 0.3, d: 0.18 },
      { kind: 'checkout', name: '注文カウンター', x: 0.0, y: 0.3, w: 0.32, d: 0.14, required: true, notes: '受け渡しと会計を兼用' },
      { kind: 'queue', x: 0.0, y: 0.46, w: 0.3, d: 0.22 },
      { kind: 'dining', x: 0.34, y: 0.34, w: 0.6, d: 0.52, required: true },
      { kind: 'entrance', x: 0.36, y: 0.86, w: 0.26, d: 0.14, required: true },
    ],
  },
  apparel: {
    label: 'アパレル',
    description: 'VMD・試着・レジをまとめた回遊型構成',
    defaults: { frontage: 10, depth: 12, ceilingHeight: 2.8, expectedCustomers: 200, staffCount: 4, budgetYen: 15000000, aisleWidth: 1.2 },
    requiredKinds: ['entrance', 'sales', 'fitting', 'checkout'],
    customerAreaRatio: [0.55, 0.8],
    zones: [
      { kind: 'storage', x: 0.0, y: 0.0, w: 0.3, d: 0.22, required: true },
      { kind: 'staff', x: 0.3, y: 0.0, w: 0.2, d: 0.22 },
      { kind: 'fitting', x: 0.72, y: 0.0, w: 0.28, d: 0.24, required: true },
      { kind: 'checkout', x: 0.5, y: 0.02, w: 0.2, d: 0.16, required: true },
      { kind: 'sales', name: '売場（メイン）', x: 0.04, y: 0.28, w: 0.92, d: 0.48, required: true },
      { kind: 'display', name: 'VMDステージ', x: 0.06, y: 0.8, w: 0.26, d: 0.14, notes: 'ファサードからの視認性を確保' },
      { kind: 'entrance', x: 0.38, y: 0.87, w: 0.26, d: 0.13, required: true },
    ],
  },
  retail: {
    label: '小売店',
    description: '棚什器の回遊とレジ前動線を確保した構成',
    defaults: { frontage: 11, depth: 13, ceilingHeight: 2.8, expectedCustomers: 300, staffCount: 5, budgetYen: 16000000, aisleWidth: 1.4 },
    requiredKinds: ['entrance', 'sales', 'checkout', 'storage'],
    customerAreaRatio: [0.55, 0.8],
    zones: [
      { kind: 'storage', x: 0.0, y: 0.0, w: 0.34, d: 0.2, required: true },
      { kind: 'office', x: 0.345, y: 0.0, w: 0.175, d: 0.2 },
      { kind: 'staff', x: 0.535, y: 0.0, w: 0.165, d: 0.2 },
      { kind: 'restroom', x: 0.82, y: 0.0, w: 0.18, d: 0.16 },
      { kind: 'sales', x: 0.04, y: 0.24, w: 0.92, d: 0.51, required: true },
      { kind: 'checkout', x: 0.64, y: 0.78, w: 0.3, d: 0.1, required: true },
      { kind: 'queue', x: 0.64, y: 0.9, w: 0.3, d: 0.08 },
      { kind: 'entrance', x: 0.3, y: 0.88, w: 0.26, d: 0.12, required: true },
    ],
  },
  convenience: {
    label: 'コンビニ',
    description: 'ゴンドラ回遊・チルド壁面・レジカウンターの定番構成',
    defaults: { frontage: 12, depth: 10, ceilingHeight: 2.6, expectedCustomers: 800, staffCount: 8, budgetYen: 20000000, aisleWidth: 1.2 },
    requiredKinds: ['entrance', 'sales', 'checkout', 'dairy', 'storage'],
    customerAreaRatio: [0.5, 0.78],
    zones: [
      { kind: 'storage', x: 0.0, y: 0.0, w: 0.26, d: 0.26, required: true },
      { kind: 'staff', x: 0.0, y: 0.26, w: 0.16, d: 0.16 },
      { kind: 'dairy', name: 'チルドケース', x: 0.28, y: 0.0, w: 0.72, d: 0.16, required: true, notes: '壁面リーチイン' },
      { kind: 'frozen', x: 0.84, y: 0.18, w: 0.16, d: 0.3 },
      { kind: 'sales', name: 'ゴンドラ売場', x: 0.27, y: 0.2, w: 0.57, d: 0.5, required: true },
      { kind: 'checkout', name: 'レジカウンター', x: 0.02, y: 0.48, w: 0.16, d: 0.36, required: true },
      { kind: 'deli', name: 'カウンターフーズ', x: 0.02, y: 0.86, w: 0.24, d: 0.12 },
      { kind: 'entrance', x: 0.42, y: 0.85, w: 0.22, d: 0.15, required: true },
    ],
  },
  supermarket: {
    label: 'スーパー',
    description: '青果から始まるワンウェイ動線と壁面冷設の構成',
    defaults: { frontage: 20, depth: 24, ceilingHeight: 3.5, expectedCustomers: 1500, staffCount: 25, budgetYen: 80000000, aisleWidth: 1.8 },
    requiredKinds: ['entrance', 'sales', 'checkout', 'produce', 'storage', 'receiving'],
    customerAreaRatio: [0.5, 0.75],
    zones: [
      { kind: 'receiving', x: 0.0, y: 0.0, w: 0.2, d: 0.14, required: true },
      { kind: 'storage', x: 0.2, y: 0.0, w: 0.3, d: 0.14, required: true },
      { kind: 'staff', x: 0.5, y: 0.0, w: 0.14, d: 0.14 },
      { kind: 'office', x: 0.64, y: 0.0, w: 0.12, d: 0.14 },
      { kind: 'restroom', x: 0.86, y: 0.0, w: 0.14, d: 0.12 },
      { kind: 'deli', x: 0.0, y: 0.16, w: 0.3, d: 0.14, notes: '対面ケース' },
      { kind: 'dairy', x: 0.32, y: 0.16, w: 0.42, d: 0.12 },
      { kind: 'frozen', x: 0.76, y: 0.16, w: 0.24, d: 0.14 },
      { kind: 'sales', name: 'グロサリー', x: 0.06, y: 0.32, w: 0.88, d: 0.36, required: true },
      { kind: 'produce', x: 0.62, y: 0.7, w: 0.34, d: 0.2, required: true, notes: '入口直後の主通路沿い' },
      { kind: 'checkout', name: 'チェックアウト', x: 0.06, y: 0.72, w: 0.5, d: 0.1, required: true },
      { kind: 'queue', x: 0.06, y: 0.84, w: 0.5, d: 0.08 },
      { kind: 'entrance', x: 0.64, y: 0.9, w: 0.24, d: 0.1, required: true },
    ],
  },
};

export const STORE_TYPE_ORDER: StoreType[] = ['restaurant', 'cafe', 'apparel', 'retail', 'convenience', 'supermarket'];

const TEMPLATE_GEOMETRY_EPSILON = 1e-7;
const MINIMUM_ZONE_AREA_RETENTION_RATIO = 0.2;

interface DirectedPolygonSegment {
  start: Point;
  end: Point;
}

function cross2D(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function signedPolygonArea2D(points: readonly Point[]): number {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function cleanTemplateRing(points: readonly Point[]): Point[] {
  const cleaned = points
    .filter((point, index) => {
      const previous = points[(index - 1 + points.length) % points.length];
      return Math.hypot(point.x - previous.x, point.y - previous.y) > TEMPLATE_GEOMETRY_EPSILON;
    })
    .map((point) => ({ ...point }));
  let changed = true;
  while (changed && cleaned.length > 3) {
    changed = false;
    for (let index = 0; index < cleaned.length; index += 1) {
      const previous = cleaned[(index - 1 + cleaned.length) % cleaned.length];
      const current = cleaned[index];
      const next = cleaned[(index + 1) % cleaned.length];
      const first = { x: current.x - previous.x, y: current.y - previous.y };
      const second = { x: next.x - current.x, y: next.y - current.y };
      if (Math.abs(cross2D(first.x, first.y, second.x, second.y)) <= TEMPLATE_GEOMETRY_EPSILON) {
        cleaned.splice(index, 1);
        changed = true;
        break;
      }
    }
  }
  return cleaned;
}

function counterClockwiseRing(points: readonly Point[]): Point[] {
  const cleaned = cleanTemplateRing(points);
  return signedPolygonArea2D(cleaned) >= 0 ? cleaned : [...cleaned].reverse();
}

function splitParameters2D(a: Point, b: Point, c: Point, d: Point): number[] {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const denominator = cross2D(rx, ry, sx, sy);
  const qx = c.x - a.x;
  const qy = c.y - a.y;
  if (Math.abs(denominator) > TEMPLATE_GEOMETRY_EPSILON) {
    const t = cross2D(qx, qy, sx, sy) / denominator;
    const u = cross2D(qx, qy, rx, ry) / denominator;
    return t >= -TEMPLATE_GEOMETRY_EPSILON && t <= 1 + TEMPLATE_GEOMETRY_EPSILON
      && u >= -TEMPLATE_GEOMETRY_EPSILON && u <= 1 + TEMPLATE_GEOMETRY_EPSILON
      ? [Math.min(1, Math.max(0, t))]
      : [];
  }
  if (Math.abs(cross2D(qx, qy, rx, ry)) > TEMPLATE_GEOMETRY_EPSILON) return [];
  const lengthSquared = rx * rx + ry * ry;
  if (lengthSquared <= TEMPLATE_GEOMETRY_EPSILON ** 2) return [];
  const first = (qx * rx + qy * ry) / lengthSquared;
  const second = ((d.x - a.x) * rx + (d.y - a.y) * ry) / lengthSquared;
  return [first, second]
    .filter((value) => value >= -TEMPLATE_GEOMETRY_EPSILON && value <= 1 + TEMPLATE_GEOMETRY_EPSILON)
    .map((value) => Math.min(1, Math.max(0, value)));
}

function boundarySegmentsInsidePolygon(subject: readonly Point[], clip: readonly Point[]): DirectedPolygonSegment[] {
  const clipEdges = clip.map((start, index) => ({ start, end: clip[(index + 1) % clip.length] }));
  return subject.flatMap((start, index): DirectedPolygonSegment[] => {
    const end = subject[(index + 1) % subject.length];
    const parameters = [0, 1, ...clipEdges.flatMap((edge) => splitParameters2D(start, end, edge.start, edge.end))]
      .sort((first, second) => first - second)
      .filter((value, parameterIndex, values) => parameterIndex === 0 || Math.abs(value - values[parameterIndex - 1]) > TEMPLATE_GEOMETRY_EPSILON);
    return parameters.slice(0, -1).flatMap((from, parameterIndex): DirectedPolygonSegment[] => {
      const to = parameters[parameterIndex + 1];
      if (to - from <= TEMPLATE_GEOMETRY_EPSILON) return [];
      const pointAt = (parameter: number): Point => ({
        x: start.x + (end.x - start.x) * parameter,
        y: start.y + (end.y - start.y) * parameter,
      });
      const middle = pointAt((from + to) / 2);
      return pointInPolygon(middle, [...clip], 1e-6) ? [{ start: pointAt(from), end: pointAt(to) }] : [];
    });
  });
}

function pointKey2D(point: Point): string {
  return `${Math.round(point.x * 1_000_000)},${Math.round(point.y * 1_000_000)}`;
}

function uniqueIntersectionBoundarySegments(segments: readonly DirectedPolygonSegment[]): DirectedPolygonSegment[] {
  const directed = new Map<string, DirectedPolygonSegment>();
  segments.forEach((segment) => {
    if (Math.hypot(segment.end.x - segment.start.x, segment.end.y - segment.start.y) <= TEMPLATE_GEOMETRY_EPSILON) return;
    const startKey = pointKey2D(segment.start);
    const endKey = pointKey2D(segment.end);
    const key = `${startKey}>${endKey}`;
    const reverse = `${endKey}>${startKey}`;
    if (directed.has(reverse)) directed.delete(reverse);
    else if (!directed.has(key)) directed.set(key, segment);
  });
  return [...directed.values()].sort((first, second) => {
    const firstKey = `${pointKey2D(first.start)}>${pointKey2D(first.end)}`;
    const secondKey = `${pointKey2D(second.start)}>${pointKey2D(second.end)}`;
    return firstKey.localeCompare(secondKey);
  });
}

function chooseNextBoundarySegment(
  previous: DirectedPolygonSegment,
  candidates: readonly { segment: DirectedPolygonSegment; index: number }[],
): { segment: DirectedPolygonSegment; index: number } {
  if (candidates.length === 1) return candidates[0];
  const incoming = { x: previous.end.x - previous.start.x, y: previous.end.y - previous.start.y };
  return [...candidates].sort((first, second) => {
    const turn = (candidate: DirectedPolygonSegment) => {
      const outgoing = { x: candidate.end.x - candidate.start.x, y: candidate.end.y - candidate.start.y };
      return Math.atan2(cross2D(incoming.x, incoming.y, outgoing.x, outgoing.y), incoming.x * outgoing.x + incoming.y * outgoing.y);
    };
    return turn(second.segment) - turn(first.segment) || first.index - second.index;
  })[0];
}

/** Simple-polygon intersection that retains disconnected components as separate rings. */
function intersectTemplateRingWithShell(subjectInput: readonly Point[], shellInput: readonly Point[]): Point[][] {
  const subject = counterClockwiseRing(subjectInput);
  const shell = counterClockwiseRing(shellInput);
  if (subject.length < 3 || shell.length < 3) return [];
  const segments = uniqueIntersectionBoundarySegments([
    ...boundarySegmentsInsidePolygon(subject, shell),
    ...boundarySegmentsInsidePolygon(shell, subject),
  ]);
  const indexesByStart = new Map<string, number[]>();
  segments.forEach((segment, index) => {
    const key = pointKey2D(segment.start);
    indexesByStart.set(key, [...(indexesByStart.get(key) ?? []), index]);
  });
  const unused = new Set(segments.map((_, index) => index));
  const rings: Point[][] = [];
  for (let seed = 0; seed < segments.length; seed += 1) {
    if (!unused.has(seed)) continue;
    const startKey = pointKey2D(segments[seed].start);
    const ring: Point[] = [];
    let currentIndex = seed;
    let closed = false;
    let guard = segments.length + 1;
    while (guard > 0 && unused.has(currentIndex)) {
      guard -= 1;
      const current = segments[currentIndex];
      unused.delete(currentIndex);
      ring.push({ ...current.start });
      const endKey = pointKey2D(current.end);
      if (endKey === startKey) {
        closed = true;
        break;
      }
      const candidates = (indexesByStart.get(endKey) ?? [])
        .filter((index) => unused.has(index))
        .map((index) => ({ segment: segments[index], index }));
      if (candidates.length === 0) break;
      currentIndex = chooseNextBoundarySegment(current, candidates).index;
    }
    if (!closed) continue;
    const cleaned = counterClockwiseRing(ring);
    if (
      cleaned.length >= 3
      && polygonArea(cleaned) > 0.001
      && polygonInsidePolygon(cleaned, subject, 0.002)
      && polygonInsidePolygon(cleaned, shell, 0.002)
    ) rings.push(cleaned);
  }
  const unique = new Map<string, Point[]>();
  rings.forEach((ring) => {
    const keys = ring.map(pointKey2D);
    const rotations = keys.map((_, index) => [...keys.slice(index), ...keys.slice(0, index)].join('|'));
    const key = [...rotations].sort()[0];
    if (!unique.has(key)) unique.set(key, ring);
  });
  return [...unique.values()].sort((first, second) => polygonArea(second) - polygonArea(first));
}

function zoneRectangle(zone: Pick<Zone, 'x' | 'y' | 'width' | 'depth'>): Point[] {
  return [
    { x: zone.x, y: zone.y },
    { x: zone.x + zone.width, y: zone.y },
    { x: zone.x + zone.width, y: zone.y + zone.depth },
    { x: zone.x, y: zone.y + zone.depth },
  ];
}

function ringsOverlapPositive(first: readonly Point[], second: readonly Point[]): boolean {
  const firstBounds = polygonBounds([...first]);
  const secondBounds = polygonBounds([...second]);
  const overlapWidth = Math.min(firstBounds.x + firstBounds.width, secondBounds.x + secondBounds.width)
    - Math.max(firstBounds.x, secondBounds.x);
  const overlapDepth = Math.min(firstBounds.y + firstBounds.depth, secondBounds.y + secondBounds.depth)
    - Math.max(firstBounds.y, secondBounds.y);
  if (overlapWidth <= 1e-6 || overlapDepth <= 1e-6) return false;
  if (ringIsAxisAlignedRectangle(first) && ringIsAxisAlignedRectangle(second)) return true;
  return polygonIntersectionArea([...first], [...second]) > 1e-6;
}

function minimumFunctionalSpan(zone: Zone): number {
  const originalShortSide = Math.min(zone.width, zone.depth);
  const preferred = ZONE_KINDS[zone.kind].enclosed ? 1.2 : zone.kind === 'entrance' ? 0.9 : 0.45;
  return Math.min(originalShortSide, preferred);
}

function ringIsAxisAlignedRectangle(ring: readonly Point[]): boolean {
  const cleaned = cleanTemplateRing(ring);
  const bounds = polygonBounds(cleaned);
  return cleaned.length === 4 && Math.abs(polygonArea(cleaned) - bounds.width * bounds.depth) <= 1e-5;
}

function ringMeetsFunctionalMinimum(zone: Zone, ring: readonly Point[]): boolean {
  const bounds = polygonBounds([...ring]);
  return (!ZONE_KINDS[zone.kind].enclosed || ringIsAxisAlignedRectangle(ring))
    && polygonArea([...ring]) >= zone.width * zone.depth * MINIMUM_ZONE_AREA_RETENTION_RATIO - 1e-6
    && Math.min(bounds.width, bounds.depth) >= minimumFunctionalSpan(zone) - 1e-6;
}

function deterministicRectangleFit(zone: Zone, shell: readonly Point[], occupied: readonly Point[][]): Point[] | null {
  const bounds = polygonBounds([...shell]);
  const desiredCenter = { x: zone.x + zone.width / 2, y: zone.y + zone.depth / 2 };
  const scales = [1, 0.9, 0.8, 0.7, 0.6, 0.55, 0.5, 0.45];
  for (const scale of scales) {
    const width = zone.width * scale;
    const depth = zone.depth * scale;
    if (width * depth < zone.width * zone.depth * MINIMUM_ZONE_AREA_RETENTION_RATIO - 1e-6) continue;
    if (Math.min(width, depth) < minimumFunctionalSpan(zone) - 1e-6) continue;
    const availableX = bounds.width - width;
    const availableY = bounds.depth - depth;
    if (availableX < -TEMPLATE_GEOMETRY_EPSILON || availableY < -TEMPLATE_GEOMETRY_EPSILON) continue;
    const candidateXs = Array.from({ length: 33 }, (_, index) => bounds.x + Math.max(0, availableX) * index / 32);
    const candidateYs = Array.from({ length: 33 }, (_, index) => bounds.y + Math.max(0, availableY) * index / 32);
    candidateXs.push(Math.min(bounds.x + Math.max(0, availableX), Math.max(bounds.x, desiredCenter.x - width / 2)));
    candidateYs.push(Math.min(bounds.y + Math.max(0, availableY), Math.max(bounds.y, desiredCenter.y - depth / 2)));
    const candidates = candidateXs.flatMap((x) => candidateYs.map((y) => ({
      x,
      y,
      score: (x + width / 2 - desiredCenter.x) ** 2 + (y + depth / 2 - desiredCenter.y) ** 2,
    }))).sort((first, second) => first.score - second.score || first.y - second.y || first.x - second.x);
    const fitted = candidates.find((candidate) => {
      const rectangle = zoneRectangle({ ...candidate, width, depth });
      return polygonInsidePolygon(rectangle, [...shell], 0.004)
        && occupied.every((ring) => !ringsOverlapPositive(rectangle, ring));
    });
    if (fitted) return zoneRectangle({ x: fitted.x, y: fitted.y, width, depth });
  }
  return null;
}

function zoneFromGlobalRing(zone: Zone, ringInput: readonly Point[]): Zone {
  const ring = counterClockwiseRing(ringInput);
  const bounds = polygonBounds(ring);
  const rectangle = ringIsAxisAlignedRectangle(ring);
  const next: Zone = {
    ...zone,
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    depth: bounds.depth,
  };
  if (!rectangle) {
    next.polygon = ring.map((point) => ({
      x: point.x - bounds.x,
      y: point.y - bounds.y,
    }));
  }
  return next;
}

function preferredTemplateZoneRing(zone: Zone, shell: readonly Point[]): Point[] | null {
  const rectangle = zoneRectangle(zone);
  if (polygonInsidePolygon(rectangle, [...shell], 0.004)) return rectangle;
  const clippedRings = intersectTemplateRingWithShell(rectangle, shell);
  const selected = clippedRings[0];
  return selected && ringMeetsFunctionalMinimum(zone, selected) ? selected : null;
}

function transformZonesIntoSafeRegion(
  zones: readonly Zone[],
  shell: readonly Point[],
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): Zone[] | null {
  const bounds = polygonBounds([...shell]);
  const coordinateValues = (axis: 'x' | 'y', start: number, length: number) => [...new Set([
    ...shell.map((point) => point[axis]),
    ...Array.from({ length: 17 }, (_, index) => start + length * index / 16),
  ].map((value) => Math.round(value * 1_000_000) / 1_000_000))].sort((first, second) => first - second);
  const xs = coordinateValues('x', bounds.x, bounds.width);
  const ys = coordinateValues('y', bounds.y, bounds.depth);
  type SafeRegion = { x: number; y: number; width: number; depth: number; area: number; score: number };
  let region: SafeRegion | null = null;
  const outranksRegion = (candidate: SafeRegion): boolean => !region
    || candidate.area > region.area + 1e-9
    || (Math.abs(candidate.area - region.area) <= 1e-9 && (
      candidate.score < region.score - 1e-9
      || (Math.abs(candidate.score - region.score) <= 1e-9 && (
        candidate.y < region.y - 1e-9
        || (Math.abs(candidate.y - region.y) <= 1e-9 && candidate.x < region.x)
      ))
    ));
  for (let firstX = 0; firstX < xs.length - 1; firstX += 1) {
    // Visit the largest extents first so a strong incumbent prunes almost all smaller
    // grid rectangles. The previous collect-and-sort implementation allocated and sorted
    // tens of thousands of candidates on every Generate click.
    for (let secondX = xs.length - 1; secondX > firstX; secondX -= 1) {
      const width = xs[secondX] - xs[firstX];
      for (let firstY = 0; firstY < ys.length - 1; firstY += 1) {
        for (let secondY = ys.length - 1; secondY > firstY; secondY -= 1) {
          const depth = ys[secondY] - ys[firstY];
          const area = width * depth;
          if (region && area < region.area - 1e-9) break;
          const scaleX = width / project.frontage;
          const scaleY = depth / project.depth;
          if (scaleX * scaleY < MINIMUM_ZONE_AREA_RETENTION_RATIO - 1e-6) continue;
          const functional = zones.every((zone) => {
            if (!ZONE_KINDS[zone.kind].enclosed) return true;
            const transformedWidth = zone.width * scaleX;
            const transformedDepth = zone.depth * scaleY;
            return Math.min(transformedWidth, transformedDepth) >= Math.min(0.9, Math.min(zone.width, zone.depth)) - 1e-6
              && Math.max(transformedWidth, transformedDepth) >= Math.min(1.1, Math.max(zone.width, zone.depth)) - 1e-6
              && transformedWidth * transformedDepth >= Math.min(0.99, zone.width * zone.depth) - 1e-6;
          });
          if (!functional) continue;
          const centerX = xs[firstX] + width / 2;
          const centerY = ys[firstY] + depth / 2;
          const candidate: SafeRegion = {
            x: xs[firstX],
            y: ys[firstY],
            width,
            depth,
            area,
            score: (centerX - (bounds.x + bounds.width / 2)) ** 2 + (centerY - (bounds.y + bounds.depth / 2)) ** 2,
          };
          if (!outranksRegion(candidate)) continue;
          if (polygonInsidePolygon(zoneRectangle(candidate), [...shell], 0.004)) region = candidate;
        }
      }
    }
  }
  if (!region) return null;
  const scaleX = region.width / project.frontage;
  const scaleY = region.depth / project.depth;
  return zones.map((zone) => ({
    ...zone,
    x: region.x + zone.x * scaleX,
    y: region.y + zone.y * scaleY,
    width: zone.width * scaleX,
    depth: zone.depth * scaleY,
  }));
}

function globallyPackTemplateZones(
  zones: readonly Zone[],
  shell: readonly Point[],
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): Zone[] | null {
  const safeRegionLayout = transformZonesIntoSafeRegion(zones, shell, project);
  if (safeRegionLayout) return safeRegionLayout;
  const indexes = zones.map((_, index) => index);
  const areaDescending = [...indexes].sort((first, second) => (
    zones[second].width * zones[second].depth - zones[first].width * zones[first].depth || first - second
  ));
  const functionalFirst = [...indexes].sort((first, second) => {
    const firstPriority = (zones[first].required ? 2 : 0) + (ZONE_KINDS[zones[first].kind].enclosed ? 1 : 0);
    const secondPriority = (zones[second].required ? 2 : 0) + (ZONE_KINDS[zones[second].kind].enclosed ? 1 : 0);
    return secondPriority - firstPriority
      || zones[second].width * zones[second].depth - zones[first].width * zones[first].depth
      || first - second;
  });
  const orderKeys = new Set<string>();
  const orders = [areaDescending, functionalFirst, indexes].filter((order) => {
    const key = order.join(',');
    if (orderKeys.has(key)) return false;
    orderKeys.add(key);
    return true;
  });
  for (const order of orders) {
    const occupied: Point[][] = [];
    const packed: Array<Zone | undefined> = new Array(zones.length);
    let failed = false;
    for (const index of order) {
      const fitted = deterministicRectangleFit(zones[index], shell, occupied);
      if (!fitted) {
        failed = true;
        break;
      }
      packed[index] = zoneFromGlobalRing(zones[index], fitted);
      occupied.push(fitted);
    }
    if (!failed && packed.every(Boolean)) return packed as Zone[];
  }
  return null;
}

export function storeTypeLabel(type: StoreType): string {
  return STORE_TEMPLATES[type].label;
}

export interface ZoneGenerationDiagnostic {
  code: 'invalid-shell' | 'insufficient-space' | 'zone-packed';
  message: string;
  zoneId?: string;
  zoneKind?: ZoneKind;
}

export interface ZoneGenerationResult {
  ok: boolean;
  zones: Zone[];
  diagnostics: ZoneGenerationDiagnostic[];
}

function instantiateTemplateZones(project: StoreProject, levelId: string): Zone[] {
  const template = STORE_TEMPLATES[project.storeType];
  const round = (v: number) => Math.round(v * 20) / 20; // 0.05m単位
  return template.zones.map((tz): Zone => {
    const meta = ZONE_KINDS[tz.kind];
    return {
      id: uid('zone'),
      name: tz.name ?? meta.label,
      kind: tz.kind,
      levelId,
      x: round(tz.x * project.frontage),
      y: round(tz.y * project.depth),
      width: round(tz.w * project.frontage),
      depth: round(tz.d * project.depth),
      color: meta.color,
      locked: false,
      required: tz.required ?? false,
      notes: tz.notes ?? '',
    };
  });
}

/** Detailed fail-closed API used by destructive UI workflows. */
export function generateZonesWithDiagnostics(project: StoreProject, levelId = 'level_ground'): ZoneGenerationResult {
  const zones = instantiateTemplateZones(project, levelId);
  if (!project.shellPolygon) return { ok: true, zones, diagnostics: [] };
  if (project.shellPolygon.length < 3) {
    return {
      ok: false,
      zones: [],
      diagnostics: [{ code: 'invalid-shell', message: '建物外形の頂点が不足しているため、区画生成を中止しました。' }],
    };
  }
  const shell = counterClockwiseRing(shellPolygon(project));
  if (shell.length < 3 || polygonArea(shell) <= 0.001) {
    return {
      ok: false,
      zones: [],
      diagnostics: [{ code: 'invalid-shell', message: '建物外形が退化または自己交差しているため、区画生成を中止しました。' }],
    };
  }

  // Reserve every safe original/clipped ring before packing displaced zones. This prevents an
  // early fallback from consuming a later template zone's valid location.
  const assigned: Array<Zone | undefined> = new Array(zones.length);
  const occupied: Point[][] = [];
  const fallbackIndexes: number[] = [];
  zones.forEach((zone, index) => {
    const originalRectangle = zoneRectangle(zone);
    const originalInside = polygonInsidePolygon(originalRectangle, shell, 0.004);
    const preferred = preferredTemplateZoneRing(zone, shell);
    if (preferred && occupied.every((ring) => !ringsOverlapPositive(preferred, ring))) {
      assigned[index] = originalInside ? zone : zoneFromGlobalRing(zone, preferred);
      occupied.push(preferred);
    } else {
      fallbackIndexes.push(index);
    }
  });

  const diagnostics: ZoneGenerationDiagnostic[] = [];
  let localPackingFailure: Zone | undefined;
  for (const index of fallbackIndexes) {
    const zone = zones[index];
    const fitted = deterministicRectangleFit(zone, shell, occupied);
    if (!fitted) {
      localPackingFailure = zone;
      break;
    }
    assigned[index] = zoneFromGlobalRing(zone, fitted);
    occupied.push(fitted);
    diagnostics.push({
      code: 'zone-packed',
      message: `「${zone.name}」を建物外形内の空き領域へ再配置しました。`,
      zoneId: zone.id,
      zoneKind: zone.kind,
    });
  }

  if (localPackingFailure) {
    const globallyPacked = globallyPackTemplateZones(zones, shell, project);
    if (globallyPacked) {
      return {
        ok: true,
        zones: globallyPacked,
        diagnostics: globallyPacked.map((zone) => ({
          code: 'zone-packed' as const,
          message: `「${zone.name}」を建物外形内の空き領域へ再配置しました。`,
          zoneId: zone.id,
          zoneKind: zone.kind,
        })),
      };
    }
    return {
      ok: false,
      zones: [],
      diagnostics: [{
        code: 'insufficient-space',
        message: `「${localPackingFailure.name}」を含む全区画を機能寸法のまま配置できないため、区画生成を中止しました。`,
        zoneId: localPackingFailure.id,
        zoneKind: localPackingFailure.kind,
      }],
    };
  }

  const complete = assigned.every((zone): zone is Zone => Boolean(zone));
  if (!complete) {
    return {
      ok: false,
      zones: [],
      diagnostics: [{ code: 'insufficient-space', message: '全区画を安全に配置できないため、区画生成を中止しました。' }],
    };
  }
  return { ok: true, zones: assigned as Zone[], diagnostics };
}

/** Backward-compatible deterministic zone-array API. Failure returns an empty, non-partial plan. */
export function generateZones(project: StoreProject, levelId = 'level_ground'): Zone[] {
  return generateZonesWithDiagnostics(project, levelId).zones;
}

export function createDefaultProject(storeType: StoreType = 'restaurant'): StoreProject {
  const template = STORE_TEMPLATES[storeType];
  return {
    id: uid('project'),
    name: `新規${template.label}プラン`,
    storeType,
    ...template.defaults,
    floorElevation: 0,
    floorFinish: 'concrete',
    facade: { ...DEFAULT_FACADE_SPECIFICATION },
    notes: '',
  };
}
