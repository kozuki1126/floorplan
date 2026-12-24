import type { Fixture, FixtureKind, Obstacle, Opening, Point, Wall, Zone, ZoneKind } from '../types';
import { uid } from '../types';
import {
  fixturePolygon,
  orientedFixtureFront,
  pointToPolygonBoundaryDistance,
  polygonBounds,
  polygonDistance,
  polygonInsidePolygon,
  polygonIntersectionArea,
  polygonIntersectsRect,
  rectsOverlap,
  zonePolygon,
} from '../lib/geometry';
import { buildOpeningPlanGeometry } from '../lib/openingGeometry2D';

export interface FixtureKindMeta {
  label: string;
  width: number;
  depth: number;
  height: number;
  color: string;
  /** 概算単価（円）。積算の目安で、実機・メーカーにより変動する。 */
  unitPriceYen: number;
  /** 提供席数（客席什器のみ）。収容概算に使う。 */
  seats: number;
}

export const FIXTURE_KINDS: Record<FixtureKind, FixtureKindMeta> = {
  table2: { label: '2人テーブル', width: 0.7, depth: 0.7, height: 0.72, color: '#b98d5f', unitPriceYen: 30000, seats: 2 },
  table4: { label: '4人テーブル', width: 1.2, depth: 0.8, height: 0.72, color: '#a97e52', unitPriceYen: 45000, seats: 4 },
  chair: { label: '椅子', width: 0.48, depth: 0.52, height: 0.85, color: '#8c7157', unitPriceYen: 12000, seats: 1 },
  counter: { label: 'カウンター', width: 1.8, depth: 0.6, height: 0.95, color: '#8d7355', unitPriceYen: 120000, seats: 3 },
  shelf: { label: '陳列棚', width: 1.8, depth: 0.6, height: 1.5, color: '#7d8a96', unitPriceYen: 60000, seats: 0 },
  rack: { label: 'ハンガーラック', width: 1.5, depth: 0.6, height: 1.4, color: '#9a8fb0', unitPriceYen: 25000, seats: 0 },
  register: { label: 'レジ台', width: 1.2, depth: 0.7, height: 1.0, color: '#5f7ea8', unitPriceYen: 400000, seats: 0 },
  fridge: { label: '冷蔵ケース', width: 1.8, depth: 0.8, height: 1.9, color: '#6fa3c2', unitPriceYen: 350000, seats: 0 },
  freezer: { label: '冷凍ケース', width: 1.8, depth: 0.9, height: 0.9, color: '#5b8fc0', unitPriceYen: 400000, seats: 0 },
  sink: { label: 'シンク', width: 1.2, depth: 0.65, height: 0.85, color: '#8fa6a3', unitPriceYen: 80000, seats: 0 },
  toilet: { label: '便器', width: 0.7, depth: 1.1, height: 0.78, color: '#dce5e3', unitPriceYen: 220000, seats: 0 },
  washbasin: { label: '手洗器', width: 0.6, depth: 0.5, height: 0.82, color: '#dce5e3', unitPriceYen: 130000, seats: 0 },
  stove: { label: '加熱調理台', width: 1.2, depth: 0.65, height: 0.85, color: '#5c5a58', unitPriceYen: 250000, seats: 0 },
  sofa: { label: 'ソファ', width: 1.6, depth: 0.8, height: 0.75, color: '#ad6a58', unitPriceYen: 90000, seats: 3 },
  plant: { label: '観葉植物', width: 0.5, depth: 0.5, height: 1.6, color: '#5e8f52', unitPriceYen: 8000, seats: 0 },
  aircon: { label: '空調室内機', width: 0.95, depth: 0.95, height: 0.26, color: '#e7ecea', unitPriceYen: 450000, seats: 0 },
  custom: { label: 'その他什器', width: 1.0, depth: 1.0, height: 1.0, color: '#a09a8c', unitPriceYen: 50000, seats: 0 },
};

export const FIXTURE_PALETTE: FixtureKind[] = [
  'table2',
  'table4',
  'chair',
  'sofa',
  'counter',
  'shelf',
  'rack',
  'register',
  'fridge',
  'freezer',
  'sink',
  'toilet',
  'washbasin',
  'stove',
  'plant',
  'aircon',
  'custom',
];

/** This exact retail SKU is the table alone: the nominal 4-person description is not supplied chairs.
 * Legacy generic table kinds and aliases retain their planning capacity. */
export function isTableOnlyFixture(fixture: Pick<Fixture, 'kind' | 'assetPresetId' | 'shapeKey'>): boolean {
  // Dedicated VEDBO body contains no chairs. Even a mismatched role must
  // not manufacture estimated seats from a static table-only footprint.
  return fixture.assetPresetId === 'ikea-vedbo-10417456-white' || fixture.shapeKey === 'dining-table-rounded-splayed'
    ||((fixture.kind === 'table2' || fixture.kind === 'table4') && fixture.assetPresetId === 'ikea-sandsberg-09420394-black');
}

export function fixtureKindLabel(kind: FixtureKind): string {
  return FIXTURE_KINDS[kind]?.label ?? kind;
}

export function createFixture(kind: FixtureKind, x: number, y: number, levelId = 'level_ground'): Fixture {
  return createFixtureRecord(kind, x, y, levelId, uid('fix'));
}

function createFixtureRecord(kind: FixtureKind, x: number, y: number, levelId: string, id: string): Fixture {
  const meta = FIXTURE_KINDS[kind];
  return {
    id,
    name: meta.label,
    kind,
    levelId,
    x: Math.round((x - meta.width / 2) * 20) / 20,
    y: Math.round((y - meta.depth / 2) * 20) / 20,
    width: meta.width,
    depth: meta.depth,
    height: meta.height,
    rotation: 0,
    color: meta.color,
    locked: false,
  };
}

/** Auto-layout drafts deliberately avoid uid()/Math.random; stable ids are assigned per zone below. */
function createAutoFixture(kind: FixtureKind, x: number, y: number, levelId: string): Fixture {
  return createFixtureRecord(kind, x, y, levelId, 'auto-pending');
}

interface GridSpec {
  kind: FixtureKind;
  spacingX: number;
  spacingY: number;
  margin: number;
  maxCols?: number;
  maxRows?: number;
  corridorX?: number;
  corridorWidth?: number;
}

/** ゾーン内へ什器をグリッド配置する（決定論的）。 */
function fillGrid(zone: Zone, spec: GridSpec): Fixture[] {
  const meta = FIXTURE_KINDS[spec.kind];
  const usableW = zone.width - spec.margin * 2;
  const usableD = zone.depth - spec.margin * 2;
  if (usableW < meta.width || usableD < meta.depth) return [];
  const cols = Math.min(spec.maxCols ?? 12, Math.max(1, Math.floor(usableW / spec.spacingX)));
  const rows = Math.min(spec.maxRows ?? 12, Math.max(1, Math.floor(usableD / spec.spacingY)));
  const fixtures: Fixture[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cx = zone.x + spec.margin + ((col + 0.5) / cols) * usableW;
      const cy = zone.y + spec.margin + ((row + 0.5) / rows) * usableD;
      if (spec.corridorX !== undefined && Math.abs(cx - spec.corridorX) < (spec.corridorWidth ?? 1.2) / 2) continue;
      fixtures.push(createAutoFixture(spec.kind, cx, cy, zone.levelId));
    }
  }
  return fixtures;
}

/** 幅方向に一列並べる。 */
function fillRow(zone: Zone, kind: FixtureKind, count: number, cy: number, rotation = 0, inset = 0): Fixture[] {
  const fixtures: Fixture[] = [];
  const usableW = Math.max(0.1, zone.width - inset * 2);
  for (let index = 0; index < count; index += 1) {
    const cx = zone.x + inset + ((index + 0.5) / count) * usableW;
    const fixture = createAutoFixture(kind, cx, cy, zone.levelId);
    fixture.rotation = rotation;
    fixtures.push(fixture);
  }
  return fixtures;
}

/** Places a row with a guaranteed edge-to-edge circulation gap. */
function clearanceRow(
  zone: Zone,
  kind: FixtureKind,
  requestedCount: number,
  cy: number,
  rotation: 0 | 180,
  inset: number,
  gap: number,
  alignment: 'left' | 'center' = 'center',
): Fixture[] {
  const meta = FIXTURE_KINDS[kind];
  const usableWidth = Math.max(0, zone.width - inset * 2);
  const count = Math.min(requestedCount, Math.floor((usableWidth + gap) / (meta.width + gap)));
  if (count < 1) return [];
  const occupiedWidth = meta.width * count + gap * (count - 1);
  let cursor = zone.x + (alignment === 'left' ? inset : (zone.width - occupiedWidth) / 2);
  return Array.from({ length: count }, () => {
    const fixture = createAutoFixture(kind, cursor + meta.width / 2, cy, zone.levelId);
    fixture.rotation = rotation;
    cursor += meta.width + gap;
    return fixture;
  });
}

/** Narrow/deep checkout zones use a longitudinal bank with a customer aisle on both sides. */
function checkoutColumn(zone: Zone): Fixture[] {
  const kind: FixtureKind = 'register';
  const meta = FIXTURE_KINDS[kind];
  const count = 2;
  const gap = AUTO_MIN_CUSTOMER_CLEARANCE;
  const occupiedDepth = meta.width * count + gap;
  const inset = 0.15;
  if (zone.width < meta.depth + 0.3 || zone.depth < occupiedDepth + inset) return [];
  // Rotation 90 faces +X. Back-align the bank so its full customer approach remains in the bay.
  const cx = zone.x + meta.depth / 2 + inset;
  let cursor = zone.y + inset;
  return Array.from({ length: count }, () => {
    const cy = cursor + meta.width / 2;
    cursor += meta.width + gap;
    const fixture = createAutoFixture(kind, cx, cy, zone.levelId);
    fixture.rotation = 90;
    return fixture;
  });
}

function wallRow(zone: Zone, kind: FixtureKind, side: 'back' | 'front' | 'left' | 'right', count: number, margin = 0.15): Fixture[] {
  const meta = FIXTURE_KINDS[kind];
  const fixtures: Fixture[] = [];
  const horizontal = side === 'back' || side === 'front';
  const usable = horizontal ? zone.width - margin * 2 : zone.depth - margin * 2;
  const span = horizontal ? meta.width : meta.width;
  const maxCount = Math.max(1, Math.min(count, Math.floor(usable / Math.max(span, 0.3))));
  for (let index = 0; index < maxCount; index += 1) {
    const t = margin + ((index + 0.5) / maxCount) * usable;
    const cx = horizontal ? zone.x + t : side === 'left' ? zone.x + meta.depth / 2 + margin : zone.x + zone.width - meta.depth / 2 - margin;
    const cy = horizontal ? (side === 'back' ? zone.y + meta.depth / 2 + margin : zone.y + zone.depth - meta.depth / 2 - margin) : zone.y + t;
    const fixture = createAutoFixture(kind, cx, cy, zone.levelId);
    // Local -Y is the service/customer front. Every wall-mounted fixture faces into the plan.
    fixture.rotation = side === 'back' ? 180 : side === 'front' ? 0 : side === 'left' ? 90 : 270;
    fixtures.push(fixture);
  }
  return fixtures;
}

function workLine(
  zone: Zone,
  items: FixtureKind[],
  side: 'back' | 'front' = 'back',
  minimumGap = 0.95,
  alignment: 'left' | 'center' = 'center',
): Fixture[] {
  const totalWidth = items.reduce((sum, kind) => sum + FIXTURE_KINDS[kind].width, 0);
  const gap = items.length > 1 ? minimumGap : 0;
  const occupiedWidth = totalWidth + gap * Math.max(0, items.length - 1);
  const edgeInset = 0.2;
  if (occupiedWidth > zone.width - edgeInset * 2 + 0.001) return [];
  let cursor = zone.x + (alignment === 'left' ? edgeInset : (zone.width - occupiedWidth) / 2);
  return items.map((kind) => {
    const meta = FIXTURE_KINDS[kind];
    const cx = cursor + meta.width / 2;
    cursor += meta.width + gap;
    const cy = side === 'back' ? zone.y + meta.depth / 2 + 0.15 : zone.y + zone.depth - meta.depth / 2 - 0.15;
    const fixture = createAutoFixture(kind, cx, cy, zone.levelId);
    // Local fixture front is -Y. Back-wall equipment faces into the room; front-wall equipment faces back.
    fixture.rotation = side === 'back' ? 180 : 0;
    return fixture;
  });
}

function fixtureRect(fixture: Fixture): { x: number; y: number; width: number; depth: number } {
  const rotated = fixture.rotation % 180 !== 0;
  const width = rotated ? fixture.depth : fixture.width;
  const depth = rotated ? fixture.width : fixture.depth;
  const cx = fixture.x + fixture.width / 2;
  const cy = fixture.y + fixture.depth / 2;
  return { x: cx - width / 2, y: cy - depth / 2, width, depth };
}

function overlap(a: { x: number; y: number; width: number; depth: number }, b: { x: number; y: number; width: number; depth: number }, pad = 0): boolean {
  return a.x - pad < b.x + b.width && b.x - pad < a.x + a.width && a.y - pad < b.y + b.depth && b.y - pad < a.y + a.depth;
}

function fixtureBlockedByObstacles(fixture: Fixture, obstacles: Obstacle[]): boolean {
  return obstacles.some((obstacle) => {
    if (obstacle.levelId !== fixture.levelId) return false;
    const clearance = obstacle.kind === 'door' ? 1 : obstacle.kind === 'window' ? 0.45 : 0.08;
    return overlap(fixtureRect(fixture), obstacle, clearance);
  });
}

function rejectBlocked(fixtures: Fixture[], obstacles: Obstacle[]): Fixture[] {
  return fixtures.filter((fixture) => !fixtureBlockedByObstacles(fixture, obstacles));
}

interface SwingClearance {
  levelId: string;
  polygon: Point[];
  bounds: ReturnType<typeof polygonBounds>;
}

export interface AutoFixtureArchitecture {
  walls: readonly Wall[];
  openings: readonly Opening[];
}

function openingSwingClearances(architecture?: AutoFixtureArchitecture): SwingClearance[] {
  if (!architecture) return [];
  const wallById = new Map(architecture.walls.map((wall) => [wall.id, wall] as const));
  return architecture.openings.flatMap((opening): SwingClearance[] => {
    const wall = wallById.get(opening.hostWallId);
    if (!wall || wall.phase === 'demolish' || opening.kind !== 'door') return [];
    const geometry = buildOpeningPlanGeometry(wall, opening);
    if (!geometry) return [];
    return geometry.swingEnvelopes.map((polygon) => ({
      levelId: wall.levelId,
      polygon,
      bounds: polygonBounds(polygon),
    }));
  });
}

function fixtureBlockedBySwingClearance(fixture: Fixture, clearances: readonly SwingClearance[]): boolean {
  const polygon = fixturePolygon(fixture);
  const bounds = polygonBounds(polygon);
  return clearances.some((clearance) => (
    clearance.levelId === fixture.levelId
    && rectsOverlap(bounds, clearance.bounds)
    && polygonIntersectionArea(polygon, clearance.polygon) > 1e-6
  ));
}

const AUTO_MIN_CUSTOMER_CLEARANCE = 0.75;
const AUTO_MIN_BACK_CLEARANCE = 0.6;
const AUTO_MIN_WORK_CLEARANCE = 0.9;
const FALLBACK_UNIFORM_AXIS_SAMPLES = 48;

function autoFixtureClearance(a: Fixture, b: Fixture): number {
  if ([a.kind, b.kind].some((kind) => ['sink', 'stove', 'counter', 'fridge', 'freezer'].includes(kind))) return AUTO_MIN_WORK_CLEARANCE;
  if ([a.kind, b.kind].some((kind) => ['shelf', 'rack', 'register'].includes(kind))) return AUTO_MIN_CUSTOMER_CLEARANCE;
  return AUTO_MIN_BACK_CLEARANCE;
}

function stableAutoFixtureId(zone: Zone, index: number): string {
  const safe = (value: string) => value.replace(/[^A-Za-z0-9_-]+/g, '-');
  return `auto_${safe(zone.levelId)}_${safe(zone.id)}_${String(index + 1).padStart(2, '0')}`;
}

function registerFacesApproach(candidate: Fixture, zones: Zone[]): boolean {
  const center = { x: candidate.x + candidate.width / 2, y: candidate.y + candidate.depth / 2 };
  const approach = zones
    .filter((zone) => zone.levelId === candidate.levelId && (zone.kind === 'entrance' || zone.kind === 'queue'))
    .map((zone) => ({ x: zone.x + zone.width / 2, y: zone.y + zone.depth / 2 }))
    .sort((a, b) => Math.hypot(a.x - center.x, a.y - center.y) - Math.hypot(b.x - center.x, b.y - center.y))[0];
  if (!approach) return true;
  const front = orientedFixtureFront(candidate, AUTO_MIN_WORK_CLEARANCE);
  const frontCenter = front.reduce((sum, point) => ({ x: sum.x + point.x / front.length, y: sum.y + point.y / front.length }), { x: 0, y: 0 });
  const frontVector = { x: frontCenter.x - center.x, y: frontCenter.y - center.y };
  const approachVector = { x: approach.x - center.x, y: approach.y - center.y };
  const denominator = Math.hypot(frontVector.x, frontVector.y) * Math.hypot(approachVector.x, approachVector.y);
  if (denominator <= 0.0001) return true;
  return (frontVector.x * approachVector.x + frontVector.y * approachVector.y) / denominator > 0.5;
}

function acceptsAutoFixture(
  candidate: Fixture,
  owner: Zone,
  accepted: Fixture[],
  obstacles: Obstacle[],
  shell: Point[],
  zones: Zone[],
  swingClearances: readonly SwingClearance[],
): boolean {
  const polygon = fixturePolygon(candidate);
  const ownerPolygon = zonePolygon(owner);
  if (!polygonInsidePolygon(polygon, ownerPolygon, 0.015)) return false;
  if (!polygonInsidePolygon(polygon, shell, 0.015)) return false;
  if (['fridge', 'freezer'].includes(candidate.kind)
    && polygon.some((point) => pointToPolygonBoundaryDistance(point, shell) < 0.085)) return false;
  if (fixtureBlockedByObstacles(candidate, obstacles)) return false;
  if (fixtureBlockedBySwingClearance(candidate, swingClearances)) return false;
  if (candidate.kind === 'register' && !registerFacesApproach(candidate, zones)) return false;
  const needsKitchenWorkFront = owner.kind === 'kitchen' && ['sink', 'stove', 'counter'].includes(candidate.kind);
  const needsServiceFront = ['register', 'fridge', 'freezer'].includes(candidate.kind);
  if (needsKitchenWorkFront || needsServiceFront) {
    const front = orientedFixtureFront(candidate, AUTO_MIN_WORK_CLEARANCE);
    if (needsKitchenWorkFront && !polygonInsidePolygon(front, ownerPolygon, 0.015)) return false;
    if (!polygonInsidePolygon(front, shell, 0.015)) return false;
    if (obstacles.some((obstacle) => (
      obstacle.levelId === candidate.levelId
      && obstacle.kind !== 'window'
      && polygonIntersectsRect(front, obstacle)
    ))) return false;
  }
  return accepted.every((other) => (
    other.levelId !== candidate.levelId
    || polygonDistance(polygon, fixturePolygon(other)) + 0.0001 >= autoFixtureClearance(candidate, other)
  ));
}

const AUTO_ZONE_REQUIREMENTS: Partial<Record<ZoneKind, FixtureKind[][]>> = {
  dining: [['table4', 'table2', 'sofa']],
  sales: [['shelf', 'rack']],
  display: [['rack', 'shelf']],
  produce: [['shelf']],
  dairy: [['fridge']],
  frozen: [['freezer']],
  checkout: [['register']],
  service: [['counter']],
  deli: [['counter']],
  kitchen: [['sink'], ['stove']],
  storage: [['shelf']],
  receiving: [['shelf']],
};

function axisSearchValues(min: number, max: number, target: number): number[] {
  if (max < min - 0.001) return [];
  const values = new Set<number>();
  const add = (value: number) => values.add(Math.round(Math.max(min, Math.min(max, value)) * 20) / 20);
  add(min);
  add(max);
  add(target);
  const span = Math.max(0, max - min);
  for (let index = 0; index < FALLBACK_UNIFORM_AXIS_SAMPLES; index += 1) {
    const t = index / (FALLBACK_UNIFORM_AXIS_SAMPLES - 1);
    add(min + span * t);
  }
  [0.25, 0.5, 1, 2, 4, 8].forEach((offset) => {
    add(target - offset);
    add(target + offset);
  });
  return [...values]
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b);
}

function frontRotationTowardApproach(zone: Zone, zones: Zone[]): number {
  const center = { x: zone.x + zone.width / 2, y: zone.y + zone.depth / 2 };
  const approach = zones
    .filter((candidate) => candidate.levelId === zone.levelId && ['entrance', 'queue'].includes(candidate.kind))
    .map((candidate) => ({ x: candidate.x + candidate.width / 2, y: candidate.y + candidate.depth / 2 }))
    .sort((a, b) => Math.hypot(a.x - center.x, a.y - center.y) - Math.hypot(b.x - center.x, b.y - center.y))[0];
  if (!approach) return 180;
  const dx = approach.x - center.x;
  const dy = approach.y - center.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx >= 0 ? 90 : 270;
  return dy >= 0 ? 180 : 0;
}

function fallbackRotations(zone: Zone, kind: FixtureKind, zones: Zone[]): number[] {
  if (kind === 'register') {
    const preferred = frontRotationTowardApproach(zone, zones);
    return [preferred, 0, 90, 180, 270].filter((rotation, index, all) => all.indexOf(rotation) === index);
  }
  if (['sink', 'stove', 'counter', 'fridge', 'freezer'].includes(kind)) return [180, 90, 270, 0];
  return [0, 90];
}

/**
 * Searches the actual zone polygon instead of relying on one fixed grid origin.
 * This closes narrow-width and concave-zone cliffs while keeping output stable.
 */
function findPolygonAwareFallback(
  zone: Zone,
  kinds: FixtureKind[],
  zones: Zone[],
  accepted: Fixture[],
  obstacles: Obstacle[],
  shell: Point[],
  swingClearances: readonly SwingClearance[],
): Fixture | undefined {
  const ownerPolygon = zonePolygon(zone);
  const fullyBlocked = obstacles.some((obstacle) => (
    obstacle.levelId === zone.levelId
    && ownerPolygon.every((point) => (
      point.x >= obstacle.x
      && point.x <= obstacle.x + obstacle.width
      && point.y >= obstacle.y
      && point.y <= obstacle.y + obstacle.depth
    ))
  ));
  if (fullyBlocked) return undefined;
  const targetX = zone.x + zone.width * (['dining', 'produce'].includes(zone.kind) ? 0.25 : 0.35);
  const targetY = zone.y + zone.depth * 0.25;
  for (const kind of kinds) {
    const meta = FIXTURE_KINDS[kind];
    // Cold cases may need the full owner-zone width; shell-wall clearance is enforced above.
    const margin = ['fridge', 'freezer'].includes(kind) ? 0 : 0.05;
    for (const rotation of fallbackRotations(zone, kind, zones)) {
      const rotated = rotation % 180 !== 0;
      const footprintWidth = rotated ? meta.depth : meta.width;
      const footprintDepth = rotated ? meta.width : meta.depth;
      const xs = axisSearchValues(zone.x + footprintWidth / 2 + margin, zone.x + zone.width - footprintWidth / 2 - margin, targetX);
      const ys = axisSearchValues(zone.y + footprintDepth / 2 + margin, zone.y + zone.depth - footprintDepth / 2 - margin, targetY);
      for (const cy of ys) {
        for (const cx of xs) {
          const candidate = createAutoFixture(kind, cx, cy, zone.levelId);
          candidate.rotation = rotation;
          if (acceptsAutoFixture(candidate, zone, accepted, obstacles, shell, zones, swingClearances)) return candidate;
        }
      }
    }
  }
  return undefined;
}

/** ゾーン構成から什器を自動生成する。既存の自動生成什器は呼び出し側で置き換える。 */
export function autoGenerateFixtures(
  zones: Zone[],
  obstacles: Obstacle[],
  shell: Point[],
  architecture?: AutoFixtureArchitecture,
): Fixture[] {
  const fixtures: Fixture[] = [];
  const swingClearances = openingSwingClearances(architecture);
  zones.forEach((zone) => {
    const candidates: Fixture[] = [];
    switch (zone.kind) {
      case 'dining': {
        // Reserve the wall banquette first, then admit only tables that retain its circulation clearance.
        if (zone.width >= 4.5) candidates.push(...wallRow(zone, 'sofa', 'left', Math.min(3, Math.floor(zone.depth / 2.0)), 0.2));
        candidates.push(...fillGrid(zone, { kind: 'table4', spacingX: 2.2, spacingY: 2.0, margin: 0.55, maxCols: 6, maxRows: 5, corridorX: zone.x + zone.width / 2, corridorWidth: 1.25 }));
        break;
      }
      case 'sales':
      case 'display': {
        const kind = zone.kind === 'display' ? 'rack' : 'shelf';
        const count = Math.max(1, Math.min(8, Math.floor(zone.width / 2.2)));
        const rows = Math.max(1, Math.min(4, Math.floor((zone.depth - 1.1) / 2.1)));
        const centerAisle = zone.width >= 6 ? zone.x + zone.width / 2 : undefined;
        for (let row = 0; row < rows; row += 1) {
          const cy = zone.y + 0.75 + row * Math.max(1.8, (zone.depth - 1.5) / Math.max(1, rows));
          const rowFixtures = fillRow(zone, kind, count, cy, 0, 0.35);
          candidates.push(...rowFixtures.filter((fixture) => centerAisle === undefined || Math.abs(fixture.x + fixture.width / 2 - centerAisle) > 0.75));
        }
        if (zone.depth >= 3.2) candidates.push(...wallRow(zone, kind, 'back', Math.max(1, Math.floor(zone.width / 2.0)), 0.15));
        break;
      }
      case 'produce': {
        candidates.push(...fillGrid(zone, { kind: 'shelf', spacingX: 2.6, spacingY: 2.2, margin: 0.55, maxCols: 5, maxRows: 2, corridorX: zone.x + zone.width / 2, corridorWidth: 1.5 }));
        break;
      }
      case 'dairy':
      case 'frozen': {
        const kind = zone.kind === 'frozen' ? 'freezer' : 'fridge';
        const narrowWallBay = zone.width < FIXTURE_KINDS[kind].width + 0.32 && zone.depth >= FIXTURE_KINDS[kind].width + 0.35;
        candidates.push(...wallRow(
          zone,
          kind,
          narrowWallBay ? 'right' : 'back',
          narrowWallBay ? 1 : Math.max(1, Math.min(8, Math.floor(zone.width / 1.9))),
          narrowWallBay ? 0.1 : 0.1,
        ));
        break;
      }
      case 'checkout': {
        if (zone.depth >= 3 && zone.width < 2.6) {
          candidates.push(...checkoutColumn(zone));
        } else {
          const count = Math.max(1, Math.min(6, Math.floor(zone.width / 1.8)));
          const hasNearbyKitchen = zones.some((other) => (
            other.levelId === zone.levelId
            && other.kind === 'kitchen'
            && Math.min(zone.x + zone.width, other.x + other.width) - Math.max(zone.x, other.x) > 0.2
            && zone.y - (other.y + other.depth) >= 0
            && zone.y - (other.y + other.depth) < 1
          ));
          // Keep counters on the back edge, facing +Y toward the queue/entrance approach.
          candidates.push(...clearanceRow(
            zone,
            'register',
            count,
            zone.y + FIXTURE_KINDS.register.depth / 2,
            180,
            0.25,
            AUTO_MIN_CUSTOMER_CLEARANCE,
            hasNearbyKitchen ? 'left' : 'center',
          ));
        }
        break;
      }
      case 'service':
      case 'deli': {
        const count = Math.max(1, Math.min(5, Math.floor(zone.width / 2.2)));
        candidates.push(...fillRow(zone, 'counter', count, zone.y + zone.depth - 0.45, 0, 0.25));
        break;
      }
      case 'kitchen': {
        const hasSeparateCounterZone = zones.some((other) => (
          other.levelId === zone.levelId
          && ['checkout', 'service', 'deli'].includes(other.kind)
        ));
        if (zone.width >= 3.35) {
          const backLine = workLine(zone, ['sink', 'stove'], 'back', 0.95, 'left');
          candidates.push(...backLine);
          // A small column in the default sink workfront can be repaired by moving the sink to the left wall.
          const sink = backLine.find((fixture) => fixture.kind === 'sink');
          const sinkFrontBlocked = sink && obstacles.some((obstacle) => (
            obstacle.levelId === zone.levelId
            && obstacle.kind !== 'window'
            && polygonIntersectsRect(orientedFixtureFront(sink, AUTO_MIN_WORK_CLEARANCE), obstacle)
          ));
          if (sinkFrontBlocked && zone.depth >= 3.25) {
            const meta = FIXTURE_KINDS.sink;
            const alternative = createAutoFixture(
              'sink',
              zone.x + meta.depth / 2 + 0.15,
              zone.y + meta.depth + 0.15 + AUTO_MIN_WORK_CLEARANCE + meta.width / 2,
              zone.levelId,
            );
            alternative.rotation = 90;
            candidates.push(alternative);
          }
          if (zone.depth >= 2.8 && !hasSeparateCounterZone) candidates.push(...workLine(zone, ['counter'], 'front'));
        } else {
          candidates.push(...workLine(zone, ['sink'], 'back'));
          if (zone.depth >= 2.6) {
            if (hasSeparateCounterZone) {
              const meta = FIXTURE_KINDS.stove;
              const stove = createAutoFixture(
                'stove',
                zone.x + zone.width - meta.depth / 2 - 0.15,
                zone.y + meta.depth + 0.15 + AUTO_MIN_WORK_CLEARANCE + meta.width / 2,
                zone.levelId,
              );
              stove.rotation = 270;
              candidates.push(stove);
            } else {
              candidates.push(...workLine(zone, ['stove'], 'front'));
            }
          }
        }
        break;
      }
      case 'storage':
      case 'receiving': {
        candidates.push(...wallRow(zone, 'shelf', 'back', Math.max(1, Math.min(6, Math.floor(zone.width / 1.8))), 0.12));
        if (zone.depth >= 2.6) candidates.push(...wallRow(zone, 'shelf', 'front', Math.max(1, Math.min(5, Math.floor(zone.width / 2.0))), 0.12));
        break;
      }
      default:
        break;
    }
    const acceptedInZone: Fixture[] = [];
    const requiredCheckoutCount = zone.kind === 'checkout'
      ? Math.max(1, candidates.filter((fixture) => fixture.kind === 'register').length)
      : 1;
    let stableIndex = 0;
    rejectBlocked(candidates, obstacles).forEach((fixture) => {
      fixture.id = stableAutoFixtureId(zone, stableIndex);
      stableIndex += 1;
      if (acceptsAutoFixture(fixture, zone, fixtures, obstacles, shell, zones, swingClearances)) {
        fixtures.push(fixture);
        acceptedInZone.push(fixture);
      }
    });
    (AUTO_ZONE_REQUIREMENTS[zone.kind] ?? []).forEach((anyOf) => {
      const requiredCount = zone.kind === 'checkout' && anyOf.includes('register') ? requiredCheckoutCount : 1;
      if (zone.kind === 'checkout'
        && anyOf.includes('register')
        && acceptedInZone.filter((fixture) => fixture.kind === 'register').length < requiredCount) {
        // Re-plan the bank as a set; retaining one original register can make a feasible replacement pair impossible.
        const retainedIds = new Set(acceptedInZone.filter((fixture) => fixture.kind === 'register').map((fixture) => fixture.id));
        for (let index = fixtures.length - 1; index >= 0; index -= 1) {
          if (retainedIds.has(fixtures[index].id)) fixtures.splice(index, 1);
        }
        for (let index = acceptedInZone.length - 1; index >= 0; index -= 1) {
          if (acceptedInZone[index].kind === 'register') acceptedInZone.splice(index, 1);
        }
      }
      while (acceptedInZone.filter((fixture) => anyOf.includes(fixture.kind)).length < requiredCount) {
        const fallback = findPolygonAwareFallback(zone, anyOf, zones, fixtures, obstacles, shell, swingClearances);
        if (!fallback) break;
        fallback.id = stableAutoFixtureId(zone, stableIndex);
        stableIndex += 1;
        fixtures.push(fallback);
        acceptedInZone.push(fallback);
      }
    });
  });
  return fixtures;
}
