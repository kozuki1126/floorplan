import { describe, expect, it } from 'vitest';
import { buildPlanTopology2D } from '../lib/planTopology2D';
import type { FootprintRegionV4, ProjectFootprintV4, StoreProject, Wall, Zone } from '../types';
import { createDefaultProject } from './templates';
import {
  buildZoneArchitectureTopologyRequest2D,
  generateZoneArchitecture,
  zoneArchitectureNeedsPlanTopology2D,
} from './zoneArchitecture';

function ring(id: string, points: Array<{ x: number; y: number }>) {
  return { id, points };
}

function region(
  id: string,
  outer: Array<{ x: number; y: number }>,
  holes: Array<Array<{ x: number; y: number }>> = [],
): FootprintRegionV4 {
  return {
    id,
    outer: ring(`${id}-outer`, outer),
    holes: holes.map((points, index) => ring(`${id}-hole-${index + 1}`, points)),
  };
}

function footprint(
  baseRegions: FootprintRegionV4[],
  overrides: ProjectFootprintV4['levelOverrides'] = [],
): ProjectFootprintV4 {
  return {
    schemaVersion: 4,
    coordinateUnit: 'm',
    base: { id: 'base-footprint', regions: baseRegions },
    levelOverrides: overrides,
  };
}

function project(model: ProjectFootprintV4): StoreProject {
  return { ...createDefaultProject('retail'), frontage: 20, depth: 12, footprint: model };
}

function zone(
  id: string,
  levelId: string,
  x: number,
  y: number,
  width: number,
  depth: number,
): Zone {
  return {
    id,
    name: id,
    kind: 'storage',
    levelId,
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

function wallKey(wall: Wall): string {
  return [
    `${wall.start.x.toFixed(3)},${wall.start.y.toFixed(3)}`,
    `${wall.end.x.toFixed(3)},${wall.end.y.toFixed(3)}`,
  ].sort().join('|');
}

describe('v4 footprint zone architecture topology', () => {
  it('uses every outer ring as a shell cutter and suppresses duplicate room walls on both buildings', () => {
    const model = footprint([
      region('west', [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }]),
      region('east', [{ x: 12, y: 0 }, { x: 18, y: 0 }, { x: 18, y: 6 }, { x: 12, y: 6 }]),
    ]);
    const input = [
      zone('west-storage', 'L1', 0, 0, 4, 3),
      zone('east-storage', 'L1', 12, 0, 3, 3),
    ];
    const request = buildZoneArchitectureTopologyRequest2D(project(model), input);
    const generated = generateZoneArchitecture(project(model), input);
    const keys = generated.walls.map(wallKey);

    expect(zoneArchitectureNeedsPlanTopology2D(project(model), input)).toBe(true);
    expect(request.options.cutters).toHaveLength(8);
    expect(request.options.cutters?.every((cutter) => cutter.levelId === 'L1')).toBe(true);
    expect(keys).not.toContain('0.000,0.000|4.000,0.000');
    expect(keys).not.toContain('12.000,0.000|15.000,0.000');
    expect(keys).not.toContain('12.000,0.000|12.000,3.000');
    expect(new Set(keys).size).toBe(keys.length);
    expect(generated.roomConnections).toHaveLength(2);
  });

  it('does not classify the open gap between two outer rings as building interior', () => {
    const model = footprint([
      region('west', [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }]),
      region('east', [{ x: 12, y: 0 }, { x: 18, y: 0 }, { x: 18, y: 8 }, { x: 12, y: 8 }]),
    ]);
    // The right outside sample lands at x=8.01 in the inter-building gap. The opposite side stays
    // inside the west building and must win even though both long edges can host the opening.
    const input = [zone('gap-storage', 'L1', 7, 1, 0.95, 6)];
    const generated = generateZoneArchitecture(project(model), input);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;

    expect(opening).toBeDefined();
    expect(host.start.x).toBe(7);
    expect(host.end.x).toBe(7);
    expect(host.start.x).not.toBe(7.95);
  });

  it('treats a courtyard hole as outside and does not prefer a door that swings toward it', () => {
    const model = footprint([region(
      'courtyard-building',
      [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
      [[{ x: 4, y: 4 }, { x: 4, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 4 }]],
    )]);
    // The right edge midpoint is 50 mm from the courtyard. Its 60 mm outside sample lies in the
    // hole, while the left edge sample remains in the building. The short top/bottom edges cannot
    // host a 900 mm leaf, making the selected side an unambiguous inside/outside assertion.
    const input = [zone('courtyard-storage', 'L1', 3, 2, 0.95, 6)];
    const request = buildZoneArchitectureTopologyRequest2D(project(model), input);
    const generated = generateZoneArchitecture(project(model), input);
    const opening = generated.openings[0];
    const host = generated.walls.find((wall) => wall.id === opening.hostWallId)!;

    expect(request.options.cutters).toHaveLength(8);
    expect(opening).toBeDefined();
    expect(host.start.x).toBe(3);
    expect(host.end.x).toBe(3);
    expect(host.start.x).not.toBe(3.95);
  });

  it('atomizes and suppresses the room boundary that overlaps a courtyard edge', () => {
    const model = footprint([region(
      'courtyard-building',
      [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }],
      [[{ x: 4, y: 4 }, { x: 4, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 4 }]],
    )]);
    const generated = generateZoneArchitecture(project(model), [zone('edge-storage', 'L1', 2, 4, 2, 3)]);
    const verticalAtCourtyard = generated.walls
      .filter((wall) => wall.start.x === 4 && wall.end.x === 4)
      .map((wall) => [wall.start.y, wall.end.y]);

    expect(verticalAtCourtyard).toEqual([[6, 7]]);
    expect(generated.walls.some((wall) => wall.start.x === 4 && wall.end.x === 4
      && wall.start.y === 4 && wall.end.y === 6)).toBe(false);
  });

  it('resolves cutters and shell suppression independently for each level override', () => {
    const base = region('base', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }]);
    const upper = region('upper', [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 }, { x: 0, y: 6 }]);
    const model = footprint([base], [{
      id: 'override-L2',
      levelId: 'L2',
      footprint: { id: 'upper-footprint', regions: [upper] },
    }]);
    const input = [
      zone('ground-storage', 'L1', 0, 0, 6, 2),
      zone('upper-storage', 'L2', 0, 0, 6, 2),
    ];
    const currentProject = project(model);
    const request = buildZoneArchitectureTopologyRequest2D(currentProject, input);
    const topology = buildPlanTopology2D(request.zones, request.options);
    const synchronous = generateZoneArchitecture(currentProject, input);
    const precomputed = generateZoneArchitecture(currentProject, input, { precomputedTopology: topology });
    const groundKeys = synchronous.walls.filter((wall) => wall.levelId === 'L1').map(wallKey);
    const upperKeys = synchronous.walls.filter((wall) => wall.levelId === 'L2').map(wallKey);

    expect(request.options.cutters).toHaveLength(8);
    expect(request.options.cutters?.filter((cutter) => cutter.levelId === 'L1')
      .some((cutter) => cutter.start.x === 10 || cutter.end.x === 10)).toBe(true);
    expect(request.options.cutters?.filter((cutter) => cutter.levelId === 'L2')
      .some((cutter) => cutter.start.x === 10 || cutter.end.x === 10)).toBe(false);
    expect(groundKeys).toContain('6.000,0.000|6.000,2.000');
    expect(upperKeys).not.toContain('6.000,0.000|6.000,2.000');
    expect(precomputed).toEqual(synchronous);
  });
});
