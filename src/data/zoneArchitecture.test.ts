import { describe, expect, it } from 'vitest';
import type { StoreProject, Wall, Zone } from '../types';
import { analyzeRoomConnectivity } from '../lib/roomConnectivity';
import { createDefaultProject, generateZones, STORE_TYPE_ORDER } from './templates';
import {
  ARCHITECTURALLY_ENCLOSED_ZONE_KINDS,
  generateZoneArchitecture,
  isArchitecturallyEnclosedZone,
  zoneArchitectureRoomKey,
} from './zoneArchitecture';

function wallLength(wall: Wall): number {
  return Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
}

function geometryKey(wall: Wall): string {
  const first = `${wall.start.x.toFixed(3)},${wall.start.y.toFixed(3)}`;
  const second = `${wall.end.x.toFixed(3)},${wall.end.y.toFixed(3)}`;
  return [first, second].sort().join('|');
}

function zone(
  kind: Zone['kind'],
  x: number,
  y: number,
  width: number,
  depth: number,
  id = `${kind}-${x}-${y}`,
): Zone {
  return {
    id,
    name: kind,
    kind,
    levelId: 'level_ground',
    x,
    y,
    width,
    depth,
    color: '#999999',
    locked: false,
    required: false,
    notes: '',
  };
}

describe('deterministic template zone architecture', () => {
  it.each(STORE_TYPE_ORDER)('generates connected, duplicate-free room architecture for %s', (storeType) => {
    const project = createDefaultProject(storeType);
    const zones = generateZones(project);
    const generated = generateZoneArchitecture(project, zones);
    const enclosed = zones.filter((item) => isArchitecturallyEnclosedZone(item.kind));
    const uniqueRoomKeys = new Set(enclosed.map(zoneArchitectureRoomKey));

    expect(generated.roomConnections).toHaveLength(uniqueRoomKeys.size);
    generated.roomConnections.forEach((connection) => {
      expect(connection.openingIds.length).toBeGreaterThanOrEqual(1);
      connection.openingIds.forEach((openingId) => {
        const opening = generated.openings.find((candidate) => candidate.id === openingId);
        expect(opening).toBeDefined();
        expect(generated.wallRoomKeys[opening!.hostWallId]).toContain(connection.roomKey);
      });
    });

    const wallKeys = generated.walls.map(geometryKey);
    expect(new Set(wallKeys).size).toBe(wallKeys.length);
    generated.walls.forEach((wall) => {
      expect(wall.thickness).toBe(0.12);
      expect(wall.phase).toBe('new');
      expect(wall.start.x).toBeLessThanOrEqual(wall.end.x);
      expect(wall.start.y).toBeLessThanOrEqual(wall.end.y);
      const horizontal = wall.start.y === wall.end.y;
      const vertical = wall.start.x === wall.end.x;
      expect(horizontal || vertical).toBe(true);
      if (horizontal) expect([0, project.depth]).not.toContain(wall.start.y);
      if (vertical) expect([0, project.frontage]).not.toContain(wall.start.x);
    });

    const openingIds = new Set<string>();
    generated.openings.forEach((opening) => {
      expect(openingIds.has(opening.id)).toBe(false);
      openingIds.add(opening.id);
      const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;
      expect(host).toBeDefined();
      const length = wallLength(host);
      expect(opening.offset - opening.width / 2).toBeGreaterThanOrEqual(0.099);
      expect(opening.offset + opening.width / 2).toBeLessThanOrEqual(length - 0.099);
      expect(opening.width === 0.9 || opening.width === 1.2).toBe(true);
      expect(opening.name).toMatch(opening.kind === 'passage' ? /^P-\d{2}$/ : /^D-\d{2}$/);
    });

    const roomZoneByKey = new Map(enclosed.map((zone) => [zoneArchitectureRoomKey(zone), zone]));
    generated.openings.filter((opening) => opening.kind === 'door').forEach((opening) => {
      const ownerKeys = generated.wallRoomKeys[opening.hostWallId] ?? [];
      if (ownerKeys.length !== 1) return;
      const owner = roomZoneByKey.get(ownerKeys[0]);
      const host = generated.walls.find((wall) => wall.id === opening.hostWallId);
      expect(owner).toBeDefined();
      expect(host).toBeDefined();
      if (!owner || !host) return;
      const dx = host.end.x - host.start.x;
      const dy = host.end.y - host.start.y;
      const length = Math.hypot(dx, dy);
      const normal = { x: -dy / length, y: dx / length };
      const sign = opening.opensToward === 'negative-normal' ? -1 : 1;
      const center = {
        x: host.start.x + dx / length * opening.offset,
        y: host.start.y + dy / length * opening.offset,
      };
      const openLeafTip = { x: center.x + normal.x * sign * opening.width * 0.75, y: center.y + normal.y * sign * opening.width * 0.75 };
      expect(openLeafTip.x, `${storeType} ${opening.name} opens inside its room`).toBeGreaterThan(owner.x);
      expect(openLeafTip.x, `${storeType} ${opening.name} opens inside its room`).toBeLessThan(owner.x + owner.width);
      expect(openLeafTip.y, `${storeType} ${opening.name} opens inside its room`).toBeGreaterThan(owner.y);
      expect(openLeafTip.y, `${storeType} ${opening.name} opens inside its room`).toBeLessThan(owner.y + owner.depth);

      const alongCenter = Math.abs(dx) >= Math.abs(dy) ? center.x : center.y;
      const roomStart = Math.abs(dx) >= Math.abs(dy) ? owner.x : owner.y;
      const roomEnd = Math.abs(dx) >= Math.abs(dy) ? owner.x + owner.width : owner.y + owner.depth;
      expect(opening.handing).toBe(alongCenter - roomStart <= roomEnd - alongCenter + 1e-9 ? 'left' : 'right');
    });

    const openingsByWall = new Map<string, typeof generated.openings>();
    generated.openings.forEach((opening) => openingsByWall.set(opening.hostWallId, [...(openingsByWall.get(opening.hostWallId) ?? []), opening]));
    openingsByWall.forEach((openings) => {
      const sorted = [...openings].sort((a, b) => a.offset - b.offset);
      sorted.slice(1).forEach((opening, index) => {
        const previous = sorted[index];
        expect(previous.offset + previous.width / 2).toBeLessThanOrEqual(opening.offset - opening.width / 2);
      });
    });
  });

  it.each(STORE_TYPE_ORDER)('is byte-for-byte stable across fresh uids and input ordering for %s', (storeType) => {
    const firstProject = createDefaultProject(storeType);
    const secondProject = createDefaultProject(storeType);
    const first = generateZoneArchitecture(firstProject, generateZones(firstProject));
    const secondZones = generateZones(secondProject);
    const second = generateZoneArchitecture(secondProject, [...secondZones].reverse());

    expect(second).toEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it.each(STORE_TYPE_ORDER)('preserves legacy wall and opening ids when an equivalent four-point polygon triggers topology for %s', (storeType) => {
    const project = createDefaultProject(storeType);
    const zones = generateZones(project);
    const polygonTriggerIndex = zones.findIndex((item) => !isArchitecturallyEnclosedZone(item.kind));
    expect(polygonTriggerIndex).toBeGreaterThanOrEqual(0);
    const trigger = zones[polygonTriggerIndex];
    const withEquivalentPolygon = zones.map((item, index): Zone => index === polygonTriggerIndex ? {
      ...item,
      polygon: [
        { x: 0, y: 0 }, { x: item.width, y: 0 },
        { x: item.width, y: item.depth }, { x: 0, y: item.depth },
      ],
    } : item);
    const unrelatedFreeform: Zone = {
      ...trigger,
      id: 'unrelated_freeform',
      name: 'unrelated freeform',
      kind: 'custom',
      x: -20,
      y: -20,
      width: 1,
      depth: 1,
      polygon: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0.35, y: 1 }],
    };
    const legacy = generateZoneArchitecture(project, zones);
    const topology = generateZoneArchitecture(project, [...withEquivalentPolygon, unrelatedFreeform]);
    const legacyWallIdsByGeometry = new Map(legacy.walls.map((wall) => [geometryKey(wall), { id: wall.id, name: wall.name }]));
    const topologyWallIdsByGeometry = new Map(topology.walls.map((wall) => [geometryKey(wall), { id: wall.id, name: wall.name }]));
    const legacyWallById = new Map(legacy.walls.map((wall) => [wall.id, wall]));
    const topologyWallById = new Map(topology.walls.map((wall) => [wall.id, wall]));

    expect(topologyWallIdsByGeometry).toEqual(legacyWallIdsByGeometry);
    expect(topology.openings.map((opening) => geometryKey(topologyWallById.get(opening.hostWallId)!)).sort())
      .toEqual(legacy.openings.map((opening) => geometryKey(legacyWallById.get(opening.hostWallId)!)).sort());
    expect(topology.openings.map((opening) => opening.hostWallId).sort()).toEqual(legacy.openings.map((opening) => opening.hostWallId).sort());
    expect(topology.openings.map((opening) => opening.id).sort()).toEqual(legacy.openings.map((opening) => opening.id).sort());
    expect(trigger.polygon).toBeUndefined();
  });

  it.each(STORE_TYPE_ORDER)('gives every enclosed room a passable route to circulation for %s', (storeType) => {
    const project = createDefaultProject(storeType);
    const zones = generateZones(project);
    const generated = generateZoneArchitecture(project, zones);
    const connectivity = analyzeRoomConnectivity(zones, generated.walls, generated.openings);

    expect(
      [...connectivity.isolatedRoomIds],
      `${storeType} must not leave an authored room behind a sealed partition`,
    ).toEqual([]);
  });

  it('recognizes exactly the required enclosed kinds', () => {
    expect([...ARCHITECTURALLY_ENCLOSED_ZONE_KINDS].sort()).toEqual([
      'circulation', 'fitting', 'kitchen', 'office', 'receiving', 'restroom', 'staff', 'storage',
    ]);
  });

  it('does not invent an impossible opening in the same cramped implicit or explicit rectangle', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 4, depth: 4 };
    const cramped = zone('storage', 1, 1, 1.2, 0.8);
    const explicit: Zone = {
      ...cramped,
      polygon: [{ x: 0, y: 0 }, { x: 1.2, y: 0 }, { x: 1.2, y: 0.8 }, { x: 0, y: 0.8 }],
    };
    const implicitResult = generateZoneArchitecture(project, [cramped]);
    const explicitResult = generateZoneArchitecture(project, [explicit]);

    expect(implicitResult.openings).toEqual([]);
    expect(explicitResult.openings).toEqual([]);
    expect(implicitResult.roomConnections[0].openingIds).toEqual([]);
    expect(explicitResult.roomConnections[0].openingIds).toEqual([]);
    expect(explicitResult.walls.map((wall) => wall.id).sort()).toEqual(implicitResult.walls.map((wall) => wall.id).sort());
  });

  it('uses a slider only when a shallow rectangular room has leaf width plus 50mm parking run', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 5, depth: 4 };
    const storage = zone('storage', 1, 1, 3, 0.8);
    const explicit: Zone = {
      ...storage,
      polygon: [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 0.8 }, { x: 0, y: 0.8 }],
    };
    const implicitResult = generateZoneArchitecture(project, [storage]);
    const explicitResult = generateZoneArchitecture(project, [explicit]);

    expect(implicitResult.openings).toHaveLength(1);
    expect(implicitResult.openings[0]).toMatchObject({ operation: 'sliding', leafCount: 1, width: 0.9 });
    expect(explicitResult.openings).toEqual(implicitResult.openings);
  });

  it('forces an accessible restroom door to slide so its turning envelope is never consumed by an inward leaf', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const restroom = {
      ...zone('restroom', 2, 2, 2.8, 2.15, 'accessible-restroom'),
      name: 'バリアフリートイレ',
    };
    const result = generateZoneArchitecture(project, [restroom]);

    expect(result.openings).toHaveLength(1);
    expect(result.openings[0]).toMatchObject({ kind: 'door', operation: 'sliding', leafCount: 1, width: 0.9 });
  });
});

describe('shared wall and opening topology', () => {
  it('uses legacy ids for unchanged axis-aligned room geometry beside a genuinely freeform zone', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 10, depth: 10 };
    const storage = zone('storage', 1, 1, 3, 3);
    const sales = zone('sales', 1, 4, 3, 2);
    const legacy = generateZoneArchitecture(project, [storage, sales]);
    const freeformSales: Zone = {
      ...sales,
      polygon: [
        { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 2 },
        { x: 1.5, y: 2.5 }, { x: 0, y: 2 },
      ],
    };
    const topology = generateZoneArchitecture(project, [storage, freeformSales]);

    expect(new Map(topology.walls.map((wall) => [geometryKey(wall), { id: wall.id, name: wall.name }])))
      .toEqual(new Map(legacy.walls.map((wall) => [geometryKey(wall), { id: wall.id, name: wall.name }])));
    expect(topology.openings.map((opening) => opening.id)).toEqual(legacy.openings.map((opening) => opening.id));
    expect(topology.openings.map((opening) => opening.hostWallId)).toEqual(legacy.openings.map((opening) => opening.hostWallId));
  });

  it('splits collinear boundaries and emits a shared segment only once', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const zones = [
      zone('storage', 0, 0, 4, 3),
      zone('staff', 4, 0, 2, 3),
      zone('sales', 0, 3, 6, 5),
      zone('entrance', 3, 7, 2, 1),
    ];
    const generated = generateZoneArchitecture(project, zones);
    const shared = generated.walls.filter((wall) => wall.start.x === 4 && wall.end.x === 4 && wall.start.y === 0 && wall.end.y === 3);

    expect(shared).toHaveLength(1);
    expect(generated.wallRoomKeys[shared[0].id]).toEqual([
      zoneArchitectureRoomKey(zones[0]),
      zoneArchitectureRoomKey(zones[1]),
    ].sort());
    expect(new Set(generated.walls.map(geometryKey)).size).toBe(generated.walls.length);
  });

  it('uses one host wall and one two-sided door when adjacent rooms fill the shell', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 4, depth: 4 };
    const zones = [zone('storage', 0, 0, 2, 4), zone('restroom', 2, 0, 2, 4)];
    const generated = generateZoneArchitecture(project, zones);

    expect(generated.walls).toHaveLength(1);
    expect(generated.openings).toHaveLength(1);
    expect(generated.openings[0]).toMatchObject({ kind: 'door', width: 0.9, name: 'D-01' });
    expect(generated.roomConnections).toHaveLength(2);
    expect(generated.roomConnections.every((connection) => connection.openingIds[0] === generated.openings[0].id)).toBe(true);
    expect(generated.wallRoomKeys[generated.walls[0].id]).toHaveLength(2);
  });

  it('prefers a 1.2m service passage for a kitchen over generic circulation edges', () => {
    const project: StoreProject = { ...createDefaultProject('restaurant'), frontage: 6, depth: 6 };
    const kitchen = zone('kitchen', 0, 0, 3, 3);
    const service = zone('service', 0, 3, 3, 1);
    const generated = generateZoneArchitecture(project, [kitchen, service, zone('dining', 0, 4, 6, 2)]);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;

    expect(opening).toMatchObject({ kind: 'passage', width: 1.2, name: 'P-01', operation: 'none' });
    expect(host.start.y).toBe(3);
    expect(host.end.y).toBe(3);
    expect(generated.wallRoomKeys[host.id]).toContain(zoneArchitectureRoomKey(kitchen));
  });

  it('never competes with the implicit shell or creates walls for the entrance perimeter', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const generated = generateZoneArchitecture(project, [
      zone('storage', 0, 0, 3, 2),
      zone('sales', 0, 2, 8, 5),
      zone('entrance', 3, 7, 2, 1),
    ]);

    generated.walls.forEach((wall) => {
      expect(wall.start.y === wall.end.y && [0, 8].includes(wall.start.y)).toBe(false);
      expect(wall.start.x === wall.end.x && [0, 8].includes(wall.start.x)).toBe(false);
    });
    expect(generated.walls.some((wall) => wall.start.y === 7 || wall.end.y === 8)).toBe(false);
  });

  it('uses authored polygon edges instead of inventing rectangular walls', () => {
    const project: StoreProject = { ...createDefaultProject('retail'), frontage: 8, depth: 8 };
    const polygonal: Zone = {
      ...zone('storage', 1, 1, 3, 3),
      polygon: [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 1.5, y: 3 }],
    };
    const generated = generateZoneArchitecture(project, [polygonal]);
    expect(generated.walls).toHaveLength(3);
    expect(generated.walls.some((wall) => wall.start.x !== wall.end.x && wall.start.y !== wall.end.y)).toBe(true);
    expect(generated.openings).toHaveLength(1);
  });
});
