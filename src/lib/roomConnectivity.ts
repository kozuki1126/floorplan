import type { Opening, Point, Wall, Zone, ZoneKind } from '../types';
import { pointInPolygon, zoneArea, zonePolygon } from './geometry';

/** 店舗平面で四周を間仕切ることが一般的な室用途。 */
export const ENCLOSED_ROOM_KINDS = Object.freeze([
  'kitchen',
  'storage',
  'restroom',
  'circulation',
  'staff',
  'office',
  'fitting',
  'receiving',
] as const satisfies readonly ZoneKind[]);

const ENCLOSED_ROOM_KIND_SET = new Set<ZoneKind>(ENCLOSED_ROOM_KINDS);
const MIN_PASSABLE_WIDTH_M = 0.6;
const MIN_PASSABLE_HEIGHT_M = 1.8;

export type RoomConnectivityReason = 'reachable' | 'no-passable-opening' | 'opening-chain-isolated';

export interface RoomConnectivityStatus {
  zoneId: string;
  levelId: string;
  reachable: boolean;
  reason: RoomConnectivityReason;
  /** この室の境界を実際に横断する有効な扉・通路開口。 */
  openingIds: string[];
  /** 開口を介して直接つながる閉室。 */
  connectedRoomIds: string[];
  /** 開放ゾーンまたはゾーン外の共用動線へ直接つながる。 */
  directlyReachesCirculation: boolean;
}

export interface RoomConnectivityAnalysis {
  rooms: RoomConnectivityStatus[];
  reachableRoomIds: Set<string>;
  isolatedRoomIds: Set<string>;
}

interface OpeningSides {
  opening: Opening;
  negative: Zone[];
  positive: Zone[];
}

/**
 * 実在するホスト壁と床まで抜けた扉・通路だけで室接続グラフを作る。
 * 色分けゾーンの接触・重なりだけでは「通れる」とみなさない。
 */
export function analyzeRoomConnectivity(
  zones: readonly Zone[],
  walls: readonly Wall[],
  openings: readonly Opening[],
): RoomConnectivityAnalysis {
  const wallById = new Map(walls.filter((wall) => wall.phase !== 'demolish').map((wall) => [wall.id, wall]));
  const zonesByLevel = groupBy(zones, (zone) => zone.levelId);
  const enclosed = zones.filter((zone) => ENCLOSED_ROOM_KIND_SET.has(zone.kind));
  const enclosedIds = new Set(enclosed.map((zone) => zone.id));
  const openingIdsByRoom = new Map(enclosed.map((zone) => [zone.id, new Set<string>()]));
  const adjacentRooms = new Map(enclosed.map((zone) => [zone.id, new Set<string>()]));
  const circulationRoots = new Set<string>();

  const passableSides = openings
    .filter(isPassableOpening)
    .flatMap((opening): OpeningSides[] => {
      const wall = wallById.get(opening.hostWallId);
      if (!wall) return [];
      const levelZones = zonesByLevel.get(wall.levelId) ?? [];
      const sides = zonesAtOpeningSides(opening, wall, levelZones);
      return sides ? [{ opening, ...sides }] : [];
    });

  passableSides.forEach(({ opening, negative, positive }) => {
    const negativeRooms = uniqueZones(negative.filter((zone) => enclosedIds.has(zone.id)));
    const positiveRooms = uniqueZones(positive.filter((zone) => enclosedIds.has(zone.id)));
    const negativeOpen = negative.length === 0 || negative.some((zone) => !enclosedIds.has(zone.id));
    const positiveOpen = positive.length === 0 || positive.some((zone) => !enclosedIds.has(zone.id));

    // A wall floating inside the same room is not a route across that room's boundary.
    const negativeIds = new Set(negativeRooms.map((zone) => zone.id));
    const positiveIds = new Set(positiveRooms.map((zone) => zone.id));
    const crossingPairs = negativeRooms.flatMap((from) => positiveRooms
      .filter((to) => to.id !== from.id)
      .map((to) => [from, to] as const));

    crossingPairs.forEach(([from, to]) => {
      adjacentRooms.get(from.id)?.add(to.id);
      adjacentRooms.get(to.id)?.add(from.id);
      openingIdsByRoom.get(from.id)?.add(opening.id);
      openingIdsByRoom.get(to.id)?.add(opening.id);
    });

    negativeRooms.forEach((room) => {
      const crossesBoundary = !positiveIds.has(room.id);
      if (!crossesBoundary) return;
      openingIdsByRoom.get(room.id)?.add(opening.id);
      if (positiveOpen) circulationRoots.add(room.id);
    });
    positiveRooms.forEach((room) => {
      const crossesBoundary = !negativeIds.has(room.id);
      if (!crossesBoundary) return;
      openingIdsByRoom.get(room.id)?.add(opening.id);
      if (negativeOpen) circulationRoots.add(room.id);
    });
  });

  const reachableRoomIds = floodFill(circulationRoots, adjacentRooms);
  const rooms = enclosed
    .map((zone): RoomConnectivityStatus => {
      const openingIds = [...(openingIdsByRoom.get(zone.id) ?? [])].sort();
      const connectedRoomIds = [...(adjacentRooms.get(zone.id) ?? [])].sort();
      const reachable = reachableRoomIds.has(zone.id);
      return {
        zoneId: zone.id,
        levelId: zone.levelId,
        reachable,
        reason: reachable ? 'reachable' : openingIds.length === 0 ? 'no-passable-opening' : 'opening-chain-isolated',
        openingIds,
        connectedRoomIds,
        directlyReachesCirculation: circulationRoots.has(zone.id),
      };
    })
    .sort((a, b) => a.levelId.localeCompare(b.levelId) || a.zoneId.localeCompare(b.zoneId));
  const isolatedRoomIds = new Set(rooms.filter((room) => !room.reachable).map((room) => room.zoneId));
  return { rooms, reachableRoomIds, isolatedRoomIds };
}

function isPassableOpening(opening: Opening): boolean {
  if (opening.kind !== 'door' && opening.kind !== 'passage') return false;
  if (opening.sillHeight > 0.05 || opening.width < MIN_PASSABLE_WIDTH_M || opening.height < MIN_PASSABLE_HEIGHT_M) return false;
  if (opening.kind === 'door' && (opening.operation === 'fixed' || opening.operation === 'none')) return false;
  return true;
}

function zonesAtOpeningSides(
  opening: Opening,
  wall: Wall,
  zones: readonly Zone[],
): { negative: Zone[]; positive: Zone[] } | null {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const length = Math.hypot(dx, dy);
  if (length <= 0.001) return null;
  const offset = Math.max(0, Math.min(length, opening.offset));
  const center = { x: wall.start.x + dx / length * offset, y: wall.start.y + dy / length * offset };
  const normal = { x: -dy / length, y: dx / length };
  // Step beyond both wall faces. 120 mm additionally clears drafting tolerances and jamb bodies.
  const sampleDistance = Math.max(0.12, wall.thickness / 2 + 0.08);
  const negativePoint = shifted(center, normal, -sampleDistance);
  const positivePoint = shifted(center, normal, sampleDistance);
  return {
    negative: containingZones(negativePoint, zones),
    positive: containingZones(positivePoint, zones),
  };
}

function containingZones(point: Point, zones: readonly Zone[]): Zone[] {
  // Smaller rooms win over large overlapping planning zones, while all candidates remain
  // available so a room-to-open-zone transition is still recognised.
  return zones
    .filter((zone) => pointInPolygon(point, zonePolygon(zone), 0.002))
    .sort((a, b) => zoneArea(a) - zoneArea(b) || a.id.localeCompare(b.id));
}

function shifted(point: Point, direction: Point, distance: number): Point {
  return { x: point.x + direction.x * distance, y: point.y + direction.y * distance };
}

function uniqueZones(zones: readonly Zone[]): Zone[] {
  return [...new Map(zones.map((zone) => [zone.id, zone])).values()];
}

function floodFill(roots: ReadonlySet<string>, adjacency: ReadonlyMap<string, ReadonlySet<string>>): Set<string> {
  const visited = new Set(roots);
  const queue = [...roots];
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    adjacency.get(current)?.forEach((next) => {
      if (visited.has(next)) return;
      visited.add(next);
      queue.push(next);
    });
  }
  return visited;
}

function groupBy<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const result = new Map<K, T[]>();
  items.forEach((item) => {
    const value = key(item);
    const bucket = result.get(value);
    if (bucket) bucket.push(item);
    else result.set(value, [item]);
  });
  return result;
}
