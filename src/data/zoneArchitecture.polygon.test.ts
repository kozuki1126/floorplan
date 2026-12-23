import { describe, expect, it } from 'vitest';
import type { StoreProject, Wall, Zone } from '../types';
import { buildOpeningPlanGeometry } from '../lib/openingGeometry2D';
import { analyzeRoomConnectivity } from '../lib/roomConnectivity';
import { createDefaultProject } from './templates';
import { generateZoneArchitecture, zoneArchitectureRoomKey } from './zoneArchitecture';

function polygonZone(
  id: string,
  kind: Zone['kind'],
  points: Array<{ x: number; y: number }>,
): Zone {
  const minX = Math.min(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxX = Math.max(...points.map((point) => point.x));
  const maxY = Math.max(...points.map((point) => point.y));
  return {
    id,
    name: id,
    kind,
    levelId: 'level_ground',
    x: minX,
    y: minY,
    width: maxX - minX,
    depth: maxY - minY,
    polygon: points.map((point) => ({ x: point.x - minX, y: point.y - minY })),
    color: '#999999',
    locked: false,
    required: false,
    notes: '',
  };
}

function wallGeometryKey(wall: Wall): string {
  return [
    `${wall.start.x.toFixed(3)},${wall.start.y.toFixed(3)}`,
    `${wall.end.x.toFixed(3)},${wall.end.y.toFixed(3)}`,
  ].sort().join('|');
}

function project(frontage = 10, depth = 10): StoreProject {
  return { ...createDefaultProject('retail'), frontage, depth };
}

describe('polygon zone architecture adapter', () => {
  it('encloses an L-shaped room with duplicate-free walls and a passable door', () => {
    const storage = polygonZone('l-storage', 'storage', [
      { x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 3 },
      { x: 4, y: 3 }, { x: 4, y: 7 }, { x: 1, y: 7 },
    ]);
    const generated = generateZoneArchitecture(project(), [storage]);

    expect(generated.walls).toHaveLength(6);
    expect(new Set(generated.walls.map(wallGeometryKey)).size).toBe(generated.walls.length);
    expect(generated.openings).toHaveLength(1);
    expect(generated.openings[0]).toMatchObject({ kind: 'door', width: 0.9, operation: 'swing-in' });
    expect(generated.roomConnections).toEqual([expect.objectContaining({
      roomKey: zoneArchitectureRoomKey(storage),
      openingIds: [generated.openings[0].id],
    })]);
    expect([...analyzeRoomConnectivity([storage], generated.walls, generated.openings).isolatedRoomIds]).toEqual([]);
  });

  it('encloses a concave U-shaped room without bridging its notch', () => {
    const storage = polygonZone('u-storage', 'storage', [
      { x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 7 }, { x: 5, y: 7 },
      { x: 5, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 7 }, { x: 1, y: 7 },
    ]);
    const generated = generateZoneArchitecture(project(), [storage]);

    expect(generated.walls).toHaveLength(8);
    expect(generated.walls.some((wall) => wall.start.x === 3 && wall.end.x === 5
      && wall.start.y === 3 && wall.end.y === 3)).toBe(true);
    expect(generated.walls.some((wall) => wall.start.x === 3 && wall.end.x === 5
      && wall.start.y === 7 && wall.end.y === 7)).toBe(false);
    expect(generated.roomConnections[0].openingIds.length).toBeGreaterThanOrEqual(1);
    expect([...analyzeRoomConnectivity([storage], generated.walls, generated.openings).isolatedRoomIds]).toEqual([]);
  });

  it('places a door on a shared slanted edge of a trapezoidal room', () => {
    const storage = polygonZone('trapezoid', 'storage', [{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 4, y: 4 }, { x: 1, y: 4 }]);
    const sales = polygonZone('sales', 'sales', [{ x: 5, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 4 }, { x: 4, y: 4 }]);
    const generated = generateZoneArchitecture(project(), [storage, sales]);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;

    expect(opening).toMatchObject({ kind: 'door', width: 0.9, operation: 'swing-in' });
    expect(host.start.x).not.toBe(host.end.x);
    expect(host.start.y).not.toBe(host.end.y);
    expect(Math.hypot(host.end.x - host.start.x, host.end.y - host.start.y)).toBeCloseTo(Math.hypot(1, 3));
    expect(generated.wallRoomKeys[host.id]).toEqual([zoneArchitectureRoomKey(storage)]);
    expect([...analyzeRoomConnectivity([storage, sales], generated.walls, generated.openings).isolatedRoomIds]).toEqual([]);
  });

  it('does not invent an unparkable sliding leaf for an undersized room', () => {
    const tiny = polygonZone('tiny-storage', 'storage', [
      { x: 1, y: 1 }, { x: 2.2, y: 1 }, { x: 2.2, y: 1.8 }, { x: 1, y: 1.8 },
    ]);
    const generated = generateZoneArchitecture(project(), [tiny]);

    expect(generated.openings).toEqual([]);
    expect(generated.roomConnections).toEqual([expect.objectContaining({ openingIds: [] })]);
  });

  it('emits each physical wall once at a three-space T-junction', () => {
    const storage = polygonZone('storage', 'storage', [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 0, y: 3 }]);
    const staff = polygonZone('staff', 'staff', [{ x: 3, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 3 }, { x: 3, y: 3 }]);
    const sales = polygonZone('sales', 'sales', [{ x: 0, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 6 }, { x: 0, y: 6 }]);
    const generated = generateZoneArchitecture(project(6, 6), [sales, staff, storage]);
    const wallKeys = generated.walls.map(wallGeometryKey);

    expect(generated.walls).toHaveLength(3);
    expect(new Set(wallKeys).size).toBe(wallKeys.length);
    expect(generated.walls.filter((wall) => wall.start.x === 3 && wall.end.x === 3)).toHaveLength(1);
    expect(generated.openings).toHaveLength(2);
    expect(generated.roomConnections.every((connection) => connection.openingIds.length >= 1)).toBe(true);
    expect([...analyzeRoomConnectivity([storage, staff, sales], generated.walls, generated.openings).isolatedRoomIds]).toEqual([]);

    const reordered = generateZoneArchitecture(project(6, 6), [storage, sales, staff]);
    expect(JSON.stringify(reordered)).toBe(JSON.stringify(generated));
  });

  it('distinguishes polygon shape while ignoring ring start and direction', () => {
    const points = [{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 4, y: 4 }, { x: 1, y: 4 }];
    const first = polygonZone('first', 'storage', points);
    const equivalent = polygonZone('second', 'storage', [points[2], points[1], points[0], points[3]]);
    const different = polygonZone('different', 'storage', [{ x: 1, y: 1 }, { x: 5, y: 1 }, { x: 5, y: 4 }, { x: 1, y: 4 }]);

    expect(zoneArchitectureRoomKey(first)).toBe(zoneArchitectureRoomKey(equivalent));
    expect(zoneArchitectureRoomKey(first)).not.toBe(zoneArchitectureRoomKey(different));
    expect(generateZoneArchitecture(project(), [equivalent])).toEqual(generateZoneArchitecture(project(), [first]));
  });

  it('atomizes a room edge at a stepped shell and keeps the generated door inside the extension', () => {
    const steppedProject: StoreProject = {
      ...project(5, 6),
      shellPolygon: [
        { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: -1 },
        { x: 5, y: -1 }, { x: 5, y: 5 }, { x: 0, y: 5 },
      ],
    };
    const storage = polygonZone('stepped-storage', 'storage', [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 },
    ]);
    const generated = generateZoneArchitecture(steppedProject, [storage]);
    const topWalls = generated.walls.filter((wall) => wall.start.y === 0 && wall.end.y === 0);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;

    expect(topWalls.map((wall) => [wall.start.x, wall.end.x])).toEqual([[2, 4]]);
    expect(generated.walls.some((wall) => wall.start.y === 0 && wall.end.y === 0
      && wall.start.x === 0 && wall.end.x === 2)).toBe(false);
    expect(host).toBe(topWalls[0]);
    expect(host.start.x + opening.offset - opening.width / 2).toBeGreaterThanOrEqual(2.099);
    expect(host.start.x + opening.offset + opening.width / 2).toBeLessThanOrEqual(3.901);
  });

  it('falls back to a one-leaf slider when neither 90-degree handing fits a narrow slanted room', () => {
    const storage = polygonZone('narrow-slanted', 'storage', [
      { x: 1, y: 1 }, { x: 1.5, y: 1 }, { x: 2, y: 7 }, { x: 1, y: 7 },
    ]);
    const generated = generateZoneArchitecture(project(), [storage]);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;
    const planGeometry = buildOpeningPlanGeometry(host, opening)!;

    expect(opening).toMatchObject({ kind: 'door', width: 0.9, operation: 'sliding', leafCount: 1 });
    expect(planGeometry.swingEnvelopes).toEqual([]);
    expect([...analyzeRoomConnectivity([storage], generated.walls, generated.openings).isolatedRoomIds]).toEqual([]);
  });

  it('detects a 100mm recess crossing the swing sector and falls back to sliding', () => {
    const storage = polygonZone('thin-recess-storage', 'storage', [
      { x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 },
      { x: 1, y: 1.4 }, { x: 3.65, y: 1.4 }, { x: 3.65, y: 1.3 }, { x: 1, y: 1.3 },
    ]);
    const generated = generateZoneArchitecture(project(), [storage]);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;
    const geometry = buildOpeningPlanGeometry(host, opening, { arcSteps: 96 })!;

    expect(opening).toMatchObject({ operation: 'sliding', leafCount: 1 });
    expect(geometry.swingEnvelopes).toEqual([]);
  });
});
