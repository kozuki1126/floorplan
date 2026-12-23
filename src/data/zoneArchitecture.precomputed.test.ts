import { describe, expect, it } from 'vitest';
import { buildPlanTopology2D, type PlanTopology2D } from '../lib/planTopology2D';
import type { StoreProject, Zone } from '../types';
import { createDefaultProject } from './templates';
import {
  buildZoneArchitectureTopologyRequest2D,
  generateZoneArchitecture,
  zoneArchitectureNeedsPlanTopology2D,
} from './zoneArchitecture';

function polygonZone(
  id: string,
  points: Array<{ x: number; y: number }>,
  levelId = 'level_ground',
): Zone {
  const minX = Math.min(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxX = Math.max(...points.map((point) => point.x));
  const maxY = Math.max(...points.map((point) => point.y));
  return {
    id,
    name: id,
    kind: 'storage',
    levelId,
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

function steppedProject(): StoreProject {
  return {
    ...createDefaultProject('retail'),
    frontage: 5,
    depth: 6,
    shellPolygon: [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: -1 },
      { x: 5, y: -1 }, { x: 5, y: 5 }, { x: 0, y: 5 },
    ],
  };
}

describe('precomputed zone architecture topology', () => {
  it('uses the same shell cutters and produces byte-for-byte equivalent architecture', () => {
    const project = steppedProject();
    const zones = [polygonZone('stepped-storage', [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 },
    ])];
    const request = buildZoneArchitectureTopologyRequest2D(project, zones);
    const topology = buildPlanTopology2D(request.zones, request.options);
    const synchronous = generateZoneArchitecture(project, zones);
    const injected = generateZoneArchitecture(project, zones, { precomputedTopology: topology });

    expect(zoneArchitectureNeedsPlanTopology2D(project, zones)).toBe(true);
    expect(request.options.cutters).toHaveLength(project.shellPolygon!.length);
    expect(injected).toEqual(synchronous);
    expect(injected.walls.filter((wall) => wall.start.y === 0 && wall.end.y === 0)
      .map((wall) => [wall.start.x, wall.end.x])).toEqual([[2, 4]]);
  });

  it('preserves invalid-ring issues exactly through the precomputed path', () => {
    const project = createDefaultProject('retail');
    const zones = [polygonZone('bowtie', [
      { x: 1, y: 1 }, { x: 5, y: 5 }, { x: 1, y: 5 }, { x: 5, y: 1 },
    ])];
    const request = buildZoneArchitectureTopologyRequest2D(project, zones);
    const topology = buildPlanTopology2D(request.zones, request.options);
    const synchronous = generateZoneArchitecture(project, zones);
    const injected = generateZoneArchitecture(project, zones, { precomputedTopology: topology });

    expect(topology.issues).toEqual([
      { zoneId: 'bowtie', levelId: 'level_ground', code: 'self-intersection' },
    ]);
    expect(injected).toEqual(synchronous);
    expect(injected).toMatchObject({ walls: [], openings: [], topologyIssues: topology.issues });
  });

  it('builds deterministic cutter sets for multiple levels', () => {
    const project = steppedProject();
    const zones = [
      polygonZone('upper', [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }], 'L2'),
      polygonZone('ground', [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }], 'L1'),
    ];
    const request = buildZoneArchitectureTopologyRequest2D(project, zones);

    expect(request.options.cutters).toHaveLength(project.shellPolygon!.length * 2);
    expect(request.options.cutters?.map((cutter) => cutter.levelId)).toEqual([
      ...Array(project.shellPolygon!.length).fill('L1'),
      ...Array(project.shellPolygon!.length).fill('L2'),
    ]);
  });

  it('keeps the legacy rectangular adapter authoritative when topology is unnecessary', () => {
    const project = createDefaultProject('retail');
    const zones: Zone[] = [{
      id: 'rect', name: 'rect', kind: 'storage', levelId: 'level_ground',
      x: 1, y: 1, width: 3, depth: 2, color: '#999999', locked: false, required: false, notes: '',
    }];
    const irrelevantTopology: PlanTopology2D = { spaces: [], boundaries: [], issues: [] };

    expect(zoneArchitectureNeedsPlanTopology2D(project, zones)).toBe(false);
    expect(generateZoneArchitecture(project, zones, { precomputedTopology: irrelevantTopology }))
      .toEqual(generateZoneArchitecture(project, zones));
  });
});
